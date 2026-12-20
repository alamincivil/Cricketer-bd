import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { HISTORIC_MATCHES } from '../src/data/historicMatches.ts';

export interface ServerFormatStats {
  matches?: number;
  runs?: number;
  wickets?: number;
  battingAvg?: number;
  strikeRate?: number;
  highScore?: string;
  hundreds?: number;
  fifties?: number;
  economy?: number;
  fiveWickets?: number;
  bestBowling?: string;
}

export interface ServerPlayerRecord {
  id: string;
  fullName: string;
  knownAs: string;
  district?: string;
  birthPlace?: string;
  dob?: string;
  role: string;
  formats?: string[];
  eraTags?: string[];
  statsSummary?: {
    test?: ServerFormatStats;
    odi?: ServerFormatStats;
    t20i?: ServerFormatStats;
    domestic?: ServerFormatStats;
  };
  bioEn?: string;
  imageUrl?: string;
  sourceUrls?: string[];
  status?: 'published' | 'draft';
}

export interface ResolvedSocialMeta {
  title: string;
  description: string;
  url: string;
  canonicalUrl: string;
  image: string;
  imageAlt: string;
  ogType: 'website' | 'profile' | 'article';
  twitterCard: 'summary_large_image' | 'summary';
  jsonLd: Record<string, unknown>;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{0,127}$/;
const SITE_NAME = 'Cricketer.bd';
const DEFAULT_TITLE = 'Cricketer.bd | Bangladesh Cricketers Biography Portal';
const DEFAULT_DESCRIPTION =
  'A comprehensive biography portal for Bangladesh cricketers, featuring career statistics, historic scorecards, comparisons, and personal stories.';

// ---------------------------------------------------------------------------
// Load bundled players & Firebase config once at startup
// ---------------------------------------------------------------------------
let staticPlayersMap: Map<string, ServerPlayerRecord> | null = null;
let firebaseRestConfig: { projectId: string; databaseId: string } | null | undefined;

function getStaticPlayersMap(): Map<string, ServerPlayerRecord> {
  if (staticPlayersMap) return staticPlayersMap;
  const map = new Map<string, ServerPlayerRecord>();
  try {
    const filePath = path.join(ROOT_DIR, 'src', 'data', 'players.json');
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (item && typeof item === 'object' && typeof (item as ServerPlayerRecord).id === 'string') {
          const p = item as ServerPlayerRecord;
          if (SLUG_REGEX.test(p.id) && p.status !== 'draft') {
            map.set(p.id, p);
          }
        }
      }
    }
  } catch {
    // Graceful empty map if file cannot be read
  }
  staticPlayersMap = map;
  return map;
}

