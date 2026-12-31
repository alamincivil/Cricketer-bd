import {
  FieldValue,
  collection,
  doc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  fetchWithCache,
  getCachedValue,
  isFirestoreNotFoundError,
  setCachedValue,
} from './firestoreCache';
import { recordFirestoreOp } from './firestoreMetrics';

export type DebateSideKey = 'sideA' | 'sideB';

export interface DebateVoteTally {
  debateId: string;
  sideAVotes: number;
  sideBVotes: number;
}

const LOCAL_STORAGE_KEY = 'cricketer_bd_debate_votes_v1';
const DEBATE_ID_RE = /^[a-z0-9][a-z0-9-]{2,80}$/;
const POLL_CACHE_KEY = 'poll_debate_votes';
const POLL_CACHE_TTL_MS = 3 * 60_000;

export function createEmptyDebateTally(debateId: string): DebateVoteTally {
  return {
    debateId,
    sideAVotes: 0,
    sideBVotes: 0,
  };
}

function hydrateTally(debateId: string, raw: Record<string, unknown>): DebateVoteTally {
  const toInt = (val: unknown) =>
    typeof val === 'number' && Number.isFinite(val) && val >= 0 ? Math.round(val) : 0;
  return {
    debateId,
    sideAVotes: toInt(raw.sideAVotes),
    sideBVotes: toInt(raw.sideBVotes),
  };
}

export function loadLocalDebateVotes(): Record<string, DebateSideKey> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, DebateSideKey>;
  } catch {
    return {};
  }
}

export function saveLocalDebateVote(
  debateId: string,
  side: DebateSideKey
): Record<string, DebateSideKey> {
  const current = loadLocalDebateVotes();
  const next: Record<string, DebateSideKey> = {
    ...current,
    [debateId]: side,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

/**
 * Fetches all Debate Arena tallies with a 3-minute TTL cache.
 */
export async function fetchAllDebateVotes(force = false): Promise<Record<string, DebateVoteTally>> {
  return fetchWithCache(
    POLL_CACHE_KEY,
    async () => {
      try {
        const q = query(collection(db, 'debateVotes'), limit(40));
        const snap = await getDocs(q);
        const out: Record<string, DebateVoteTally> = {};
        snap.forEach((docSnap) => {
          if (DEBATE_ID_RE.test(docSnap.id)) {
            out[docSnap.id] = hydrateTally(docSnap.id, docSnap.data() as Record<string, unknown>);
          }
        });
        recordFirestoreOp({
          component: 'Polls / Debates',
          category: 'Polls',
          op: 'read',
          count: Math.max(1, Object.keys(out).length),
          detail: 'debateVotes',
        });
        return out;
      } catch {
        return {};
      }
    },
    {
      ttlMs: POLL_CACHE_TTL_MS,
      force,
      metricComponent: 'Polls / Debates',
      metricCategory: 'Polls',
      estimatedDocs: 12,
    }
  );
}

/**
 * Atomically casts a +1 community vote for Side A or Side B without a preceding getDoc() read on existing debates.
 */
export async function castDebateVote(
  debateId: string,
  side: DebateSideKey
): Promise<DebateVoteTally | null> {
  if (!DEBATE_ID_RE.test(debateId)) return null;
  const fieldKey = side === 'sideA' ? 'sideAVotes' : 'sideBVotes';
  const ref = doc(db, 'debateVotes', debateId);
  const cached = getCachedValue<Record<string, DebateVoteTally>>(POLL_CACHE_KEY);
  const knownPrev = cached?.[debateId] ?? createEmptyDebateTally(debateId);

  try {
    try {
      const updatePayload: Record<string, FieldValue> = {
        [fieldKey]: increment(1),
        updatedAt: serverTimestamp(),
      };
      await updateDoc(ref, updatePayload);
      recordFirestoreOp({
        component: 'Polls / Debates',
        category: 'Polls',
        op: 'write',
        count: 1,
        detail: `Vote ${debateId} (${side})`,
      });
      recordFirestoreOp({
        component: 'Polls / Debates',
        category: 'Polls',
        op: 'saved_read',
        count: 1,
        detail: 'Skipped pre-read getDoc()',
      });
      const next: DebateVoteTally = {
        ...knownPrev,
        [fieldKey]: knownPrev[fieldKey] + 1,
      };
      setCachedValue(POLL_CACHE_KEY, { ...(cached || {}), [debateId]: next }, POLL_CACHE_TTL_MS);
      return next;
    } catch (err) {
      if (!isFirestoreNotFoundError(err)) throw err;
      const base = createEmptyDebateTally(debateId);
      await setDoc(ref, {
        ...base,
        [fieldKey]: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      recordFirestoreOp({
        component: 'Polls / Debates',
        category: 'Polls',
        op: 'write',
        count: 1,
        detail: `Create vote ${debateId} (${side})`,
      });
      const next: DebateVoteTally = { ...base, [fieldKey]: 1 };
      setCachedValue(POLL_CACHE_KEY, { ...(cached || {}), [debateId]: next }, POLL_CACHE_TTL_MS);
      return next;
    }
  } catch {
    return null;
  }
}
