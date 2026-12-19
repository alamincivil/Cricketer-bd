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
import { db, handleFirestoreError, OperationType } from '../firebase';
import { UNBREAKABLE_RECORD_BALLOT, UnbreakableRecordBallotItem } from '../data/recordsBook';

export type RecordVoteId = UnbreakableRecordBallotItem['id'];

const VALID_VOTE_IDS = new Set<string>(UNBREAKABLE_RECORD_BALLOT.map((item) => item.id));
const LOCAL_VOTE_KEY = 'cricketer.bd:unbreakable_record_vote_v1';

export function getSavedLocalRecordVote(): RecordVoteId | null {
  try {
    const raw = localStorage.getItem(LOCAL_VOTE_KEY);
    if (raw && VALID_VOTE_IDS.has(raw)) {
      return raw as RecordVoteId;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function saveLocalRecordVote(recordId: RecordVoteId): void {
  try {
    localStorage.setItem(LOCAL_VOTE_KEY, recordId);
  } catch {
    // ignore storage errors
  }
}

export async function fetchRecordVoteTallies(): Promise<Record<string, number>> {
  const path = 'recordVotes';
  const tallies: Record<string, number> = {};
  for (const item of UNBREAKABLE_RECORD_BALLOT) {
    tallies[item.id] = 0;
  }

  try {
    const snap = await getDocs(query(collection(db, path), limit(20)));
    snap.docs.forEach((docSnap) => {
      const data = docSnap.data() as { recordId?: string; votes?: number };
      if (VALID_VOTE_IDS.has(docSnap.id) && typeof data.votes === 'number' && data.votes >= 0) {
        tallies[docSnap.id] = Math.round(data.votes);
      }
    });
    return tallies;
  } catch {
    // Graceful zero fallback if offline or rules not yet deployed
    return tallies;
  }
}

export async function castRecordVote(recordId: RecordVoteId): Promise<number> {
  if (!VALID_VOTE_IDS.has(recordId)) {
    throw new Error('Invalid record vote option.');
  }
  const path = `recordVotes/${recordId}`;
  const ref = doc(db, 'recordVotes', recordId);

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        recordId,
        votes: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      saveLocalRecordVote(recordId);
      return 1;
    }

    const prevVotes = Number((existingSnap.data() as { votes?: number })?.votes) || 0;
    await updateDoc(ref, {
      votes: increment(1),
      updatedAt: serverTimestamp(),
    });
    saveLocalRecordVote(recordId);
    return prevVotes + 1;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
