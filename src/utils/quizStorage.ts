import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { QuizCategory } from '../data/defaultQuiz';

export type QuizMode = 'all' | 'quick10';
export type QuizDifficulty = 'standard' | 'blitz';
export type QuizCategoryFilter = 'all' | QuizCategory;

export interface QuizBestRecord {
  score: number;
  total: number;
  pct: number;
}

export type QuizBestMap = Record<string, QuizBestRecord>;

export interface QuizLeaderboardEntry {
  id: string;
  uid: string;
  displayName: string;
  category: QuizCategoryFilter;
  mode: QuizMode;
  difficulty: QuizDifficulty;
  score: number;
  total: number;
  pct: number;
  updatedAtMs?: number;
}

export const QUIZ_BEST_KEY = 'cricketerbd_quiz_best';
export const QUIZ_BEST_CHANGED_EVENT = 'cricketerbd:quiz-best-changed';

const VALID_CATEGORIES = new Set<string>([
  'all',
  'world-cups',
  'womens-tigers',
  'test-history',
  'captains',
]);
const VALID_MODES = new Set<string>(['all', 'quick10']);
const VALID_DIFFICULTIES = new Set<string>(['standard', 'blitz']);

export function makeQuizBestKey(
  category: QuizCategoryFilter,
  mode: QuizMode,
  difficulty: QuizDifficulty
): string {
  return `${category}__${mode}__${difficulty}`;
}

export function parseQuizBestKey(key: string): {
  category: QuizCategoryFilter;
  mode: QuizMode;
  difficulty: QuizDifficulty;
} | null {
  const parts = key.split('__');
  if (parts.length !== 3) return null;
  const [cat, mode, diff] = parts;
  if (!VALID_CATEGORIES.has(cat) || !VALID_MODES.has(mode) || !VALID_DIFFICULTIES.has(diff)) {
    return null;
  }
  return {
    category: cat as QuizCategoryFilter,
    mode: mode as QuizMode,
    difficulty: diff as QuizDifficulty,
  };
}

export function parseBestRecord(value: unknown): QuizBestRecord | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const candidate = value as Partial<QuizBestRecord>;
  if (
    typeof candidate.score === 'number' &&
    typeof candidate.total === 'number' &&
    typeof candidate.pct === 'number' &&
    Number.isFinite(candidate.score) &&
    Number.isFinite(candidate.total) &&
    Number.isFinite(candidate.pct) &&
    candidate.total >= 1
  ) {
    const total = Math.max(1, Math.min(200, Math.floor(candidate.total)));
    const score = Math.max(0, Math.min(total, Math.floor(candidate.score)));
    const pct = Math.max(0, Math.min(100, Math.round(candidate.pct)));
    return { score, total, pct };
  }
  return undefined;
}

export function sanitizeQuizBestMap(raw: unknown): QuizBestMap {
  if (!raw || typeof raw !== 'object') return {};
  const parsed = raw as Record<string, unknown>;
  const next: QuizBestMap = {};

  const legacy = parseBestRecord(parsed);
  if (legacy) {
    const legacyMode: QuizMode = legacy.total === 10 ? 'quick10' : 'all';
    next[makeQuizBestKey('all', legacyMode, 'standard')] = legacy;
    return next;
  }

  let count = 0;
  for (const [key, val] of Object.entries(parsed)) {
    if (count >= 40) break;
    const rec = parseBestRecord(val);
    if (!rec) continue;
    const normalizedKey =
      key === 'all' || key === 'quick10' ? makeQuizBestKey('all', key, 'standard') : key;
    if (!parseQuizBestKey(normalizedKey)) continue;
    next[normalizedKey] = rec;
    count += 1;
  }
  return next;
}

export function readQuizBestScores(): QuizBestMap {
  try {
    const raw = window.localStorage.getItem(QUIZ_BEST_KEY);
    if (!raw) return {};
    return sanitizeQuizBestMap(JSON.parse(raw));
  } catch {
    return {};
  }
}

export function writeQuizBestScores(map: QuizBestMap, emit = true): void {
  const clean = sanitizeQuizBestMap(map);
  try {
    window.localStorage.setItem(QUIZ_BEST_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage errors
  }
  if (emit && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(QUIZ_BEST_CHANGED_EVENT));
  }
}

