import {
  FieldValue,
  doc,
  getDoc,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase';

export interface DailyCommunityStats {
  dateKey: string;
  totalPlays: number;
  totalSolves: number;
  totalAttemptsOnSolves: number;
  g1: number;
  g2: number;
  g3: number;
  g4: number;
  g5: number;
  g6: number;
  fails: number;
  solveRatePct: number;
  avgGuesses: number | null;
}

const DATE_KEY_RE = /^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/;

function buildEmptyStats(dateKey: string): DailyCommunityStats {
  return {
    dateKey,
    totalPlays: 0,
    totalSolves: 0,
    totalAttemptsOnSolves: 0,
    g1: 0,
    g2: 0,
    g3: 0,
    g4: 0,
    g5: 0,
    g6: 0,
    fails: 0,
    solveRatePct: 0,
    avgGuesses: null,
  };
}

function hydrateStats(dateKey: string, raw: Record<string, unknown>): DailyCommunityStats {
  const toInt = (val: unknown) =>
    typeof val === 'number' && Number.isFinite(val) && val >= 0 ? Math.round(val) : 0;

  const totalPlays = toInt(raw.totalPlays);
  const totalSolves = toInt(raw.totalSolves);
  const totalAttemptsOnSolves = toInt(raw.totalAttemptsOnSolves);
  const g1 = toInt(raw.g1);
  const g2 = toInt(raw.g2);
  const g3 = toInt(raw.g3);
  const g4 = toInt(raw.g4);
  const g5 = toInt(raw.g5);
  const g6 = toInt(raw.g6);
  const fails = toInt(raw.fails);

  const solveRatePct = totalPlays > 0 ? Math.round((totalSolves / totalPlays) * 100) : 0;
  const avgGuesses =
    totalSolves > 0 ? Math.round((totalAttemptsOnSolves / totalSolves) * 10) / 10 : null;

  return {
    dateKey,
    totalPlays,
    totalSolves,
    totalAttemptsOnSolves,
    g1,
    g2,
    g3,
    g4,
    g5,
    g6,
    fails,
    solveRatePct,
    avgGuesses,
  };
}

export async function fetchDailyCommunityStats(dateKey: string): Promise<DailyCommunityStats> {
  if (!DATE_KEY_RE.test(dateKey)) {
    return buildEmptyStats(dateKey);
  }
  try {
    const snap = await getDoc(doc(db, 'dailyChallengeStats', dateKey));
    if (!snap.exists()) {
      return buildEmptyStats(dateKey);
    }
    return hydrateStats(dateKey, snap.data() as Record<string, unknown>);
  } catch {
    return buildEmptyStats(dateKey);
  }
}

export async function recordDailyCommunityCompletion(params: {
  dateKey: string;
  won: boolean;
  attempts: number;
}): Promise<DailyCommunityStats | null> {
  const { dateKey, won, attempts } = params;
  if (!DATE_KEY_RE.test(dateKey)) return null;

  const clampedAttempts = won ? Math.max(1, Math.min(6, Math.round(attempts))) : 0;
  const bucketKey = won ? (`g${clampedAttempts}` as 'g1' | 'g2' | 'g3' | 'g4' | 'g5' | 'g6') : 'fails';
  const ref = doc(db, 'dailyChallengeStats', dateKey);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      const payload = {
        dateKey,
        totalPlays: 1,
        totalSolves: won ? 1 : 0,
        totalAttemptsOnSolves: won ? clampedAttempts : 0,
        g1: bucketKey === 'g1' ? 1 : 0,
        g2: bucketKey === 'g2' ? 1 : 0,
        g3: bucketKey === 'g3' ? 1 : 0,
        g4: bucketKey === 'g4' ? 1 : 0,
        g5: bucketKey === 'g5' ? 1 : 0,
        g6: bucketKey === 'g6' ? 1 : 0,
        fails: bucketKey === 'fails' ? 1 : 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
      return hydrateStats(dateKey, payload);
    }

    const updatePayload: Record<string, FieldValue> = {
      totalPlays: increment(1),
      [bucketKey]: increment(1),
      updatedAt: serverTimestamp(),
    };
    if (won) {
      updatePayload.totalSolves = increment(1);
      updatePayload.totalAttemptsOnSolves = increment(clampedAttempts);
    }
    await updateDoc(ref, updatePayload);

    const prev = existing.data() as Record<string, unknown>;
    const merged: Record<string, unknown> = {
      ...prev,
      totalPlays: (Number(prev.totalPlays) || 0) + 1,
      totalSolves: (Number(prev.totalSolves) || 0) + (won ? 1 : 0),
      totalAttemptsOnSolves: (Number(prev.totalAttemptsOnSolves) || 0) + (won ? clampedAttempts : 0),
      [bucketKey]: (Number(prev[bucketKey]) || 0) + 1,
    };
    return hydrateStats(dateKey, merged);
  } catch {
    // Graceful fallback — local streak still works seamlessly offline
    return null;
  }
}
