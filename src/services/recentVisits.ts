export interface QuickHubItem {
  id: string;
  to: string;
  labelEn: string;
  labelBn: string;
  subEn: string;
  subBn: string;
}

export interface RecentVisit {
  path: string;
  labelEn: string;
  labelBn: string;
  kind: 'hub' | 'player' | 'rivalry' | 'match' | 'district' | 'era';
  visitedAt: number;
}

export const QUICK_HUB_CATALOG: QuickHubItem[] = [
  {
    id: 'fixtures',
    to: '/fixtures',
    labelEn: 'Live & Fixtures',
    labelBn: 'লাইভ ও সূচি',
    subEn: 'Scores & alerts',
    subBn: 'স্কোর ও অ্যালার্ট',
  },
  {
    id: 'predictor',
    to: '/predictor',
    labelEn: 'Match Predictor',
    labelBn: 'ম্যাচ প্রেডিক্টর',
    subEn: 'Simulate games',
    subBn: 'ম্যাচ সিমুলেট',
  },
  {
    id: 'daily',
    to: '/daily',
    labelEn: 'Daily Tiger',
    labelBn: 'ডেইলি চ্যালেঞ্জ',
    subEn: 'Mystery player',
    subBn: 'মিস্ট্রি প্লেয়ার',
  },
  {
    id: 'quiz',
    to: '/quiz',
    labelEn: 'Cricket Quiz',
    labelBn: 'ক্রিকেট কুইজ',
    subEn: 'Test your IQ',
    subBn: 'জ্ঞান পরীক্ষা',
  },
  {
    id: 'records',
    to: '/records',
    labelEn: 'Record Book',
    labelBn: 'রেকর্ড বুক',
    subEn: 'All-time marks',
    subBn: 'সর্বকালের রেকর্ড',
  },
  {
    id: 'compare',
    to: '/compare',
    labelEn: 'Compare Stars',
    labelBn: 'তুলনা করুন',
    subEn: 'Head-to-head',
    subBn: 'মুখোমুখি পরিসংখ্যান',
  },
  {
    id: 'matches',
    to: '/matches',
    labelEn: 'Historic Matches',
    labelBn: 'ঐতিহাসিক ম্যাচ',
    subEn: 'Iconic wins',
    subBn: 'স্মরণীয় জয়',
  },
  {
    id: 'rivalries',
    to: '/rivalries',
    labelEn: 'Rivalries',
    labelBn: 'প্রতিদ্বন্দ্বিতা',
    subEn: 'H2H dossiers',
    subBn: 'মুখোমুখি লড়াই',
  },
  {
    id: 'venues',
    to: '/venues',
    labelEn: 'Venues Guide',
    labelBn: 'ভেন্যু গাইড',
    subEn: 'Pitch & grounds',
    subBn: 'পিচ ও স্টেডিয়াম',
  },
  {
    id: 'fanzone',
    to: '/fanzone#dream-xi',
    labelEn: 'Dream XI',
    labelBn: 'ড্রিম XI',
    subEn: 'Pitch builder',
    subBn: 'একাদশ সাজান',
  },
  {
    id: 'tigresses',
    to: '/tigresses',
    labelEn: 'Tigresses Hub',
    labelBn: 'টাইগ্রেস হাব',
    subEn: 'Women’s stars',
    subBn: 'নারী ক্রিকেট',
  },
  {
    id: 'passport',
    to: '/passport',
    labelEn: 'Fan Passport',
    labelBn: 'ফ্যান পাসপোর্ট',
    subEn: 'Badges & streak',
    subBn: 'ব্যাজ ও স্ট্রিক',
  },
];

export const DEFAULT_PINNED_HUB_IDS = [
  'fixtures',
  'predictor',
  'daily',
  'quiz',
  'records',
  'compare',
];

export const MAX_PINNED_HUBS = 6;
const MAX_RECENT_VISITS = 6;

