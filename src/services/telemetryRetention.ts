import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { logAdminAction } from './auditLog';
import { invalidateCache } from './firestoreCache';
import { recordFirestoreOp } from './firestoreMetrics';
import type { AnalyticsDailyRecord } from './analytics';

export type RetentionWindowDays = 14 | 30 | 60 | 90;
export type RetentionActionMode = 'archive_and_delete' | 'delete_only';

export interface TelemetryRetentionPolicy {
  enabled: boolean;
  retentionDays: RetentionWindowDays;
  mode: RetentionActionMode;
  lastRunDateId: string | null;
  lastRunAt: number | null;
  lastRunTrigger: 'manual' | 'auto' | null;
  lastArchivedCount: number;
  lastDeletedCount: number;
}

export interface ExpiredAnalyticsLog {
  id: string;
  date: string;
  totalViews: number;
  data: AnalyticsDailyRecord;
}

export interface ExpiredLogsPreview {
  cutoffDateId: string;
  retentionDays: RetentionWindowDays;
  logs: ExpiredAnalyticsLog[];
  hitLimit: boolean;
  checkedAt: number;
}

export interface StoredTelemetryArchive {
  updatedAt: string;
  lastCutoffDateId: string;
  retentionDays: RetentionWindowDays;
  records: AnalyticsDailyRecord[];
}

export interface RetentionRunResult {
  cutoffDateId: string;
  scannedCount: number;
  archivedCount: number;
  deletedCount: number;
  hitLimit: boolean;
  downloadedBackup: boolean;
  storedLocalArchive: boolean;
  policy: TelemetryRetentionPolicy;
}

export const RETENTION_WINDOW_OPTIONS: readonly RetentionWindowDays[] = [14, 30, 60, 90];

const POLICY_STORAGE_KEY = 'cbd_telemetry_retention_policy_v1';
const ARCHIVE_STORAGE_KEY = 'cbd_telemetry_last_archive_v1';
const ANALYTICS_CACHE_KEY = 'analytics_daily_superset';
const VALID_DATE_ID_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_BATCH_DELETE = 100;
const MAX_ARCHIVE_BYTES = 1_500_000;

let activeRunPromise: Promise<RetentionRunResult> | null = null;

export const DEFAULT_RETENTION_POLICY: TelemetryRetentionPolicy = {
  enabled: true,
  retentionDays: 30,
  mode: 'archive_and_delete',
  lastRunDateId: null,
  lastRunAt: null,
  lastRunTrigger: null,
  lastArchivedCount: 0,
  lastDeletedCount: 0,
};

export function getPacificDateId(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Los_Angeles',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function getCutoffDateId(retentionDays: number, now: Date = new Date()): string {
  const safeDays = Math.max(1, Math.round(retentionDays));
  const cutoff = new Date(now.getTime() - safeDays * 86_400_000);
  const y = cutoff.getUTCFullYear();
  const m = String(cutoff.getUTCMonth() + 1).padStart(2, '0');
  const d = String(cutoff.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isValidRetentionDays(value: unknown): value is RetentionWindowDays {
  return value === 14 || value === 30 || value === 60 || value === 90;
}

export function loadTelemetryRetentionPolicy(): TelemetryRetentionPolicy {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return { ...DEFAULT_RETENTION_POLICY };
  }
  try {
    const raw = localStorage.getItem(POLICY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_RETENTION_POLICY };
    const parsed = JSON.parse(raw) as Partial<TelemetryRetentionPolicy>;
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_RETENTION_POLICY };
    }
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_RETENTION_POLICY.enabled,
      retentionDays: isValidRetentionDays(parsed.retentionDays)
        ? parsed.retentionDays
        : DEFAULT_RETENTION_POLICY.retentionDays,
      mode:
        parsed.mode === 'archive_and_delete' || parsed.mode === 'delete_only'
          ? parsed.mode
          : DEFAULT_RETENTION_POLICY.mode,
      lastRunDateId:
        typeof parsed.lastRunDateId === 'string' && VALID_DATE_ID_RE.test(parsed.lastRunDateId)
          ? parsed.lastRunDateId
          : null,
      lastRunAt:
        typeof parsed.lastRunAt === 'number' && Number.isFinite(parsed.lastRunAt)
          ? parsed.lastRunAt
          : null,
      lastRunTrigger:
        parsed.lastRunTrigger === 'manual' || parsed.lastRunTrigger === 'auto'
          ? parsed.lastRunTrigger
          : null,
      lastArchivedCount:
        typeof parsed.lastArchivedCount === 'number' && Number.isFinite(parsed.lastArchivedCount)
          ? Math.max(0, Math.round(parsed.lastArchivedCount))
          : 0,
      lastDeletedCount:
        typeof parsed.lastDeletedCount === 'number' && Number.isFinite(parsed.lastDeletedCount)
          ? Math.max(0, Math.round(parsed.lastDeletedCount))
          : 0,
    };
  } catch {
    return { ...DEFAULT_RETENTION_POLICY };
  }
}

