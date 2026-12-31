/**
 * Zero-cost, client-side Firestore operation monitor.
 * Tracks live reads, writes, deletes, cache hits, dedupe hits, and skipped
 * pre-reads per component/service inside memory + sessionStorage (never writes
 * to Firestore).
 */

export type FirestoreOpType =
  | 'read'
  | 'write'
  | 'delete'
  | 'cache_hit'
  | 'dedupe_hit'
  | 'saved_read';

export type FirestoreComponentCategory =
  | 'Catalog'
  | 'Analytics'
  | 'Polls'
  | 'Leaderboards'
  | 'Admin'
  | 'System';

export interface FirestoreComponentMetrics {
  component: string;
  category: FirestoreComponentCategory;
  reads: number;
  writes: number;
  deletes: number;
  cacheHits: number;
  dedupeHits: number;
  savedReads: number;
  lastOp: FirestoreOpType;
  lastOpAt: number;
  lastDetail: string;
}

export interface FirestoreActivityEvent {
  id: number;
  timestamp: number;
  component: string;
  category: FirestoreComponentCategory;
  op: FirestoreOpType;
  count: number;
  detail: string;
}

export interface DailyUsageEntry {
  dateId: string;
  reads: number;
  writes: number;
  deletes: number;
}

export interface FirestoreMetricsSnapshot {
  startedAt: number;
  dailyDateId: string;
  dailyReads: number;
  dailyWrites: number;
  dailyHistory: DailyUsageEntry[];
  totalReads: number;
  totalWrites: number;
  totalDeletes: number;
  totalCacheHits: number;
  totalDedupeHits: number;
  totalSavedReads: number;
  components: FirestoreComponentMetrics[];
  recentEvents: FirestoreActivityEvent[];
}

interface DailyStoredState {
  dateId: string;
  reads: number;
  writes: number;
  deletes: number;
}

interface StoredState {
  startedAt: number;
  nextEventId: number;
  components: Record<string, FirestoreComponentMetrics>;
  recentEvents: FirestoreActivityEvent[];
}

const STORAGE_KEY = 'cbd_fs_metrics_v1';
const DAILY_STORAGE_KEY = 'cbd_fs_daily_quota_v1';
const DAILY_HISTORY_STORAGE_KEY = 'cbd_fs_daily_history_v1';
const MAX_RECENT_EVENTS = 250;
const MAX_DAILY_HISTORY_DAYS = 30;

function getPacificDateId(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Los_Angeles',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function sanitizeCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
}

function loadDailyState(): DailyStoredState {
  const today = getPacificDateId();
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return { dateId: today, reads: 0, writes: 0, deletes: 0 };
  }
  try {
    const raw = localStorage.getItem(DAILY_STORAGE_KEY);
    if (!raw) return { dateId: today, reads: 0, writes: 0, deletes: 0 };
    const parsed = JSON.parse(raw) as Partial<DailyStoredState>;
    if (!parsed || parsed.dateId !== today) {
      return { dateId: today, reads: 0, writes: 0, deletes: 0 };
    }
    return {
      dateId: today,
      reads: sanitizeCount(parsed.reads),
      writes: sanitizeCount(parsed.writes),
      deletes: sanitizeCount(parsed.deletes),
    };
  } catch {
    return { dateId: today, reads: 0, writes: 0, deletes: 0 };
  }
}

function loadDailyHistory(): DailyUsageEntry[] {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return [];
  }
  try {
    const raw = localStorage.getItem(DAILY_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Partial<DailyUsageEntry> =>
          Boolean(item) && typeof item === 'object' && typeof (item as DailyUsageEntry).dateId === 'string'
      )
      .map((item) => ({
        dateId: String(item.dateId),
        reads: sanitizeCount(item.reads),
        writes: sanitizeCount(item.writes),
        deletes: sanitizeCount(item.deletes),
      }))
      .sort((a, b) => a.dateId.localeCompare(b.dateId))
      .slice(-MAX_DAILY_HISTORY_DAYS);
  } catch {
    return [];
  }
}

