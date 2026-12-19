import {
  FieldValue,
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

export type DebateSideKey = 'sideA' | 'sideB';

export interface DebateVoteTally {
  debateId: string;
  sideAVotes: number;
  sideBVotes: number;
}

const LOCAL_STORAGE_KEY = 'cricketer_bd_debate_votes_v1';
const DEBATE_ID_RE = /^[a-z0-9][a-z0-9-]{2,80}$/;

export function createEmptyDebateTally(debateId: string): DebateVoteTally {
  return {
    debateId,
    sideAVotes: 0,
    sideBVotes: 0,
  };
}

function hydrateTally(debateId: string, raw: Record<string, unknown>): DebateVoteTally {
  const toInt = (val: unknown) =>
    typeof val === 'number' && Number.isFinite(val) && val >= 0 ? Math.round(val) : 0;
  return {
    debateId,
    sideAVotes: toInt(raw.sideAVotes),
    sideBVotes: toInt(raw.sideBVotes),
  };
}

export function loadLocalDebateVotes(): Record<string, DebateSideKey> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, DebateSideKey>;
  } catch {
    return {};
  }
}

export function saveLocalDebateVote(
  debateId: string,
  side: DebateSideKey
): Record<string, DebateSideKey> {
  const current = loadLocalDebateVotes();
  const next: Record<string, DebateSideKey> = {
    ...current,
    [debateId]: side,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

/**
 * Fetches all Debate Arena tallies in a single bounded Firestore read.
 */
export async function fetchAllDebateVotes(): Promise<Record<string, DebateVoteTally>> {
  try {
    const q = query(collection(db, 'debateVotes'), limit(40));
    const snap = await getDocs(q);
    const out: Record<string, DebateVoteTally> = {};
    snap.forEach((docSnap) => {
      if (DEBATE_ID_RE.test(docSnap.id)) {
        out[docSnap.id] = hydrateTally(docSnap.id, docSnap.data() as Record<string, unknown>);
      }
    });
    return out;
  } catch {
    return {};
  }
}

/**
 * Atomically casts a +1 community vote for Side A or Side B of a debate.
 */
export async function castDebateVote(
  debateId: string,
  side: DebateSideKey
): Promise<DebateVoteTally | null> {
  if (!DEBATE_ID_RE.test(debateId)) return null;
  const fieldKey = side === 'sideA' ? 'sideAVotes' : 'sideBVotes';
  const ref = doc(db, 'debateVotes', debateId);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      const base = createEmptyDebateTally(debateId);
      const createPayload = {
        ...base,
        [fieldKey]: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, createPayload);
      return { ...base, [fieldKey]: 1 };
    }

    const updatePayload: Record<string, FieldValue> = {
      [fieldKey]: increment(1),
      updatedAt: serverTimestamp(),
    };
    await updateDoc(ref, updatePayload);

    const prev = hydrateTally(debateId, existing.data() as Record<string, unknown>);
    return {
      ...prev,
      [fieldKey]: prev[fieldKey] + 1,
    };
  } catch {
    return null;
  }
}
