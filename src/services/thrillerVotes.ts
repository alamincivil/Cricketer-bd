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
import { ThrillerPollGroup } from '../data/thrillers';

const THRILLER_ID_RE = /^[a-z0-9][a-z0-9-]{2,80}$/;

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
 * Fetches all Hat-Tricks & Thrillers community vote tallies in a single bounded read.
 */
export async function fetchAllThrillerVotes(): Promise<Record<string, number>> {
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
    return out;
  } catch {
    return {};
  }
}

/**
 * Atomically casts a +1 community vote for a Greatest Hat-Trick or Greatest Thriller nominee.
 */
export async function castThrillerVote(thrillerId: string): Promise<number | null> {
  if (!THRILLER_ID_RE.test(thrillerId)) return null;
  const ref = doc(db, 'thrillerVotes', thrillerId);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        thrillerId,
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
