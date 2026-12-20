import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

export interface AnalyticsDailyRecord {
  date: string;
  totalViews: number;
  pageViews: Record<string, number>;
  playerViews: Record<string, number>;
  searches: Record<string, number>;
  zeroSearches: Record<string, number>;
  comparisons: number;
  quizStarts: number;
  quizCompletes: number;
  quizScoreSum: number;
  mapClicks?: number;
  districtClicks?: Record<string, number>;
  dreamXiShares?: number;
  statCardDownloads?: number;
}

const VALID_PAGE_KEYS = new Set([
  'home',
  'players',
  'player_detail',
  'captains',
  'leaders',
  'records',
  'caps',
  'fixtures',
  'debates',
  'daily',
  'compare',
  'milestones',
  'matches',
  'tournaments',
  'domestic',
  'venues',
  'districts',
  'era',
  'games',
  'quiz',
  'fanzone',
  'passport',
  'rivalries',
  'partnerships',
  'honors',
  'tigresses',
  'thrillers',
  'jerseys',
  'cabinet',
  'about',
]);

export function getTodayDateId(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function mapPathToPageKey(pathname: string): string | null {
  if (pathname.startsWith('/admin')) return null;
  if (pathname === '/') return 'home';
  if (pathname === '/players') return 'players';
  if (pathname.startsWith('/players/')) return 'player_detail';
  if (pathname === '/captains') return 'captains';
  if (pathname === '/leaders') return 'leaders';
  if (pathname === '/records') return 'records';
  if (pathname === '/caps') return 'caps';
  if (pathname === '/fixtures') return 'fixtures';
  if (pathname === '/debates') return 'debates';
  if (pathname === '/daily') return 'daily';
  if (pathname === '/compare') return 'compare';
  if (pathname === '/milestones') return 'milestones';
  if (pathname === '/matches' || pathname.startsWith('/matches/')) return 'matches';
  if (pathname === '/tournaments' || pathname.startsWith('/tournaments/')) return 'tournaments';
  if (pathname === '/domestic' || pathname.startsWith('/domestic/')) return 'domestic';
  if (pathname === '/venues' || pathname.startsWith('/venues/')) return 'venues';
  if (pathname.startsWith('/districts')) return 'districts';
  if (pathname.startsWith('/era')) return 'era';
  if (pathname === '/games' || pathname.startsWith('/games/')) return 'games';
  if (pathname === '/quiz') return 'quiz';
  if (pathname === '/fanzone') return 'fanzone';
  if (pathname === '/passport') return 'passport';
  if (pathname === '/rivalries' || pathname.startsWith('/rivalries/')) return 'rivalries';
  if (pathname === '/partnerships' || pathname.startsWith('/partnerships/')) return 'partnerships';
  if (pathname === '/honors' || pathname.startsWith('/honors/')) return 'honors';
  if (pathname === '/tigresses' || pathname.startsWith('/tigresses/')) return 'tigresses';
  if (pathname === '/thrillers' || pathname.startsWith('/thrillers/')) return 'thrillers';
  if (pathname === '/jerseys' || pathname.startsWith('/jerseys/')) return 'jerseys';
  if (pathname === '/cabinet' || pathname.startsWith('/cabinet/')) return 'cabinet';
  if (pathname === '/about') return 'about';
  return null;
}

function sanitizeMapKey(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
}

function wasTrackedInSession(sessionKey: string): boolean {
  try {
    if (typeof sessionStorage === 'undefined') return false;
    if (sessionStorage.getItem(sessionKey)) return true;
    sessionStorage.setItem(sessionKey, '1');
    return false;
  } catch {
    return false;
  }
}

let analyticsWriteQueue: Promise<void> = Promise.resolve();

async function applyDailyUpdate(
  updateFields: Record<string, unknown>,
  createBaseOverrides: Record<string, unknown>
): Promise<void> {
  analyticsWriteQueue = analyticsWriteQueue.then(async () => {
    const dateId = getTodayDateId();
    const ref = doc(db, 'analyticsDaily', dateId);

    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          date: dateId,
          totalViews: 0,
          pageViews: {},
          playerViews: {},
          searches: {},
          zeroSearches: {},
          comparisons: 0,
          quizStarts: 0,
          quizCompletes: 0,
          quizScoreSum: 0,
          mapClicks: 0,
          districtClicks: {},
          dreamXiShares: 0,
          statCardDownloads: 0,
          ...createBaseOverrides,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          ...updateFields,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      // Analytics must never crash public visitor navigation
      console.warn('[Analytics] Skipped counter update:', err instanceof Error ? err.message : err);
    }
  });
  return analyticsWriteQueue;
}

