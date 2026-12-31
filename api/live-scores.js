/**
 * Vercel Serverless Function: GET /api/live-scores
 *
 * Self-contained ESM handler matching server.ts so Bangladesh live scores work
 * reliably on Vercel production as well as local Express dev.
 * Uses CRICAPI_KEY from Vercel Environment Variables (never exposed client-side),
 * a 15-minute warm-instance cache, and Vercel Edge CDN caching (s-maxage=900, SWR=1800)
 * to stay fast during match days while staying under CricketData.org's 100 hits/day free quota.
 *
 * Optional diagnostic mode (used by Admin Settings tester):
 *   GET /api/live-scores?diagnostics=1
 *   GET /api/live-scores?diagnostics=1&fresh=1   (60s cooldown protects daily quota)
 */

const CACHE_TTL_MS = 15 * 60_000;
const FRESH_CHECK_COOLDOWN_MS = 60_000;
const UPSTREAM_TIMEOUT_MS = 5_000;
const MAX_MATCHES = 8;
const MAX_SAMPLES = 3;

let cachedMatches = [];
let cachedSampleMatches = [];
let cachedTotalMatches = 0;
let cachedQuota = null;
let cachedHttpStatus = null;
let cachedUpstreamStatus = null;
let cachedUpstreamReason = null;
let cachedLatencyMs = null;
let cacheExpiresAt = 0;
let cacheUpdatedAt = '';
let lastUpstreamAttemptAt = 0;
let inFlightFetch = null;

function normalizeGmtIso(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(trimmed)) {
    return `${trimmed}Z`;
  }
  return trimmed;
}

function sanitizeText(raw, maxLen, secretToRedact) {
  if (typeof raw !== 'string') return '';
  let text = raw.replace(/[\r\n\t]+/g, ' ').trim();
  if (secretToRedact) {
    text = text.split(secretToRedact).join('[redacted]');
  }
  return text.slice(0, maxLen);
}

function sanitizeQuota(rawInfo) {
  if (!rawInfo || typeof rawInfo !== 'object') return null;
  const hitsUsed = Number(rawInfo.hitsUsed);
  const hitsLimit = Number(rawInfo.hitsLimit);
  const credits = Number(rawInfo.credits);
  return {
    ...(Number.isFinite(hitsUsed) ? { hitsUsed } : {}),
    ...(Number.isFinite(hitsLimit) ? { hitsLimit } : {}),
    ...(Number.isFinite(credits) ? { credits } : {}),
  };
}

function sanitizeMatch(raw) {
  const rawScore = Array.isArray(raw.score) ? raw.score : [];
  const score = rawScore
    .filter((item) => Boolean(item && typeof item === 'object'))
    .map((s) => ({
      r: Number(s.r) || 0,
      w: Number(s.w) || 0,
      o: Number(s.o) || 0,
      inning: typeof s.inning === 'string' ? s.inning : '',
    }));

  const teams = Array.isArray(raw.teams)
    ? raw.teams.filter((t) => typeof t === 'string')
    : [];

  return {
    id: typeof raw.id === 'string' ? raw.id : String(raw.id || ''),
    name: typeof raw.name === 'string' ? raw.name : '',
    ...(typeof raw.matchType === 'string' ? { matchType: raw.matchType } : {}),
    status: typeof raw.status === 'string' ? raw.status : '',
    venue: typeof raw.venue === 'string' ? raw.venue : '',
    date: typeof raw.date === 'string' ? raw.date : '',
    dateTimeGMT: normalizeGmtIso(raw.dateTimeGMT),
    teams,
    score,
    matchStarted: Boolean(raw.matchStarted),
    matchEnded: Boolean(raw.matchEnded),
  };
}

function sanitizeSampleMatch(raw) {
  return {
    id: typeof raw.id === 'string' ? raw.id : String(raw.id || ''),
    name: typeof raw.name === 'string' ? raw.name.slice(0, 120) : '',
    ...(typeof raw.matchType === 'string' ? { matchType: raw.matchType } : {}),
    status: typeof raw.status === 'string' ? raw.status.slice(0, 160) : '',
    dateTimeGMT: normalizeGmtIso(raw.dateTimeGMT),
    matchStarted: Boolean(raw.matchStarted),
    matchEnded: Boolean(raw.matchEnded),
  };
}

