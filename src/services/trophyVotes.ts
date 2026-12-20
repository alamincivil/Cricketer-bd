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
import { TrophyPollGroup } from '../data/trophyCabinet';

const TROPHY_ID_RE = /^[a-z0-9][a-z0-9-]{2,80}$/;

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
 * Fetches all Historic Series & Trophy Cabinet community vote tallies in a single bounded read.
 */
export async function fetchAllTrophyVotes(): Promise<Record<string, number>> {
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
    return out;
  } catch {
    return {};
  }
}

/**
 * Atomically casts a +1 community vote for a Greatest Trophy or Greatest Banglawash / Series entry.
 */
export async function castTrophyVote(trophyId: string): Promise<number | null> {
  if (!TROPHY_ID_RE.test(trophyId)) return null;
  const ref = doc(db, 'trophyVotes', trophyId);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        trophyId,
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
