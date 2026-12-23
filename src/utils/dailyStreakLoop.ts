import { getLocalDateKey, getRecentDateKeys, loadGuessTigerStore } from './cricketMiniGames';

export type DailyMissionId = 'daily' | 'duel' | 'grid_or_quiz';

export interface DailyMissionDayRecord {
  missions: DailyMissionId[];
  perfectAwarded?: boolean;
}

export interface DailyStreakLoopStore {
  version: 1;
  currentStreak: number;
  bestStreak: number;
  shields: number;
  lastActiveDateKey: string | null;
  history: Record<string, DailyMissionDayRecord>;
  shieldUsedDates: string[];
}

export const DAILY_STREAK_CHANGED_EVENT = 'cricketer_bd_daily_streak_changed';
const STORAGE_KEY = 'cricketer_bd_daily_streak_loop_v1';
const MAX_SHIELDS = 2;
const ALL_MISSIONS: DailyMissionId[] = ['daily', 'duel', 'grid_or_quiz'];

const DEFAULT_STORE: DailyStreakLoopStore = {
  version: 1,
  currentStreak: 0,
  bestStreak: 0,
  shields: 0,
  lastActiveDateKey: null,
  history: {},
  shieldUsedDates: [],
};

function parseDateKey(dateKey: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function diffDaysBetween(olderKey: string, newerKey: string): number {
  const a = parseDateKey(olderKey);
  const b = parseDateKey(newerKey);
  if (a === null || b === null) return 0;
  return Math.round((b - a) / 86400000);
}

function getOffsetDateKey(daysOffset: number, base = new Date()): string {
  const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + daysOffset);
  return getLocalDateKey(dt);
}

function saveStore(store: DailyStreakLoopStore): void {
  try {
    const entries = Object.entries(store.history)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-45);
    const trimmed: DailyStreakLoopStore = {
      ...store,
      history: Object.fromEntries(entries),
      shieldUsedDates: store.shieldUsedDates.slice(-20),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    window.dispatchEvent(new CustomEvent(DAILY_STREAK_CHANGED_EVENT));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function loadDailyStreakLoopStore(): DailyStreakLoopStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STORE;
    const parsed = JSON.parse(raw) as Partial<DailyStreakLoopStore>;
    const history: Record<string, DailyMissionDayRecord> = {};
    if (parsed.history && typeof parsed.history === 'object') {
      for (const [k, v] of Object.entries(parsed.history)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k) && v && Array.isArray(v.missions)) {
          const clean = v.missions.filter((m): m is DailyMissionId =>
            ALL_MISSIONS.includes(m as DailyMissionId)
          );
          history[k] = {
            missions: Array.from(new Set(clean)),
            perfectAwarded: Boolean(v.perfectAwarded),
          };
        }
      }
    }

    const currentStreak =
      typeof parsed.currentStreak === 'number' && Number.isFinite(parsed.currentStreak)
        ? Math.max(0, Math.floor(parsed.currentStreak))
        : 0;
    const bestStreak =
      typeof parsed.bestStreak === 'number' && Number.isFinite(parsed.bestStreak)
        ? Math.max(currentStreak, Math.floor(parsed.bestStreak))
        : currentStreak;
    const shields =
      typeof parsed.shields === 'number' && Number.isFinite(parsed.shields)
        ? Math.max(0, Math.min(MAX_SHIELDS, Math.floor(parsed.shields)))
        : 0;
    const shieldUsedDates = Array.isArray(parsed.shieldUsedDates)
      ? parsed.shieldUsedDates.filter((d): d is string => /^\d{4}-\d{2}-\d{2}$/.test(String(d)))
      : [];

    return {
      version: 1,
      currentStreak,
      bestStreak,
      shields,
      lastActiveDateKey:
        typeof parsed.lastActiveDateKey === 'string' ? parsed.lastActiveDateKey : null,
      history,
      shieldUsedDates,
    };
  } catch {
    return DEFAULT_STORE;
  }
}

/**
 * Reconciles the unified daily streak store with today's existing Guess the Tiger store
 * and computes live view values without triggering unnecessary writes on render.
 */