function isBangladeshMatch(match) {
  const teamsText = JSON.stringify(match.teams || []).toLowerCase();
  const nameText = typeof match.name === 'string' ? match.name.toLowerCase() : '';
  return teamsText.includes('bangladesh') || nameText.includes('bangladesh');
}

function buildDiagnosticsPayload(status, overrides = {}) {
  const remainingMs = Math.max(0, cacheExpiresAt - Date.now());
  return {
    configured: overrides.configured ?? true,
    status,
    endpoint: '/v1/currentMatches',
    httpStatus: overrides.httpStatus ?? cachedHttpStatus,
    latencyMs: overrides.latencyMs ?? cachedLatencyMs,
    upstreamStatus: overrides.upstreamStatus ?? cachedUpstreamStatus,
    upstreamReason: overrides.upstreamReason ?? cachedUpstreamReason,
    quota: overrides.quota ?? cachedQuota,
    totalMatchesReturned: overrides.totalMatchesReturned ?? cachedTotalMatches,
    bangladeshMatchesFound: cachedMatches.length,
    cached: Boolean(overrides.cached),
    cacheExpiresInSec: Math.ceil(remainingMs / 1000),
    stale: Boolean(overrides.stale),
    checkedAt: new Date().toISOString(),
    updatedAt: cacheUpdatedAt || null,
    matches: cachedMatches,
    sampleMatches: cachedSampleMatches,
  };
}