function upsertHistoryEntry(history: DailyUsageEntry[], entry: DailyStoredState): DailyUsageEntry[] {
  const byDate = new Map<string, DailyUsageEntry>();
  for (const h of history) {
    byDate.set(h.dateId, h);
  }
  byDate.set(entry.dateId, {
    dateId: entry.dateId,
    reads: entry.reads,
    writes: entry.writes,
    deletes: entry.deletes,
  });
  return Array.from(byDate.values())
    .sort((a, b) => a.dateId.localeCompare(b.dateId))
    .slice(-MAX_DAILY_HISTORY_DAYS);
}

let dailyState: DailyStoredState = loadDailyState();
let dailyHistory: DailyUsageEntry[] = upsertHistoryEntry(loadDailyHistory(), dailyState);

function ensureCurrentDailyBucket(): void {
  const today = getPacificDateId();
  if (dailyState.dateId !== today) {
    dailyHistory = upsertHistoryEntry(dailyHistory, dailyState);
    dailyState = { dateId: today, reads: 0, writes: 0, deletes: 0 };
    dailyHistory = upsertHistoryEntry(dailyHistory, dailyState);
  }
}

const listeners = new Set<() => void>();
let persistTimer: ReturnType<typeof setTimeout> | null = null;
let cachedSnapshot: FirestoreMetricsSnapshot | null = null;

function createEmptyState(): StoredState {
  return {
    startedAt: Date.now(),
    nextEventId: 1,
    components: {},
    recentEvents: [],
  };
}

function loadInitialState(): StoredState {
  if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') {
    return createEmptyState();
  }
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.components) {
      return createEmptyState();
    }
    return {
      startedAt: typeof parsed.startedAt === 'number' ? parsed.startedAt : Date.now(),
      nextEventId: typeof parsed.nextEventId === 'number' ? parsed.nextEventId : 1,
      components: parsed.components,
      recentEvents: Array.isArray(parsed.recentEvents)
        ? parsed.recentEvents.slice(0, MAX_RECENT_EVENTS)
        : [],
    };
  } catch {
    return createEmptyState();
  }
}

let state: StoredState = loadInitialState();

function schedulePersist(): void {
  if (typeof window === 'undefined') return;
  if (persistTimer !== null) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(dailyState));
        dailyHistory = upsertHistoryEntry(dailyHistory, dailyState);
        localStorage.setItem(DAILY_HISTORY_STORAGE_KEY, JSON.stringify(dailyHistory));
      }
    } catch {
      // Ignore storage quota errors
    }
  }, 400);
}

function buildSnapshot(): FirestoreMetricsSnapshot {
  let totalReads = 0;
  let totalWrites = 0;
  let totalDeletes = 0;
  let totalCacheHits = 0;
  let totalDedupeHits = 0;
  let totalSavedReads = 0;

  const components = Object.values(state.components);
  for (const c of components) {
    totalReads += c.reads;
    totalWrites += c.writes;
    totalDeletes += c.deletes;
    totalCacheHits += c.cacheHits;
    totalDedupeHits += c.dedupeHits;
    totalSavedReads += c.savedReads;
  }

  ensureCurrentDailyBucket();

  return {
    startedAt: state.startedAt,
    dailyDateId: dailyState.dateId,
    dailyReads: dailyState.reads,
    dailyWrites: dailyState.writes,
    dailyHistory: upsertHistoryEntry(dailyHistory, dailyState),
    totalReads,
    totalWrites,
    totalDeletes,
    totalCacheHits,
    totalDedupeHits,
    totalSavedReads,
    components: components.slice().sort(
      (a, b) =>
        b.reads + b.writes + b.deletes - (a.reads + a.writes + a.deletes) ||
        b.lastOpAt - a.lastOpAt
    ),
    recentEvents: state.recentEvents.slice(),
  };
}

