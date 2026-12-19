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

export type WinnerPickKey = 'ban' | 'opp' | 'draw';
export type StarPickKey = 'star1' | 'star2' | 'star3';

export interface MatchdayPredictionTally {
  fixtureId: string;
  banVotes: number;
  oppVotes: number;
  drawVotes: number;
  star1Votes: number;
  star2Votes: number;
  star3Votes: number;
}

export interface LocalFixtureVote {
  winner?: WinnerPickKey;
  star?: StarPickKey;
}

const LOCAL_STORAGE_KEY = 'cricketer_bd_matchday_votes_v1';
const FIXTURE_ID_RE = /^[a-z0-9][a-z0-9-]{2,80}$/;

const WINNER_FIELD_MAP: Record<WinnerPickKey, keyof MatchdayPredictionTally> = {
  ban: 'banVotes',
  opp: 'oppVotes',
  draw: 'drawVotes',
};

const STAR_FIELD_MAP: Record<StarPickKey, keyof MatchdayPredictionTally> = {
  star1: 'star1Votes',
  star2: 'star2Votes',
  star3: 'star3Votes',
};

export function createEmptyTally(fixtureId: string): MatchdayPredictionTally {
  return {
    fixtureId,
    banVotes: 0,
    oppVotes: 0,
    drawVotes: 0,
    star1Votes: 0,
    star2Votes: 0,
    star3Votes: 0,
  };
}

function hydrateTally(fixtureId: string, raw: Record<string, unknown>): MatchdayPredictionTally {
  const toInt = (val: unknown) =>
    typeof val === 'number' && Number.isFinite(val) && val >= 0 ? Math.round(val) : 0;

  return {
    fixtureId,
    banVotes: toInt(raw.banVotes),
    oppVotes: toInt(raw.oppVotes),
    drawVotes: toInt(raw.drawVotes),
    star1Votes: toInt(raw.star1Votes),
    star2Votes: toInt(raw.star2Votes),
    star3Votes: toInt(raw.star3Votes),
  };
}

export function loadLocalMatchdayVotes(): Record<string, LocalFixtureVote> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, LocalFixtureVote>;
  } catch {
    return {};
  }
}

export function saveLocalMatchdayVote(
  fixtureId: string,
  patch: Partial<LocalFixtureVote>
): Record<string, LocalFixtureVote> {
  const current = loadLocalMatchdayVotes();
  const next: Record<string, LocalFixtureVote> = {
    ...current,
    [fixtureId]: {
      ...(current[fixtureId] || {}),
      ...patch,
    },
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
 * Fetches all matchday prediction tallies in a single bounded Firestore read.
 */
export async function fetchAllMatchdayPredictions(): Promise<
  Record<string, MatchdayPredictionTally>
> {
  try {
    const q = query(collection(db, 'matchdayPredictions'), limit(40));
    const snap = await getDocs(q);
    const out: Record<string, MatchdayPredictionTally> = {};
    snap.forEach((docSnap) => {
      if (FIXTURE_ID_RE.test(docSnap.id)) {
        out[docSnap.id] = hydrateTally(docSnap.id, docSnap.data() as Record<string, unknown>);
      }
    });
    return out;
  } catch {
    return {};
  }
}

async function submitSingleVoteSlot(
  fixtureId: string,
  fieldKey: 'banVotes' | 'oppVotes' | 'drawVotes' | 'star1Votes' | 'star2Votes' | 'star3Votes'
): Promise<MatchdayPredictionTally | null> {
  if (!FIXTURE_ID_RE.test(fixtureId)) return null;
  const ref = doc(db, 'matchdayPredictions', fixtureId);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      const base = createEmptyTally(fixtureId);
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

    const prev = hydrateTally(fixtureId, existing.data() as Record<string, unknown>);
    return {
      ...prev,
      [fieldKey]: prev[fieldKey] + 1,
    };
  } catch {
    // Graceful offline / network fallback — caller still updates local optimistic state
    return null;
  }
}

export async function voteMatchdayWinner(
  fixtureId: string,
  pick: WinnerPickKey
): Promise<MatchdayPredictionTally | null> {
  const fieldKey = WINNER_FIELD_MAP[pick] as 'banVotes' | 'oppVotes' | 'drawVotes';
  return submitSingleVoteSlot(fixtureId, fieldKey);
}

export async function voteMatchdayStar(
  fixtureId: string,
  pick: StarPickKey
): Promise<MatchdayPredictionTally | null> {
  const fieldKey = STAR_FIELD_MAP[pick] as 'star1Votes' | 'star2Votes' | 'star3Votes';
  return submitSingleVoteSlot(fixtureId, fieldKey);
}
