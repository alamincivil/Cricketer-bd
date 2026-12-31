import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import { createServer as createHttpServer } from 'http';
import { isIP } from 'net';
import path from 'path';
import { fileURLToPath } from 'url';
import { injectSocialMetaIntoHtml, resolveSocialMetaForRequest } from './server/ogMeta.ts';
import { registerSecurityAlertRoutes } from './server/securityAlerts.ts';

interface ScoreInning {
  r: number;
  w: number;
  o: number;
  inning: string;
}

interface SanitizedMatch {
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const CACHE_TTL_MS = 15 * 60_000;
const GEO_CACHE_TTL_MS = 30 * 60_000;
const GEO_CACHE_MAX_ENTRIES = 256;

interface ClientGeoResult {
  ipAddress: string;
  geoLocation?: string;
  geoCountryCode?: string;
  geoIsp?: string;
}

let cachedMatches: SanitizedMatch[] = [];
let cacheExpiresAt = 0;
let cacheUpdatedAt = '';
const geoCache = new Map<string, { value: ClientGeoResult; expiresAt: number }>();

function normalizeClientIp(raw: string | undefined): string {
  if (!raw) return '';
  let candidate = raw.trim();
  if (candidate.startsWith('::ffff:')) {
    candidate = candidate.slice(7);
  }
  return isIP(candidate) ? candidate.slice(0, 64) : '';
}

function isPrivateOrLocalIp(ip: string): boolean {
  if (!ip) return true;
  if (ip === '::1' || ip === '::' || ip === 'localhost') return true;
  if (ip.startsWith('127.') || ip.startsWith('10.') || ip.startsWith('192.168.') || ip.startsWith('169.254.')) {
    return true;
  }
  const m172 = /^172\.(\d{1,3})\./.exec(ip);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  if (ip.startsWith('100.')) {
    const second = Number(ip.split('.')[1]);
    if (second >= 64 && second <= 127) return true;
  }
  const lower = ip.toLowerCase();
  if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80:')) {
    return true;
  }
  return false;
}

function headerValue(req: Request, name: string): string {
  const val = req.headers[name];
  if (typeof val === 'string') return val.trim();
  if (Array.isArray(val) && typeof val[0] === 'string') return val[0].trim();
  return '';
}

function sanitizeGeoText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeCountryCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const code = raw.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) ? code : '';
}

function extractClientIp(req: Request): string {
  const forwarded = headerValue(req, 'x-forwarded-for');
  if (forwarded) {
    const firstHop = normalizeClientIp(forwarded.split(',')[0]);
    if (firstHop) return firstHop;
  }
  const realIp = normalizeClientIp(headerValue(req, 'x-real-ip'));
  if (realIp) return realIp;
  return normalizeClientIp(req.ip || req.socket?.remoteAddress || '');
}

function readProxyGeoHeaders(req: Request): {
  geoLocation?: string;
  geoCountryCode?: string;
} {
  const city = sanitizeGeoText(
    headerValue(req, 'x-appengine-city') ||
      headerValue(req, 'cf-ipcity') ||
      headerValue(req, 'x-vercel-ip-city'),
    60
  );
  const region = sanitizeGeoText(
    headerValue(req, 'x-appengine-region') || headerValue(req, 'x-vercel-ip-country-region'),
    40
  );
  const countryCode = sanitizeCountryCode(
    headerValue(req, 'x-appengine-country') ||
      headerValue(req, 'cf-ipcountry') ||
      headerValue(req, 'x-vercel-ip-country') ||
      headerValue(req, 'x-country-code')
  );
  const parts = [city, region, countryCode].filter(Boolean);
  return {
    ...(parts.length > 0 ? { geoLocation: parts.join(', ').slice(0, 140) } : {}),
    ...(countryCode ? { geoCountryCode: countryCode } : {}),
  };
}

