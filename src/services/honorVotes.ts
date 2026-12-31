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
import { HonorPollGroup } from '../data/honors';
import {
  fetchWithCache,
  getCachedValue,
  isFirestoreNotFoundError,
  setCachedValue,
} from './firestoreCache';
import { recordFirestoreOp } from './firestoreMetrics';

const HONOR_ID_RE = /^[a-z0-9][a-z0-9-]{2,80}$/;
const POLL_CACHE_KEY = 'poll_honor_votes';
const POLL_CACHE_TTL_MS = 3 * 60_000;

const LOCAL_STORAGE_KEYS: Record<HonorPollGroup, string> = {
  batting: 'cricketer_bd_honor_vote_batting_v1',
  bowling: 'cricketer_bd_honor_vote_bowling_v1',
};

export function getSavedLocalHonorVote(pollGroup: HonorPollGroup): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(LOCAL_STORAGE_KEYS[pollGroup]);
    return val && HONOR_ID_RE.test(val) ? val : null;
  } catch {
    return null;
  }
}

export function saveLocalHonorVote(pollGroup: HonorPollGroup, honorId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEYS[pollGroup], honorId);
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Fetches all Centuries & Five-Wicket Hauls community vote tallies with a 3-minute TTL cache.
 */
export async function fetchAllHonorVotes(force = false): Promise<Record<string, number>> {
  return fetchWithCache(
    POLL_CACHE_KEY,
    async () => {
      try {
        const q = query(collection(db, 'honorVotes'), limit(50));
        const snap = await getDocs(q);
        const out: Record<string, number> = {};
        snap.forEach((docSnap) => {
          const data = docSnap.data() as Record<string, unknown>;
          if (
            HONOR_ID_RE.test(docSnap.id) &&
            typeof data.votes === 'number' &&
            Number.isFinite(data.votes) &&
            data.votes >= 0
          ) {
            out[docSnap.id] = Math.round(data.votes);
          }
        });
        recordFirestoreOp({
          component: 'Polls / Honors',
          category: 'Polls',
          op: 'read',
          count: Math.max(1, Object.keys(out).length),
          detail: 'honorVotes',
        });
        return out;
      } catch {
        return {};
      }
    },
    {
      ttlMs: POLL_CACHE_TTL_MS,
      force,
      metricComponent: 'Polls / Honors',
      metricCategory: 'Polls',
      estimatedDocs: 10,
    }
  );
}

/**
 * Atomically casts a +1 community vote without a preceding getDoc() read when updating an existing tally.
 */
export async function castHonorVote(honorId: string): Promise<number | null> {
  if (!HONOR_ID_RE.test(honorId)) return null;
  const ref = doc(db, 'honorVotes', honorId);
  const cached = getCachedValue<Record<string, number>>(POLL_CACHE_KEY);
  const knownPrev = cached?.[honorId] ?? 0;

  try {
    try {
      await updateDoc(ref, {
        votes: increment(1),
        updatedAt: serverTimestamp(),
      });
      recordFirestoreOp({
        component: 'Polls / Honors',
        category: 'Polls',
        op: 'write',
        count: 1,
        detail: `Vote ${honorId}`,
      });
      recordFirestoreOp({
        component: 'Polls / Honors',
        category: 'Polls',
        op: 'saved_read',
        count: 1,
        detail: 'Skipped pre-read getDoc()',
      });
      const next = knownPrev + 1;
      setCachedValue(POLL_CACHE_KEY, { ...(cached || {}), [honorId]: next }, POLL_CACHE_TTL_MS);
      return next;
    } catch (err) {
      if (!isFirestoreNotFoundError(err)) throw err;
      await setDoc(ref, {
        honorId,
        votes: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      recordFirestoreOp({
        component: 'Polls / Honors',
        category: 'Polls',
        op: 'write',
        count: 1,
        detail: `Create vote ${honorId}`,
      });
      setCachedValue(POLL_CACHE_KEY, { ...(cached || {}), [honorId]: 1 }, POLL_CACHE_TTL_MS);
      return 1;
    }
  } catch {
    return null;
  }
}
