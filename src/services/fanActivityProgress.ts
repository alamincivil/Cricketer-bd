import { useCallback, useEffect, useState } from 'react';
import type { QuizCategoryFilter, QuizDifficulty, QuizMode } from '../utils/quizStorage';

const QUIZ_PROGRESS_KEY = 'cricketer_bd_quiz_progress_v1';
const DEBATE_BOOKMARKS_KEY = 'cricketer_bd_debate_bookmarks_v1';
const ARCADE_LOCAL_STATS_KEY = 'cricketer_bd_arcade_local_stats_v1';

export const QUIZ_PROGRESS_EVENT = 'cricketer_bd:quiz_progress_changed';
export const DEBATE_BOOKMARKS_EVENT = 'cricketer_bd:debate_bookmarks_changed';
export const ARCADE_LOCAL_STATS_EVENT = 'cricketer_bd:arcade_local_stats_changed';

export const MAX_QUIZ_HISTORY = 10;
export const QUIZ_PASS_PCT = 70;
export const STREAK_MILESTONES = [3, 7, 14, 30, 50, 100, 365] as const;

export type LocalArcadeGameId = 'grid' | 'guess' | 'duel';

export interface QuizHistoryEntry {
  id: string;
  timestamp: number;
  category: QuizCategoryFilter;
  mode: QuizMode;
  difficulty: QuizDifficulty;
  score: number;
  total: number;
  pct: number;
  isMissedPractice?: boolean;
}

export interface QuizProgressStore {
  history: QuizHistoryEntry[];
  missedIds: string[];
  passStreak: number;
  bestPassStreak: number;
}

export interface LocalArcadeGameStat {
  plays: number;
  bestScore: number;
  lastPlayedAt: number | null;
}

export type LocalArcadeStatsMap = Record<LocalArcadeGameId, LocalArcadeGameStat>;

const DEFAULT_QUIZ_PROGRESS: QuizProgressStore = {
  history: [],
  missedIds: [],
  passStreak: 0,
  bestPassStreak: 0,
};

const DEFAULT_ARCADE_STATS: LocalArcadeStatsMap = {
  grid: { plays: 0, bestScore: 0, lastPlayedAt: null },
  guess: { plays: 0, bestScore: 0, lastPlayedAt: null },
  duel: { plays: 0, bestScore: 0, lastPlayedAt: null },
};

function safeDispatch(eventName: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(eventName));
  }
}

export function loadQuizProgress(): QuizProgressStore {
  if (typeof window === 'undefined') return DEFAULT_QUIZ_PROGRESS;
  try {
    const raw = window.localStorage.getItem(QUIZ_PROGRESS_KEY);
    if (!raw) return DEFAULT_QUIZ_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<QuizProgressStore>;
    const history = Array.isArray(parsed.history)
      ? parsed.history
          .filter(
            (item): item is QuizHistoryEntry =>
              Boolean(item) &&
              typeof item.id === 'string' &&
              typeof item.score === 'number' &&
              typeof item.total === 'number' &&
              typeof item.pct === 'number'
          )
          .slice(0, MAX_QUIZ_HISTORY)
      : [];
    const missedIds = Array.isArray(parsed.missedIds)
      ? Array.from(
          new Set(parsed.missedIds.filter((id): id is string => typeof id === 'string' && id.length > 0))
        ).slice(0, 60)
      : [];
    const passStreak =
      typeof parsed.passStreak === 'number' && Number.isFinite(parsed.passStreak)
        ? Math.max(0, Math.floor(parsed.passStreak))
        : 0;
    const bestPassStreak =
      typeof parsed.bestPassStreak === 'number' && Number.isFinite(parsed.bestPassStreak)
        ? Math.max(passStreak, Math.floor(parsed.bestPassStreak))
        : passStreak;
    return { history, missedIds, passStreak, bestPassStreak };
  } catch {
    return DEFAULT_QUIZ_PROGRESS;
  }
}