function notifyListeners(): void {
  cachedSnapshot = buildSnapshot();
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Never break Firestore callers if a UI subscriber errors
    }
  });
}

export interface RecordOpOptions {
  component: string;
  category: FirestoreComponentCategory;
  op: FirestoreOpType;
  count?: number;
  detail?: string;
  estimatedSavedReads?: number;
}

export function recordFirestoreOp(options: RecordOpOptions): void {
  const {
    component,
    category,
    op,
    count = 1,
    detail = '',
    estimatedSavedReads = 0,
  } = options;
  const safeCount = Math.max(0, Math.round(count));
  const now = Date.now();

  const existing = state.components[component];
  const entry: FirestoreComponentMetrics = existing
    ? { ...existing }
    : {
        component,
        category,
        reads: 0,
        writes: 0,
        deletes: 0,
        cacheHits: 0,
        dedupeHits: 0,
        savedReads: 0,
        lastOp: op,
        lastOpAt: now,
        lastDetail: detail,
      };

  entry.category = category;
  entry.lastOp = op;
  entry.lastOpAt = now;
  if (detail) entry.lastDetail = detail;

  ensureCurrentDailyBucket();

  if (op === 'read') {
    entry.reads += safeCount;
    dailyState.reads += safeCount;
  } else if (op === 'write') {
    entry.writes += safeCount;
    dailyState.writes += safeCount;
  } else if (op === 'delete') {
    entry.deletes += safeCount;
    dailyState.writes += safeCount;
    dailyState.deletes += safeCount;
  } else if (op === 'cache_hit') {
    entry.cacheHits += 1;
    entry.savedReads += Math.max(1, estimatedSavedReads || safeCount);
  } else if (op === 'dedupe_hit') {
    entry.dedupeHits += 1;
    entry.savedReads += Math.max(1, estimatedSavedReads || safeCount);
  } else if (op === 'saved_read') {
    entry.savedReads += Math.max(1, safeCount);
  }

  state.components[component] = entry;

  const event: FirestoreActivityEvent = {
    id: state.nextEventId++,
    timestamp: now,
    component,
    category,
    op,
    count: op === 'cache_hit' || op === 'dedupe_hit' ? Math.max(1, estimatedSavedReads || safeCount) : safeCount,
    detail,
  };
  state.recentEvents = [event, ...state.recentEvents].slice(0, MAX_RECENT_EVENTS);

  schedulePersist();
  notifyListeners();
}

export function getFirestoreMetricsSnapshot(): FirestoreMetricsSnapshot {
  if (!cachedSnapshot) {
    cachedSnapshot = buildSnapshot();
  }
  return cachedSnapshot;
}