async function fetchFromUpstream(apiKey) {
  lastUpstreamAttemptAt = Date.now();
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const upstream = await fetch(
      `https://api.cricapi.com/v1/currentMatches?apikey=${encodeURIComponent(apiKey)}&offset=0`,
      {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      }
    );

    const latencyMs = Date.now() - startedAt;
    const httpStatus = upstream.status;

    if (!upstream.ok) {
      cachedHttpStatus = httpStatus;
      cachedLatencyMs = latencyMs;
      cachedUpstreamStatus = 'http_error';
      cachedUpstreamReason = `HTTP ${httpStatus} from CricketData.org`;
      return {
        ok: false,
        status: 'upstream_error',
        httpStatus,
        latencyMs,
        upstreamStatus: 'http_error',
        upstreamReason: cachedUpstreamReason,
      };
    }

    const contentType = upstream.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      cachedHttpStatus = httpStatus;
      cachedLatencyMs = latencyMs;
      cachedUpstreamStatus = 'invalid_content_type';
      cachedUpstreamReason = 'Upstream returned non-JSON response';
      return {
        ok: false,
        status: 'upstream_error',
        httpStatus,
        latencyMs,
        upstreamStatus: 'invalid_content_type',
        upstreamReason: cachedUpstreamReason,
      };
    }

    const payload = await upstream.json();
    const quota = sanitizeQuota(payload?.info);
    if (quota) cachedQuota = quota;

    const upstreamStatus =
      typeof payload?.status === 'string' ? payload.status.slice(0, 40) : null;

    if (!payload || payload.status === 'failure' || !Array.isArray(payload.data)) {
      const reason =
        sanitizeText(payload?.reason, 180, apiKey) ||
        'Upstream returned failure status or unexpected data';
      cachedHttpStatus = httpStatus;
      cachedLatencyMs = latencyMs;
      cachedUpstreamStatus = upstreamStatus || 'failure';
      cachedUpstreamReason = reason;
      return {
        ok: false,
        status: 'quota_or_error',
        httpStatus,
        latencyMs,
        upstreamStatus: cachedUpstreamStatus,
        upstreamReason: reason,
        quota: cachedQuota,
      };
    }

    const validItems = payload.data.filter((item) => Boolean(item && typeof item === 'object'));
    const matches = validItems
      .filter(isBangladeshMatch)
      .slice(0, MAX_MATCHES)
      .map(sanitizeMatch);
    const sampleMatches = validItems.slice(0, MAX_SAMPLES).map(sanitizeSampleMatch);

    cachedMatches = matches;
    cachedSampleMatches = sampleMatches;
    cachedTotalMatches = validItems.length;
    cachedHttpStatus = httpStatus;
    cachedLatencyMs = latencyMs;
    cachedUpstreamStatus = upstreamStatus || 'success';
    cachedUpstreamReason = null;
    cacheUpdatedAt = new Date().toISOString();
    cacheExpiresAt = Date.now() + CACHE_TTL_MS;

    return {
      ok: true,
      status: 'ok',
      matches,
      updatedAt: cacheUpdatedAt,
      httpStatus,
      latencyMs,
      upstreamStatus: cachedUpstreamStatus,
      quota: cachedQuota,
    };
  } catch (err) {
    const latencyMs = Date.now() - startedAt;
    const isTimeout = err && typeof err === 'object' && err.name === 'AbortError';
    const reason = isTimeout
      ? 'Request to CricketData.org timed out after 5s'
      : 'Network error reaching CricketData.org';
    cachedLatencyMs = latencyMs;
    cachedUpstreamStatus = isTimeout ? 'timeout' : 'network_error';
    cachedUpstreamReason = reason;
    return {
      ok: false,
      status: isTimeout ? 'timeout' : 'upstream_error',
      httpStatus: null,
      latencyMs,
      upstreamStatus: cachedUpstreamStatus,
      upstreamReason: reason,
    };
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'GET, OPTIONS');
    res.status(204).end();
    return;
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const query = req.query || {};
  const isDiagnostics = query.diagnostics === '1' || query.diagnostics === 'true';
  const wantsFresh = isDiagnostics && (query.fresh === '1' || query.fresh === 'true');

  const apiKey = (process.env.CRICAPI_KEY || '').trim();
  if (!apiKey) {
    if (isDiagnostics) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json(
        buildDiagnosticsPayload('unconfigured', {
          configured: false,
          httpStatus: null,
          latencyMs: 0,
          upstreamStatus: null,
          upstreamReason: 'CRICAPI_KEY environment variable is not set on this deployment.',
          cached: false,
          stale: false,
        })
      );
      return;
    }

    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=120');
    res.status(200).json({
      matches: [],
      configured: false,
      stale: false,
      updatedAt: new Date().toISOString(),
    });
    return;
  }

  const cacheIsWarm = Date.now() < cacheExpiresAt && Boolean(cacheUpdatedAt);
  const freshAllowed =
    wantsFresh && Date.now() - lastUpstreamAttemptAt >= FRESH_CHECK_COOLDOWN_MS;

  if (cacheIsWarm && !freshAllowed) {
    if (isDiagnostics) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json(
        buildDiagnosticsPayload('ok', {
          cached: true,
          stale: false,
        })
      );
      return;
    }

    res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=1800');
    res.status(200).json({
      matches: cachedMatches,
      configured: true,
      stale: false,
      updatedAt: cacheUpdatedAt,
    });
    return;
  }

  if (!inFlightFetch) {
    inFlightFetch = fetchFromUpstream(apiKey).finally(() => {
      inFlightFetch = null;
    });
  }

  const result = await inFlightFetch;
  if (!result.ok) {
    if (isDiagnostics) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json(
        buildDiagnosticsPayload(result.status, {
          httpStatus: result.httpStatus,
          latencyMs: result.latencyMs,
          upstreamStatus: result.upstreamStatus,
          upstreamReason: result.upstreamReason,
          quota: result.quota ?? cachedQuota,
          cached: false,
          stale: cachedMatches.length > 0 || Boolean(cacheUpdatedAt),
        })
      );
      return;
    }

    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=900');
    res.status(200).json({
      matches: cachedMatches,
      configured: true,
      stale: true,
      updatedAt: cacheUpdatedAt || new Date().toISOString(),
    });
    return;
  }

  if (isDiagnostics) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json(
      buildDiagnosticsPayload('ok', {
        httpStatus: result.httpStatus,
        latencyMs: result.latencyMs,
        upstreamStatus: result.upstreamStatus,
        upstreamReason: null,
        quota: result.quota ?? cachedQuota,
        cached: false,
        stale: false,
      })
    );
    return;
  }

  res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=1800');
  res.status(200).json({
    matches: result.matches,
    configured: true,
    stale: false,
    updatedAt: result.updatedAt,
  });
}