function getFirebaseRestConfig(): { projectId: string; databaseId: string } | null {
  if (firebaseRestConfig !== undefined) return firebaseRestConfig;
  try {
    const configPath = path.join(ROOT_DIR, 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as { projectId?: string; firestoreDatabaseId?: string };
    if (
      typeof parsed.projectId === 'string' &&
      /^[a-z0-9-]+$/.test(parsed.projectId) &&
      typeof parsed.firestoreDatabaseId === 'string' &&
      /^[a-zA-Z0-9()_-]+$/.test(parsed.firestoreDatabaseId)
    ) {
      firebaseRestConfig = {
        projectId: parsed.projectId,
        databaseId: parsed.firestoreDatabaseId,
      };
      return firebaseRestConfig;
    }
  } catch {
    // No Firebase config available
  }
  firebaseRestConfig = null;
  return null;
}

// Bounded in-memory cache for Firestore REST lookups (5-minute TTL)
const FIRESTORE_CACHE_TTL_MS = 5 * 60_000;
const FIRESTORE_CACHE_MAX = 250;
const firestorePlayerCache = new Map<
  string,
  { state: 'found' | 'draft' | 'not_found'; player: ServerPlayerRecord | null; expiresAt: number }
>();

function parseFirestoreValue(val: unknown): unknown {
  if (!val || typeof val !== 'object') return undefined;
  const v = val as Record<string, unknown>;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return Boolean(v.booleanValue);
  if ('nullValue' in v) return null;
  if ('arrayValue' in v && v.arrayValue && typeof v.arrayValue === 'object') {
    const arr = (v.arrayValue as { values?: unknown[] }).values;
    return Array.isArray(arr) ? arr.map(parseFirestoreValue) : [];
  }
  if ('mapValue' in v && v.mapValue && typeof v.mapValue === 'object') {
    const fields = (v.mapValue as { fields?: Record<string, unknown> }).fields;
    if (!fields || typeof fields !== 'object') return {};
    const out: Record<string, unknown> = {};
    for (const [k, fv] of Object.entries(fields)) {
      out[k] = parseFirestoreValue(fv);
    }
    return out;
  }
  return undefined;
}

async function fetchPlayerFromFirestoreRest(
  id: string
): Promise<{ state: 'found' | 'draft' | 'not_found' | 'error'; player: ServerPlayerRecord | null }> {
  if (!SLUG_REGEX.test(id)) return { state: 'not_found', player: null };
  const cfg = getFirebaseRestConfig();
  if (!cfg) return { state: 'not_found', player: null };

  const cached = firestorePlayerCache.get(id);
  if (cached && cached.expiresAt > Date.now()) {
    return { state: cached.state, player: cached.player };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1200);
  try {
    const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      cfg.projectId
    )}/databases/${encodeURIComponent(cfg.databaseId)}/documents/players/${encodeURIComponent(id)}`;
    const resp = await fetch(endpoint, { signal: controller.signal });
    if (!resp.ok) {
      if (resp.status === 404) {
        cacheFirestoreLookup(id, 'not_found', null);
        return { state: 'not_found', player: null };
      }
      return { state: 'error', player: null };
    }
    const docJson = (await resp.json()) as { fields?: Record<string, unknown> };
    if (!docJson?.fields) return { state: 'not_found', player: null };

    const decoded: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(docJson.fields)) {
      decoded[k] = parseFirestoreValue(v);
    }

    if (decoded.status === 'draft') {
      cacheFirestoreLookup(id, 'draft', null);
      return { state: 'draft', player: null };
    }
    if (typeof decoded.fullName !== 'string' || typeof decoded.role !== 'string') {
      return { state: 'error', player: null };
    }

    const player: ServerPlayerRecord = {
      id,
      fullName: decoded.fullName,
      knownAs:
        typeof decoded.knownAs === 'string' && decoded.knownAs
          ? decoded.knownAs
          : decoded.fullName,
      district: typeof decoded.district === 'string' ? decoded.district : undefined,
      birthPlace: typeof decoded.birthPlace === 'string' ? decoded.birthPlace : undefined,
      dob: typeof decoded.dob === 'string' ? decoded.dob : undefined,
      role: decoded.role,
      formats: Array.isArray(decoded.formats)
        ? decoded.formats.filter((f): f is string => typeof f === 'string')
        : undefined,
      eraTags: Array.isArray(decoded.eraTags)
        ? decoded.eraTags.filter((e): e is string => typeof e === 'string')
        : undefined,
      statsSummary:
        decoded.statsSummary && typeof decoded.statsSummary === 'object'
          ? (decoded.statsSummary as ServerPlayerRecord['statsSummary'])
          : undefined,
      bioEn: typeof decoded.bioEn === 'string' ? decoded.bioEn : undefined,
      imageUrl: typeof decoded.imageUrl === 'string' ? decoded.imageUrl : undefined,
      sourceUrls: Array.isArray(decoded.sourceUrls)
        ? decoded.sourceUrls.filter((u): u is string => typeof u === 'string')
        : undefined,
      status: 'published',
    };
    cacheFirestoreLookup(id, 'found', player);
    return { state: 'found', player };
  } catch {
    return { state: 'error', player: null };
  } finally {
    clearTimeout(timer);
  }
}

function cacheFirestoreLookup(
  id: string,
  state: 'found' | 'draft' | 'not_found',
  player: ServerPlayerRecord | null
): void {
  if (firestorePlayerCache.size >= FIRESTORE_CACHE_MAX) {
    const firstKey = firestorePlayerCache.keys().next().value;
    if (firstKey) firestorePlayerCache.delete(firstKey);
  }
  firestorePlayerCache.set(id, {
    state,
    player,
    expiresAt: Date.now() + FIRESTORE_CACHE_TTL_MS,
  });
}

async function resolvePlayerBySlug(rawId: string | undefined): Promise<ServerPlayerRecord | null> {
  if (!rawId) return null;
  const cleanId = rawId.trim().toLowerCase();
  if (!SLUG_REGEX.test(cleanId)) return null;

  // Prefer live Firestore record (cached 5m, 1.2s timeout), never leak drafts
  const live = await fetchPlayerFromFirestoreRest(cleanId);
  if (live.state === 'found' && live.player) return live.player;
  if (live.state === 'draft') return null;

  return getStaticPlayersMap().get(cleanId) || null;
}

// ---------------------------------------------------------------------------
// Escaping & URL Safety Helpers
// ---------------------------------------------------------------------------
export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeJsonLdSerialize(data: Record<string, unknown>): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function sanitizeSafeHttpsImageUrl(rawUrl?: string): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(host) ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      host.includes('placeholder') ||
      host.includes('example.com')
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function resolveBaseOrigin(req: {
  protocol?: string;
  get?: (name: string) => string | undefined;
}): string {
  const envUrl = (process.env.APP_URL || process.env.VITE_SITE_URL || '').trim();
  if (envUrl) {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return `${parsed.protocol}//${parsed.host}`;
      }
    } catch {
      // fall through
    }
  }

  const hostHeader = req.get?.('host')?.trim() || '';
  if (hostHeader && /^[a-zA-Z0-9.-]+(?::[0-9]{1,5})?$/.test(hostHeader)) {
    const proto = req.protocol === 'https' ? 'https' : 'http';
    return `${proto}://${hostHeader}`;
  }

  return 'https://cricketer.bd';
}

