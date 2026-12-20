import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db } from '../firebase';

export type ArcadeGameId = 'grid' | 'duel' | 'guess';

export interface ArcadeScoreEntry {
  id: string;
  game: ArcadeGameId;
  nickname: string;
  district: string;
  score: number;
  detailLabel: string;
  createdAtMs: number;
}

export interface SubmitArcadeScoreParams {
  game: ArcadeGameId;
  nickname: string;
  district: string;
  score: number;
  detailLabel: string;
}

export const ARCADE_SCORE_MAX: Record<ArcadeGameId, number> = {
  grid: 2100,
  duel: 200,
  guess: 1000,
};

const ENTRY_ID_RE = /^[a-z0-9][a-z0-9_-]{7,63}$/;
const LOCAL_IDENTITY_KEY = 'cricketer_bd_arcade_identity_v1';

export function loadSavedArcadeIdentity(): { nickname: string; district: string } {
  if (typeof window === 'undefined') return { nickname: '', district: '' };
  try {
    const raw = window.localStorage.getItem(LOCAL_IDENTITY_KEY);
    if (!raw) return { nickname: '', district: '' };
    const parsed = JSON.parse(raw) as { nickname?: unknown; district?: unknown };
    return {
      nickname: typeof parsed.nickname === 'string' ? parsed.nickname.slice(0, 30) : '',
      district: typeof parsed.district === 'string' ? parsed.district.slice(0, 40) : '',
    };
  } catch {
    return { nickname: '', district: '' };
  }
}

export function saveArcadeIdentity(nickname: string, district: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      LOCAL_IDENTITY_KEY,
      JSON.stringify({
        nickname: nickname.trim().slice(0, 30),
        district: district.trim().slice(0, 40),
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function makeArcadeEntryId(game: ArcadeGameId): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  const raw = `${game}_${ts}_${rand}`.replace(/[^a-z0-9_-]/g, '');
  return raw.slice(0, 60);
}

/**
 * Computes a normalized Championship XP weight across games so the
 * "All-Arcade Champions" tab compares Tigers Grid, Stat Duel, and Guess the Tiger fairly.
 */
export function computeArcadeChampionPoints(entry: ArcadeScoreEntry): number {
  if (entry.game === 'grid') return Math.round(entry.score);
  if (entry.game === 'duel') return Math.round(entry.score * 100);
  return Math.round(entry.score * 1.5);
}

/**
 * Fetches top global Arcade entries in a single bounded read.
 */
export async function fetchArcadeLeaderboard(): Promise<ArcadeScoreEntry[]> {
  try {
    const q = query(
      collection(db, 'arcadeScores'),
      orderBy('createdAt', 'desc'),
      limit(120)
    );
    const snap = await getDocs(q);
    const out: ArcadeScoreEntry[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as Record<string, unknown>;
      const game = data.game;
      if (
        (game !== 'grid' && game !== 'duel' && game !== 'guess') ||
        typeof data.nickname !== 'string' ||
        typeof data.score !== 'number' ||
        !Number.isFinite(data.score)
      ) {
        return;
      }
      const createdAtObj = data.createdAt as { toMillis?: () => number } | undefined;
      out.push({
        id: docSnap.id,
        game,
        nickname: data.nickname.slice(0, 30),
        district: typeof data.district === 'string' ? data.district.slice(0, 40) : '',
        score: Math.round(data.score),
        detailLabel: typeof data.detailLabel === 'string' ? data.detailLabel.slice(0, 40) : '',
        createdAtMs:
          createdAtObj && typeof createdAtObj.toMillis === 'function'
            ? createdAtObj.toMillis()
            : 0,
      });
    });
    return out;
  } catch {
    return [];
  }
}

/**
 * Submits a validated create-only Arcade score record to Firestore.
 */
export async function submitArcadeScore(
  params: SubmitArcadeScoreParams
): Promise<ArcadeScoreEntry | null> {
  const nickname = params.nickname.trim().slice(0, 30);
  const district = params.district.trim().slice(0, 40);
  const detailLabel = params.detailLabel.trim().slice(0, 40);
  const maxScore = ARCADE_SCORE_MAX[params.game];
  const score = Math.max(1, Math.min(maxScore, Math.round(params.score)));

  if (nickname.length < 2) return null;

  const id = makeArcadeEntryId(params.game);
  if (!ENTRY_ID_RE.test(id)) return null;

  saveArcadeIdentity(nickname, district);

  try {
    await setDoc(doc(db, 'arcadeScores', id), {
      id,
      game: params.game,
      nickname,
      district,
      score,
      detailLabel,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id,
      game: params.game,
      nickname,
      district,
      score,
      detailLabel,
      createdAtMs: Date.now(),
    };
  } catch {
    return null;
  }
}
