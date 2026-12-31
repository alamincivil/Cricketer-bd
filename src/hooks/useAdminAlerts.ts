import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
} from 'firebase/firestore';
import { auth, db, OperationType } from '../firebase';
import { CorrectionRecord } from '../services/firestoreData';
import { useData } from '../contexts/DataContext';
import { fetchWithCache } from '../services/firestoreCache';
import { recordFirestoreOp } from '../services/firestoreMetrics';

export interface DebateVoteSnapshotRow {
  debateId: string;
  sideAVotes: number;
  sideBVotes: number;
  totalVotes: number;
  updatedAtMs: number;
}

export interface AdminAlertsState {
  loading: boolean;
  connected: boolean;
  error: string | null;
  lastUpdatedAt: number | null;
  refresh: () => Promise<void>;
  corrections: {
    total: number;
    pendingCount: number;
    reviewedCount: number;
    resolvedCount: number;
    pendingDebateCount: number;
    pendingItems: CorrectionRecord[];
  };
  debates: {
    totalCatalog: number;
    activeDebatesCount: number;
    awaitingVotesCount: number;
    totalVotes: number;
    topDebate: (DebateVoteSnapshotRow & { titleEn: string }) | null;
    lastVoteAtMs: number;
  };
}

export interface AdminOutletContext {
  adminAlerts: AdminAlertsState;
}

const ALERTS_CACHE_KEY = 'admin_alerts_snapshot_v1';
const ALERTS_CACHE_TTL_MS = 2 * 60_000;

interface CachedAdminAlertsPayload {
  correctionRows: CorrectionRecord[];
  debateVoteRows: DebateVoteSnapshotRow[];
  fetchedAt: number;
  error: string | null;
}

export function isDebateRelatedCorrection(item: CorrectionRecord): boolean {
  const path = (item.pagePath || '').toLowerCase();
  if (path.startsWith('/debates') || path.includes('debate')) return true;
  const msg = (item.message || '').toLowerCase();
  return msg.includes('debate') || msg.includes('বিতর্ক');
}

function toMs(val: unknown): number {
  if (!val) return 0;
  if (val instanceof Date) return val.getTime();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis: () => number }).toMillis === 'function'
  ) {
    try {
      return (val as { toMillis: () => number }).toMillis();
    } catch {
      return 0;
    }
  }
  return 0;
}

function toCount(val: unknown): number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0
    ? Math.round(val)
    : 0;
}

function logFetchError(err: unknown, path: string): string {
  const message = err instanceof Error ? err.message : String(err);
  console.error(
    'Firestore Error: ',
    JSON.stringify({
      error: message,
      operationType: OperationType.LIST,
      path,
      authInfo: {
        userId: auth.currentUser?.uid,
        email: auth.currentUser?.email,
        emailVerified: auth.currentUser?.emailVerified,
      },
    })
  );
  return message;
}

async function fetchAlertsPayload(force: boolean): Promise<CachedAdminAlertsPayload> {
  return fetchWithCache(
    ALERTS_CACHE_KEY,
    async () => {
      const correctionsQuery = query(
        collection(db, 'corrections'),
        orderBy('createdAt', 'desc'),
        limit(40)
      );
      const debateVotesQuery = query(
        collection(db, 'debateVotes'),
        limit(30)
      );

      let firstError: string | null = null;

      const [correctionRows, debateVoteRows] = await Promise.all([
        getDocs(correctionsQuery)
          .then((snap) =>
            snap.docs.map((d) => {
              const data = d.data() as Record<string, unknown>;
              return {
                ...(data as unknown as CorrectionRecord),
                id: d.id,
                createdAt: toMs(data.createdAt),
              } as unknown as CorrectionRecord;
            })
          )
          .catch((err) => {
            firstError = firstError || logFetchError(err, 'corrections');
            return [] as CorrectionRecord[];
          }),
        getDocs(debateVotesQuery)
          .then((snap) =>
            snap.docs.map((d) => {
              const data = d.data() as Record<string, unknown>;
              const sideAVotes = toCount(data.sideAVotes);
              const sideBVotes = toCount(data.sideBVotes);
              return {
                debateId: d.id,
                sideAVotes,
                sideBVotes,
                totalVotes: sideAVotes + sideBVotes,
                updatedAtMs: toMs(data.updatedAt),
              };
            })
          )
          .catch((err) => {
            firstError = firstError || logFetchError(err, 'debateVotes');
            return [] as DebateVoteSnapshotRow[];
          }),
      ]);

      recordFirestoreOp({
        component: 'Admin / AlertsPulse',
        category: 'Admin',
        op: 'read',
        count: correctionRows.length + debateVoteRows.length,
        detail: `corrections(${correctionRows.length}) + debateVotes(${debateVoteRows.length})`,
      });

      return {
        correctionRows,
        debateVoteRows,
        fetchedAt: Date.now(),
        error: firstError,
      };
    },
    {
      ttlMs: ALERTS_CACHE_TTL_MS,
      force,
      shouldCache: (val) => !(val as CachedAdminAlertsPayload).error,
      metricComponent: 'Admin / AlertsPulse',
      metricCategory: 'Admin',
      estimatedDocs: 20,
    }
  );
}

