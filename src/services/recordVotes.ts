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
import { db, handleFirestoreError, OperationType } from '../firebase';
import { UNBREAKABLE_RECORD_BALLOT, UnbreakableRecordBallotItem } from '../data/recordsBook';
import {
  fetchWithCache,
  getCachedValue,
  isFirestoreNotFoundError,
  setCachedValue,
} from './firestoreCache';
import { recordFirestoreOp } from './firestoreMetrics';

export type RecordVoteId = UnbreakableRecordBallotItem['id'];

const VALID_VOTE_IDS = new Set<string>(UNBREAKABLE_RECORD_BALLOT.map((item) => item.id));
const LOCAL_VOTE_KEY = 'cricketer.bd:unbreakable_record_vote_v1';
const POLL_CACHE_KEY = 'poll_record_votes';
const POLL_CACHE_TTL_MS = 3 * 60_000;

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

export async function fetchRecordVoteTallies(force = false): Promise<Record<string, number>> {
  const path = 'recordVotes';
  const buildEmpty = () => {
    const empty: Record<string, number> = {};
    for (const item of UNBREAKABLE_RECORD_BALLOT) {
      empty[item.id] = 0;
    }
    return empty;
  };

  return fetchWithCache(
    POLL_CACHE_KEY,
    async () => {
      const tallies = buildEmpty();
      try {
        const snap = await getDocs(query(collection(db, path), limit(20)));
        snap.docs.forEach((docSnap) => {
          const data = docSnap.data() as { recordId?: string; votes?: number };
          if (VALID_VOTE_IDS.has(docSnap.id) && typeof data.votes === 'number' && data.votes >= 0) {
            tallies[docSnap.id] = Math.round(data.votes);
          }
        });
        recordFirestoreOp({
          component: 'Polls / RecordsBallot',
          category: 'Polls',
          op: 'read',
          count: Math.max(1, snap.docs.length),
          detail: 'recordVotes',
        });
        return tallies;
      } catch {
        // Graceful zero fallback if offline or rules not yet deployed
        return tallies;
      }
    },
    {
      ttlMs: POLL_CACHE_TTL_MS,
      force,
      metricComponent: 'Polls / RecordsBallot',
      metricCategory: 'Polls',
      estimatedDocs: 8,
    }
  );
}

export async function castRecordVote(recordId: RecordVoteId): Promise<number> {
  if (!VALID_VOTE_IDS.has(recordId)) {
    throw new Error('Invalid record vote option.');
  }
  const path = `recordVotes/${recordId}`;
  const ref = doc(db, 'recordVotes', recordId);
  const cached = getCachedValue<Record<string, number>>(POLL_CACHE_KEY);
  const knownPrev = cached?.[recordId] ?? 0;

  try {
    try {
      await updateDoc(ref, {
        votes: increment(1),
        updatedAt: serverTimestamp(),
      });
      recordFirestoreOp({
        component: 'Polls / RecordsBallot',
        category: 'Polls',
        op: 'write',
        count: 1,
        detail: `Vote ${recordId}`,
      });
      recordFirestoreOp({
        component: 'Polls / RecordsBallot',
        category: 'Polls',
        op: 'saved_read',
        count: 1,
        detail: 'Skipped pre-read getDoc()',
      });
      const next = knownPrev + 1;
      saveLocalRecordVote(recordId);
      setCachedValue(POLL_CACHE_KEY, { ...(cached || {}), [recordId]: next }, POLL_CACHE_TTL_MS);
      return next;
    } catch (err) {
      if (!isFirestoreNotFoundError(err)) throw err;
      await setDoc(ref, {
        recordId,
        votes: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      recordFirestoreOp({
        component: 'Polls / RecordsBallot',
        category: 'Polls',
        op: 'write',
        count: 1,
        detail: `Create vote ${recordId}`,
      });
      saveLocalRecordVote(recordId);
      setCachedValue(POLL_CACHE_KEY, { ...(cached || {}), [recordId]: 1 }, POLL_CACHE_TTL_MS);
      return 1;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