export function subscribeFirestoreMetrics(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function resetFirestoreMetrics(): void {
  state = createEmptyState();
  dailyState = { dateId: getPacificDateId(), reads: 0, writes: 0, deletes: 0 };
  dailyHistory = [{ dateId: dailyState.dateId, reads: 0, writes: 0, deletes: 0 }];
  if (persistTimer !== null) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(STORAGE_KEY);
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(DAILY_STORAGE_KEY);
      localStorage.removeItem(DAILY_HISTORY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  notifyListeners();
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  // Neutralize spreadsheet formula prefixes to prevent CSV injection
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildFirestoreMetricsJson(
  snapshot: FirestoreMetricsSnapshot = getFirestoreMetricsSnapshot()
): string {
  const payload = {
    exportedAt: new Date().toISOString(),
    scope: 'browser-daily-and-session-telemetry',
    dailyDatePacific: snapshot.dailyDateId,
    dailyQuota: {
      reads: snapshot.dailyReads,
      readLimit: 50_000,
      writesAndDeletes: snapshot.dailyWrites,
      writeLimit: 40_000,
    },
    sessionTotals: {
      startedAt: new Date(snapshot.startedAt).toISOString(),
      reads: snapshot.totalReads,
      writes: snapshot.totalWrites,
      deletes: snapshot.totalDeletes,
      cacheHits: snapshot.totalCacheHits,
      dedupeHits: snapshot.totalDedupeHits,
      estimatedSavedReads: snapshot.totalSavedReads,
    },
    components: snapshot.components.map((c) => ({
      component: c.component,
      category: c.category,
      reads: c.reads,
      writes: c.writes,
      deletes: c.deletes,
      cacheHits: c.cacheHits,
      dedupeHits: c.dedupeHits,
      estimatedSavedReads: c.savedReads,
      lastOp: c.lastOp,
      lastOpAt: new Date(c.lastOpAt).toISOString(),
      lastDetail: c.lastDetail,
    })),
    recentEvents: snapshot.recentEvents.map((ev) => ({
      id: ev.id,
      timestamp: new Date(ev.timestamp).toISOString(),
      component: ev.component,
      category: ev.category,
      op: ev.op,
      count: ev.count,
      detail: ev.detail,
    })),
  };
  return JSON.stringify(payload, null, 2);
}

export function buildFirestoreMetricsCsv(
  snapshot: FirestoreMetricsSnapshot = getFirestoreMetricsSnapshot()
): string {
  const lines: string[] = [];
  const header = [
    'record_type',
    'date_or_timestamp',
    'component',
    'category',
    'operation',
    'reads',
    'writes',
    'deletes',
    'cache_hits',
    'dedupe_hits',
    'estimated_saved_reads',
    'detail',
  ];
  lines.push(header.map(escapeCsvCell).join(','));

  lines.push(
    [
      'DAILY_TOTAL',
      snapshot.dailyDateId,
      'ALL_COMPONENTS',
      'Quota',
      'daily_summary',
      snapshot.dailyReads,
      snapshot.dailyWrites,
      0,
      snapshot.totalCacheHits,
      snapshot.totalDedupeHits,
      snapshot.totalSavedReads,
      'Pacific date rollover (50k read / 40k write free daily cap)',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  for (const c of snapshot.components) {
    lines.push(
      [
        'COMPONENT',
        new Date(c.lastOpAt).toISOString(),
        c.component,
        c.category,
        c.lastOp,
        c.reads,
        c.writes,
        c.deletes,
        c.cacheHits,
        c.dedupeHits,
        c.savedReads,
        c.lastDetail,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  for (const ev of snapshot.recentEvents) {
    const isRead = ev.op === 'read';
    const isWrite = ev.op === 'write';
    const isDelete = ev.op === 'delete';
    const isCache = ev.op === 'cache_hit';
    const isDedupe = ev.op === 'dedupe_hit';
    const isSaved = isCache || isDedupe || ev.op === 'saved_read';
    lines.push(
      [
        'EVENT',
        new Date(ev.timestamp).toISOString(),
        ev.component,
        ev.category,
        ev.op,
        isRead ? ev.count : 0,
        isWrite ? ev.count : 0,
        isDelete ? ev.count : 0,
        isCache ? 1 : 0,
        isDedupe ? 1 : 0,
        isSaved ? ev.count : 0,
        ev.detail,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  return lines.join('\r\n');
}

export function downloadFirestoreMetricsCsv(): void {
  const snapshot = getFirestoreMetricsSnapshot();
  const csv = buildFirestoreMetricsCsv(snapshot);
  triggerFileDownload(
    csv,
    `cricketerbd-firestore-telemetry-${snapshot.dailyDateId}.csv`,
    'text/csv;charset=utf-8;'
  );
}

export function downloadFirestoreMetricsJson(): void {
  const snapshot = getFirestoreMetricsSnapshot();
  const json = buildFirestoreMetricsJson(snapshot);
  triggerFileDownload(
    json,
    `cricketerbd-firestore-telemetry-${snapshot.dailyDateId}.json`,
    'application/json;charset=utf-8;'
  );
}