async function resolveIpGeolocation(req: Request): Promise<ClientGeoResult> {
  const ip = extractClientIp(req);
  const proxyGeo = readProxyGeoHeaders(req);

  if (!ip || isPrivateOrLocalIp(ip)) {
    return {
      ipAddress: ip || 'local',
      geoLocation: proxyGeo.geoLocation || 'Local Network',
      ...(proxyGeo.geoCountryCode ? { geoCountryCode: proxyGeo.geoCountryCode } : {}),
    };
  }

  const cached = geoCache.get(ip);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  // Prefer trusted proxy headers if they already provide both city/location and country code
  if (proxyGeo.geoLocation && proxyGeo.geoCountryCode) {
    const fromProxy: ClientGeoResult = {
      ipAddress: ip,
      geoLocation: proxyGeo.geoLocation,
      geoCountryCode: proxyGeo.geoCountryCode,
    };
    return fromProxy;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const upstream = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!upstream.ok) {
      return {
        ipAddress: ip,
        ...(proxyGeo.geoLocation ? { geoLocation: proxyGeo.geoLocation } : {}),
        ...(proxyGeo.geoCountryCode ? { geoCountryCode: proxyGeo.geoCountryCode } : {}),
      };
    }

    const data = (await upstream.json()) as Record<string, unknown>;
    if (data?.success === false) {
      return {
        ipAddress: ip,
        ...(proxyGeo.geoLocation ? { geoLocation: proxyGeo.geoLocation } : {}),
        ...(proxyGeo.geoCountryCode ? { geoCountryCode: proxyGeo.geoCountryCode } : {}),
      };
    }

    const city = sanitizeGeoText(data.city, 60);
    const country = sanitizeGeoText(data.country, 60);
    const countryCode = sanitizeCountryCode(data.country_code) || proxyGeo.geoCountryCode;
    const conn =
      data.connection && typeof data.connection === 'object'
        ? (data.connection as Record<string, unknown>)
        : null;
    const isp = sanitizeGeoText(conn?.isp || conn?.org, 120);
    const locationParts = [city, country].filter(Boolean);
    const geoLocation =
      locationParts.length > 0
        ? locationParts.join(', ').slice(0, 140)
        : proxyGeo.geoLocation;

    const result: ClientGeoResult = {
      ipAddress: ip,
      ...(geoLocation ? { geoLocation } : {}),
      ...(countryCode ? { geoCountryCode: countryCode } : {}),
      ...(isp ? { geoIsp: isp } : {}),
    };

    if (geoCache.size >= GEO_CACHE_MAX_ENTRIES) {
      const oldestKey = geoCache.keys().next().value;
      if (oldestKey) geoCache.delete(oldestKey);
    }
    geoCache.set(ip, { value: result, expiresAt: Date.now() + GEO_CACHE_TTL_MS });
    return result;
  } catch {
    return {
      ipAddress: ip,
      ...(proxyGeo.geoLocation ? { geoLocation: proxyGeo.geoLocation } : {}),
      ...(proxyGeo.geoCountryCode ? { geoCountryCode: proxyGeo.geoCountryCode } : {}),
    };
  } finally {
    clearTimeout(timer);
  }
}

function sanitizeMatch(raw: Record<string, unknown>): SanitizedMatch {
  const rawScore = Array.isArray(raw.score) ? raw.score : [];
  const score: ScoreInning[] = rawScore
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((s) => ({
      r: Number(s.r) || 0,
      w: Number(s.w) || 0,
      o: Number(s.o) || 0,
      inning: typeof s.inning === 'string' ? s.inning : '',
    }));

  const teams = Array.isArray(raw.teams)
    ? raw.teams.filter((t): t is string => typeof t === 'string')
    : [];

  const rawGmt = typeof raw.dateTimeGMT === 'string' ? raw.dateTimeGMT.trim() : '';
  const dateTimeGMT =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(rawGmt)
      ? `${rawGmt}Z`
      : rawGmt;

  return {
    id: typeof raw.id === 'string' ? raw.id : String(raw.id || ''),
    name: typeof raw.name === 'string' ? raw.name : '',
    matchType: typeof raw.matchType === 'string' ? raw.matchType : undefined,
    status: typeof raw.status === 'string' ? raw.status : '',
    venue: typeof raw.venue === 'string' ? raw.venue : '',
    date: typeof raw.date === 'string' ? raw.date : '',
    dateTimeGMT,
    teams,
    score,
    matchStarted: Boolean(raw.matchStarted),
    matchEnded: Boolean(raw.matchEnded),
  };
}