function safeDecodeParam(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return '';
  }
}

function truncateText(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

// ---------------------------------------------------------------------------
// Cricket Stats Formatting for Social Snippets
// ---------------------------------------------------------------------------
type CompareFormat = 'All' | 'Test' | 'ODI' | 'T20I';

function parseCompareFormat(raw?: string): CompareFormat {
  if (!raw) return 'All';
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'test') return 'Test';
  if (normalized === 'odi') return 'ODI';
  if (normalized === 't20i' || normalized === 't20') return 'T20I';
  return 'All';
}

function getFormatLine(label: string, s?: ServerFormatStats): string | null {
  if (!s) return null;
  const matches = s.matches || 0;
  const runs = s.runs || 0;
  const wickets = s.wickets || 0;
  if (matches === 0 && runs === 0 && wickets === 0) return null;

  const parts: string[] = [];
  if (matches > 0) parts.push(`${matches} M`);
  if (runs > 0) parts.push(`${runs.toLocaleString('en-US')} R`);
  if (wickets > 0) parts.push(`${wickets.toLocaleString('en-US')} W`);
  return `${label}: ${parts.join(' · ')}`;
}

function getCombinedStats(player: ServerPlayerRecord, format: CompareFormat): {
  matches: number;
  runs: number;
  wickets: number;
  hundreds: number;
} {
  const summary = player.statsSummary || {};
  if (format !== 'All') {
    const key = format.toLowerCase() as 'test' | 'odi' | 't20i';
    const s = summary[key];
    return {
      matches: s?.matches || 0,
      runs: s?.runs || 0,
      wickets: s?.wickets || 0,
      hundreds: s?.hundreds || 0,
    };
  }
  const intl = [summary.test, summary.odi, summary.t20i].filter(Boolean) as ServerFormatStats[];
  const list = intl.length > 0 ? intl : summary.domestic ? [summary.domestic] : [];
  return list.reduce<{ matches: number; runs: number; wickets: number; hundreds: number }>(
    (acc, cur) => ({
      matches: acc.matches + (cur.matches || 0),
      runs: acc.runs + (cur.runs || 0),
      wickets: acc.wickets + (cur.wickets || 0),
      hundreds: acc.hundreds + (cur.hundreds || 0),
    }),
    { matches: 0, runs: 0, wickets: 0, hundreds: 0 }
  );
}

