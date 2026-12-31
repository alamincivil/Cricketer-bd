import {
  collection,
  doc,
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
import {
  getCachedValue,
  isFirestoreNotFoundError,
  setCachedValue,
} from './firestoreCache';
import { recordFirestoreOp } from './firestoreMetrics';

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

interface PendingAnalyticsBatch {
  dateId: string;
  totalViews: number;
  pageViews: Record<string, number>;
  playerViews: Record<string, number>;
  searches: Record<string, number>;
  zeroSearches: Record<string, number>;
  comparisons: number;
  quizStarts: number;
  quizCompletes: number;
  quizScoreSum: number;
  mapClicks: number;
  districtClicks: Record<string, number>;
  dreamXiShares: number;
  statCardDownloads: number;
}

const FLUSH_INTERVAL_MS = 60_000;
const ANALYTICS_READ_TTL_MS = 5 * 60_000;
const ANALYTICS_CACHE_KEY = 'analytics_daily_superset';

let pendingBatch: PendingAnalyticsBatch | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let analyticsWriteQueue: Promise<void> = Promise.resolve();
let lifecycleListenersAttached = false;

function createEmptyBatch(dateId: string): PendingAnalyticsBatch {
  return {
    dateId,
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
  };
}

function ensureLifecycleListeners(): void {
  if (lifecycleListenersAttached || typeof window === 'undefined') return;
  lifecycleListenersAttached = true;

  const handleHideOrUnload = () => {
    void flushPendingAnalytics();
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      handleHideOrUnload();
    }
  });
  window.addEventListener('pagehide', handleHideOrUnload);
}

function getPendingBatch(): PendingAnalyticsBatch {
  const today = getTodayDateId();
  if (pendingBatch && pendingBatch.dateId !== today) {
    // Day rolled over — flush previous day's batch before starting a new one
    void flushPendingAnalytics();
  }
  if (!pendingBatch) {
    pendingBatch = createEmptyBatch(today);
  }
  return pendingBatch;
}

function scheduleFlush(): void {
  ensureLifecycleListeners();
  if (flushTimer !== null) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushPendingAnalytics();
  }, FLUSH_INTERVAL_MS);
}

function hasBatchData(batch: PendingAnalyticsBatch): boolean {
  return (
    batch.totalViews > 0 ||
    batch.comparisons > 0 ||
    batch.quizStarts > 0 ||
    batch.quizCompletes > 0 ||
    batch.quizScoreSum > 0 ||
    batch.mapClicks > 0 ||
    batch.dreamXiShares > 0 ||
    batch.statCardDownloads > 0 ||
    Object.keys(batch.pageViews).length > 0 ||
    Object.keys(batch.playerViews).length > 0 ||
    Object.keys(batch.searches).length > 0 ||
    Object.keys(batch.zeroSearches).length > 0 ||
    Object.keys(batch.districtClicks).length > 0
  );
}

function buildBatchUpdateFields(batch: PendingAnalyticsBatch): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  if (batch.totalViews > 0) fields.totalViews = increment(batch.totalViews);
  if (batch.comparisons > 0) fields.comparisons = increment(batch.comparisons);
  if (batch.quizStarts > 0) fields.quizStarts = increment(batch.quizStarts);
  if (batch.quizCompletes > 0) fields.quizCompletes = increment(batch.quizCompletes);
  if (batch.quizScoreSum > 0) fields.quizScoreSum = increment(batch.quizScoreSum);
  if (batch.mapClicks > 0) fields.mapClicks = increment(batch.mapClicks);
  if (batch.dreamXiShares > 0) fields.dreamXiShares = increment(batch.dreamXiShares);
  if (batch.statCardDownloads > 0) fields.statCardDownloads = increment(batch.statCardDownloads);

  for (const [k, v] of Object.entries(batch.pageViews)) {
    if (v > 0) fields[`pageViews.${k}`] = increment(v);
  }
  for (const [k, v] of Object.entries(batch.playerViews)) {
    if (v > 0) fields[`playerViews.${k}`] = increment(v);
  }
  for (const [k, v] of Object.entries(batch.searches)) {
    if (v > 0) fields[`searches.${k}`] = increment(v);
  }
  for (const [k, v] of Object.entries(batch.zeroSearches)) {
    if (v > 0) fields[`zeroSearches.${k}`] = increment(v);
  }
  for (const [k, v] of Object.entries(batch.districtClicks)) {
    if (v > 0) fields[`districtClicks.${k}`] = increment(v);
  }

  return fields;
}

