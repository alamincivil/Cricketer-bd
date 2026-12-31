import type { FixtureFormat, FixtureTeamScope } from '../data/fixturesSchedule';

export interface ScoreInning {
  r: number;
  w: number;
  o: number;
  inning: string;
}

export interface LiveApiMatch {
  id: string;
  name: string;
  matchType?: string;
  status: string;
  venue: string;
  date: string;
  dateTimeGMT: string;
  teams: string[];
  score: ScoreInning[];
  matchStarted: boolean;
  matchEnded: boolean;
}

export interface LiveScoresPayload {
  matches: LiveApiMatch[];
  configured: boolean;
  stale: boolean;
  updatedAt: string | null;
}

const CLIENT_CACHE_TTL_MS = 5 * 60_000;
const MANUAL_REFRESH_COOLDOWN_MS = 30_000;
const REQUEST_TIMEOUT_MS = 5_000;

let cachedPayload: LiveScoresPayload | null = null;
let cacheExpiresAt = 0;
let lastAttemptAt = 0;
let inFlightPromise: Promise<LiveScoresPayload> | null = null;
const listeners = new Set<(payload: LiveScoresPayload) => void>();

function notifyListeners(payload: LiveScoresPayload) {
  listeners.forEach((cb) => {
    try {
      cb(payload);
    } catch {
      // ignore individual subscriber errors
    }
  });
}

export function subscribeLiveScores(
  listener: (payload: LiveScoresPayload) => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function inferApiTeamScope(match: LiveApiMatch): FixtureTeamScope {
  const combined = `${match.name} ${(match.teams || []).join(' ')}`.toLowerCase();
  if (combined.includes('women') || /\bban-w\b|\bwomen's\b/.test(combined)) {
    return 'women';
  }
  return 'men';
}

export function inferApiFormat(match: LiveApiMatch): FixtureFormat {
  const raw = `${match.matchType || ''} ${match.name}`.toLowerCase();
  if (raw.includes('test')) return 'Test';
  if (raw.includes('odi')) return 'ODI';
  if (raw.includes('t20')) return 'T20I';
  return 'ODI';
}

export function formatLiveScoreLine(match: LiveApiMatch): string {
  return (match.score || [])
    .map((s) => `${s.inning}: ${s.r}/${s.w} (${s.o})`)
    .join(' · ');
}

export function formatRelativeUpdateLabel(
  updatedAt: string | null,
  nowMs: number,
  lang: 'en' | 'bn'
): string {
  if (!updatedAt) return '';
  const ts = new Date(updatedAt).getTime();
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 45) {
    return lang === 'bn' ? 'এইমাত্র আপডেট' : 'Updated just now';
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return lang === 'bn'
      ? `${diffMin.toLocaleString('bn-BD')} মি. আগে আপডেট`
      : `Updated ${diffMin}m ago`;
  }
  const diffHrs = Math.floor(diffMin / 60);
  return lang === 'bn'
    ? `${diffHrs.toLocaleString('bn-BD')} ঘ. আগে আপডেট`
    : `Updated ${diffHrs}h ago`;
}

export function getCachedLiveScores(): LiveScoresPayload | null {
  if (cachedPayload && Date.now() < cacheExpiresAt) {
    return cachedPayload;
  }
  return null;
}

function buildStaleFallback(configured = true): LiveScoresPayload {
  if (cachedPayload) {
    return { ...cachedPayload, stale: true };
  }
  return {
    matches: [],
    configured,
    stale: true,
    updatedAt: null,
  };
}

/**
 * Fetches Bangladesh live/recent scores from /api/live-scores with a 5-minute
 * client cache, in-flight request deduplication, offline detection, and a 30s
 * manual refresh cooldown so mobile match days stay fast and free-tier friendly.
 */
export async function fetchLiveScoresShared(
  forceRefresh = false
): Promise<LiveScoresPayload> {
  const now = Date.now();

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return buildStaleFallback();
  }

  if (inFlightPromise) {
    return inFlightPromise;
  }

  if (!forceRefresh && cachedPayload && now < cacheExpiresAt) {
    return cachedPayload;
  }

  if (forceRefresh && cachedPayload && now - lastAttemptAt < MANUAL_REFRESH_COOLDOWN_MS) {
    return cachedPayload;
  }

  lastAttemptAt = now;

  const run = async (): Promise<LiveScoresPayload> => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch('/api/live-scores', {
        signal: controller.signal,
        cache: forceRefresh ? 'no-cache' : 'default',
      });
      if (!res.ok) {
        const fallback = buildStaleFallback();
        notifyListeners(fallback);
        return fallback;
      }
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const fallback = buildStaleFallback(false);
        notifyListeners(fallback);
        return fallback;
      }

      const data = (await res.json()) as {
        matches?: LiveApiMatch[];
        configured?: boolean;
        stale?: boolean;
        updatedAt?: string;
      };

      const payload: LiveScoresPayload = {
        matches: Array.isArray(data?.matches) ? data.matches : [],
        configured: data?.configured !== false,
        stale: Boolean(data?.stale),
        updatedAt:
          typeof data?.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
      };

      cachedPayload = payload;
      cacheExpiresAt = Date.now() + CLIENT_CACHE_TTL_MS;
      notifyListeners(payload);
      return payload;
    } catch {
      const fallback = buildStaleFallback();
      notifyListeners(fallback);
      return fallback;
    } finally {
      window.clearTimeout(timeout);
      inFlightPromise = null;
    }
  };

  inFlightPromise = run();
  return inFlightPromise;
}