export function saveTelemetryRetentionPolicy(policy: TelemetryRetentionPolicy): TelemetryRetentionPolicy {
  const normalized: TelemetryRetentionPolicy = {
    enabled: Boolean(policy.enabled),
    retentionDays: isValidRetentionDays(policy.retentionDays)
      ? policy.retentionDays
      : DEFAULT_RETENTION_POLICY.retentionDays,
    mode: policy.mode === 'delete_only' ? 'delete_only' : 'archive_and_delete',
    lastRunDateId: policy.lastRunDateId,
    lastRunAt: policy.lastRunAt,
    lastRunTrigger: policy.lastRunTrigger,
    lastArchivedCount: Math.max(0, Math.round(policy.lastArchivedCount)),
    lastDeletedCount: Math.max(0, Math.round(policy.lastDeletedCount)),
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(POLICY_STORAGE_KEY, JSON.stringify(normalized));
    }
  } catch {
    // Ignore storage access errors
  }
  return normalized;
}

export function shouldRunAutoRetention(policy: TelemetryRetentionPolicy): boolean {
  if (!policy.enabled) return false;
  return policy.lastRunDateId !== getPacificDateId();
}

export function loadStoredTelemetryArchive(): StoredTelemetryArchive | null {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return null;
  }
  try {
    const raw = localStorage.getItem(ARCHIVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredTelemetryArchive>;
    if (!parsed || !Array.isArray(parsed.records)) return null;
    return {
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      lastCutoffDateId:
        typeof parsed.lastCutoffDateId === 'string' ? parsed.lastCutoffDateId : '',
      retentionDays: isValidRetentionDays(parsed.retentionDays) ? parsed.retentionDays : 30,
      records: parsed.records as AnalyticsDailyRecord[],
    };
  } catch {
    return null;
  }
}

