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

export interface PartnershipVoteTally {
  partnershipId: string;
  votes: number;
}

const LOCAL_STORAGE_KEY = 'cricketer_bd_partnership_vote_v1';
const PARTNERSHIP_ID_RE = /^[a-z0-9][a-z0-9-]{2,80}$/;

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
 * Fetches all Partnership Vault community vote tallies in a single bounded read.
 */
export async function fetchAllPartnershipVotes(): Promise<Record<string, number>> {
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
    return out;
  } catch {
    return {};
  }
}

/**
 * Atomically casts a +1 community vote for an iconic Bangladesh partnership.
 */
export async function castPartnershipVote(partnershipId: string): Promise<number | null> {
  if (!PARTNERSHIP_ID_RE.test(partnershipId)) return null;
  const ref = doc(db, 'partnershipVotes', partnershipId);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        partnershipId,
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