export function isBetterQuizRecord(
  candidate: QuizBestRecord,
  existing?: QuizBestRecord
): boolean {
  if (!existing) return true;
  if (candidate.pct !== existing.pct) return candidate.pct > existing.pct;
  return candidate.score > existing.score;
}

export function mergeQuizBestMaps(localMap: QuizBestMap, cloudMap: QuizBestMap): QuizBestMap {
  const merged: QuizBestMap = { ...sanitizeQuizBestMap(cloudMap) };
  for (const [k, localRec] of Object.entries(sanitizeQuizBestMap(localMap))) {
    if (isBetterQuizRecord(localRec, merged[k])) {
      merged[k] = localRec;
    }
  }
  return sanitizeQuizBestMap(merged);
}

// ============================================================================
// Firestore Community Trivia Leaderboard Service
// ============================================================================

export function makeLeaderboardEntryId(
  uid: string,
  category: QuizCategoryFilter,
  mode: QuizMode,
  difficulty: QuizDifficulty
): string {
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return `${safeUid}__${category}__${mode}__${difficulty}`;
}

export async function fetchQuizLeaderboard(): Promise<QuizLeaderboardEntry[]> {
  const path = 'quizLeaderboard';
  try {
    const q = query(
      collection(db, path),
      orderBy('pct', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    const entries: QuizLeaderboardEntry[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (
        typeof data.uid === 'string' &&
        typeof data.displayName === 'string' &&
        typeof data.score === 'number' &&
        typeof data.total === 'number' &&
        typeof data.pct === 'number' &&
        VALID_CATEGORIES.has(String(data.category)) &&
        VALID_MODES.has(String(data.mode)) &&
        VALID_DIFFICULTIES.has(String(data.difficulty))
      ) {
        entries.push({
          id: docSnap.id,
          uid: data.uid,
          displayName: data.displayName,
          category: data.category as QuizCategoryFilter,
          mode: data.mode as QuizMode,
          difficulty: data.difficulty as QuizDifficulty,
          score: data.score,
          total: data.total,
          pct: data.pct,
          updatedAtMs:
            data.updatedAt && typeof data.updatedAt.toMillis === 'function'
              ? data.updatedAt.toMillis()
              : undefined,
        });
      }
    });

    return entries.sort((a, b) => {
      if (b.pct !== a.pct) return b.pct - a.pct;
      if (b.score !== a.score) return b.score - a.score;
      return (a.updatedAtMs ?? 0) - (b.updatedAtMs ?? 0);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertQuizLeaderboardEntry(params: {
  uid: string;
  displayName: string;
  category: QuizCategoryFilter;
  mode: QuizMode;
  difficulty: QuizDifficulty;
  score: number;
  total: number;
  pct: number;
}): Promise<void> {
  const entryId = makeLeaderboardEntryId(
    params.uid,
    params.category,
    params.mode,
    params.difficulty
  );
  const path = `quizLeaderboard/${entryId}`;
  const ref = doc(db, 'quizLeaderboard', entryId);

  const safeName = params.displayName.trim().slice(0, 60) || 'Tiger Fan';
  const safeTotal = Math.max(1, Math.min(200, Math.floor(params.total)));
  const safeScore = Math.max(0, Math.min(safeTotal, Math.floor(params.score)));
  const safePct = Math.max(0, Math.min(100, Math.round(params.pct)));

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const prevData = existing.data();
      const prevRec = parseBestRecord(prevData);
      const nextRec: QuizBestRecord = { score: safeScore, total: safeTotal, pct: safePct };
      const shouldReplaceScore = isBetterQuizRecord(nextRec, prevRec);
      await updateDoc(ref, {
        displayName: safeName,
        score: shouldReplaceScore ? safeScore : (prevRec?.score ?? safeScore),
        total: shouldReplaceScore ? safeTotal : (prevRec?.total ?? safeTotal),
        pct: shouldReplaceScore ? safePct : (prevRec?.pct ?? safePct),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: entryId,
        uid: params.uid,
        displayName: safeName,
        category: params.category,
        mode: params.mode,
        difficulty: params.difficulty,
        score: safeScore,
        total: safeTotal,
        pct: safePct,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAllUserLeaderboardEntries(uid: string): Promise<number> {
  const path = 'quizLeaderboard';
  try {
    const q = query(collection(db, path), where('uid', '==', uid), limit(50));
    const snap = await getDocs(q);
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
    return snap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