function saveQuizProgress(store: QuizProgressStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      QUIZ_PROGRESS_KEY,
      JSON.stringify({
        history: store.history.slice(0, MAX_QUIZ_HISTORY),
        missedIds: Array.from(new Set(store.missedIds)).slice(0, 60),
        passStreak: store.passStreak,
        bestPassStreak: store.bestPassStreak,
      })
    );
    safeDispatch(QUIZ_PROGRESS_EVENT);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function recordQuizRound(params: {
  category: QuizCategoryFilter;
  mode: QuizMode;
  difficulty: QuizDifficulty;
  score: number;
  total: number;
  pct: number;
  correctQuestionIds: string[];
  missedQuestionIds: string[];
  isMissedPractice?: boolean;
}): QuizProgressStore {
  const prev = loadQuizProgress();
  const entry: QuizHistoryEntry = {
    id: `qr-${Date.now()}`,
    timestamp: Date.now(),
    category: params.category,
    mode: params.mode,
    difficulty: params.difficulty,
    score: params.score,
    total: params.total,
    pct: params.pct,
    isMissedPractice: Boolean(params.isMissedPractice),
  };

  const correctSet = new Set(params.correctQuestionIds);
  const nextMissed = Array.from(
    new Set([
      ...prev.missedIds.filter((id) => !correctSet.has(id)),
      ...params.missedQuestionIds,
    ])
  ).slice(0, 60);

  const passed = params.pct >= QUIZ_PASS_PCT;
  const passStreak = passed ? prev.passStreak + 1 : 0;
  const bestPassStreak = Math.max(prev.bestPassStreak, passStreak);

  const next: QuizProgressStore = {
    history: [entry, ...prev.history].slice(0, MAX_QUIZ_HISTORY),
    missedIds: nextMissed,
    passStreak,
    bestPassStreak,
  };
  saveQuizProgress(next);
  return next;
}

export function clearQuizHistory(): QuizProgressStore {
  const prev = loadQuizProgress();
  const next: QuizProgressStore = {
    ...prev,
    history: [],
    passStreak: 0,
  };
  saveQuizProgress(next);
  return next;
}

export function clearMissedQuestions(): QuizProgressStore {
  const prev = loadQuizProgress();
  const next: QuizProgressStore = {
    ...prev,
    missedIds: [],
  };
  saveQuizProgress(next);
  return next;
}