function formatCompactPlayerSnippet(player: ServerPlayerRecord, format: CompareFormat): string {
  const s = getCombinedStats(player, format);
  const parts: string[] = [];
  if (s.matches > 0) parts.push(`${s.matches} M`);
  if (s.runs > 0) parts.push(`${s.runs.toLocaleString('en-US')} R`);
  if (s.wickets > 0) parts.push(`${s.wickets.toLocaleString('en-US')} W`);
  if (s.hundreds > 0 && parts.length < 3) parts.push(`${s.hundreds}×100`);
  if (parts.length === 0) return `${player.knownAs} (${player.role})`;
  return `${player.knownAs} (${parts.join(', ')})`;
}

// ---------------------------------------------------------------------------
// Static Route Defaults
// ---------------------------------------------------------------------------
const STATIC_ROUTE_META: Record<string, { title: string; description: string }> = {
  '/daily': {
    title: 'Daily Mystery Tiger Challenge | Cricketer.bd',
    description:
      'Guess today’s mystery Bangladesh cricketer in 6 tries using Wordle-style role, district, era, format, and stats clues. Build your daily streak and share spoiler-free WhatsApp cards.',
  },
  '/records': {
    title: 'Bangladesh Cricket Record Book & Live Milestone Radar | Cricketer.bd',
    description:
      'Highest Bangladesh partnerships, fastest centuries, team totals, 10-opponent head-to-head records, live active Tigers milestone radar, and the fan-voted Unbreakable Record poll.',
  },
  '/caps': {
    title: 'Official Bangladesh Cap Wall — Test, ODI & T20I Debuts | Cricketer.bd',
    description:
      'Explore Bangladesh’s official international cap numbers across Men’s Test, ODI, T20I and Women’s ODI & T20I cricket with Inaugural XIs, debut milestones, and downloadable PNG Cap Certificates.',
  },
  '/fixtures': {
    title: 'Bangladesh Series Calendar & Matchday Predictor | Cricketer.bd',
    description:
      'Upcoming Bangladesh Men’s and Women’s international series, BST/Local kickoff times, .ics calendar exports, live Match Winner & Player to Watch fan polls, and WhatsApp Matchday Prediction Cards.',
  },
  '/debates': {
    title: 'All-Time Debate Arena & Era Battle Hub | Cricketer.bd',
    description:
      'Settle Bangladesh cricket’s 10 classic debates—Era Battles, Player Duels, Greatest Wins, and Tigresses milestones—with live Firestore fan voting and downloadable bilingual PNG Verdict Cards.',
  },
  '/players': {
    title: 'Bangladesh Cricketers Directory | Cricketer.bd',
    description:
      'Browse and filter Men’s, Women’s, and Domestic Bangladesh cricketers by format, role, district, and era.',
  },
  '/compare': {
    title: 'Player Comparison & Head-to-Head Stats | Cricketer.bd',
    description:
      'Compare up to 3 Bangladesh cricketers side-by-side across Test, ODI, and T20I stats, format charts, and impact radars.',
  },
  '/matches': {
    title: 'Historic Bangladesh Match Scorecards Vault | Cricketer.bd',
    description:
      'Relive Bangladesh’s greatest wins across Men’s, Women’s, and U19 cricket with full scorecards and shareable Match Memory Cards.',
  },
  '/tournaments': {
    title: 'ICC Tournaments & Historic Series Hub | Cricketer.bd',
    description:
      'Explore Bangladesh’s campaigns across ICC World Cups, Champions Trophy, Asia Cup, Women’s, and U19 tournaments.',
  },
  '/domestic': {
    title: 'Domestic Cricket & BPL Heritage Hub | Cricketer.bd',
    description:
      'Celebrate BPL champions, Dhaka Premier League (DPL), National Cricket League (NCL), and Bangladesh Cricket League (BCL) legends.',
  },
  '/venues': {
    title: 'Bangladesh Cricket Stadiums & Venues Guide | Cricketer.bd',
    description:
      'Discover Mirpur, Chattogram, Sylhet, Khulna, and Fatullah international stadiums with pitch records and iconic memories.',
  },
  '/captains': {
    title: 'Bangladesh Cricket Captains Archive | Cricketer.bd',
    description:
      'Inspect leadership records, win percentages, and tenures of Bangladesh’s Test, ODI, and T20I captains.',
  },
  '/leaders': {
    title: 'All-Time Statistical Leaders | Cricketer.bd',
    description:
      'Top run-scorers, leading wicket-takers, century makers, and five-wicket haul leaders for Bangladesh cricket.',
  },
  '/games': {
    title: 'Guess the Tiger & Stat Duel Cricket Games | Cricketer.bd',
    description:
      'Play daily Guess the Tiger puzzles and Higher-or-Lower Stat Duel streaks powered by Bangladesh cricket career stats.',
  },
  '/quiz': {
    title: 'Bangladesh Cricket Trivia Quiz & Leaderboard | Cricketer.bd',
    description:
      'Test your Bangladesh cricket knowledge across World Cups, Test milestones, captains, and records.',
  },
  '/districts': {
    title: 'Cricketers by District Map | Cricketer.bd',
    description:
      'Explore Bangladesh’s 64 districts and discover international cricketers born in each region.',
  },
  '/milestones': {
    title: 'Bangladesh Cricket Historic Milestones Timeline | Cricketer.bd',
    description:
      'Trace Bangladesh’s cricket journey from the 1997 ICC Trophy and 2000 Test debut to historic overseas triumphs.',
  },
  '/passport': {
    title: 'Tigers Fan Passport & Unlockable Badges Hub | Cricketer.bd',
    description:
      'Personalize your official Bangladesh Cricket Fan Passport, unlock 12 cross-portal Tiger Badges across 5 Fan Ranks, sync across devices, and share bilingual PNG Passport Cards.',
  },
  '/rivalries': {
    title: 'Bangladesh Rivalry & Opponent Dossier Hub | Cricketer.bd',
    description:
      'Complete Test, ODI & T20I head-to-head dossiers against all 10 Test nations plus Women’s Tigresses rivalries, top performers, famous wins, and live fan polls.',
  },
  '/partnerships': {
    title: 'All-Time Partnerships & Iconic Stands Vault | Cricketer.bd',
    description:
      'Celebrate Bangladesh cricket’s greatest batting stands, iconic bowling duos, and Tigresses partnerships with contribution split bars, linked scorecards, live fan voting, and shareable PNG cards.',
  },
  '/honors': {
    title: 'Centuries & Five-Wicket Hauls Registry | Cricketer.bd',
    description:
      'Explore Bangladesh cricket’s greatest Test double centuries, iconic hundreds, five-wicket hauls, and Tigresses milestones with dual live fan polls and shareable PNG cards.',
  },
  '/tigresses': {
    title: 'Tigresses — Bangladesh Women’s Cricket Hub | Cricketer.bd',
    description:
      'The dedicated home of Bangladesh Women’s Cricket: complete Tigresses squad, W-ODI & W-T20I leaders, 2018 Asia Cup glory timeline, live fan polls, and shareable PNG tribute cards.',
  },
  '/thrillers': {
    title: 'Hat-Tricks & Last-Over Thrillers Vault | Cricketer.bd',
    description:
      'Relive Bangladesh cricket’s most dramatic hat-tricks, final-over wins, and heroic defenses with ball-by-ball sequence strips, Drama Meters, dual live fan polls, and shareable PNG cards.',
  },
  '/jerseys': {
    title: 'Iconic Jerseys & Kit Evolution Archive | Cricketer.bd',
    description:
      'Explore Bangladesh cricket’s iconic jerseys from 1997 to 2024 across World Cups, Test Whites, Tigresses, and U19 champions with custom SVG kits, front/back flips, live fan polls, and PNG cards.',
  },
  '/cabinet': {
    title: 'Historic Series & Trophy Cabinet Vault | Cricketer.bd',
    description:
      'Walk through Bangladesh cricket’s museum trophy cabinet across 15 global titles, Banglawash sweeps, and landmark Test victories with custom illustrated trophies, dual live fan polls, and PNG share cards.',
  },
};