export function clearStoredTelemetryArchive(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(ARCHIVE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function triggerJsonDownload(payload: unknown, filename: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const content = JSON.stringify(payload, null, 2);
    const blob = new Blob([content], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

export function downloadStoredTelemetryArchive(archive: StoredTelemetryArchive): boolean {
  const safeDate = archive.lastCutoffDateId || getPacificDateId();
  return triggerJsonDownload(
    {
      exportedAt: new Date().toISOString(),
      source: 'analyticsDaily-retention-archive',
      retentionDays: archive.retentionDays,
      cutoffDateId: archive.lastCutoffDateId,
      recordCount: archive.records.length,
      records: archive.records,
    },
    `cricketerbd-analytics-archive-before-${safeDate}.json`
  );
}

function mergeAndPersistArchive(
  newRecords: AnalyticsDailyRecord[],
  cutoffDateId: string,
  retentionDays: RetentionWindowDays
): boolean {
  if (typeof localStorage === 'undefined') return false;
  const existing = loadStoredTelemetryArchive();
  const byDate = new Map<string, AnalyticsDailyRecord>();
  for (const rec of existing?.records || []) {
    if (rec && typeof rec.date === 'string') {
      byDate.set(rec.date, rec);
    }
  }
  for (const rec of newRecords) {
    if (rec && typeof rec.date === 'string') {
      byDate.set(rec.date, rec);
    }
  }
  const merged = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  const payload: StoredTelemetryArchive = {
    updatedAt: new Date().toISOString(),
    lastCutoffDateId: cutoffDateId,
    retentionDays,
    records: merged,
  };
  const serialized = JSON.stringify(payload);
  if (serialized.length > MAX_ARCHIVE_BYTES) {
    return false;
  }
  try {
    localStorage.setItem(ARCHIVE_STORAGE_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

function sanitizeRecordForArchive(id: string, raw: Record<string, unknown>): AnalyticsDailyRecord {
  return {
    date: typeof raw.date === 'string' && VALID_DATE_ID_RE.test(raw.date) ? raw.date : id,
    totalViews: typeof raw.totalViews === 'number' ? raw.totalViews : 0,
    pageViews: (raw.pageViews as Record<string, number>) || {},
    playerViews: (raw.playerViews as Record<string, number>) || {},
    searches: (raw.searches as Record<string, number>) || {},
    zeroSearches: (raw.zeroSearches as Record<string, number>) || {},
    comparisons: typeof raw.comparisons === 'number' ? raw.comparisons : 0,
    quizStarts: typeof raw.quizStarts === 'number' ? raw.quizStarts : 0,
    quizCompletes: typeof raw.quizCompletes === 'number' ? raw.quizCompletes : 0,
    quizScoreSum: typeof raw.quizScoreSum === 'number' ? raw.quizScoreSum : 0,
    mapClicks: typeof raw.mapClicks === 'number' ? raw.mapClicks : 0,
    districtClicks: (raw.districtClicks as Record<string, number>) || {},
    dreamXiShares: typeof raw.dreamXiShares === 'number' ? raw.dreamXiShares : 0,
    statCardDownloads: typeof raw.statCardDownloads === 'number' ? raw.statCardDownloads : 0,
  };
}

/**
 * Bounded query for analyticsDaily logs strictly older than `retentionDays`.
 */
export async function previewExpiredAnalyticsLogs(
  retentionDays: RetentionWindowDays
): Promise<ExpiredLogsPreview> {
  const cutoffDateId = getCutoffDateId(retentionDays);
  const path = 'analyticsDaily';

  try {
    const q = query(
      collection(db, path),
      where('date', '<', cutoffDateId),
      orderBy('date', 'asc'),
      limit(MAX_BATCH_DELETE)
    );
    const snapshot = await getDocs(q);
    const logs: ExpiredAnalyticsLog[] = [];

    for (const snapDoc of snapshot.docs) {
      if (!VALID_DATE_ID_RE.test(snapDoc.id)) continue;
      const cleanData = sanitizeRecordForArchive(snapDoc.id, snapDoc.data() as Record<string, unknown>);
      logs.push({
        id: snapDoc.id,
        date: cleanData.date,
        totalViews: cleanData.totalViews,
        data: cleanData,
      });
    }

    recordFirestoreOp({
      component: 'TelemetryRetention',
      category: 'Analytics',
      op: 'read',
      count: Math.max(1, snapshot.size),
      detail: `Retention scan (< ${cutoffDateId}): ${logs.length} expired`,
    });

    return {
      cutoffDateId,
      retentionDays,
      logs,
      hitLimit: snapshot.size === MAX_BATCH_DELETE,
      checkedAt: Date.now(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export interface RunRetentionOptions {
  policy: TelemetryRetentionPolicy;
  trigger: 'manual' | 'auto';
  /** Reuse a freshly loaded preview to avoid duplicate Firestore reads */
  prefetchedPreview?: ExpiredLogsPreview | null;
}

/**
 * Archives (when configured) and deletes expired `analyticsDaily` documents
 * older than `policy.retentionDays`. Safe against concurrent invocations.
 */
export async function runTelemetryRetention(
  options: RunRetentionOptions
): Promise<RetentionRunResult> {
  if (activeRunPromise) {
    return activeRunPromise;
  }

  const execute = async (): Promise<RetentionRunResult> => {
    const { policy, trigger, prefetchedPreview } = options;
    const expectedCutoff = getCutoffDateId(policy.retentionDays);

    const preview =
      prefetchedPreview &&
      prefetchedPreview.retentionDays === policy.retentionDays &&
      prefetchedPreview.cutoffDateId === expectedCutoff &&
      Date.now() - prefetchedPreview.checkedAt < 5 * 60_000
        ? prefetchedPreview
        : await previewExpiredAnalyticsLogs(policy.retentionDays);

    const expired = preview.logs;
    const todayPacific = getPacificDateId();
    const now = Date.now();

    if (expired.length === 0) {
      const updatedPolicy = saveTelemetryRetentionPolicy({
        ...policy,
        lastRunDateId: todayPacific,
        lastRunAt: now,
        lastRunTrigger: trigger,
        lastArchivedCount: 0,
        lastDeletedCount: 0,
      });
      return {
        cutoffDateId: preview.cutoffDateId,
        scannedCount: 0,
        archivedCount: 0,
        deletedCount: 0,
        hitLimit: false,
        downloadedBackup: false,
        storedLocalArchive: false,
        policy: updatedPolicy,
      };
    }

    let archivedCount = 0;
    let downloadedBackup = false;
    let storedLocalArchive = false;

    if (policy.mode === 'archive_and_delete') {
      const records = expired.map((l) => l.data);
      storedLocalArchive = mergeAndPersistArchive(
        records,
        preview.cutoffDateId,
        policy.retentionDays
      );

      if (trigger === 'manual') {
        downloadedBackup = triggerJsonDownload(
          {
            exportedAt: new Date().toISOString(),
            source: 'analyticsDaily-retention-archive',
            retentionDays: policy.retentionDays,
            cutoffDateId: preview.cutoffDateId,
            recordCount: records.length,
            records,
          },
          `cricketerbd-analytics-archive-before-${preview.cutoffDateId}.json`
        );
      }

      // Never delete logs in archive mode if neither local archive nor file download succeeded
      if (!storedLocalArchive && !downloadedBackup) {
        throw new Error(
          'Unable to archive expired logs locally (storage limit reached). Download/clear the existing local archive before running cleanup.'
        );
      }
      archivedCount = records.length;
    }

    const batch = writeBatch(db);
    for (const log of expired) {
      batch.delete(doc(db, 'analyticsDaily', log.id));
    }

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'analyticsDaily');
    }

    const deletedCount = expired.length;
    recordFirestoreOp({
      component: 'TelemetryRetention',
      category: 'Analytics',
      op: 'delete',
      count: deletedCount,
      detail: `${policy.mode === 'archive_and_delete' ? 'Archived & deleted' : 'Deleted'} < ${preview.cutoffDateId}`,
    });

    invalidateCache(ANALYTICS_CACHE_KEY);

    const updatedPolicy = saveTelemetryRetentionPolicy({
      ...policy,
      lastRunDateId: todayPacific,
      lastRunAt: now,
      lastRunTrigger: trigger,
      lastArchivedCount: archivedCount,
      lastDeletedCount: deletedCount,
    });

    void logAdminAction({
      action: 'delete',
      resourceType: 'system',
      resourceId: 'analyticsDaily',
      resourceLabel: 'Telemetry Retention Policy',
      summary: `${trigger === 'auto' ? 'Auto-pruned' : 'Pruned'} ${deletedCount} analyticsDaily log${deletedCount === 1 ? '' : 's'} older than ${policy.retentionDays} days (< ${preview.cutoffDateId}).`,
      details:
        policy.mode === 'archive_and_delete'
          ? `Mode: Archive & Delete (archived ${archivedCount} record(s); local archive: ${storedLocalArchive ? 'saved' : 'skipped'}, file download: ${downloadedBackup ? 'triggered' : 'skipped'}).`
          : 'Mode: Permanent delete without archiving.',
    }).catch(() => {
      // Never fail retention cleanup if audit logging fails
    });

    return {
      cutoffDateId: preview.cutoffDateId,
      scannedCount: expired.length,
      archivedCount,
      deletedCount,
      hitLimit: preview.hitLimit,
      downloadedBackup,
      storedLocalArchive,
      policy: updatedPolicy,
    };
  };

  activeRunPromise = execute().finally(() => {
    activeRunPromise = null;
  });

  return activeRunPromise;
}
