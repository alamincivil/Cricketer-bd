import {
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
import { TigressPollGroup } from '../data/tigresses';
import {
  fetchWithCache,
  getCachedValue,
  isFirestoreNotFoundError,
  setCachedValue,
} from './firestoreCache';
import { recordFirestoreOp } from './firestoreMetrics';

const TIGRESS_VOTE_ID_RE = /^[a-z0-9][a-z0-9-]{2,80}$/;
const POLL_CACHE_KEY = 'poll_tigress_votes';
const POLL_CACHE_TTL_MS = 3 * 60_000;

const LOCAL_STORAGE_KEYS: Record<TigressPollGroup, string> = {
  greatest: 'cricketer_bd_tigress_vote_greatest_v1',
  rising: 'cricketer_bd_tigress_vote_rising_v1',
};

export function getSavedLocalTigressVote(pollGroup: TigressPollGroup): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(LOCAL_STORAGE_KEYS[pollGroup]);
    return val && TIGRESS_VOTE_ID_RE.test(val) ? val : null;
  } catch {
    return null;
  }
}

export function saveLocalTigressVote(pollGroup: TigressPollGroup, nomineeId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEYS[pollGroup], nomineeId);
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Fetches all Tigresses Hub community vote tallies with a 3-minute TTL cache.
 */
export async function fetchAllTigressVotes(force = false): Promise<Record<string, number>> {
  return fetchWithCache(
    POLL_CACHE_KEY,
    async () => {
      try {
        const q = query(collection(db, 'tigressVotes'), limit(40));
        const snap = await getDocs(q);
        const out: Record<string, number> = {};
        snap.forEach((docSnap) => {
          const data = docSnap.data() as Record<string, unknown>;
          if (
            TIGRESS_VOTE_ID_RE.test(docSnap.id) &&
            typeof data.votes === 'number' &&
            Number.isFinite(data.votes) &&
            data.votes >= 0
          ) {
            out[docSnap.id] = Math.round(data.votes);
          }
        });
        recordFirestoreOp({
          component: 'Polls / Tigresses',
          category: 'Polls',
          op: 'read',
          count: Math.max(1, Object.keys(out).length),
          detail: 'tigressVotes',
        });
        return out;
      } catch {
        return {};
      }
    },
    {
      ttlMs: POLL_CACHE_TTL_MS,
      force,
      metricComponent: 'Polls / Tigresses',
      metricCategory: 'Polls',
      estimatedDocs: 10,
    }
  );
}

/**
 * Atomically casts a +1 community vote without a preceding getDoc() read when updating an existing tally.
 */
export async function castTigressVote(nomineeId: string): Promise<number | null> {
  if (!TIGRESS_VOTE_ID_RE.test(nomineeId)) return null;
  const ref = doc(db, 'tigressVotes', nomineeId);
  const cached = getCachedValue<Record<string, number>>(POLL_CACHE_KEY);
  const knownPrev = cached?.[nomineeId] ?? 0;

  try {
    try {
      await updateDoc(ref, {
        votes: increment(1),
        updatedAt: serverTimestamp(),
      });
      recordFirestoreOp({
        component: 'Polls / Tigresses',
        category: 'Polls',
        op: 'write',
        count: 1,
        detail: `Vote ${nomineeId}`,
      });
      recordFirestoreOp({
        component: 'Polls / Tigresses',
        category: 'Polls',
        op: 'saved_read',
        count: 1,
        detail: 'Skipped pre-read getDoc()',
      });
      const next = knownPrev + 1;
      setCachedValue(POLL_CACHE_KEY, { ...(cached || {}), [nomineeId]: next }, POLL_CACHE_TTL_MS);
      return next;
    } catch (err) {
      if (!isFirestoreNotFoundError(err)) throw err;
      await setDoc(ref, {
        nomineeId,
        votes: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      recordFirestoreOp({
        component: 'Polls / Tigresses',
        category: 'Polls',
        op: 'write',
        count: 1,
        detail: `Create vote ${nomineeId}`,
      });
      setCachedValue(POLL_CACHE_KEY, { ...(cached || {}), [nomineeId]: 1 }, POLL_CACHE_TTL_MS);
      return 1;
    }
  } catch {
    return null;
  }
}