function isStaticAssetPath(urlPath: string): boolean {
  if (urlPath.startsWith('/api/')) return true;
  const lastSegment = urlPath.split('/').pop() || '';
  return /\.[a-zA-Z0-9]{1,8}$/.test(lastSegment) && !lastSegment.endsWith('.html');
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      status: 'ok',
      service: 'cricketer-bd',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV === 'production' ? 'production' : 'development',
      liveScoresConfigured: Boolean(process.env.CRICAPI_KEY?.trim()),
    });
  });

  app.get('/api/client-context', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const context = await resolveIpGeolocation(req);
    res.json(context);
  });

  registerSecurityAlertRoutes(app);

  interface LiveQuotaInfo {
    hitsUsed?: number;
    hitsLimit?: number;
    credits?: number;
  }

  interface LiveSampleMatch {
    id: string;
    name: string;
    matchType?: string;
    status: string;
    dateTimeGMT: string;
    matchStarted: boolean;
    matchEnded: boolean;
  }

  let cachedSampleMatches: LiveSampleMatch[] = [];
  let cachedTotalMatches = 0;
  let cachedQuota: LiveQuotaInfo | null = null;
  let cachedHttpStatus: number | null = null;
  let cachedUpstreamStatus: string | null = null;
  let cachedUpstreamReason: string | null = null;
  let cachedLatencyMs: number | null = null;
  let lastLiveUpstreamAttemptAt = 0;
  const FRESH_CHECK_COOLDOWN_MS = 60_000;

  let liveScoresInFlight: Promise<
    | {
        ok: true;
        status: 'ok';
        matches: SanitizedMatch[];
        updatedAt: string;
        httpStatus: number;
        latencyMs: number;
        upstreamStatus: string;
        quota: LiveQuotaInfo | null;
      }
    | {
        ok: false;
        status: 'quota_or_error' | 'upstream_error' | 'timeout';
        httpStatus: number | null;
        latencyMs: number;
        upstreamStatus: string;
        upstreamReason: string;
        quota: LiveQuotaInfo | null;
      }
  > | null = null;

  const sanitizeLiveReason = (raw: unknown, secret: string): string => {
    if (typeof raw !== 'string') return '';
    let text = raw.replace(/[\r\n\t]+/g, ' ').trim();
    if (secret) {
      text = text.split(secret).join('[redacted]');
    }
    return text.slice(0, 180);
  };

  const sanitizeLiveQuota = (rawInfo: unknown): LiveQuotaInfo | null => {
    if (!rawInfo || typeof rawInfo !== 'object') return null;
    const obj = rawInfo as Record<string, unknown>;
    const hitsUsed = Number(obj.hitsUsed);
    const hitsLimit = Number(obj.hitsLimit);
    const credits = Number(obj.credits);
    return {
      ...(Number.isFinite(hitsUsed) ? { hitsUsed } : {}),
      ...(Number.isFinite(hitsLimit) ? { hitsLimit } : {}),
      ...(Number.isFinite(credits) ? { credits } : {}),
    };
  };

  const buildLiveDiagnostics = (
    status: 'ok' | 'unconfigured' | 'quota_or_error' | 'upstream_error' | 'timeout',
    overrides: Record<string, unknown> = {}
  ) => ({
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
    cacheExpiresInSec: Math.ceil(Math.max(0, cacheExpiresAt - Date.now()) / 1000),
    stale: Boolean(overrides.stale),
    checkedAt: new Date().toISOString(),
    updatedAt: cacheUpdatedAt || null,
    matches: cachedMatches,
    sampleMatches: cachedSampleMatches,
  });

  app.get('/api/live-scores', async (req: Request, res: Response) => {
    const isDiagnostics =
      req.query.diagnostics === '1' || req.query.diagnostics === 'true';
    const wantsFresh =
      isDiagnostics && (req.query.fresh === '1' || req.query.fresh === 'true');

    const apiKey = process.env.CRICAPI_KEY?.trim();
    if (!apiKey) {
      if (isDiagnostics) {
        res.setHeader('Cache-Control', 'no-store');
        res.json(
          buildLiveDiagnostics('unconfigured', {
            configured: false,
            httpStatus: null,
            latencyMs: 0,
            upstreamStatus: null,
            upstreamReason: 'CRICAPI_KEY environment variable is not set on this server.',
            cached: false,
            stale: false,
          })
        );
        return;
      }

      res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=120');
      res.json({
        matches: [],
        configured: false,
        stale: false,
        updatedAt: new Date().toISOString(),
      });
      return;
    }

    const cacheIsWarm = Date.now() < cacheExpiresAt && Boolean(cacheUpdatedAt);
    const freshAllowed =
      wantsFresh && Date.now() - lastLiveUpstreamAttemptAt >= FRESH_CHECK_COOLDOWN_MS;

    if (cacheIsWarm && !freshAllowed) {
      if (isDiagnostics) {
        res.setHeader('Cache-Control', 'no-store');
        res.json(buildLiveDiagnostics('ok', { cached: true, stale: false }));
        return;
      }

      res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=1800');
      res.json({
        matches: cachedMatches,
        configured: true,
        stale: false,
        updatedAt: cacheUpdatedAt,
      });
      return;
    }

    if (!liveScoresInFlight) {
      liveScoresInFlight = (async () => {
        lastLiveUpstreamAttemptAt = Date.now();
        const startedAt = Date.now();
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);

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
              ok: false as const,
              status: 'upstream_error' as const,
              httpStatus,
              latencyMs,
              upstreamStatus: 'http_error',
              upstreamReason: cachedUpstreamReason,
              quota: cachedQuota,
            };
          }

          const contentType = upstream.headers.get('content-type') || '';
          if (!contentType.includes('application/json')) {
            cachedHttpStatus = httpStatus;
            cachedLatencyMs = latencyMs;
            cachedUpstreamStatus = 'invalid_content_type';
            cachedUpstreamReason = 'Upstream returned non-JSON response';
            return {
              ok: false as const,
              status: 'upstream_error' as const,
              httpStatus,
              latencyMs,
              upstreamStatus: 'invalid_content_type',
              upstreamReason: cachedUpstreamReason,
              quota: cachedQuota,
            };
          }

          const payload = (await upstream.json()) as {
            status?: unknown;
            reason?: unknown;
            info?: unknown;
            data?: unknown;
          };
          const quota = sanitizeLiveQuota(payload?.info);
          if (quota) cachedQuota = quota;

          const upstreamStatus =
            typeof payload?.status === 'string' ? payload.status.slice(0, 40) : null;

          if (!payload || payload.status === 'failure' || !Array.isArray(payload.data)) {
            const reason =
              sanitizeLiveReason(payload?.reason, apiKey) ||
              'Upstream returned failure status or unexpected data';
            cachedHttpStatus = httpStatus;
            cachedLatencyMs = latencyMs;
            cachedUpstreamStatus = upstreamStatus || 'failure';
            cachedUpstreamReason = reason;
            return {
              ok: false as const,
              status: 'quota_or_error' as const,
              httpStatus,
              latencyMs,
              upstreamStatus: cachedUpstreamStatus,
              upstreamReason: reason,
              quota: cachedQuota,
            };
          }

          const validItems = payload.data.filter(
            (item): item is Record<string, unknown> => Boolean(item && typeof item === 'object')
          );

          const bangladeshMatches = validItems
            .filter((m) => {
              const teamsText = JSON.stringify(m.teams || []).toLowerCase();
              const nameText = typeof m.name === 'string' ? m.name.toLowerCase() : '';
              return teamsText.includes('bangladesh') || nameText.includes('bangladesh');
            })
            .slice(0, 8)
            .map(sanitizeMatch);

          const sampleMatches: LiveSampleMatch[] = validItems.slice(0, 3).map((raw) => {
            const sanitized = sanitizeMatch(raw);
            return {
              id: sanitized.id,
              name: sanitized.name.slice(0, 120),
              ...(sanitized.matchType ? { matchType: sanitized.matchType } : {}),
              status: sanitized.status.slice(0, 160),
              dateTimeGMT: sanitized.dateTimeGMT,
              matchStarted: sanitized.matchStarted,
              matchEnded: sanitized.matchEnded,
            };
          });

          cachedMatches = bangladeshMatches;
          cachedSampleMatches = sampleMatches;
          cachedTotalMatches = validItems.length;
          cachedHttpStatus = httpStatus;
          cachedLatencyMs = latencyMs;
          cachedUpstreamStatus = upstreamStatus || 'success';
          cachedUpstreamReason = null;
          cacheUpdatedAt = new Date().toISOString();
          cacheExpiresAt = Date.now() + CACHE_TTL_MS;

          return {
            ok: true as const,
            status: 'ok' as const,
            matches: bangladeshMatches,
            updatedAt: cacheUpdatedAt,
            httpStatus,
            latencyMs,
            upstreamStatus: cachedUpstreamStatus,
            quota: cachedQuota,
          };
        } catch (err) {
          const latencyMs = Date.now() - startedAt;
          const isTimeout = err instanceof Error && err.name === 'AbortError';
          const reason = isTimeout
            ? 'Request to CricketData.org timed out after 5s'
            : 'Network error reaching CricketData.org';
          cachedLatencyMs = latencyMs;
          cachedUpstreamStatus = isTimeout ? 'timeout' : 'network_error';
          cachedUpstreamReason = reason;
          return {
            ok: false as const,
            status: (isTimeout ? 'timeout' : 'upstream_error') as
              | 'timeout'
              | 'upstream_error',
            httpStatus: null,
            latencyMs,
            upstreamStatus: cachedUpstreamStatus,
            upstreamReason: reason,
            quota: cachedQuota,
          };
        } finally {
          clearTimeout(timer);
        }
      })().finally(() => {
        liveScoresInFlight = null;
      });
    }

    const result = await liveScoresInFlight;
    if (!result.ok) {
      if (isDiagnostics) {
        res.setHeader('Cache-Control', 'no-store');
        res.json(
          buildLiveDiagnostics(result.status, {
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
      res.json({
        matches: cachedMatches,
        configured: true,
        stale: true,
        updatedAt: cacheUpdatedAt || new Date().toISOString(),
      });
      return;
    }

    if (isDiagnostics) {
      res.setHeader('Cache-Control', 'no-store');
      res.json(
        buildLiveDiagnostics('ok', {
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
    res.json({
      matches: result.matches,
      configured: true,
      stale: false,
      updatedAt: result.updatedAt,
    });
  });

  const distDir = path.join(__dirname, 'dist');
  const distIndexPath = path.join(distDir, 'index.html');
  let cachedDistHtml: string | null = null;

  const serveDist = () => {
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res, filePath) => {
          const base = path.basename(filePath);
          if (base === 'sw.js' || base === 'manifest.webmanifest' || base === 'index.html') {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );

    app.get('*', async (req: Request, res: Response, next: NextFunction) => {
      if (isStaticAssetPath(req.path)) {
        next();
        return;
      }
      try {
        if (!cachedDistHtml) {
          cachedDistHtml = fs.readFileSync(distIndexPath, 'utf8');
        }
        const meta = await resolveSocialMetaForRequest(req);
        const html = injectSocialMetaIntoHtml(cachedDistHtml, meta);
        res.status(200);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(html);
      } catch (err) {
        next(err);
      }
    });
  };

  const httpServer = createHttpServer(app);

  if (process.env.NODE_ENV !== 'production') {
    try {
      const { createServer: createViteServer } = await import('vite');
      const isHmrDisabled = process.env.DISABLE_HMR === 'true';
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: isHmrDisabled ? false : { server: httpServer },
        },
        appType: 'custom',
      });
      app.use(vite.middlewares);

      const devIndexPath = path.join(__dirname, 'index.html');
      app.get('*', async (req: Request, res: Response, next: NextFunction) => {
        if (isStaticAssetPath(req.path)) {
          next();
          return;
        }
        try {
          const rawTemplate = fs.readFileSync(devIndexPath, 'utf8');
          const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
          const meta = await resolveSocialMetaForRequest(req);
          const html = injectSocialMetaIntoHtml(transformed, meta);
          res.status(200);
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          res.send(html);
        } catch (err) {
          vite.ssrFixStacktrace(err as Error);
          next(err);
        }
      });
    } catch {
      serveDist();
    }
  } else {
    serveDist();
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Cricketer.bd server running on port ${PORT}`);
  });
}

startServer();
