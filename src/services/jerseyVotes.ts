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
import { JerseyPollGroup } from '../data/jerseys';
import {
  fetchWithCache,
  getCachedValue,
  isFirestoreNotFoundError,
  setCachedValue,
} from './firestoreCache';
import { recordFirestoreOp } from './firestoreMetrics';

const JERSEY_ID_RE = /^[a-z0-9][a-z0-9-]{2,80}$/;
const POLL_CACHE_KEY = 'poll_jersey_votes';
const POLL_CACHE_TTL_MS = 3 * 60_000;

const LOCAL_STORAGE_KEYS: Record<JerseyPollGroup, string> = {
  'all-time': 'cricketer_bd_jersey_vote_alltime_v1',
  modern: 'cricketer_bd_jersey_vote_modern_v1',
};

export function getSavedLocalJerseyVote(pollGroup: JerseyPollGroup): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(LOCAL_STORAGE_KEYS[pollGroup]);
    return val && JERSEY_ID_RE.test(val) ? val : null;
  } catch {
    return null;
  }
}

export function saveLocalJerseyVote(pollGroup: JerseyPollGroup, jerseyId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEYS[pollGroup], jerseyId);
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Fetches all Iconic Jerseys community vote tallies with a 3-minute TTL cache.
 */
export async function fetchAllJerseyVotes(force = false): Promise<Record<string, number>> {
  return fetchWithCache(
    POLL_CACHE_KEY,
    async () => {
      try {
        const q = query(collection(db, 'jerseyVotes'), limit(40));
        const snap = await getDocs(q);
        const out: Record<string, number> = {};
        snap.forEach((docSnap) => {
          const data = docSnap.data() as Record<string, unknown>;
          if (
            JERSEY_ID_RE.test(docSnap.id) &&
            typeof data.votes === 'number' &&
            Number.isFinite(data.votes) &&
            data.votes >= 0
          ) {
            out[docSnap.id] = Math.round(data.votes);
          }
        });
        recordFirestoreOp({
          component: 'Polls / Jerseys',
          category: 'Polls',
          op: 'read',
          count: Math.max(1, Object.keys(out).length),
          detail: 'jerseyVotes',
        });
        return out;
      } catch {
        return {};
      }
    },
    {
      ttlMs: POLL_CACHE_TTL_MS,
      force,
      metricComponent: 'Polls / Jerseys',
      metricCategory: 'Polls',
      estimatedDocs: 10,
    }
  );
}

/**
 * Atomically casts a +1 community vote without a preceding getDoc() read when updating an existing tally.
 */
export async function castJerseyVote(jerseyId: string): Promise<number | null> {
  if (!JERSEY_ID_RE.test(jerseyId)) return null;
  const ref = doc(db, 'jerseyVotes', jerseyId);
  const cached = getCachedValue<Record<string, number>>(POLL_CACHE_KEY);
  const knownPrev = cached?.[jerseyId] ?? 0;

  try {
    try {
      await updateDoc(ref, {
        votes: increment(1),
        updatedAt: serverTimestamp(),
      });
      recordFirestoreOp({
        component: 'Polls / Jerseys',
        category: 'Polls',
        op: 'write',
        count: 1,
        detail: `Vote ${jerseyId}`,
      });
      recordFirestoreOp({
        component: 'Polls / Jerseys',
        category: 'Polls',
        op: 'saved_read',
        count: 1,
        detail: 'Skipped pre-read getDoc()',
      });
      const next = knownPrev + 1;
      setCachedValue(POLL_CACHE_KEY, { ...(cached || {}), [jerseyId]: next }, POLL_CACHE_TTL_MS);
      return next;
    } catch (err) {
      if (!isFirestoreNotFoundError(err)) throw err;
      await setDoc(ref, {
        jerseyId,
        votes: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      recordFirestoreOp({
        component: 'Polls / Jerseys',
        category: 'Polls',
        op: 'write',
        count: 1,
        detail: `Create vote ${jerseyId}`,
      });
      setCachedValue(POLL_CACHE_KEY, { ...(cached || {}), [jerseyId]: 1 }, POLL_CACHE_TTL_MS);
      return 1;
    }
  } catch {
    return null;
  }
}