/**
 * Flushes all buffered analytics events for the session in a single Firestore
 * write without a preceding getDoc() read (falls back to setDoc only on the
 * first write of a new day when the document does not yet exist).
 */
export async function flushPendingAnalytics(): Promise<void> {
  if (flushTimer !== null) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (!pendingBatch || !hasBatchData(pendingBatch)) return;

  const batch = pendingBatch;
  pendingBatch = null;

  analyticsWriteQueue = analyticsWriteQueue.then(async () => {
    const ref = doc(db, 'analyticsDaily', batch.dateId);
    const updateFields = buildBatchUpdateFields(batch);

    try {
      await updateDoc(ref, {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
      recordFirestoreOp({
        component: 'Analytics / DailyBatch',
        category: 'Analytics',
        op: 'write',
        count: 1,
        detail: `Flushed batch (${batch.dateId})`,
      });
      recordFirestoreOp({
        component: 'Analytics / DailyBatch',
        category: 'Analytics',
        op: 'saved_read',
        count: 1,
        detail: 'Skipped pre-read getDoc()',
      });
    } catch (err) {
      if (isFirestoreNotFoundError(err)) {
        try {
          await setDoc(ref, {
            date: batch.dateId,
            totalViews: batch.totalViews,
            pageViews: batch.pageViews,
            playerViews: batch.playerViews,
            searches: batch.searches,
            zeroSearches: batch.zeroSearches,
            comparisons: batch.comparisons,
            quizStarts: batch.quizStarts,
            quizCompletes: batch.quizCompletes,
            quizScoreSum: batch.quizScoreSum,
            mapClicks: batch.mapClicks,
            districtClicks: batch.districtClicks,
            dreamXiShares: batch.dreamXiShares,
            statCardDownloads: batch.statCardDownloads,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          recordFirestoreOp({
            component: 'Analytics / DailyBatch',
            category: 'Analytics',
            op: 'write',
            count: 1,
            detail: `Created daily doc (${batch.dateId})`,
          });
        } catch (createErr) {
          console.warn(
            '[Analytics] Skipped daily create:',
            createErr instanceof Error ? createErr.message : createErr
          );
        }
        return;
      }

      // Analytics must never crash public visitor navigation
      console.warn(
        '[Analytics] Skipped counter update:',
        err instanceof Error ? err.message : err
      );
    }
  });

  return analyticsWriteQueue;
}

export async function trackPageView(pathname: string): Promise<void> {
  const pageKey = mapPathToPageKey(pathname);
  if (!pageKey || !VALID_PAGE_KEYS.has(pageKey)) return;

  const dateId = getTodayDateId();
  if (wasTrackedInSession(`cbd_pv_${dateId}_${pathname}`)) return;

  const batch = getPendingBatch();
  batch.totalViews += 1;
  batch.pageViews[pageKey] = (batch.pageViews[pageKey] || 0) + 1;
  scheduleFlush();
}

export async function trackPlayerView(playerId: string): Promise<void> {
  const safeKey = sanitizeMapKey(playerId);
  if (!safeKey) return;

  const dateId = getTodayDateId();
  if (wasTrackedInSession(`cbd_plv_${dateId}_${safeKey}`)) return;

  const batch = getPendingBatch();
  batch.playerViews[safeKey] = (batch.playerViews[safeKey] || 0) + 1;
  scheduleFlush();
}

export async function trackSearchQuery(queryText: string, resultCount: number): Promise<void> {
  const safeKey = sanitizeMapKey(queryText);
  if (!safeKey || safeKey.length < 2) return;

  const dateId = getTodayDateId();
  if (wasTrackedInSession(`cbd_sq_${dateId}_${safeKey}`)) return;

  const batch = getPendingBatch();
  batch.searches[safeKey] = (batch.searches[safeKey] || 0) + 1;
  if (resultCount === 0) {
    batch.zeroSearches[safeKey] = (batch.zeroSearches[safeKey] || 0) + 1;
  }
  scheduleFlush();
}

export async function trackComparison(playerAId: string, playerBId: string): Promise<void> {
  const dateId = getTodayDateId();
  const pairKey = [playerAId, playerBId].sort().join('__');
  if (wasTrackedInSession(`cbd_cmp_${dateId}_${pairKey}`)) return;

  const batch = getPendingBatch();
  batch.comparisons += 1;
  scheduleFlush();
}

export async function trackQuizStart(): Promise<void> {
  const dateId = getTodayDateId();
  if (wasTrackedInSession(`cbd_qs_${dateId}_${Math.floor(Date.now() / 60000)}`)) return;

  const batch = getPendingBatch();
  batch.quizStarts += 1;
  scheduleFlush();
}

const MAX_QUIZ_SCORE_PER_SUBMISSION = 200;

export async function trackQuizComplete(score: number, totalQuestions?: number): Promise<void> {
  const upperBound =
    totalQuestions && totalQuestions > 0
      ? Math.min(MAX_QUIZ_SCORE_PER_SUBMISSION, Math.round(totalQuestions))
      : MAX_QUIZ_SCORE_PER_SUBMISSION;
  const safeScore = Math.max(0, Math.min(upperBound, Math.round(score)));

  const batch = getPendingBatch();
  batch.quizCompletes += 1;
  batch.quizScoreSum += safeScore;
  scheduleFlush();
}

export async function trackMapDistrictClick(district: string): Promise<void> {
  const safeKey = sanitizeMapKey(district);
  if (!safeKey) return;

  const dateId = getTodayDateId();
  if (wasTrackedInSession(`cbd_mc_${dateId}_${safeKey}`)) return;

  const batch = getPendingBatch();
  batch.mapClicks += 1;
  batch.districtClicks[safeKey] = (batch.districtClicks[safeKey] || 0) + 1;
  scheduleFlush();
}

export async function trackDreamXiShare(mode: string, squadKey?: string): Promise<void> {
  const dateId = getTodayDateId();
  const safeKey = sanitizeMapKey(squadKey || mode || 'all_time') || 'all_time';
  if (wasTrackedInSession(`cbd_dxs_${dateId}_${safeKey}`)) return;

  const batch = getPendingBatch();
  batch.dreamXiShares += 1;
  scheduleFlush();
}

export async function trackStatCardDownload(cardKey: string): Promise<void> {
  const dateId = getTodayDateId();
  const safeKey = sanitizeMapKey(cardKey || 'card') || 'card';
  if (wasTrackedInSession(`cbd_scd_${dateId}_${safeKey}`)) return;

  const batch = getPendingBatch();
  batch.statCardDownloads += 1;
  scheduleFlush();
}

interface CachedAnalyticsSuperset {
  requestedLimit: number;
  rows: AnalyticsDailyRecord[];
}

export async function fetchAnalyticsDaily(
  daysLimit: number = 30,
  force: boolean = false
): Promise<AnalyticsDailyRecord[]> {
  const boundedLimit = Math.min(Math.max(daysLimit, 1), 90);
  if (!force) {
    const cached = getCachedValue<CachedAnalyticsSuperset>(ANALYTICS_CACHE_KEY);
    if (cached && cached.requestedLimit >= boundedLimit) {
      const sliced = cached.rows.slice(0, boundedLimit);
      recordFirestoreOp({
        component: 'Analytics / DailyReport',
        category: 'Analytics',
        op: 'cache_hit',
        estimatedSavedReads: Math.max(1, sliced.length),
        detail: `Sliced ${boundedLimit}d from cached ${cached.requestedLimit}d`,
      });
      return sliced;
    }
  }

  const path = 'analyticsDaily';
  try {
    const q = query(
      collection(db, path),
      orderBy('date', 'desc'),
      limit(boundedLimit)
    );
    const snapshot = await getDocs(q);
    const rows = snapshot.docs.map((d) => d.data() as AnalyticsDailyRecord);
    recordFirestoreOp({
      component: 'Analytics / DailyReport',
      category: 'Analytics',
      op: 'read',
      count: Math.max(1, rows.length),
      detail: `analyticsDaily (${boundedLimit}d)`,
    });

    const existing = getCachedValue<CachedAnalyticsSuperset>(ANALYTICS_CACHE_KEY);
    if (!existing || boundedLimit >= existing.requestedLimit || force) {
      setCachedValue<CachedAnalyticsSuperset>(
        ANALYTICS_CACHE_KEY,
        { requestedLimit: boundedLimit, rows },
        ANALYTICS_READ_TTL_MS
      );
    }
    return rows;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
