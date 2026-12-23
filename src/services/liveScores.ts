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

const CLIENT_CACHE_TTL_MS = 45_000;

let cachedPayload: LiveScoresPayload | null = null;
let cacheExpiresAt = 0;
let inFlightPromise: Promise<LiveScoresPayload> | null = null;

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

export function getCachedLiveScores(): LiveScoresPayload | null {
  if (cachedPayload && Date.now() < cacheExpiresAt) {
    return cachedPayload;
  }
  return null;
}

/**
 * Fetches Bangladesh live/recent scores from /api/live-scores with a 45-second
 * client cache and in-flight request deduplication so multiple views stay
 * fast and free-tier friendly.
 */
export async function fetchLiveScoresShared(
  forceRefresh = false
): Promise<LiveScoresPayload> {
  if (!forceRefresh && cachedPayload && Date.now() < cacheExpiresAt) {
    return cachedPayload;
  }

  if (inFlightPromise && !forceRefresh) {
    return inFlightPromise;
  }

  const run = async (): Promise<LiveScoresPayload> => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);

    try {
      const res = await fetch('/api/live-scores', {
        signal: controller.signal,
        cache: forceRefresh ? 'no-cache' : 'default',
      });
      if (!res.ok) {
        return (
          cachedPayload || {
            matches: [],
            configured: true,
            stale: true,
            updatedAt: null,
          }
        );
      }
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return (
          cachedPayload || {
            matches: [],
            configured: false,
            stale: true,
            updatedAt: null,
          }
        );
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
        updatedAt: typeof data?.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
      };

      cachedPayload = payload;
      cacheExpiresAt = Date.now() + CLIENT_CACHE_TTL_MS;
      return payload;
    } catch {
      return (
        cachedPayload || {
          matches: [],
          configured: true,
          stale: true,
          updatedAt: null,
        }
      );
    } finally {
      window.clearTimeout(timeout);
      inFlightPromise = null;
    }
  };

  inFlightPromise = run();
  return inFlightPromise;
}
