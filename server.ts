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
const CACHE_TTL_MS = 60_000;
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

  return {
    id: typeof raw.id === 'string' ? raw.id : String(raw.id || ''),
    name: typeof raw.name === 'string' ? raw.name : '',
    matchType: typeof raw.matchType === 'string' ? raw.matchType : undefined,
    status: typeof raw.status === 'string' ? raw.status : '',
    venue: typeof raw.venue === 'string' ? raw.venue : '',
    date: typeof raw.date === 'string' ? raw.date : '',
    dateTimeGMT: typeof raw.dateTimeGMT === 'string' ? raw.dateTimeGMT : '',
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

  app.get('/api/live-scores', async (_req: Request, res: Response) => {
    const apiKey = process.env.CRICAPI_KEY?.trim();
    if (!apiKey) {
      res.setHeader('Cache-Control', 'public, max-age=60');
      res.json({ matches: [], configured: false, updatedAt: new Date().toISOString() });
      return;
    }

    if (Date.now() < cacheExpiresAt) {
      res.setHeader('Cache-Control', 'public, max-age=30');
      res.json({
        matches: cachedMatches,
        configured: true,
        stale: false,
        updatedAt: cacheUpdatedAt || new Date().toISOString(),
      });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    try {
      const upstream = await fetch(
        `https://api.cricapi.com/v1/cricScore?apikey=${encodeURIComponent(apiKey)}`,
        { signal: controller.signal }
      );
      if (!upstream.ok) {
        res.setHeader('Cache-Control', 'public, max-age=15');
        res.json({
          matches: cachedMatches,
          configured: true,
          stale: cachedMatches.length > 0,
          updatedAt: cacheUpdatedAt || new Date().toISOString(),
        });
        return;
      }

      const payload = (await upstream.json()) as { data?: unknown };
      const all = Array.isArray(payload?.data) ? payload.data : [];

      const bangladeshMatches = all
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .filter((m) => {
          const teamsText = JSON.stringify(m.teams || []).toLowerCase();
          const nameText = typeof m.name === 'string' ? m.name.toLowerCase() : '';
          return teamsText.includes('bangladesh') || nameText.includes('bangladesh');
        })
        .slice(0, 8)
        .map(sanitizeMatch);

      cachedMatches = bangladeshMatches;
      cacheUpdatedAt = new Date().toISOString();
      cacheExpiresAt = Date.now() + CACHE_TTL_MS;

      res.setHeader('Cache-Control', 'public, max-age=30');
      res.json({
        matches: bangladeshMatches,
        configured: true,
        stale: false,
        updatedAt: cacheUpdatedAt,
      });
    } catch {
      res.setHeader('Cache-Control', 'public, max-age=15');
      res.json({
        matches: cachedMatches,
        configured: true,
        stale: cachedMatches.length > 0,
        updatedAt: cacheUpdatedAt || new Date().toISOString(),
      });
    } finally {
      clearTimeout(timer);
    }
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
