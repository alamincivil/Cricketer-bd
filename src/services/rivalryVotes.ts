import {
  FieldValue,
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

export type RivalryConfidencePick = 'confident' | 'cautious';

export interface RivalryVoteTally {
  rivalryId: string;
  greatestVotes: number;
  confidentVotes: number;
  cautiousVotes: number;
}

export interface LocalRivalryVoteStore {
  greatestRivalryId: string | null;
  confidenceByRival: Record<string, RivalryConfidencePick>;
}

const LOCAL_STORAGE_KEY = 'cricketer_bd_rivalry_votes_v1';
const RIVALRY_ID_RE = /^[a-z0-9][a-z0-9-]{2,60}$/;
const POLL_CACHE_KEY = 'poll_rivalry_votes';
const POLL_CACHE_TTL_MS = 3 * 60_000;

export function createEmptyRivalryTally(rivalryId: string): RivalryVoteTally {
  return {
    rivalryId,
    greatestVotes: 0,
    confidentVotes: 0,
    cautiousVotes: 0,
  };
}

function hydrateTally(rivalryId: string, raw: Record<string, unknown>): RivalryVoteTally {
  const toInt = (val: unknown) =>
    typeof val === 'number' && Number.isFinite(val) && val >= 0 ? Math.round(val) : 0;
  return {
    rivalryId,
    greatestVotes: toInt(raw.greatestVotes),
    confidentVotes: toInt(raw.confidentVotes),
    cautiousVotes: toInt(raw.cautiousVotes),
  };
}

export function loadLocalRivalryVotes(): LocalRivalryVoteStore {
  if (typeof window === 'undefined') {
    return { greatestRivalryId: null, confidenceByRival: {} };
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return { greatestRivalryId: null, confidenceByRival: {} };
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return { greatestRivalryId: null, confidenceByRival: {} };
    }
    const obj = parsed as Record<string, unknown>;
    const greatestRivalryId =
      typeof obj.greatestRivalryId === 'string' && RIVALRY_ID_RE.test(obj.greatestRivalryId)
        ? obj.greatestRivalryId
        : null;
    const confidenceByRival: Record<string, RivalryConfidencePick> = {};
    if (obj.confidenceByRival && typeof obj.confidenceByRival === 'object') {
      for (const [k, v] of Object.entries(obj.confidenceByRival as Record<string, unknown>)) {
        if (RIVALRY_ID_RE.test(k) && (v === 'confident' || v === 'cautious')) {
          confidenceByRival[k] = v;
        }
      }
    }
    return { greatestRivalryId, confidenceByRival };
  } catch {
    return { greatestRivalryId: null, confidenceByRival: {} };
  }
}

export function saveLocalRivalryVotes(next: LocalRivalryVoteStore): LocalRivalryVoteStore {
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
 * Fetches all Rivalry Hub community tallies with a 3-minute TTL cache.
 */
export async function fetchAllRivalryVotes(force = false): Promise<Record<string, RivalryVoteTally>> {
  return fetchWithCache(
    POLL_CACHE_KEY,
    async () => {
      try {
        const q = query(collection(db, 'rivalryVotes'), limit(30));
        const snap = await getDocs(q);
        const out: Record<string, RivalryVoteTally> = {};
        snap.forEach((docSnap) => {
          if (RIVALRY_ID_RE.test(docSnap.id)) {
            out[docSnap.id] = hydrateTally(docSnap.id, docSnap.data() as Record<string, unknown>);
          }
        });
        recordFirestoreOp({
          component: 'Polls / Rivalries',
          category: 'Polls',
          op: 'read',
          count: Math.max(1, Object.keys(out).length),
          detail: 'rivalryVotes',
        });
        return out;
      } catch {
        return {};
      }
    },
    {
      ttlMs: POLL_CACHE_TTL_MS,
      force,
      metricComponent: 'Polls / Rivalries',
      metricCategory: 'Polls',
      estimatedDocs: 10,
    }
  );
}

async function incrementRivalryCounter(
  rivalryId: string,
  fieldKey: 'greatestVotes' | 'confidentVotes' | 'cautiousVotes'
): Promise<RivalryVoteTally | null> {
  if (!RIVALRY_ID_RE.test(rivalryId)) return null;
  const ref = doc(db, 'rivalryVotes', rivalryId);
  const cached = getCachedValue<Record<string, RivalryVoteTally>>(POLL_CACHE_KEY);
  const knownPrev = cached?.[rivalryId] ?? createEmptyRivalryTally(rivalryId);

  try {
    try {
      const updatePayload: Record<string, FieldValue> = {
        [fieldKey]: increment(1),
        updatedAt: serverTimestamp(),
      };
      await updateDoc(ref, updatePayload);
      recordFirestoreOp({
        component: 'Polls / Rivalries',
        category: 'Polls',
        op: 'write',
        count: 1,
        detail: `Vote ${rivalryId} (${fieldKey})`,
      });
      recordFirestoreOp({
        component: 'Polls / Rivalries',
        category: 'Polls',
        op: 'saved_read',
        count: 1,
        detail: 'Skipped pre-read getDoc()',
      });
      const next: RivalryVoteTally = {
        ...knownPrev,
        [fieldKey]: knownPrev[fieldKey] + 1,
      };
      setCachedValue(POLL_CACHE_KEY, { ...(cached || {}), [rivalryId]: next }, POLL_CACHE_TTL_MS);
      return next;
    } catch (err) {
      if (!isFirestoreNotFoundError(err)) throw err;
      const base = createEmptyRivalryTally(rivalryId);
      await setDoc(ref, {
        ...base,
        [fieldKey]: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      recordFirestoreOp({
        component: 'Polls / Rivalries',
        category: 'Polls',
        op: 'write',
        count: 1,
        detail: `Create vote ${rivalryId} (${fieldKey})`,
      });
      const next: RivalryVoteTally = { ...base, [fieldKey]: 1 };
      setCachedValue(POLL_CACHE_KEY, { ...(cached || {}), [rivalryId]: next }, POLL_CACHE_TTL_MS);
      return next;
    }
  } catch {
    return null;
  }
}

export async function castGreatestRivalryVote(
  rivalryId: string
): Promise<RivalryVoteTally | null> {
  return incrementRivalryCounter(rivalryId, 'greatestVotes');
}

export async function castRivalryConfidenceVote(
  rivalryId: string,
  pick: RivalryConfidencePick
): Promise<RivalryVoteTally | null> {
  return incrementRivalryCounter(
    rivalryId,
    pick === 'confident' ? 'confidentVotes' : 'cautiousVotes'
  );
}