export async function trackPageView(pathname: string): Promise<void> {
  const pageKey = mapPathToPageKey(pathname);
  if (!pageKey || !VALID_PAGE_KEYS.has(pageKey)) return;

  const dateId = getTodayDateId();
  if (wasTrackedInSession(`cbd_pv_${dateId}_${pathname}`)) return;

  await applyDailyUpdate(
    {
      totalViews: increment(1),
      [`pageViews.${pageKey}`]: increment(1),
    },
    {
      totalViews: 1,
      pageViews: { [pageKey]: 1 },
    }
  );
}

export async function trackPlayerView(playerId: string): Promise<void> {
  const safeKey = sanitizeMapKey(playerId);
  if (!safeKey) return;

  const dateId = getTodayDateId();
  if (wasTrackedInSession(`cbd_plv_${dateId}_${safeKey}`)) return;

  await applyDailyUpdate(
    {
      [`playerViews.${safeKey}`]: increment(1),
    },
    {
      playerViews: { [safeKey]: 1 },
    }
  );
}

export async function trackSearchQuery(queryText: string, resultCount: number): Promise<void> {
  const safeKey = sanitizeMapKey(queryText);
  if (!safeKey || safeKey.length < 2) return;

  const dateId = getTodayDateId();
  if (wasTrackedInSession(`cbd_sq_${dateId}_${safeKey}`)) return;

  const updateFields: Record<string, unknown> = {
    [`searches.${safeKey}`]: increment(1),
  };
  const createOverrides: Record<string, unknown> = {
    searches: { [safeKey]: 1 },
  };

  if (resultCount === 0) {
    updateFields[`zeroSearches.${safeKey}`] = increment(1);
    createOverrides.zeroSearches = { [safeKey]: 1 };
  }

  await applyDailyUpdate(updateFields, createOverrides);
}

export async function trackComparison(playerAId: string, playerBId: string): Promise<void> {
  const dateId = getTodayDateId();
  const pairKey = [playerAId, playerBId].sort().join('__');
  if (wasTrackedInSession(`cbd_cmp_${dateId}_${pairKey}`)) return;

  await applyDailyUpdate(
    {
      comparisons: increment(1),
    },
    {
      comparisons: 1,
    }
  );
}

export async function trackQuizStart(): Promise<void> {
  const dateId = getTodayDateId();
  if (wasTrackedInSession(`cbd_qs_${dateId}_${Math.floor(Date.now() / 60000)}`)) return;

  await applyDailyUpdate(
    {
      quizStarts: increment(1),
    },
    {
      quizStarts: 1,
    }
  );
}

const MAX_QUIZ_SCORE_PER_SUBMISSION = 200;

export async function trackQuizComplete(score: number, totalQuestions?: number): Promise<void> {
  const upperBound =
    totalQuestions && totalQuestions > 0
      ? Math.min(MAX_QUIZ_SCORE_PER_SUBMISSION, Math.round(totalQuestions))
      : MAX_QUIZ_SCORE_PER_SUBMISSION;
  const safeScore = Math.max(0, Math.min(upperBound, Math.round(score)));
  await applyDailyUpdate(
    {
      quizCompletes: increment(1),
      quizScoreSum: increment(safeScore),
    },
    {
      quizCompletes: 1,
      quizScoreSum: safeScore,
    }
  );
}

export async function trackMapDistrictClick(district: string): Promise<void> {
  const safeKey = sanitizeMapKey(district);
  if (!safeKey) return;

  const dateId = getTodayDateId();
  if (wasTrackedInSession(`cbd_mc_${dateId}_${safeKey}`)) return;

  await applyDailyUpdate(
    {
      mapClicks: increment(1),
      [`districtClicks.${safeKey}`]: increment(1),
    },
    {
      mapClicks: 1,
      districtClicks: { [safeKey]: 1 },
    }
  );
}

export async function trackDreamXiShare(mode: string, squadKey?: string): Promise<void> {
  const dateId = getTodayDateId();
  const safeKey = sanitizeMapKey(squadKey || mode || 'all_time') || 'all_time';
  if (wasTrackedInSession(`cbd_dxs_${dateId}_${safeKey}`)) return;

  await applyDailyUpdate(
    {
      dreamXiShares: increment(1),
    },
    {
      dreamXiShares: 1,
    }
  );
}

export async function trackStatCardDownload(cardKey: string): Promise<void> {
  const dateId = getTodayDateId();
  const safeKey = sanitizeMapKey(cardKey || 'card') || 'card';
  if (wasTrackedInSession(`cbd_scd_${dateId}_${safeKey}`)) return;

  await applyDailyUpdate(
    {
      statCardDownloads: increment(1),
    },
    {
      statCardDownloads: 1,
    }
  );
}

export async function fetchAnalyticsDaily(daysLimit: number = 30): Promise<AnalyticsDailyRecord[]> {
  const path = 'analyticsDaily';
  try {
    const q = query(
      collection(db, path),
      orderBy('date', 'desc'),
      limit(Math.min(Math.max(daysLimit, 1), 90))
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => d.data() as AnalyticsDailyRecord);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