export function getSyncedDailyStreakSnapshot(now = new Date()) {
  const todayKey = getLocalDateKey(now);
  const store = loadDailyStreakLoopStore();
  const guessStore = loadGuessTigerStore();

  const todayRecord = store.history[todayKey];
  const missionSet = new Set<DailyMissionId>(todayRecord?.missions ?? []);
  if (guessStore.dailyHistory[todayKey] || (guessStore.daily?.dateKey === todayKey && guessStore.daily.status !== 'playing')) {
    missionSet.add('daily');
  }

  // Compute effective live streak without mutating storage yet.
  let effectiveStreak = store.currentStreak;
  let effectiveShields = store.shields;
  let shieldAtRisk = false;

  if (store.lastActiveDateKey) {
    const gap = diffDaysBetween(store.lastActiveDateKey, todayKey);
    if (gap === 2 && !missionSet.size) {
      if (store.shields > 0) {
        shieldAtRisk = true;
      } else {
        effectiveStreak = 0;
      }
    } else if (gap > 2 && !missionSet.size) {
      effectiveStreak = 0;
    }
  }

  if (missionSet.size > 0 && store.lastActiveDateKey !== todayKey) {
    // Player finished daily via guessStore directly today; preview incremented streak.
    const gap = store.lastActiveDateKey ? diffDaysBetween(store.lastActiveDateKey, todayKey) : 99;
    if (gap === 1) {
      effectiveStreak = Math.max(1, store.currentStreak + 1);
    } else if (gap === 2 && store.shields > 0) {
      effectiveStreak = Math.max(1, store.currentStreak + 1);
      effectiveShields = Math.max(0, store.shields - 1);
    } else {
      effectiveStreak = Math.max(1, guessStore.dailyStreak > 0 ? 1 : 1);
    }
  } else if (effectiveStreak === 0 && guessStore.dailyStreak > 0) {
    effectiveStreak = guessStore.dailyStreak;
  }

  const recent7Dates = getRecentDateKeys(7, now).map((dateKey) => {
    const rec = store.history[dateKey];
    const missions = new Set<DailyMissionId>(rec?.missions ?? []);
    if (guessStore.dailyHistory[dateKey]) {
      missions.add('daily');
    }
    const usedShield = store.shieldUsedDates.includes(dateKey);
    return {
      dateKey,
      count: missions.size,
      isPerfect: missions.size >= ALL_MISSIONS.length,
      isToday: dateKey === todayKey,
      usedShield,
    };
  });

  const completedMissions = Array.from(missionSet);

  return {
    todayKey,
    currentStreak: effectiveStreak,
    bestStreak: Math.max(store.bestStreak, effectiveStreak, guessStore.bestDailyStreak),
    shields: effectiveShields,
    maxShields: MAX_SHIELDS,
    shieldAtRisk,
    completedMissions,
    completedCount: completedMissions.length,
    totalMissions: ALL_MISSIONS.length,
    isPerfectDay: completedMissions.length >= ALL_MISSIONS.length,
    recent7Dates,
  };
}

export function recordDailyMissionComplete(
  mission: DailyMissionId,
  now = new Date()
): DailyStreakLoopStore {
  const todayKey = getLocalDateKey(now);
  const store = loadDailyStreakLoopStore();
  const prevDay = store.history[todayKey] ?? { missions: [] };
  const missionSet = new Set<DailyMissionId>(prevDay.missions);

  const alreadyRecordedMission = missionSet.has(mission);
  missionSet.add(mission);

  let nextStreak = store.currentStreak;
  let nextBest = store.bestStreak;
  let nextShields = store.shields;
  let nextLastActive = store.lastActiveDateKey;
  const nextShieldDates = [...store.shieldUsedDates];

  if (store.lastActiveDateKey !== todayKey) {
    const gap = store.lastActiveDateKey ? diffDaysBetween(store.lastActiveDateKey, todayKey) : null;
    if (gap === 1) {
      nextStreak = Math.max(1, store.currentStreak + 1);
    } else if (gap === 2 && store.shields > 0) {
      // Auto-consume 1 Streak Shield to save the streak!
      nextShields = Math.max(0, store.shields - 1);
      nextStreak = Math.max(1, store.currentStreak + 1);
      const missedKey = getOffsetDateKey(-1, now);
      if (!nextShieldDates.includes(missedKey)) {
        nextShieldDates.push(missedKey);
      }
    } else {
      nextStreak = 1;
    }
    nextLastActive = todayKey;
    nextBest = Math.max(nextBest, nextStreak);
  } else if (nextStreak === 0) {
    nextStreak = 1;
    nextBest = Math.max(nextBest, 1);
  }

  let perfectAwarded = Boolean(prevDay.perfectAwarded);
  if (!perfectAwarded && missionSet.size >= ALL_MISSIONS.length) {
    perfectAwarded = true;
    nextShields = Math.min(MAX_SHIELDS, nextShields + 1);
  }

  // Skip write if nothing actually changed.
  if (
    alreadyRecordedMission &&
    store.lastActiveDateKey === nextLastActive &&
    store.currentStreak === nextStreak &&
    store.shields === nextShields &&
    Boolean(prevDay.perfectAwarded) === perfectAwarded
  ) {
    return store;
  }

  const nextStore: DailyStreakLoopStore = {
    version: 1,
    currentStreak: nextStreak,
    bestStreak: nextBest,
    shields: nextShields,
    lastActiveDateKey: nextLastActive,
    history: {
      ...store.history,
      [todayKey]: {
        missions: Array.from(missionSet),
        perfectAwarded,
      },
    },
    shieldUsedDates: nextShieldDates,
  };

  saveStore(nextStore);
  return nextStore;
}