const PINNED_KEY = 'cricketerbd_pinned_hubs_v1';
const RECENT_KEY = 'cricketerbd_recent_visits_v1';
export const MATCHDAY_PREFS_EVENT = 'cricketerbd:matchday-prefs-updated';

const VALID_HUB_IDS = new Set(QUICK_HUB_CATALOG.map((item) => item.id));

const STATIC_ROUTE_META: Record<
  string,
  { labelEn: string; labelBn: string; kind: RecentVisit['kind'] }
> = {
  '/players': { labelEn: 'Players Directory', labelBn: 'খেলোয়াড় তালিকা', kind: 'hub' },
  '/captains': { labelEn: 'Captains', labelBn: 'অধিনায়কবৃন্দ', kind: 'hub' },
  '/leaders': { labelEn: 'Leaderboards', labelBn: 'লিডারবোর্ড', kind: 'hub' },
  '/records': { labelEn: 'Record Book', labelBn: 'রেকর্ড বুক', kind: 'hub' },
  '/caps': { labelEn: 'Test & ODI Caps', labelBn: 'ক্যাপ তালিকা', kind: 'hub' },
  '/fixtures': { labelEn: 'Live & Fixtures', labelBn: 'লাইভ ও সূচি', kind: 'hub' },
  '/predictor': { labelEn: 'Match Predictor', labelBn: 'ম্যাচ প্রেডিক্টর', kind: 'hub' },
  '/debates': { labelEn: 'Fan Debates', labelBn: 'ফ্যান ডিবেট', kind: 'hub' },
  '/districts': { labelEn: 'Districts Map', labelBn: 'জেলা মানচিত্র', kind: 'district' },
  '/compare': { labelEn: 'Compare Players', labelBn: 'খেলোয়াড় তুলনা', kind: 'hub' },
  '/milestones': { labelEn: 'Milestones', labelBn: 'মাইলফলক', kind: 'hub' },
  '/matches': { labelEn: 'Historic Matches', labelBn: 'ঐতিহাসিক ম্যাচ', kind: 'match' },
  '/tournaments': { labelEn: 'Tournaments', labelBn: 'টুর্নামেন্টসমূহ', kind: 'hub' },
  '/domestic': { labelEn: 'Domestic Cricket', labelBn: 'ঘরোয়া ক্রিকেট', kind: 'hub' },
  '/venues': { labelEn: 'Venues Guide', labelBn: 'ভেন্যু গাইড', kind: 'hub' },
  '/daily': { labelEn: 'Daily Tiger', labelBn: 'ডেইলি চ্যালেঞ্জ', kind: 'hub' },
  '/games': { labelEn: 'Mini Games', labelBn: 'মিনি গেমস', kind: 'hub' },
  '/quiz': { labelEn: 'Cricket Quiz', labelBn: 'ক্রিকেট কুইজ', kind: 'hub' },
  '/fanzone': { labelEn: 'Dream XI & Fan Zone', labelBn: 'ড্রিম XI ও ফ্যান জোন', kind: 'hub' },
  '/passport': { labelEn: 'Fan Passport', labelBn: 'ফ্যান পাসপোর্ট', kind: 'hub' },
  '/rivalries': { labelEn: 'Rivalries', labelBn: 'প্রতিদ্বন্দ্বিতা', kind: 'rivalry' },
  '/partnerships': { labelEn: 'Partnerships', labelBn: 'জুটিসমূহ', kind: 'hub' },
  '/honors': { labelEn: 'Honors & Awards', labelBn: 'সম্মাননা ও পুরস্কার', kind: 'hub' },
  '/tigresses': { labelEn: 'Tigresses Hub', labelBn: 'টাইগ্রেস হাব', kind: 'hub' },
  '/thrillers': { labelEn: 'Thrillers', labelBn: 'রোমাঞ্চকর ম্যাচ', kind: 'match' },
  '/jerseys': { labelEn: 'Iconic Jerseys', labelBn: 'আইকনিক জার্সি', kind: 'hub' },
  '/cabinet': { labelEn: 'Trophy Cabinet', labelBn: 'ট্রফি ক্যাবিনেট', kind: 'hub' },
  '/about': { labelEn: 'About Archive', labelBn: 'আর্কাইভ সম্পর্কে', kind: 'hub' },
};