export function useQuizProgress() {
  const [progress, setProgress] = useState<QuizProgressStore>(() => loadQuizProgress());

  useEffect(() => {
    const sync = () => setProgress(loadQuizProgress());
    window.addEventListener(QUIZ_PROGRESS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(QUIZ_PROGRESS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const averagePct =
    progress.history.length > 0
      ? Math.round(
          progress.history.reduce((sum, item) => sum + item.pct, 0) / progress.history.length
        )
      : 0;

  return {
    progress,
    averagePct,
    missedCount: progress.missedIds.length,
    clearHistory: clearQuizHistory,
    clearMissed: clearMissedQuestions,
  };
}

// ============================================================================
// Debate Bookmarks (client-side localStorage only)
// ============================================================================

function loadDebateBookmarkIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DEBATE_BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string' && id.length > 0)
      : [];
  } catch {
    return [];
  }
}

function saveDebateBookmarkIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEBATE_BOOKMARKS_KEY, JSON.stringify(Array.from(new Set(ids))));
    safeDispatch(DEBATE_BOOKMARKS_EVENT);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function useDebateBookmarks() {
  const [ids, setIds] = useState<string[]>(() => loadDebateBookmarkIds());

  useEffect(() => {
    const sync = () => setIds(loadDebateBookmarkIds());
    window.addEventListener(DEBATE_BOOKMARKS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DEBATE_BOOKMARKS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggle = useCallback((id: string) => {
    const current = loadDebateBookmarkIds();
    const next = current.includes(id)
      ? current.filter((item) => item !== id)
      : [id, ...current];
    saveDebateBookmarkIds(next);
    setIds(next);
  }, []);

  const isSaved = useCallback((id: string) => ids.includes(id), [ids]);

  return { ids, count: ids.length, toggle, isSaved };
}

// ============================================================================
// Local Arcade Personal Bests & Session Counts (zero Firestore)
// ============================================================================

function sanitizeGameStat(raw: unknown): LocalArcadeGameStat {
  if (!raw || typeof raw !== 'object') {
    return { plays: 0, bestScore: 0, lastPlayedAt: null };
  }
  const c = raw as Partial<LocalArcadeGameStat>;
  return {
    plays:
      typeof c.plays === 'number' && Number.isFinite(c.plays) ? Math.max(0, Math.floor(c.plays)) : 0,
    bestScore:
      typeof c.bestScore === 'number' && Number.isFinite(c.bestScore)
        ? Math.max(0, Math.floor(c.bestScore))
        : 0,
    lastPlayedAt:
      typeof c.lastPlayedAt === 'number' && Number.isFinite(c.lastPlayedAt)
        ? c.lastPlayedAt
        : null,
  };
}

export function loadLocalArcadeStats(): LocalArcadeStatsMap {
  if (typeof window === 'undefined') return DEFAULT_ARCADE_STATS;
  try {
    const raw = window.localStorage.getItem(ARCADE_LOCAL_STATS_KEY);
    if (!raw) return DEFAULT_ARCADE_STATS;
    const parsed = JSON.parse(raw) as Partial<Record<LocalArcadeGameId, unknown>>;
    return {
      grid: sanitizeGameStat(parsed.grid),
      guess: sanitizeGameStat(parsed.guess),
      duel: sanitizeGameStat(parsed.duel),
    };
  } catch {
    return DEFAULT_ARCADE_STATS;
  }
}

export function recordLocalArcadeRun(game: LocalArcadeGameId, score: number): LocalArcadeStatsMap {
  const prev = loadLocalArcadeStats();
  const safeScore = Number.isFinite(score) ? Math.max(0, Math.floor(score)) : 0;
  const current = prev[game];
  const next: LocalArcadeStatsMap = {
    ...prev,
    [game]: {
      plays: current.plays + 1,
      bestScore: Math.max(current.bestScore, safeScore),
      lastPlayedAt: Date.now(),
    },
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ARCADE_LOCAL_STATS_KEY, JSON.stringify(next));
      safeDispatch(ARCADE_LOCAL_STATS_EVENT);
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }
  return next;
}

export function useLocalArcadeStats() {
  const [stats, setStats] = useState<LocalArcadeStatsMap>(() => loadLocalArcadeStats());

  useEffect(() => {
    const sync = () => setStats(loadLocalArcadeStats());
    window.addEventListener(ARCADE_LOCAL_STATS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ARCADE_LOCAL_STATS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const totalPlays = stats.grid.plays + stats.guess.plays + stats.duel.plays;

  return { stats, totalPlays, recordRun: recordLocalArcadeRun };
}

// ============================================================================
// Daily Streak Helpers
// ============================================================================

export function getNextStreakMilestone(streak: number) {
  const safe = Math.max(0, Math.floor(streak));
  let prev = 0;
  let next: number = STREAK_MILESTONES[STREAK_MILESTONES.length - 1];
  for (const m of STREAK_MILESTONES) {
    if (safe < m) {
      next = m;
      break;
    }
    prev = m;
  }
  const reachedMax = safe >= STREAK_MILESTONES[STREAK_MILESTONES.length - 1];
  const span = Math.max(1, next - prev);
  const progressPct = reachedMax
    ? 100
    : Math.max(4, Math.min(100, Math.round(((safe - prev) / span) * 100)));
  return {
    current: safe,
    prev,
    next,
    daysLeft: reachedMax ? 0 : Math.max(0, next - safe),
    progressPct,
    reachedMax,
  };
}

export function getAverageGuessesFromDistribution(dist: number[]): number | null {
  let totalSolves = 0;
  let weighted = 0;
  dist.forEach((count, idx) => {
    if (count > 0) {
      totalSolves += count;
      weighted += count * (idx + 1);
    }
  });
  if (totalSolves === 0) return null;
  return weighted / totalSolves;
}
