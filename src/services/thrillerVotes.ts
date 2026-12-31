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
import { ThrillerPollGroup } from '../data/thrillers';
import {
  fetchWithCache,
  getCachedValue,
  isFirestoreNotFoundError,
  setCachedValue,
} from './firestoreCache';
import { recordFirestoreOp } from './firestoreMetrics';

const THRILLER_ID_RE = /^[a-z0-9][a-z0-9-]{2,80}$/;
const POLL_CACHE_KEY = 'poll_thriller_votes';
const POLL_CACHE_TTL_MS = 3 * 60_000;

const LOCAL_STORAGE_KEYS: Record<ThrillerPollGroup, string> = {
  'hat-trick': 'cricketer_bd_thriller_vote_hattrick_v1',
  thriller: 'cricketer_bd_thriller_vote_match_v1',
};

export function getSavedLocalThrillerVote(pollGroup: ThrillerPollGroup): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(LOCAL_STORAGE_KEYS[pollGroup]);
    return val && THRILLER_ID_RE.test(val) ? val : null;
  } catch {
    return null;
  }
}

export function saveLocalThrillerVote(pollGroup: ThrillerPollGroup, thrillerId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEYS[pollGroup], thrillerId);
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Fetches all Hat-Tricks & Thrillers community vote tallies with a 3-minute TTL cache.
 */
export async function fetchAllThrillerVotes(force = false): Promise<Record<string, number>> {
  return fetchWithCache(
    POLL_CACHE_KEY,
    async () => {
      try {
        const q = query(collection(db, 'thrillerVotes'), limit(40));
        const snap = await getDocs(q);
        const out: Record<string, number> = {};
        snap.forEach((docSnap) => {
          const data = docSnap.data() as Record<string, unknown>;
          if (
            THRILLER_ID_RE.test(docSnap.id) &&
            typeof data.votes === 'number' &&
            Number.isFinite(data.votes) &&
            data.votes >= 0
          ) {
            out[docSnap.id] = Math.round(data.votes);
          }
        });
        recordFirestoreOp({
          component: 'Polls / Thrillers',
          category: 'Polls',
          op: 'read',
          count: Math.max(1, Object.keys(out).length),
          detail: 'thrillerVotes',
        });
        return out;
      } catch {
        return {};
      }
    },
    {
      ttlMs: POLL_CACHE_TTL_MS,
      force,
      metricComponent: 'Polls / Thrillers',
      metricCategory: 'Polls',
      estimatedDocs: 10,
    }
  );
}

/**
 * Atomically casts a +1 community vote without a preceding getDoc() read when updating an existing tally.
 */
export async function castThrillerVote(thrillerId: string): Promise<number | null> {
  if (!THRILLER_ID_RE.test(thrillerId)) return null;
  const ref = doc(db, 'thrillerVotes', thrillerId);
  const cached = getCachedValue<Record<string, number>>(POLL_CACHE_KEY);
  const knownPrev = cached?.[thrillerId] ?? 0;

  try {
    try {
      await updateDoc(ref, {
        votes: increment(1),
        updatedAt: serverTimestamp(),
      });
      recordFirestoreOp({
        component: 'Polls / Thrillers',
        category: 'Polls',
        op: 'write',
        count: 1,
        detail: `Vote ${thrillerId}`,
      });
      recordFirestoreOp({
        component: 'Polls / Thrillers',
        category: 'Polls',
        op: 'saved_read',
        count: 1,
        detail: 'Skipped pre-read getDoc()',
      });
      const next = knownPrev + 1;
      setCachedValue(POLL_CACHE_KEY, { ...(cached || {}), [thrillerId]: next }, POLL_CACHE_TTL_MS);
      return next;
    } catch (err) {
      if (!isFirestoreNotFoundError(err)) throw err;
      await setDoc(ref, {
        thrillerId,
        votes: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      recordFirestoreOp({
        component: 'Polls / Thrillers',
        category: 'Polls',
        op: 'write',
        count: 1,
        detail: `Create vote ${thrillerId}`,
      });
      setCachedValue(POLL_CACHE_KEY, { ...(cached || {}), [thrillerId]: 1 }, POLL_CACHE_TTL_MS);
      return 1;
    }
  } catch {
    return null;
  }
}
