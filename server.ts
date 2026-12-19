import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import { createServer as createHttpServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { injectSocialMetaIntoHtml, resolveSocialMetaForRequest } from './server/ogMeta.ts';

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

let cachedMatches: SanitizedMatch[] = [];
let cacheExpiresAt = 0;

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

  app.get('/api/live-scores', async (_req: Request, res: Response) => {
    const apiKey = process.env.CRICAPI_KEY?.trim();
    if (!apiKey) {
      res.setHeader('Cache-Control', 'public, max-age=60');
      res.json({ matches: [], configured: false });
      return;
    }

    if (Date.now() < cacheExpiresAt) {
      res.setHeader('Cache-Control', 'public, max-age=30');
      res.json({ matches: cachedMatches, configured: true, stale: false });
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
      cacheExpiresAt = Date.now() + CACHE_TTL_MS;

      res.setHeader('Cache-Control', 'public, max-age=30');
      res.json({ matches: bangladeshMatches, configured: true, stale: false });
    } catch {
      res.setHeader('Cache-Control', 'public, max-age=15');
      res.json({
        matches: cachedMatches,
        configured: true,
        stale: cachedMatches.length > 0,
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