// ---------------------------------------------------------------------------
// Main Route Metadata Resolver
// ---------------------------------------------------------------------------
export async function resolveSocialMetaForRequest(req: {
  path: string;
  originalUrl?: string;
  query?: Record<string, unknown>;
  protocol?: string;
  get?: (name: string) => string | undefined;
}): Promise<ResolvedSocialMeta> {
  const origin = resolveBaseOrigin(req);
  const defaultImage = `${origin}/og-stadium.jpg`;
  const cleanPath = (req.path || '/').replace(/\/+$/, '') || '/';

  // 1. Player Detail Route: /players/:id
  const playerMatch = /^\/players\/([^/]+)$/.exec(cleanPath);
  if (playerMatch) {
    const player = await resolvePlayerBySlug(safeDecodeParam(playerMatch[1]));
    if (player) {
      const formatLines = [
        getFormatLine('Test', player.statsSummary?.test),
        getFormatLine('ODI', player.statsSummary?.odi),
        getFormatLine('T20I', player.statsSummary?.t20i),
      ].filter((line): line is string => Boolean(line));

      if (formatLines.length === 0) {
        const dom = getFormatLine('Domestic', player.statsSummary?.domestic);
        if (dom) formatLines.push(dom);
      }

      const locationLabel = player.district ? ` from ${player.district}` : '';
      const statsSummaryText =
        formatLines.length > 0
          ? `${formatLines.join(' | ')}.`
          : player.bioEn
            ? truncateText(player.bioEn, 110)
            : 'Career stats, biography & milestones.';

      const title = `${player.fullName} — ${player.role} | ${SITE_NAME}`;
      const description = truncateText(
        `Bangladesh ${player.role}${locationLabel}. ${statsSummaryText} Explore full career stats & story on ${SITE_NAME}.`,
        195
      );

      const safePortrait = sanitizeSafeHttpsImageUrl(player.imageUrl);
      const canonicalUrl = `${origin}/players/${encodeURIComponent(player.id)}`;

      return {
        title,
        description,
        url: canonicalUrl,
        canonicalUrl,
        image: safePortrait || defaultImage,
        imageAlt: `${player.fullName} — Bangladesh ${player.role}`,
        ogType: 'profile',
        twitterCard: 'summary_large_image',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Person',
          name: player.fullName,
          alternateName: player.knownAs,
          jobTitle: `Bangladesh Cricketer (${player.role})`,
          nationality: 'Bangladesh',
          ...(player.dob ? { birthDate: player.dob } : {}),
          ...(player.birthPlace || player.district
            ? { birthPlace: player.birthPlace || player.district }
            : {}),
          description,
          url: canonicalUrl,
          ...(safePortrait ? { image: safePortrait } : {}),
          ...(player.sourceUrls && player.sourceUrls.length > 0
            ? { sameAs: player.sourceUrls }
            : {}),
        },
      };
    }
  }

  // 2. Player Comparison Route: /compare?a=...&b=...(&c=...&f=...)
  if (cleanPath === '/compare') {
    const query = req.query || {};
    const rawA = typeof query.a === 'string' ? query.a : undefined;
    const rawB = typeof query.b === 'string' ? query.b : undefined;
    const rawC = typeof query.c === 'string' ? query.c : undefined;
    const rawF = typeof query.f === 'string' ? query.f : undefined;
    const format = parseCompareFormat(rawF);

    const resolved = (
      await Promise.all([
        resolvePlayerBySlug(rawA),
        resolvePlayerBySlug(rawB),
        resolvePlayerBySlug(rawC),
      ])
    ).filter((p): p is ServerPlayerRecord => Boolean(p));

    // Deduplicate while preserving slot order
    const uniquePlayers: ServerPlayerRecord[] = [];
    const seen = new Set<string>();
    for (const p of resolved) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        uniquePlayers.push(p);
      }
    }

    if (uniquePlayers.length >= 2) {
      const namesJoined = uniquePlayers.map((p) => p.knownAs).join(' vs ');
      const formatTag = format !== 'All' ? ` (${format})` : '';
      const title = truncateText(`${namesJoined}${formatTag} — Stats Comparison | ${SITE_NAME}`, 85);

      const snippets = uniquePlayers.map((p) => formatCompactPlayerSnippet(p, format));
      const formatLabel = format !== 'All' ? `${format} ` : 'career ';
      const description = truncateText(
        `Head-to-head ${formatLabel}stats: ${snippets.join(' vs ')}. Side-by-side charts & impact radar on ${SITE_NAME}.`,
        195
      );

      const params = new URLSearchParams();
      if (uniquePlayers[0]) params.set('a', uniquePlayers[0].id);
      if (uniquePlayers[1]) params.set('b', uniquePlayers[1].id);
      if (uniquePlayers[2]) params.set('c', uniquePlayers[2].id);
      if (format !== 'All') params.set('f', format);
      const shareUrl = `${origin}/compare?${params.toString()}`;

      return {
        title,
        description,
        url: shareUrl,
        canonicalUrl: shareUrl,
        image: defaultImage,
        imageAlt: `${namesJoined} Bangladesh Cricket Comparison`,
        ogType: 'website',
        twitterCard: 'summary_large_image',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: title,
          description,
          url: shareUrl,
          about: uniquePlayers.map((p) => ({
            '@type': 'Person',
            name: p.fullName,
            url: `${origin}/players/${encodeURIComponent(p.id)}`,
          })),
        },
      };
    }

    if (uniquePlayers.length === 1) {
      const p = uniquePlayers[0];
      const title = `Compare ${p.knownAs} — Head-to-Head | ${SITE_NAME}`;
      const description = truncateText(
        `Compare ${formatCompactPlayerSnippet(p, format)} side-by-side against any Bangladesh cricketer across Test, ODI, and T20I formats on ${SITE_NAME}.`,
        180
      );
      const shareUrl = `${origin}/compare?a=${encodeURIComponent(p.id)}`;
      return {
        title,
        description,
        url: shareUrl,
        canonicalUrl: shareUrl,
        image: sanitizeSafeHttpsImageUrl(p.imageUrl) || defaultImage,
        imageAlt: `${p.fullName} — Compare Stats on ${SITE_NAME}`,
        ogType: 'website',
        twitterCard: 'summary_large_image',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: title,
          description,
          url: shareUrl,
        },
      };
    }
  }

  // 3. Historic Match Scorecard Route: /matches/:id
  const matchRoute = /^\/matches\/([^/]+)$/.exec(cleanPath);
  if (matchRoute) {
    const matchId = safeDecodeParam(matchRoute[1]).trim().toLowerCase();
    if (SLUG_REGEX.test(matchId)) {
      const historicMatch = HISTORIC_MATCHES.find((m) => m.id === matchId);
      if (historicMatch) {
        const title = truncateText(`${historicMatch.titleEn} | ${SITE_NAME}`, 80);
        const description = truncateText(
          `${historicMatch.resultEn}. ${historicMatch.summaryScoreEn}. Player of the Match: ${historicMatch.playerOfMatchEn} (${historicMatch.playerOfMatchFiguresEn}). Full scorecard on ${SITE_NAME}.`,
          195
        );
        const matchUrl = `${origin}/matches/${encodeURIComponent(historicMatch.id)}`;
        return {
          title,
          description,
          url: matchUrl,
          canonicalUrl: matchUrl,
          image: defaultImage,
          imageAlt: `${historicMatch.titleEn} — Historic Bangladesh Scorecard`,
          ogType: 'article',
          twitterCard: 'summary_large_image',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'SportsEvent',
            name: historicMatch.titleEn,
            startDate: historicMatch.date,
            location: historicMatch.venueEn,
            description,
            url: matchUrl,
          },
        };
      }
    }
  }

  // 4. Known Static Hubs & Default Fallback
  const routeOverride = STATIC_ROUTE_META[cleanPath];
  const title = routeOverride?.title || DEFAULT_TITLE;
  const description = routeOverride?.description || DEFAULT_DESCRIPTION;
  const canonicalUrl = routeOverride ? `${origin}${cleanPath}` : `${origin}/`;

  return {
    title,
    description,
    url: canonicalUrl,
    canonicalUrl,
    image: defaultImage,
    imageAlt: `${SITE_NAME} — Bangladesh Cricketers Biography Portal`,
    ogType: 'website',
    twitterCard: 'summary_large_image',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      description,
      url: `${origin}/`,
    },
  };
}

