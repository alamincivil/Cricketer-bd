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
import { HonorPollGroup } from '../data/honors';

const HONOR_ID_RE = /^[a-z0-9][a-z0-9-]{2,80}$/;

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
 * Fetches all Centuries & Five-Wicket Hauls community vote tallies in a single bounded read.
 */
export async function fetchAllHonorVotes(): Promise<Record<string, number>> {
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
    return out;
  } catch {
    return {};
  }
}

/**
 * Atomically casts a +1 community vote for an iconic century or bowling spell.
 */
export async function castHonorVote(honorId: string): Promise<number | null> {
  if (!HONOR_ID_RE.test(honorId)) return null;
  const ref = doc(db, 'honorVotes', honorId);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        honorId,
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