function emitUpdate(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(MATCHDAY_PREFS_EVENT));
  }
}

function titleCaseSlug(rawSlug: string): string {
  return decodeURIComponent(rawSlug)
    .replace(/[-_]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function resolveRouteVisit(pathname: string): Omit<RecentVisit, 'visitedAt'> | null {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/' || clean.startsWith('/admin')) return null;

  const exact = STATIC_ROUTE_META[clean];
  if (exact) {
    return { path: clean, ...exact };
  }

  const segments = clean.split('/').filter(Boolean);
  if (segments.length !== 2) return null;

  const [section, slug] = segments;
  const readable = titleCaseSlug(slug);
  if (!readable) return null;

  if (section === 'players') {
    return { path: clean, labelEn: readable, labelBn: readable, kind: 'player' };
  }
  if (section === 'rivalries') {
    return {
      path: clean,
      labelEn: `vs ${readable.replace(/^Tigresses\s+/i, '')}`,
      labelBn: `বনাম ${readable.replace(/^Tigresses\s+/i, '')}`,
      kind: 'rivalry',
    };
  }
  if (section === 'matches') {
    return { path: clean, labelEn: readable, labelBn: readable, kind: 'match' };
  }
  if (section === 'districts') {
    return { path: clean, labelEn: readable, labelBn: readable, kind: 'district' };
  }
  if (section === 'era') {
    return { path: clean, labelEn: `${readable} Era`, labelBn: `${readable} যুগ`, kind: 'era' };
  }
  return null;
}

export function loadPinnedHubIds(): string[] {
  if (typeof window === 'undefined') return [...DEFAULT_PINNED_HUB_IDS];
  try {
    const raw = window.localStorage.getItem(PINNED_KEY);
    if (!raw) return [...DEFAULT_PINNED_HUB_IDS];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [...DEFAULT_PINNED_HUB_IDS];
    const clean = parsed
      .filter((id): id is string => typeof id === 'string' && VALID_HUB_IDS.has(id))
      .slice(0, MAX_PINNED_HUBS);
    const deduped = Array.from(new Set(clean));
    return deduped.length > 0 ? deduped : [...DEFAULT_PINNED_HUB_IDS];
  } catch {
    return [...DEFAULT_PINNED_HUB_IDS];
  }
}

export function savePinnedHubIds(ids: string[]): string[] {
  const deduped = Array.from(
    new Set(ids.filter((id) => VALID_HUB_IDS.has(id)))
  ).slice(0, MAX_PINNED_HUBS);
  const next = deduped.length > 0 ? deduped : [...DEFAULT_PINNED_HUB_IDS];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PINNED_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    emitUpdate();
  }
  return next;
}

export function resetPinnedHubIds(): string[] {
  return savePinnedHubIds(DEFAULT_PINNED_HUB_IDS);
}

export function loadRecentVisits(): RecentVisit[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is RecentVisit =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as RecentVisit).path === 'string' &&
          typeof (item as RecentVisit).labelEn === 'string' &&
          typeof (item as RecentVisit).visitedAt === 'number'
      )
      .slice(0, MAX_RECENT_VISITS);
  } catch {
    return [];
  }
}

export function recordRecentVisit(pathname: string): void {
  if (typeof window === 'undefined') return;
  const resolved = resolveRouteVisit(pathname);
  if (!resolved) return;

  const existing = loadRecentVisits().filter((entry) => entry.path !== resolved.path);
  const next: RecentVisit[] = [
    { ...resolved, visitedAt: Date.now() },
    ...existing,
  ].slice(0, MAX_RECENT_VISITS);

  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  emitUpdate();
}

export function clearRecentVisits(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(RECENT_KEY);
  } catch {
    // Ignore storage errors
  }
  emitUpdate();
}