// ---------------------------------------------------------------------------
// Safe HTML Head Meta Injector
// ---------------------------------------------------------------------------
const OG_BLOCK_REGEX = /<!--\s*OG_META_START\s*-->[\s\S]*?<!--\s*OG_META_END\s*-->/;

export function buildSocialMetaBlock(meta: ResolvedSocialMeta): string {
  const title = escapeHtml(meta.title);
  const desc = escapeHtml(meta.description);
  const url = escapeHtml(meta.url);
  const canonical = escapeHtml(meta.canonicalUrl);
  const image = escapeHtml(meta.image);
  const imageAlt = escapeHtml(meta.imageAlt);
  const ogType = escapeHtml(meta.ogType);
  const twitterCard = escapeHtml(meta.twitterCard);
  const jsonLd = safeJsonLdSerialize(meta.jsonLd);

  return `<!-- OG_META_START -->
    <title>${title}</title>
    <meta name="description" content="${desc}" />
    <link rel="canonical" href="${canonical}" />

    <!-- Open Graph -->
    <meta property="og:type" content="${ogType}" />
    <meta property="og:site_name" content="${SITE_NAME}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${desc}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:alt" content="${imageAlt}" />

    <!-- Twitter / X -->
    <meta name="twitter:card" content="${twitterCard}" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${desc}" />
    <meta name="twitter:image" content="${image}" />
    <meta name="twitter:image:alt" content="${imageAlt}" />

    <!-- Schema.org JSON-LD -->
    <script type="application/ld+json">${jsonLd}</script>
    <!-- OG_META_END -->`;
}

export function injectSocialMetaIntoHtml(html: string, meta: ResolvedSocialMeta): string {
  const block = buildSocialMetaBlock(meta);
  if (OG_BLOCK_REGEX.test(html)) {
    return html.replace(OG_BLOCK_REGEX, () => block);
  }
  // Fallback if HTML comments were stripped: remove existing SEO/OG/Twitter/JSON-LD tags first
  const stripped = html
    .replace(/<title>[\s\S]*?<\/title>/gi, '')
    .replace(/<meta\s+name="description"[^>]*>/gi, '')
    .replace(/<link\s+rel="canonical"[^>]*>/gi, '')
    .replace(/<meta\s+property="og:[^"]+"[^>]*>/gi, '')
    .replace(/<meta\s+name="twitter:[^"]+"[^>]*>/gi, '')
    .replace(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/gi, '');
  return stripped.replace('</head>', `${block}\n  </head>`);
}
