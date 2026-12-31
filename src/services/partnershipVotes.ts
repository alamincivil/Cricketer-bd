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
import {
  fetchWithCache,
  getCachedValue,
  isFirestoreNotFoundError,
  setCachedValue,
} from './firestoreCache';
import { recordFirestoreOp } from './firestoreMetrics';

export interface PartnershipVoteTally {
  partnershipId: string;
  votes: number;
}

const LOCAL_STORAGE_KEY = 'cricketer_bd_partnership_vote_v1';
const PARTNERSHIP_ID_RE = /^[a-z0-9][a-z0-9-]{2,80}$/;
const POLL_CACHE_KEY = 'poll_partnership_votes';
const POLL_CACHE_TTL_MS = 3 * 60_000;

export function getSavedLocalPartnershipVote(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    return val && PARTNERSHIP_ID_RE.test(val) ? val : null;
  } catch {
    return null;
  }
}

export function saveLocalPartnershipVote(partnershipId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, partnershipId);
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Fetches all Partnership Vault community vote tallies with a 3-minute TTL cache.
 */
export async function fetchAllPartnershipVotes(force = false): Promise<Record<string, number>> {
  return fetchWithCache(
    POLL_CACHE_KEY,
    async () => {
      try {
        const q = query(collection(db, 'partnershipVotes'), limit(40));
        const snap = await getDocs(q);
        const out: Record<string, number> = {};
        snap.forEach((docSnap) => {
          const data = docSnap.data() as Record<string, unknown>;
          if (
            PARTNERSHIP_ID_RE.test(docSnap.id) &&
            typeof data.votes === 'number' &&
            Number.isFinite(data.votes) &&
            data.votes >= 0
          ) {
            out[docSnap.id] = Math.round(data.votes);
          }
        });
        recordFirestoreOp({
          component: 'Polls / Partnerships',
          category: 'Polls',
          op: 'read',
          count: Math.max(1, Object.keys(out).length),
          detail: 'partnershipVotes',
        });
        return out;
      } catch {
        return {};
      }
    },
    {
      ttlMs: POLL_CACHE_TTL_MS,
      force,
      metricComponent: 'Polls / Partnerships',
      metricCategory: 'Polls',
      estimatedDocs: 10,
    }
  );
}

/**
 * Atomically casts a +1 community vote without a preceding getDoc() read when updating an existing tally.
 */
export async function castPartnershipVote(partnershipId: string): Promise<number | null> {
  if (!PARTNERSHIP_ID_RE.test(partnershipId)) return null;
  const ref = doc(db, 'partnershipVotes', partnershipId);
  const cached = getCachedValue<Record<string, number>>(POLL_CACHE_KEY);
  const knownPrev = cached?.[partnershipId] ?? 0;

  try {
    try {
      await updateDoc(ref, {
        votes: increment(1),
        updatedAt: serverTimestamp(),
      });
      recordFirestoreOp({
        component: 'Polls / Partnerships',
        category: 'Polls',
        op: 'write',
        count: 1,
        detail: `Vote ${partnershipId}`,
      });
      recordFirestoreOp({
        component: 'Polls / Partnerships',
        category: 'Polls',
        op: 'saved_read',
        count: 1,
        detail: 'Skipped pre-read getDoc()',
      });
      const next = knownPrev + 1;
      setCachedValue(POLL_CACHE_KEY, { ...(cached || {}), [partnershipId]: next }, POLL_CACHE_TTL_MS);
      return next;
    } catch (err) {
      if (!isFirestoreNotFoundError(err)) throw err;
      await setDoc(ref, {
        partnershipId,
        votes: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      recordFirestoreOp({
        component: 'Polls / Partnerships',
        category: 'Polls',
        op: 'write',
        count: 1,
        detail: `Create vote ${partnershipId}`,
      });
      setCachedValue(POLL_CACHE_KEY, { ...(cached || {}), [partnershipId]: 1 }, POLL_CACHE_TTL_MS);
      return 1;
    }
  } catch {
    return null;
  }
}