/**
 * Loads admin correction & debate vote pulse via bounded, cached one-time reads
 * instead of persistent onSnapshot listeners to minimize daily Firestore read units.
 */
export function useAdminAlerts(enabled: boolean): AdminAlertsState {
  const { debates } = useData();
  const [correctionRows, setCorrectionRows] = useState<CorrectionRecord[]>([]);
  const [debateVoteRows, setDebateVoteRows] = useState<DebateVoteSnapshotRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);

  const load = useCallback(
    async (force: boolean) => {
      if (!enabled) return;
      setLoading(true);
      setError(null);
      const payload = await fetchAlertsPayload(force);
      setCorrectionRows(payload.correctionRows);
      setDebateVoteRows(payload.debateVoteRows);
      setError(payload.error);
      setLastUpdatedAt(payload.fetchedAt);
      setReady(true);
      setLoading(false);
    },
    [enabled]
  );

  useEffect(() => {
    if (!enabled) return;
    void load(false);
  }, [enabled, load]);

  const refresh = useCallback(async () => {
    await load(true);
  }, [load]);

  return useMemo<AdminAlertsState>(() => {
    const pendingItems: CorrectionRecord[] = [];
    let reviewedCount = 0;
    let resolvedCount = 0;
    let pendingDebateCount = 0;

    for (const row of correctionRows) {
      if (row.status === 'pending') {
        pendingItems.push(row);
        if (isDebateRelatedCorrection(row)) {
          pendingDebateCount += 1;
        }
      } else if (row.status === 'reviewed') {
        reviewedCount += 1;
      } else if (row.status === 'resolved') {
        resolvedCount += 1;
      }
    }

    const debateTitleMap = new Map(debates.map((d) => [d.id, d.titleEn]));
    const activeIds = new Set<string>();
    let totalVotes = 0;
    let lastVoteAtMs = 0;
    let topRow: DebateVoteSnapshotRow | null = null;

    for (const row of debateVoteRows) {
      totalVotes += row.totalVotes;
      if (row.totalVotes > 0) {
        activeIds.add(row.debateId);
        if (!topRow || row.totalVotes > topRow.totalVotes) {
          topRow = row;
        }
      }
      if (row.updatedAtMs > lastVoteAtMs) {
        lastVoteAtMs = row.updatedAtMs;
      }
    }

    const totalCatalog = debates.length;
    const awaitingVotesCount = Math.max(
      0,
      debates.filter((d) => !activeIds.has(d.id)).length
    );

    return {
      loading: enabled && (loading || !ready),
      connected: enabled && ready && !error,
      error,
      lastUpdatedAt,
      refresh,
      corrections: {
        total: correctionRows.length,
        pendingCount: pendingItems.length,
        reviewedCount,
        resolvedCount,
        pendingDebateCount,
        pendingItems: pendingItems.slice(0, 4),
      },
      debates: {
        totalCatalog,
        activeDebatesCount: activeIds.size,
        awaitingVotesCount,
        totalVotes,
        topDebate: topRow
          ? {
              ...topRow,
              titleEn: debateTitleMap.get(topRow.debateId) || topRow.debateId,
            }
          : null,
        lastVoteAtMs,
      },
    };
  }, [correctionRows, debateVoteRows, debates, enabled, loading, ready, error, lastUpdatedAt, refresh]);
}
