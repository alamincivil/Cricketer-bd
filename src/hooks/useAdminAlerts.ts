import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import { auth, db, OperationType } from '../firebase';
import { CorrectionRecord } from '../services/firestoreData';
import { useData } from '../contexts/DataContext';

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

export function isDebateRelatedCorrection(item: CorrectionRecord): boolean {
  const path = (item.pagePath || '').toLowerCase();
  if (path.startsWith('/debates') || path.includes('debate')) return true;
  const msg = (item.message || '').toLowerCase();
  return msg.includes('debate') || msg.includes('বিতর্ক');
}

function toMs(val: unknown): number {
  if (!val) return 0;
  if (val instanceof Date) return val.getTime();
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

function logSnapshotError(err: unknown, path: string): string {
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

export function useAdminAlerts(enabled: boolean): AdminAlertsState {
  const { debates } = useData();
  const [correctionRows, setCorrectionRows] = useState<CorrectionRecord[]>([]);
  const [debateVoteRows, setDebateVoteRows] = useState<DebateVoteSnapshotRow[]>([]);
  const [correctionsReady, setCorrectionsReady] = useState(false);
  const [votesReady, setVotesReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let unmounted = false;
    setError(null);

    const correctionsQuery = query(
      collection(db, 'corrections'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );

    const debateVotesQuery = query(
      collection(db, 'debateVotes'),
      limit(60)
    );

    const unsubCorrections = onSnapshot(
      correctionsQuery,
      (snap) => {
        if (unmounted) return;
        const rows = snap.docs.map((d) => ({
          ...(d.data() as CorrectionRecord),
          id: d.id,
        }));
        setCorrectionRows(rows);
        setCorrectionsReady(true);
        setLastUpdatedAt(Date.now());
      },
      (err) => {
        if (unmounted) return;
        const msg = logSnapshotError(err, 'corrections');
        setError(msg);
        setCorrectionsReady(true);
      }
    );

    const unsubVotes = onSnapshot(
      debateVotesQuery,
      (snap) => {
        if (unmounted) return;
        const rows: DebateVoteSnapshotRow[] = snap.docs.map((d) => {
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
        });
        setDebateVoteRows(rows);
        setVotesReady(true);
        setLastUpdatedAt(Date.now());
      },
      (err) => {
        if (unmounted) return;
        const msg = logSnapshotError(err, 'debateVotes');
        setError((prev) => prev || msg);
        setVotesReady(true);
      }
    );

    return () => {
      unmounted = true;
      unsubCorrections();
      unsubVotes();
    };
  }, [enabled]);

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

    const ready = correctionsReady && votesReady;

    return {
      loading: enabled && !ready,
      connected: enabled && ready && !error,
      error,
      lastUpdatedAt,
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
  }, [correctionRows, debateVoteRows, debates, enabled, correctionsReady, votesReady, error, lastUpdatedAt]);
}
