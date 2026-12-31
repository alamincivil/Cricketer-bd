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
import { TrophyPollGroup } from '../data/trophyCabinet';
import {
  fetchWithCache,
  getCachedValue,
  isFirestoreNotFoundError,
  setCachedValue,
} from './firestoreCache';
import { recordFirestoreOp } from './firestoreMetrics';

const TROPHY_ID_RE = /^[a-z0-9][a-z0-9-]{2,80}$/;
const POLL_CACHE_KEY = 'poll_trophy_votes';
const POLL_CACHE_TTL_MS = 3 * 60_000;

const LOCAL_STORAGE_KEYS: Record<TrophyPollGroup, string> = {
  trophy: 'cricketer_bd_trophy_vote_greatest_v1',
  banglawash: 'cricketer_bd_trophy_vote_banglawash_v1',
};

export function getSavedLocalTrophyVote(pollGroup: TrophyPollGroup): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(LOCAL_STORAGE_KEYS[pollGroup]);
    return val && TROPHY_ID_RE.test(val) ? val : null;
  } catch {
    return null;
  }
}

export function saveLocalTrophyVote(pollGroup: TrophyPollGroup, trophyId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEYS[pollGroup], trophyId);
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Fetches all Historic Series & Trophy Cabinet community vote tallies with a 3-minute TTL cache.
 */
export async function fetchAllTrophyVotes(force = false): Promise<Record<string, number>> {
  return fetchWithCache(
    POLL_CACHE_KEY,
    async () => {
      try {
        const q = query(collection(db, 'trophyVotes'), limit(40));
        const snap = await getDocs(q);
        const out: Record<string, number> = {};
        snap.forEach((docSnap) => {
          const data = docSnap.data() as Record<string, unknown>;
          if (
            TROPHY_ID_RE.test(docSnap.id) &&
            typeof data.votes === 'number' &&
            Number.isFinite(data.votes) &&
            data.votes >= 0
          ) {
            out[docSnap.id] = Math.round(data.votes);
          }
        });
        recordFirestoreOp({
          component: 'Polls / TrophyCabinet',
          category: 'Polls',
          op: 'read',
          count: Math.max(1, Object.keys(out).length),
          detail: 'trophyVotes',
        });
        return out;
      } catch {
        return {};
      }
    },
    {
      ttlMs: POLL_CACHE_TTL_MS,
      force,
      metricComponent: 'Polls / TrophyCabinet',
      metricCategory: 'Polls',
      estimatedDocs: 10,
    }
  );
}

/**
 * Atomically casts a +1 community vote without a preceding getDoc() read when updating an existing tally.
 */
export async function castTrophyVote(trophyId: string): Promise<number | null> {
  if (!TROPHY_ID_RE.test(trophyId)) return null;
  const ref = doc(db, 'trophyVotes', trophyId);
  const cached = getCachedValue<Record<string, number>>(POLL_CACHE_KEY);
  const knownPrev = cached?.[trophyId] ?? 0;

  try {
    try {
      await updateDoc(ref, {
        votes: increment(1),
        updatedAt: serverTimestamp(),
      });
      recordFirestoreOp({
        component: 'Polls / TrophyCabinet',
        category: 'Polls',
        op: 'write',
        count: 1,
        detail: `Vote ${trophyId}`,
      });
      recordFirestoreOp({
        component: 'Polls / TrophyCabinet',
        category: 'Polls',
        op: 'saved_read',
        count: 1,
        detail: 'Skipped pre-read getDoc()',
      });
      const next = knownPrev + 1;
      setCachedValue(POLL_CACHE_KEY, { ...(cached || {}), [trophyId]: next }, POLL_CACHE_TTL_MS);
      return next;
    } catch (err) {
      if (!isFirestoreNotFoundError(err)) throw err;
      await setDoc(ref, {
        trophyId,
        votes: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      recordFirestoreOp({
        component: 'Polls / TrophyCabinet',
        category: 'Polls',
        op: 'write',
        count: 1,
        detail: `Create vote ${trophyId}`,
      });
      setCachedValue(POLL_CACHE_KEY, { ...(cached || {}), [trophyId]: 1 }, POLL_CACHE_TTL_MS);
      return 1;
    }
  } catch {
    return null;
  }
}
