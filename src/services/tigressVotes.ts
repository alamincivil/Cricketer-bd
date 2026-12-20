import {
  collection,
  doc,
  getDoc,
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

const TIGRESS_VOTE_ID_RE = /^[a-z0-9][a-z0-9-]{2,80}$/;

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
 * Fetches all Tigresses Hub community vote tallies in a single bounded read.
 */
export async function fetchAllTigressVotes(): Promise<Record<string, number>> {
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
    return out;
  } catch {
    return {};
  }
}

/**
 * Atomically casts a +1 community vote for an All-Time Greatest Tigress or Rising Star nominee.
 */
export async function castTigressVote(nomineeId: string): Promise<number | null> {
  if (!TIGRESS_VOTE_ID_RE.test(nomineeId)) return null;
  const ref = doc(db, 'tigressVotes', nomineeId);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        nomineeId,
        votes: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return 1;
    }

    await updateDoc(ref, {
      votes: increment(1),
      updatedAt: serverTimestamp(),
    });
    const prev = existing.data() as { votes?: unknown };
    const prevVotes =
      typeof prev.votes === 'number' && Number.isFinite(prev.votes) && prev.votes >= 0
        ? Math.round(prev.votes)
        : 0;
    return prevVotes + 1;
  } catch {
    return null;
  }
}
