import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Award,
  BadgeCheck,
  BookMarked,
  Building2,
  CalendarDays,
  Clock,
  Compass,
  CornerDownLeft,
  Crown,
  Flame,
  Gamepad2,
  Handshake,
  HelpCircle,
  History,
  Info,
  Landmark,
  MapPin,
  Medal,
  Scale,
  ScrollText,
  Search,
  Shirt,
  Sparkles,
  Swords,
  Trophy,
  User,
  X,
  Zap,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  getLocalizedEra,
  translateCaptainName,
  translateDistrict,
  translateFormat,
  translateRole,
} from '../i18n/translations';
import {
  computeCareerDeeperStats,
  getPlayerDivision,
  searchPlayers,
} from '../services/players';
import { PlayerDivision } from '../types/player';
import { JERSEY_ENTRIES } from '../data/jerseys';
import { TROPHY_ENTRIES } from '../data/trophyCabinet';
import { THRILLER_VAULT } from '../data/thrillers';
import { HONOR_VAULT } from '../data/honors';
import { PARTNERSHIP_VAULT } from '../data/partnerships';
import { RIVALRY_DOSSIERS } from '../data/rivalries';
import { HISTORIC_MATCHES } from '../data/historicMatches';
import { normalizeBnDigits } from '../services/recordsBookmarks';
import PlayerAvatar from './PlayerAvatar';

export type QuickSearchCategory =
  | 'all'
  | 'vault'
  | 'moment'
  | 'player'
  | 'district'
  | 'captain'
  | 'era';

type ItemBadgeKind =
  | 'vault'
  | 'cabinet'
  | 'jersey'
  | 'thriller'
  | 'honor'
  | 'partnership'
  | 'rivalry'
  | 'match'
  | 'tigresses'
  | 'arcade'
  | 'passport'
  | 'records'
  | 'caps'
  | 'debates'
  | 'venues'
  | 'domestic'
  | 'tournaments'
  | 'fixtures'
  | 'daily'
  | 'quiz'
  | 'info';

interface CommandSearchItem {
  uid: string;
  category: Exclude<QuickSearchCategory, 'all'>;
  title: string;
  subtitle: string;
  path: string;
  imageUrl?: string;
  avatarName?: string;
  division?: PlayerDivision;
  badgeKind?: ItemBadgeKind;
  playerId?: string;
  popularityScore?: number;
  searchScore: number;
}

interface VaultShortcutDef {
  id: string;
  path: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  keywords: string[];
  badgeKind: ItemBadgeKind;
  featured?: boolean;
}

const VAULT_SHORTCUTS: VaultShortcutDef[] = [
  {
    id: 'cabinet',
    path: '/cabinet',
    titleEn: 'Historic Series & Trophy Cabinet Vault',
    titleBn: 'ঐতিহাসিক সিরিজ ও ট্রফি ক্যাবিনেট ভল্ট',
    subtitleEn: '15 trophies & sweeps · Museum shelves · Dual live polls & PNG cards',
    subtitleBn: '১৫টি ট্রফি ও বাংলাওয়াশ · মিউজিয়াম তাক · লাইভ পোল ও PNG কার্ড',
    keywords: ['trophy', 'cabinet', 'cup', 'asia cup', 'world cup', 'banglawash', 'sweep', 'series', 'ট্রফি', 'বাংলাওয়াশ', 'ক্যাবিনেট'],
    badgeKind: 'cabinet',
    featured: true,
  },
  {
    id: 'jerseys',
    path: '/jerseys',
    titleEn: 'Iconic Jerseys & Kit Evolution Archive',
    titleBn: 'আইকনিক জার্সি ও কিট বিবর্তন আর্কাইভ',
    subtitleEn: '16 custom-illustrated kits (1997–2024) · Front/Back flip · Live polls',
    subtitleBn: '১৯৯৭–২০২৪ সালের ১৬টি জার্সি · সামনে/পেছনে ফ্লিপ · লাইভ পোল',
    keywords: ['jersey', 'kit', 'shirt', 'uniform', 'jamdani', 'world cup kit', 'জার্সি', 'পোশাক', 'কিট'],
    badgeKind: 'jersey',
    featured: true,
  },
  {
    id: 'thrillers',
    path: '/thrillers',
    titleEn: 'Hat-Tricks & Last-Over Thrillers Vault',
    titleBn: 'হ্যাটট্রিক ও শেষ ওভারের থ্রিলার ভল্ট',
    subtitleEn: '14 dramatic finishes · Ball-by-ball strips · Drama Meter & live polls',
    subtitleBn: '১৪টি নাটকীয় মুহূর্ত · বল-বাই-বল স্ট্রিপ · ড্রামা মিটার',
    keywords: ['thriller', 'hat-trick', 'hattrick', 'last over', 'drama', 'nidahas', 'হ্যাটট্রিক', 'থ্রিলার'],
    badgeKind: 'thriller',
    featured: true,
  },
  {
    id: 'tigresses',
    path: '/tigresses',
    titleEn: "Tigresses — Women's Cricket Hub",
    titleBn: 'বাঘিনী — বাংলাদেশ নারী ক্রিকেট হাব',
    subtitleEn: 'Squad explorer, W-ODI & W-T20I leaders, 2018 Asia Cup glory & polls',
    subtitleBn: 'স্কোয়াড, ওয়ানডে ও টি২০ লিডার, ২০১৮ এশিয়া কাপ ও লাইভ পোল',
    keywords: ['tigresses', 'women', 'female', 'asia cup 2018', 'salma', 'nigar', 'বাঘিনী', 'নারী ক্রিকেট'],
    badgeKind: 'tigresses',
    featured: true,
  },
  {
    id: 'honors',
    path: '/honors',
    titleEn: 'Centuries & Five-Wicket Hauls Registry',
    titleBn: 'সেঞ্চুরি ও ৫ উইকেট হল অব ফেম',
    subtitleEn: 'Double tons, iconic hundreds, five-fers & Tigresses honors',
    subtitleBn: 'ডাবল সেঞ্চুরি, ঐতিহাসিক শতক, ৫ উইকেট ও বাঘিনী অর্জন',
    keywords: ['honors', 'century', 'hundred', 'double ton', 'five-fer', '5 wicket', 'সেঞ্চুরি', '৫ উইকেট'],
    badgeKind: 'honor',
    featured: true,
  },
  {
    id: 'partnerships',
    path: '/partnerships',
    titleEn: 'All-Time Partnerships & Iconic Stands',
    titleBn: 'সর্বকালের সেরা জুটি আর্কাইভ',
    subtitleEn: 'Record batting stands, bowling duos & contribution split bars',
    subtitleBn: 'রেকর্ড ব্যাটিং জুটি, বোলিং ডুয়ো ও অবদানের অনুপাত',
    keywords: ['partnership', 'stand', 'duo', '359', 'জুটি', 'পার্টনারশিপ'],
    badgeKind: 'partnership',
    featured: true,
  },
  {
    id: 'rivalries',
    path: '/rivalries',
    titleEn: 'Rivalry Dossiers & Head-to-Head Hub',
    titleBn: 'প্রতিদ্বন্দ্বিতা ও মুখোমুখি ডসিয়ার',
    subtitleEn: 'India, Pakistan, Sri Lanka, England & more · Confidence polls',
    subtitleBn: 'ভারত, পাকিস্তান, শ্রীলঙ্কা ও অন্যান্য প্রতিপক্ষের রেকর্ড',
    keywords: ['rivalry', 'head to head', 'h2h', 'opponent', 'india', 'pakistan', 'প্রতিদ্বন্দ্বী'],
    badgeKind: 'rivalry',
    featured: true,
  },
  {
    id: 'matches',
    path: '/matches',
    titleEn: 'Historic Match Scorecards',
    titleBn: 'ঐতিহাসিক ম্যাচ স্কোরকার্ড',
    subtitleEn: '13 landmark Bangladesh victories with full innings scorecards',
    subtitleBn: '১৩টি ঐতিহাসিক জয়ের পূর্ণাঙ্গ স্কোরকার্ড ও স্মৃতি',
    keywords: ['match', 'scorecard', 'historic', 'cardiff', 'adelaide', 'ম্যাচ', 'স্কোরকার্ড'],
    badgeKind: 'match',
  },
  {
    id: 'records',
    path: '/records',
    titleEn: 'Bangladesh Record Book',
    titleBn: 'বাংলাদেশ রেকর্ড বুক',
    subtitleEn: 'Fastest hundreds, team totals, bowling records & live poll',
    subtitleBn: 'দ্রুততম সেঞ্চুরি, দলীয় স্কোর, বোলিং রেকর্ড ও ভোট',
    keywords: ['record', 'fastest', 'highest', 'milestone', 'রেকর্ড', 'দ্রুততম'],
    badgeKind: 'records',
  },
  {
    id: 'caps',
    path: '/caps',
    titleEn: 'Official Bangladesh Cap Wall',
    titleBn: 'অফিশিয়াল বাংলাদেশ ক্যাপ ওয়াল',
    subtitleEn: 'Chronological Test, ODI & T20I debut cap numbers & certificates',
    subtitleBn: 'টেস্ট, ওয়ানডে ও টি২০ অভিষেক ক্যাপ নম্বর ও সার্টিফিকেট',
    keywords: ['cap', 'debut', 'certificate', 'ক্যাপ', 'অভিষেক'],
    badgeKind: 'caps',
  },
  {
    id: 'tournaments',
    path: '/tournaments',
    titleEn: 'ICC Tournaments & Campaigns',
    titleBn: 'আইসিসি টুর্নামেন্ট ও অভিযান',
    subtitleEn: 'World Cups, Champions Trophy, Asia Cup & U19 title runs',
    subtitleBn: 'বিশ্বকাপ, চ্যাম্পিয়ন্স ট্রফি, এশিয়া কাপ ও যুব বিশ্বকাপ',
    keywords: ['tournament', 'world cup', 'champions trophy', 'asia cup', 'বিশ্বকাপ', 'টুর্নামেন্ট'],
    badgeKind: 'tournaments',
  },
  {
    id: 'domestic',
    path: '/domestic',
    titleEn: 'Domestic Heritage & BPL Hub',
    titleBn: 'ঘরোয়া ক্রিকেট ও বিপিএল হাব',
    subtitleEn: 'DPL, NCL, BCL & Bangladesh Premier League champions',
    subtitleBn: 'ডিপিএল, এনসিএল, বিসিএল ও বিপিএল ইতিহাস',
    keywords: ['domestic', 'bpl', 'dpl', 'ncl', 'bcl', 'ঘরোয়া', 'বিপিএল'],
    badgeKind: 'domestic',
  },
  {
    id: 'venues',
    path: '/venues',
    titleEn: 'Iconic Stadiums & Venues',
    titleBn: 'ঐতিহাসিক স্টেডিয়াম ও ভেন্যু',
    subtitleEn: 'Mirpur, Chattogram, Sylhet & Bangladesh’s fortress grounds',
    subtitleBn: 'মিরপুর, চট্টগ্রাম, সিলেট ও ঐতিহাসিক মাঠসমূহ',
    keywords: ['venue', 'stadium', 'ground', 'mirpur', 'chattogram', 'sylhet', 'স্টেডিয়াম', 'মাঠ'],
    badgeKind: 'venues',
  },
  {
    id: 'passport',
    path: '/passport',
    titleEn: 'Tigers Fan Passport',
    titleBn: 'টাইগার্স ফ্যান পাসপোর্ট',
    subtitleEn: 'Digital collector ID, streak badges & downloadable PNG pass',
    subtitleBn: 'ডিজিটাল ফ্যান আইডি, ব্যাজ ও ডাউনলোডযোগ্য PNG পাস',
    keywords: ['passport', 'badge', 'id', 'collector', 'পাসপোর্ট', 'ব্যাজ'],
    badgeKind: 'passport',
  },
  {
    id: 'games',
    path: '/games',
    titleEn: 'Tigers Arcade (Grid, Duel & Guess)',
    titleBn: 'টাইগার্স আর্কেড গেমস',
    subtitleEn: 'Play Tigers Grid 3×3, Stat Duel & Guess the Tiger with leaderboard',
    subtitleBn: 'টাইগার্স গ্রিড, স্ট্যাট ডুয়েল ও খেলোয়াড় অনুমান গেম',
    keywords: ['game', 'arcade', 'grid', 'duel', 'guess', 'leaderboard', 'গেম', 'আর্কেড'],
    badgeKind: 'arcade',
  },
  {
    id: 'daily',
    path: '/daily',
    titleEn: 'Daily Mystery Tiger',
    titleBn: 'দৈনিক মিস্ট্রি টাইগার',
    subtitleEn: 'Wordle-style daily cricketer puzzle with streak tracking',
    subtitleBn: 'প্রতিদিনের ক্রিকেটার অনুমান চ্যালেঞ্জ ও স্ট্রিক',
    keywords: ['daily', 'mystery', 'puzzle', 'streak', 'দৈনিক', 'চ্যালেঞ্জ'],
    badgeKind: 'daily',
  },
  {
    id: 'quiz',
    path: '/quiz',
    titleEn: 'Cricket Trivia Quiz',
    titleBn: 'ক্রিকেট কুইজ চ্যালেঞ্জ',
    subtitleEn: 'Test your Bangladesh cricket knowledge & global leaderboard',
    subtitleBn: 'বাংলাদেশ ক্রিকেট জ্ঞান যাচাই ও লিডারবোর্ড',
    keywords: ['quiz', 'trivia', 'questions', 'কুইজ', 'প্রশ্ন'],
    badgeKind: 'quiz',
  },
  {
    id: 'debates',
    path: '/debates',
    titleEn: 'All-Time Debate Arena',
    titleBn: 'সর্বকালের বিতর্ক মঞ্চ',
    subtitleEn: 'Vote on iconic head-to-head Bangladesh cricket debates',
    subtitleBn: 'সেরা বিতর্কগুলোতে সরাসরি ভোট দিন ও মতামত দেখুন',
    keywords: ['debate', 'poll', 'vote', 'versus', 'বিতর্ক', 'ভোট'],
    badgeKind: 'debates',
  },
  {
    id: 'fanzone',
    path: '/fanzone',
    titleEn: 'Fan Zone & Dream XI Builder',
    titleBn: 'ফ্যান জোন ও ড্রিম একাদশ বিল্ডার',
    subtitleEn: 'Pick your All-Time Bangladesh XI on a pitch poster & share PNG',
    subtitleBn: 'সর্বকালের সেরা বাংলাদেশ একাদশ গড়ুন ও PNG শেয়ার করুন',
    keywords: ['dream xi', 'xi builder', 'fanzone', 'squad', 'ড্রিম একাদশ', 'ফ্যান জোন'],
    badgeKind: 'vault',
  },
  {
    id: 'fixtures',
    path: '/fixtures',
    titleEn: 'Upcoming Fixtures & Predictions',
    titleBn: 'আসন্ন সূচি ও প্রেডিকশন',
    subtitleEn: 'Match schedule, live fan winner predictions & Player to Watch polls',
    subtitleBn: 'আগামী ম্যাচের সূচি ও লাইভ ফ্যান প্রেডিকশন পোল',
    keywords: ['fixture', 'schedule', 'upcoming', 'prediction', 'সূচি', 'খেলা'],
    badgeKind: 'fixtures',
  },
  {
    id: 'predictor',
    path: '/predictor',
    titleEn: 'ODI & T20I Match Predictor Simulator',
    titleBn: 'ওয়ানডে ও টি-টোয়েন্টি ম্যাচ প্রেডিক্টর সিমুলেটর',
    subtitleEn: 'Custom venue, pitch, dew, toss & Monte Carlo match simulations',
    subtitleBn: 'ভেন্যু, পিচ, শিশির, টস ও মন্টে কার্লো ম্যাচ সিমুলেশন',
    keywords: ['predictor', 'simulator', 'monte carlo', 'odds', 'forecast', 'pitch', 'সিমুলেটর', 'প্রেডিক্টর', 'পূর্বাভাস'],
    badgeKind: 'vault',
    featured: true,
  },
  {
    id: 'compare',
    path: '/compare',
    titleEn: 'Head-to-Head Player Comparison',
    titleBn: 'খেলোয়াড় তুলনা',
    subtitleEn: 'Compare career stats, radars & generate versus PNG stat cards',
    subtitleBn: 'দুই খেলোয়াড়ের পরিসংখ্যান ও রাডার চার্ট তুলনা করুন',
    keywords: ['compare', 'comparison', 'vs', 'radar', 'তুলনা'],
    badgeKind: 'records',
  },
  {
    id: 'leaders',
    path: '/leaders',
    titleEn: 'All-Time Career Leaders',
    titleBn: 'সর্বকালের শীর্ষ খেলোয়াড়',
    subtitleEn: 'Run scorers, wicket takers, hundreds & format leaderboards',
    subtitleBn: 'সর্বাধিক রান, উইকেট ও সেঞ্চুরির তালিকা',
    keywords: ['leader', 'top', 'most runs', 'most wickets', 'লিডারবোর্ড', 'শীর্ষ'],
    badgeKind: 'records',
  },
  {
    id: 'milestones',
    path: '/milestones',
    titleEn: 'Historic Milestones Timeline',
    titleBn: 'ঐতিহাসিক মাইলফলক টাইমলাইন',
    subtitleEn: 'Every turning point in Bangladesh cricket history',
    subtitleBn: 'বাংলাদেশ ক্রিকেটের প্রতিটি ঐতিহাসিক মুহূর্ত',
    keywords: ['milestone', 'timeline', 'history', 'মাইলফলক', 'ইতিহাস'],
    badgeKind: 'vault',
  },
  {
    id: 'about',
    path: '/about',
    titleEn: 'About Cricketer.bd',
    titleBn: 'ক্রিকেটার.বিডি সম্পর্কে',
    subtitleEn: 'Methodology, editorial standards & data sources',
    subtitleBn: 'তথ্যসূত্র ও প্ল্যাটফর্ম পরিচিতি',
    keywords: ['about', 'info', 'sources', 'সম্পর্কে'],
    badgeKind: 'info',
  },
];

interface StoredRecentItem {
  uid: string;
  path: string;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

const RECENT_STORAGE_KEY = 'cricketer_bd_quick_search_recent_v1';

const DISTRICT_ALIAS_MAP: Record<string, string[]> = {
  Chattogram: ['chittagong'],
  Chittagong: ['chattogram'],
  Bogura: ['bogra'],
  Bogra: ['bogura'],
  Cumilla: ['comilla'],
  Comilla: ['cumilla'],
  Jashore: ['jessore'],
  Jessore: ['jashore'],
  Barishal: ['barisal'],
  Barisal: ['barishal'],
  Chapainawabganj: ['chapai nawabganj'],
  'Chapai Nawabganj': ['chapainawabganj'],
};

function readRecentItems(): StoredRecentItem[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is StoredRecentItem =>
          Boolean(item && typeof item.uid === 'string' && typeof item.path === 'string')
      )
      .slice(0, 4);
  } catch {
    return [];
  }
}

function saveRecentItem(item: StoredRecentItem): StoredRecentItem[] {
  const prev = readRecentItems().filter((x) => x.uid !== item.uid);
  const next = [item, ...prev].slice(0, 4);
  try {
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

function clearRecentItems(): void {
  try {
    localStorage.removeItem(RECENT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function scoreFieldMatch(field: string, query: string, weight: number): number {
  const f = field.trim().toLowerCase();
  if (!f || !query) return 0;
  if (f === query) return 100 * weight;
  if (f.startsWith(query)) return 75 * weight;
  const words = f.split(/[\s,.\-–/]+/);
  if (words.some((w) => w.startsWith(query))) return 55 * weight;
  if (f.includes(query)) return 30 * weight;
  return 0;
}

export default function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const { players, captains, eras } = useData();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<QuickSearchCategory>('all');
  const [divisionFilter, setDivisionFilter] = useState<'all' | PlayerDivision>('all');
  const [sortMode, setSortMode] = useState<'relevance' | 'name' | 'popular'>('relevance');
  const [comparePicks, setComparePicks] = useState<Array<{ id: string; name: string }>>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentRefs, setRecentRefs] = useState<StoredRecentItem[]>(() => readRecentItems());

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const playerMap = useMemo(() => {
    const map = new Map<string, (typeof players)[number]>();
    players.forEach((p) => map.set(p.id, p));
    return map;
  }, [players]);

  const districtRecords = useMemo(() => {
    const counts = new Map<string, number>();
    players.forEach((p) => {
      const dist = (p.district || '').trim();
      if (dist) {
        counts.set(dist, (counts.get(dist) || 0) + 1);
      }
    });
    return Array.from(counts.entries())
      .map(([district, count]) => ({ district, count }))
      .sort((a, b) => b.count - a.count || a.district.localeCompare(b.district));
  }, [players]);

  const aggregatedCaptains = useMemo(() => {
    const grouped = new Map<
      string,
      {
        id: string;
        name: string;
        formats: string[];
        matches: number;
        won: number;
      }
    >();

    captains.forEach((cap) => {
      const existing = grouped.get(cap.id);
      if (!existing) {
        grouped.set(cap.id, {
          id: cap.id,
          name: cap.name,
          formats: [cap.format],
          matches: cap.matches || 0,
          won: cap.won || 0,
        });
      } else {
        if (!existing.formats.includes(cap.format)) {
          existing.formats.push(cap.format);
        }
        existing.matches += cap.matches || 0;
        existing.won += cap.won || 0;
      }
    });

    return Array.from(grouped.values()).sort((a, b) => b.matches - a.matches || b.won - a.won);
  }, [captains]);

  // Pre-indexed cross-vault moment entries across Jerseys, Thrillers, Honors, Partnerships, Rivalries & Matches
  const allMomentItems = useMemo(() => {
    const items: Array<{
      uid: string;
      titleEn: string;
      titleBn: string;
      subtitleEn: string;
      subtitleBn: string;
      path: string;
      badgeKind: ItemBadgeKind;
      keywords: string;
    }> = [];

    TROPHY_ENTRIES.forEach((tr) => {
      items.push({
        uid: `moment:trophy:${tr.id}`,
        titleEn: tr.titleEn,
        titleBn: tr.titleBn,
        subtitleEn: `Trophy Cabinet · ${tr.year} · ${tr.scorelineEn}`,
        subtitleBn: `ট্রফি ক্যাবিনেট · ${tr.yearBn} · ${tr.scorelineBn}`,
        path: `/cabinet#${tr.id}`,
        badgeKind: 'cabinet',
        keywords: `trophy cabinet cup series banglawash sweep ${tr.year} ${tr.yearBn} ${tr.category} ${tr.opponentEn} ${tr.opponentBn} ${tr.captainEn} ${tr.captainBn} ${tr.mvpEn} ${tr.venueEn}`,
      });
    });

    JERSEY_ENTRIES.forEach((j) => {
      items.push({
        uid: `moment:jersey:${j.id}`,
        titleEn: j.titleEn,
        titleBn: j.titleBn,
        subtitleEn: `Jersey Archive · ${j.year} · ${j.tournamentEn}`,
        subtitleBn: `জার্সি আর্কাইভ · ${j.yearBn} · ${j.tournamentBn}`,
        path: `/jerseys#${j.id}`,
        badgeKind: 'jersey',
        keywords: `jersey kit shirt ${j.year} ${j.yearBn} ${j.category} ${j.pattern} ${j.heroNamesEn.join(' ')} ${j.heroNamesBn.join(' ')} ${j.designerNoteEn}`,
      });
    });

    THRILLER_VAULT.forEach((th) => {
      items.push({
        uid: `moment:thriller:${th.id}`,
        titleEn: th.titleEn,
        titleBn: th.titleBn,
        subtitleEn: `Thrillers Vault · ${th.heroNameEn} vs ${th.opponentEn} (${th.yearEn})`,
        subtitleBn: `থ্রিলার ভল্ট · ${th.heroNameBn} বনাম ${th.opponentBn} (${th.yearBn})`,
        path: `/thrillers#${th.id}`,
        badgeKind: 'thriller',
        keywords: `thriller hat-trick hattrick ${th.category} ${th.format} ${th.badgeFigureEn} ${th.venueEn} ${th.opponentEn} ${th.heroNameEn} ${th.heroNameBn}`,
      });
    });

    HONOR_VAULT.forEach((h) => {
      items.push({
        uid: `moment:honor:${h.id}`,
        titleEn: `${h.playerNameEn}: ${h.figureEn} — ${h.headlineEn}`,
        titleBn: `${h.playerNameBn}: ${h.figureBn} — ${h.headlineBn}`,
        subtitleEn: `100s & 5-Fers · ${h.format} vs ${h.opponentEn} (${h.yearLabelEn})`,
        subtitleBn: `সেঞ্চুরি ও ৫ উইকেট · ${h.format} বনাম ${h.opponentBn} (${h.yearLabelBn})`,
        path: `/honors#${h.id}`,
        badgeKind: 'honor',
        keywords: `honor century double ton five-fer 5 wicket ${h.category} ${h.format} ${h.figureEn} ${h.opponentEn} ${h.venueEn} ${h.playerNameEn} ${h.playerNameBn}`,
      });
    });

    PARTNERSHIP_VAULT.forEach((p) => {
      items.push({
        uid: `moment:partnership:${p.id}`,
        titleEn: p.titleEn,
        titleBn: p.titleBn,
        subtitleEn: `Partnerships · ${p.headlineStatEn} vs ${p.opponentEn} (${p.yearLabelEn})`,
        subtitleBn: `জুটি আর্কাইভ · ${p.headlineStatBn} বনাম ${p.opponentBn} (${p.yearLabelBn})`,
        path: `/partnerships#${p.id}`,
        badgeKind: 'partnership',
        keywords: `partnership stand duo ${p.category} ${p.format} ${p.headlineStatEn} ${p.opponentEn} ${p.playerA.labelEn} ${p.playerB.labelEn} ${p.playerA.labelBn} ${p.playerB.labelBn}`,
      });
    });

    RIVALRY_DOSSIERS.forEach((r) => {
      items.push({
        uid: `moment:rivalry:${r.id}`,
        titleEn: r.rivalryTitleEn,
        titleBn: r.rivalryTitleBn,
        subtitleEn: `Rivalry Dossier · vs ${r.opponentEn} (${r.division === 'women' ? "Women's" : "Men's"})`,
        subtitleBn: `প্রতিদ্বন্দ্বিতা · বনাম ${r.opponentBn} (${r.division === 'women' ? 'নারী' : 'পুরুষ'})`,
        path: `/rivalries/${r.id}`,
        badgeKind: 'rivalry',
        keywords: `rivalry h2h head to head ${r.opponentEn} ${r.opponentBn} ${r.code} ${r.division}`,
      });
    });

    HISTORIC_MATCHES.forEach((m) => {
      items.push({
        uid: `moment:match:${m.id}`,
        titleEn: m.titleEn,
        titleBn: m.titleBn,
        subtitleEn: `Scorecard · ${m.format} · ${m.resultEn} (${m.year})`,
        subtitleBn: `স্কোরকার্ড · ${m.format} · ${m.resultBn} (${m.year})`,
        path: `/matches#${m.id}`,
        badgeKind: 'match',
        keywords: `match scorecard ${m.year} ${m.format} ${m.tournamentEn} ${m.opponentEn} ${m.venueEn} ${m.playerOfMatchEn} ${m.opponentBn} ${m.venueBn}`,
      });
    });

    return items;
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveCategory('all');
    setDivisionFilter('all');
    setSortMode('relevance');
    setActiveIndex(0);
    setRecentRefs(readRecentItems());

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(focusTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const { groupedResults, countsByCategory } = useMemo(() => {
    const q = normalizeBnDigits(query).trim().toLowerCase();

    const toVaultItem = (v: VaultShortcutDef, score: number): CommandSearchItem => ({
      uid: `vault:${v.id}`,
      category: 'vault',
      title: lang === 'bn' ? v.titleBn : v.titleEn,
      subtitle: lang === 'bn' ? v.subtitleBn : v.subtitleEn,
      path: v.path,
      badgeKind: v.badgeKind,
      searchScore: score,
    });

    const toMomentItem = (
      m: (typeof allMomentItems)[number],
      score: number
    ): CommandSearchItem => ({
      uid: m.uid,
      category: 'moment',
      title: lang === 'bn' ? m.titleBn : m.titleEn,
      subtitle: lang === 'bn' ? m.subtitleBn : m.subtitleEn,
      path: m.path,
      badgeKind: m.badgeKind,
      searchScore: score,
    });

    const toPlayerItem = (p: (typeof players)[number], score: number): CommandSearchItem => {
      const agg = computeCareerDeeperStats(p.statsSummary);
      const metaParts = [translateRole(p.role, lang)];
      if (p.district) metaParts.push(translateDistrict(p.district, lang));
      if (agg.runs > 0) {
        metaParts.push(`${formatNumber(agg.runs, lang)} ${t.common.runs}`);
      } else if (agg.wickets > 0) {
        metaParts.push(`${formatNumber(agg.wickets, lang)} ${t.common.wickets}`);
      }

      return {
        uid: `player:${p.id}`,
        category: 'player',
        title: lang === 'bn' ? translateCaptainName(p.knownAs, 'bn', p.id) : p.knownAs,
        subtitle: metaParts.join(' · '),
        path: `/players/${p.id}`,
        imageUrl: p.imageUrl,
        avatarName: p.fullName,
        division: getPlayerDivision(p),
        playerId: p.id,
        popularityScore: agg.runs + agg.wickets * 25 + (p.featured ? 5000 : 0),
        searchScore: score,
      };
    };

    const toDistrictItem = (
      rec: { district: string; count: number },
      score: number
    ): CommandSearchItem => {
      const bnName = translateDistrict(rec.district, 'bn');
      const countText = `${formatNumber(rec.count, lang)} ${t.quickSearch.playersCountSuffix}`;
      const subtitle =
        lang === 'bn'
          ? `${rec.district} · ${countText}`
          : bnName !== rec.district
            ? `${bnName} · ${countText}`
            : countText;

      return {
        uid: `district:${rec.district}`,
        category: 'district',
        title: translateDistrict(rec.district, lang),
        subtitle,
        path: `/districts/${encodeURIComponent(rec.district)}`,
        searchScore: score,
      };
    };

    const toCaptainItem = (
      cap: (typeof aggregatedCaptains)[number],
      score: number
    ): CommandSearchItem => {
      const linkedPlayer = playerMap.get(cap.id);
      const formatsLabel = cap.formats.map((f) => translateFormat(f, lang)).join(' / ');
      return {
        uid: `captain:${cap.id}`,
        category: 'captain',
        title: translateCaptainName(cap.name, lang, cap.id),
        subtitle: `${formatsLabel} · ${formatNumber(cap.matches, lang)} ${t.quickSearch.matchesLabel} · ${formatNumber(cap.won, lang)} ${t.quickSearch.winsLabel}`,
        path: linkedPlayer ? `/players/${cap.id}` : '/captains',
        imageUrl: linkedPlayer?.imageUrl,
        avatarName: cap.name,
        division: linkedPlayer ? getPlayerDivision(linkedPlayer) : 'men',
        playerId: linkedPlayer?.id,
        popularityScore: cap.matches * 50 + cap.won * 80,
        searchScore: score,
      };
    };

    const toEraItem = (era: (typeof eras)[number], score: number): CommandSearchItem => {
      const loc = getLocalizedEra(era, lang);
      return {
        uid: `era:${era.slug}`,
        category: 'era',
        title: loc.title,
        subtitle: loc.decade,
        path: `/era/${era.slug}`,
        searchScore: score,
      };
    };

    if (!q) {
      const defaultVaults = (
        activeCategory === 'vault'
          ? VAULT_SHORTCUTS
          : VAULT_SHORTCUTS.filter((v) => v.featured)
      ).map((v, idx) => toVaultItem(v, 100 - idx));

      const defaultMoments = (
        activeCategory === 'moment' ? allMomentItems.slice(0, 12) : allMomentItems.slice(0, 4)
      ).map((m, idx) => toMomentItem(m, 100 - idx));

      const playerPool = players.filter(
        (p) => divisionFilter === 'all' || getPlayerDivision(p) === divisionFilter
      );
      const featuredPool = playerPool.filter((p) => p.featured);
      const topPlayerBase = featuredPool.length >= 4 ? featuredPool : playerPool;
      const topPlayers = topPlayerBase
        .map((p, idx) => toPlayerItem(p, 100 - idx))
        .sort((a, b) => {
          if (sortMode === 'name') return a.title.localeCompare(b.title);
          if (sortMode === 'popular') return (b.popularityScore || 0) - (a.popularityScore || 0);
          return b.searchScore - a.searchScore;
        })
        .slice(0, activeCategory === 'player' ? 12 : 5);

      const topDistricts = districtRecords.slice(0, 4).map((d, idx) => toDistrictItem(d, 100 - idx));
      const topCaptains = aggregatedCaptains
        .map((c, idx) => toCaptainItem(c, 100 - idx))
        .filter((c) => divisionFilter === 'all' || c.division === divisionFilter)
        .sort((a, b) => {
          if (sortMode === 'name') return a.title.localeCompare(b.title);
          if (sortMode === 'popular') return (b.popularityScore || 0) - (a.popularityScore || 0);
          return b.searchScore - a.searchScore;
        })
        .slice(0, 4);
      const allEras = eras.map((e, idx) => toEraItem(e, 100 - idx));

      return {
        groupedResults: {
          vault: defaultVaults,
          moment: defaultMoments,
          player: topPlayers,
          district: topDistricts,
          captain: topCaptains,
          era: allEras,
        },
        countsByCategory: {
          all:
            VAULT_SHORTCUTS.length +
            allMomentItems.length +
            topPlayers.length +
            topDistricts.length +
            topCaptains.length +
            allEras.length,
          vault: VAULT_SHORTCUTS.length,
          moment: allMomentItems.length,
          player: topPlayers.length,
          district: topDistricts.length,
          captain: topCaptains.length,
          era: allEras.length,
        },
      };
    }

    // Score Vaults & Pages
    const scoredVaults = VAULT_SHORTCUTS.map((v) => {
      const bestScore = Math.max(
        scoreFieldMatch(v.titleEn, q, 2.3),
        scoreFieldMatch(v.titleBn, q, 2.3),
        scoreFieldMatch(v.id, q, 1.9),
        scoreFieldMatch(v.subtitleEn, q, 1.0),
        scoreFieldMatch(v.subtitleBn, q, 1.0),
        ...v.keywords.map((kw) => scoreFieldMatch(kw, q, 1.7))
      );
      return bestScore > 0 ? toVaultItem(v, bestScore + (v.featured ? 8 : 0)) : null;
    })
      .filter((x): x is CommandSearchItem => Boolean(x))
      .sort((a, b) => b.searchScore - a.searchScore);

    // Score Cross-Vault Moments (Jerseys, Thrillers, Honors, Partnerships, Rivalries, Matches)
    const scoredMoments = allMomentItems
      .map((m) => {
        const bestScore = Math.max(
          scoreFieldMatch(m.titleEn, q, 2.1),
          scoreFieldMatch(m.titleBn, q, 2.1),
          scoreFieldMatch(m.subtitleEn, q, 1.2),
          scoreFieldMatch(m.subtitleBn, q, 1.2),
          scoreFieldMatch(m.keywords, q, 1.35)
        );
        return bestScore > 0 ? toMomentItem(m, bestScore) : null;
      })
      .filter((x): x is CommandSearchItem => Boolean(x))
      .sort((a, b) => b.searchScore - a.searchScore);

    // Score Players (EN + BN + fuzzy fallback)
    const scoredPlayers: CommandSearchItem[] = [];
    const matchedPlayerIds = new Set<string>();

    players.forEach((p) => {
      const agg = computeCareerDeeperStats(p.statsSummary);
      const bnCaptainAlias = translateCaptainName(p.knownAs, 'bn', p.id);
      const bnFullAlias = translateCaptainName(p.fullName, 'bn', p.id);
      const bnDistrict = p.district ? translateDistrict(p.district, 'bn') : '';
      const bnRole = translateRole(p.role, 'bn');
      const bioSnippetBn = (p.bioBn || '').slice(0, 140);

      const bestScore = Math.max(
        scoreFieldMatch(p.knownAs, q, 2.2),
        scoreFieldMatch(p.fullName, q, 2.0),
        bnCaptainAlias !== p.knownAs ? scoreFieldMatch(bnCaptainAlias, q, 2.2) : 0,
        bnFullAlias !== p.fullName ? scoreFieldMatch(bnFullAlias, q, 2.0) : 0,
        scoreFieldMatch(bioSnippetBn, q, 1.5),
        scoreFieldMatch(p.district || '', q, 1.1),
        scoreFieldMatch(bnDistrict, q, 1.1),
        scoreFieldMatch(p.role, q, 0.9),
        scoreFieldMatch(bnRole, q, 0.9),
        scoreFieldMatch(p.birthPlace || '', q, 0.8),
        scoreFieldMatch(p.birthPlaceBn || '', q, 0.8)
      );

      if (bestScore > 0) {
        matchedPlayerIds.add(p.id);
        const prominenceBonus =
          (p.featured ? 8 : 0) + Math.min(10, agg.runs / 1000 + agg.wickets / 30);
        scoredPlayers.push(toPlayerItem(p, bestScore + prominenceBonus));
      }
    });

    if (scoredPlayers.length < 3) {
      const fuzzy = searchPlayers(q);
      fuzzy.forEach((p, idx) => {
        if (!matchedPlayerIds.has(p.id)) {
          matchedPlayerIds.add(p.id);
          scoredPlayers.push(toPlayerItem(p, Math.max(10, 40 - idx * 3)));
        }
      });
    }

    const filteredScoredPlayers = scoredPlayers
      .filter((p) => divisionFilter === 'all' || p.division === divisionFilter)
      .sort((a, b) => {
        if (sortMode === 'name') return a.title.localeCompare(b.title);
        if (sortMode === 'popular') return (b.popularityScore || 0) - (a.popularityScore || 0);
        return b.searchScore - a.searchScore;
      });

    // Score Districts
    const scoredDistricts = districtRecords
      .map((rec) => {
        const bn = translateDistrict(rec.district, 'bn');
        const aliases = DISTRICT_ALIAS_MAP[rec.district] || [];
        const bestScore = Math.max(
          scoreFieldMatch(rec.district, q, 2.0),
          scoreFieldMatch(bn, q, 2.0),
          ...aliases.map((alias) => scoreFieldMatch(alias, q, 1.8))
        );
        return bestScore > 0 ? toDistrictItem(rec, bestScore + Math.min(8, rec.count / 5)) : null;
      })
      .filter((x): x is CommandSearchItem => Boolean(x))
      .sort((a, b) => b.searchScore - a.searchScore);

    // Score Captains
    const scoredCaptains = aggregatedCaptains
      .map((cap) => {
        const bnName = translateCaptainName(cap.name, 'bn', cap.id);
        const formatsStr = cap.formats.join(' ');
        const formatsBnStr = cap.formats.map((f) => translateFormat(f, 'bn')).join(' ');
        const bestScore = Math.max(
          scoreFieldMatch(cap.name, q, 2.0),
          scoreFieldMatch(bnName, q, 2.0),
          scoreFieldMatch(formatsStr, q, 0.7),
          scoreFieldMatch(formatsBnStr, q, 0.7),
          scoreFieldMatch('captain', q, 0.5),
          scoreFieldMatch('অধিনায়ক', q, 0.5)
        );
        return bestScore > 0 ? toCaptainItem(cap, bestScore + Math.min(8, cap.won / 10)) : null;
      })
      .filter((x): x is CommandSearchItem => Boolean(x))
      .sort((a, b) => b.searchScore - a.searchScore);

    // Score Eras
    const scoredEras = eras
      .map((era) => {
        const enLoc = getLocalizedEra(era, 'en');
        const bnLoc = getLocalizedEra(era, 'bn');
        const bestScore = Math.max(
          scoreFieldMatch(enLoc.title, q, 2.0),
          scoreFieldMatch(enLoc.decade, q, 1.6),
          scoreFieldMatch(era.slug, q, 1.4),
          scoreFieldMatch(era.eraTags.join(' '), q, 1.3),
          scoreFieldMatch(bnLoc.title, q, 2.0),
          scoreFieldMatch(bnLoc.decade, q, 1.6),
          scoreFieldMatch(bnLoc.story.slice(0, 160), q, 0.8),
          scoreFieldMatch('era', q, 0.4),
          scoreFieldMatch('যুগ', q, 0.4)
        );
        return bestScore > 0 ? toEraItem(era, bestScore) : null;
      })
      .filter((x): x is CommandSearchItem => Boolean(x))
      .sort((a, b) => b.searchScore - a.searchScore);

    const filteredScoredCaptains = scoredCaptains
      .filter((c) => divisionFilter === 'all' || c.division === divisionFilter)
      .sort((a, b) => {
        if (sortMode === 'name') return a.title.localeCompare(b.title);
        if (sortMode === 'popular') return (b.popularityScore || 0) - (a.popularityScore || 0);
        return b.searchScore - a.searchScore;
      });

    const sortGeneric = (list: CommandSearchItem[]) =>
      sortMode === 'name'
        ? [...list].sort((a, b) => a.title.localeCompare(b.title))
        : list;

    return {
      groupedResults: {
        vault: activeCategory === 'vault' ? sortGeneric(scoredVaults).slice(0, 20) : sortGeneric(scoredVaults).slice(0, 5),
        moment:
          activeCategory === 'moment' ? sortGeneric(scoredMoments).slice(0, 20) : sortGeneric(scoredMoments).slice(0, 6),
        player:
          activeCategory === 'player' ? filteredScoredPlayers.slice(0, 12) : filteredScoredPlayers.slice(0, 5),
        district:
          activeCategory === 'district'
            ? sortGeneric(scoredDistricts).slice(0, 12)
            : sortGeneric(scoredDistricts).slice(0, 4),
        captain:
          activeCategory === 'captain' ? filteredScoredCaptains.slice(0, 12) : filteredScoredCaptains.slice(0, 4),
        era: sortGeneric(scoredEras),
      },
      countsByCategory: {
        all:
          scoredVaults.length +
          scoredMoments.length +
          filteredScoredPlayers.length +
          scoredDistricts.length +
          filteredScoredCaptains.length +
          scoredEras.length,
        vault: scoredVaults.length,
        moment: scoredMoments.length,
        player: filteredScoredPlayers.length,
        district: scoredDistricts.length,
        captain: filteredScoredCaptains.length,
        era: scoredEras.length,
      },
    };
  }, [
    query,
    activeCategory,
    divisionFilter,
    sortMode,
    allMomentItems,
    players,
    districtRecords,
    aggregatedCaptains,
    eras,
    playerMap,
    lang,
    t,
  ]);

  const itemLookup = useMemo(() => {
    const map = new Map<string, CommandSearchItem>();

    VAULT_SHORTCUTS.forEach((v) => {
      map.set(`vault:${v.id}`, {
        uid: `vault:${v.id}`,
        category: 'vault',
        title: lang === 'bn' ? v.titleBn : v.titleEn,
        subtitle: lang === 'bn' ? v.subtitleBn : v.subtitleEn,
        path: v.path,
        badgeKind: v.badgeKind,
        searchScore: 0,
      });
    });

    allMomentItems.forEach((m) => {
      map.set(m.uid, {
        uid: m.uid,
        category: 'moment',
        title: lang === 'bn' ? m.titleBn : m.titleEn,
        subtitle: lang === 'bn' ? m.subtitleBn : m.subtitleEn,
        path: m.path,
        badgeKind: m.badgeKind,
        searchScore: 0,
      });
    });

    players.forEach((p) => {
      const agg = computeCareerDeeperStats(p.statsSummary);
      const metaParts = [translateRole(p.role, lang)];
      if (p.district) metaParts.push(translateDistrict(p.district, lang));
      if (agg.runs > 0) metaParts.push(`${formatNumber(agg.runs, lang)} ${t.common.runs}`);
      map.set(`player:${p.id}`, {
        uid: `player:${p.id}`,
        category: 'player',
        title: lang === 'bn' ? translateCaptainName(p.knownAs, 'bn', p.id) : p.knownAs,
        subtitle: metaParts.join(' · '),
        path: `/players/${p.id}`,
        imageUrl: p.imageUrl,
        avatarName: p.fullName,
        division: getPlayerDivision(p),
        playerId: p.id,
        searchScore: 0,
      });
    });
    districtRecords.forEach((rec) => {
      map.set(`district:${rec.district}`, {
        uid: `district:${rec.district}`,
        category: 'district',
        title: translateDistrict(rec.district, lang),
        subtitle: `${formatNumber(rec.count, lang)} ${t.quickSearch.playersCountSuffix}`,
        path: `/districts/${encodeURIComponent(rec.district)}`,
        searchScore: 0,
      });
    });
    aggregatedCaptains.forEach((cap) => {
      const linkedPlayer = playerMap.get(cap.id);
      map.set(`captain:${cap.id}`, {
        uid: `captain:${cap.id}`,
        category: 'captain',
        title: translateCaptainName(cap.name, lang, cap.id),
        subtitle: `${cap.formats.map((f) => translateFormat(f, lang)).join(' / ')} · ${formatNumber(cap.won, lang)} ${t.quickSearch.winsLabel}`,
        path: linkedPlayer ? `/players/${cap.id}` : '/captains',
        imageUrl: linkedPlayer?.imageUrl,
        avatarName: cap.name,
        division: linkedPlayer ? getPlayerDivision(linkedPlayer) : 'men',
        searchScore: 0,
      });
    });
    eras.forEach((era) => {
      const loc = getLocalizedEra(era, lang);
      map.set(`era:${era.slug}`, {
        uid: `era:${era.slug}`,
        category: 'era',
        title: loc.title,
        subtitle: loc.decade,
        path: `/era/${era.slug}`,
        searchScore: 0,
      });
    });
    return map;
  }, [allMomentItems, players, districtRecords, aggregatedCaptains, eras, playerMap, lang, t]);

  const recentItems = useMemo(() => {
    if (query.trim() || activeCategory !== 'all') return [];
    return recentRefs
      .map((r) => itemLookup.get(r.uid))
      .filter((x): x is CommandSearchItem => Boolean(x))
      .map((item) => ({ ...item, uid: `recent:${item.uid}` }));
  }, [query, activeCategory, recentRefs, itemLookup]);

  const sections = useMemo(() => {
    const list: { key: string; label: string; items: CommandSearchItem[] }[] = [];

    if (recentItems.length > 0) {
      list.push({
        key: 'recent',
        label: t.quickSearch.recentGroup,
        items: recentItems,
      });
    }

    if ((activeCategory === 'all' || activeCategory === 'vault') && groupedResults.vault.length > 0) {
      list.push({
        key: 'vaults',
        label: t.quickSearch.vaultsGroup,
        items: groupedResults.vault,
      });
    }

    if (
      (activeCategory === 'all' || activeCategory === 'moment') &&
      groupedResults.moment.length > 0
    ) {
      list.push({
        key: 'moments',
        label: t.quickSearch.momentsGroup,
        items: groupedResults.moment,
      });
    }

    if (
      (activeCategory === 'all' || activeCategory === 'player') &&
      groupedResults.player.length > 0
    ) {
      list.push({
        key: 'players',
        label: t.quickSearch.playersGroup,
        items: groupedResults.player,
      });
    }

    if (
      (activeCategory === 'all' || activeCategory === 'district') &&
      groupedResults.district.length > 0
    ) {
      list.push({
        key: 'districts',
        label: t.quickSearch.districtsGroup,
        items: groupedResults.district,
      });
    }

    if (
      (activeCategory === 'all' || activeCategory === 'captain') &&
      groupedResults.captain.length > 0
    ) {
      list.push({
        key: 'captains',
        label: t.quickSearch.captainsGroup,
        items: groupedResults.captain,
      });
    }

    if ((activeCategory === 'all' || activeCategory === 'era') && groupedResults.era.length > 0) {
      list.push({
        key: 'eras',
        label: t.quickSearch.erasGroup,
        items: groupedResults.era,
      });
    }

    return list;
  }, [recentItems, activeCategory, groupedResults, t]);

  const flatItems = useMemo(() => sections.flatMap((section) => section.items), [sections]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, activeCategory]);

  useEffect(() => {
    if (!isOpen || flatItems.length === 0) return;
    if (activeIndex >= flatItems.length) {
      setActiveIndex(0);
    }
  }, [isOpen, flatItems.length, activeIndex]);

  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-command-index="${activeIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, isOpen]);

  const toggleComparePick = (id: string, name: string) => {
    setComparePicks((prev) => {
      if (prev.some((x) => x.id === id)) {
        return prev.filter((x) => x.id !== id);
      }
      if (prev.length >= 2) {
        return [prev[1], { id, name }];
      }
      return [...prev, { id, name }];
    });
  };

  const launchQuickCompare = () => {
    if (comparePicks.length !== 2) return;
    const url = `/compare?a=${encodeURIComponent(comparePicks[0].id)}&b=${encodeURIComponent(comparePicks[1].id)}`;
    onClose();
    navigate(url);
  };

  const selectItem = (item: CommandSearchItem) => {
    const canonicalUid = item.uid.startsWith('recent:')
      ? item.uid.replace(/^recent:/, '')
      : item.uid;
    setRecentRefs(saveRecentItem({ uid: canonicalUid, path: item.path }));
    onClose();
    navigate(item.path);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flatItems.length > 0) {
        setActiveIndex((prev) => (prev + 1) % flatItems.length);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flatItems.length > 0) {
        setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
      }
      return;
    }

    if (e.key === 'Enter' && flatItems[activeIndex]) {
      e.preventDefault();
      selectItem(flatItems[activeIndex]);
    }
  };

  if (!isOpen) return null;

  const tabs: { key: QuickSearchCategory; label: string; count: number }[] = [
    { key: 'all', label: t.quickSearch.allTab, count: countsByCategory.all },
    { key: 'vault', label: t.quickSearch.vaultsTab, count: countsByCategory.vault },
    { key: 'moment', label: t.quickSearch.momentsTab, count: countsByCategory.moment },
    { key: 'player', label: t.quickSearch.playersTab, count: countsByCategory.player },
    { key: 'district', label: t.quickSearch.districtsTab, count: countsByCategory.district },
    { key: 'captain', label: t.quickSearch.captainsTab, count: countsByCategory.captain },
    { key: 'era', label: t.quickSearch.erasTab, count: countsByCategory.era },
  ];

  let runningIndex = -1;

  const renderBadgeIcon = (kind: ItemBadgeKind = 'vault') => {
    const base =
      'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border';
    switch (kind) {
      case 'cabinet':
        return (
          <div className={`${base} bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/70`}>
            <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          </div>
        );
      case 'jersey':
        return (
          <div className={`${base} bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/70`}>
            <Shirt className="w-4 h-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          </div>
        );
      case 'thriller':
        return (
          <div className={`${base} bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/70`}>
            <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          </div>
        );
      case 'tigresses':
        return (
          <div className={`${base} bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800/70`}>
            <Crown className="w-4 h-4 text-rose-600 dark:text-rose-400" aria-hidden="true" />
          </div>
        );
      case 'honor':
        return (
          <div className={`${base} bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/70`}>
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          </div>
        );
      case 'partnership':
        return (
          <div className={`${base} bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/70`}>
            <Handshake className="w-4 h-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          </div>
        );
      case 'rivalry':
        return (
          <div className={`${base} bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800/70`}>
            <Swords className="w-4 h-4 text-rose-700 dark:text-rose-400" aria-hidden="true" />
          </div>
        );
      case 'match':
        return (
          <div className={`${base} bg-stone-100 dark:bg-slate-800 border-stone-200 dark:border-slate-700`}>
            <ScrollText className="w-4 h-4 text-stone-700 dark:text-slate-300" aria-hidden="true" />
          </div>
        );
      case 'records':
        return (
          <div className={`${base} bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/70`}>
            <BookMarked className="w-4 h-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          </div>
        );
      case 'caps':
        return (
          <div className={`${base} bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/70`}>
            <Award className="w-4 h-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          </div>
        );
      case 'tournaments':
        return (
          <div className={`${base} bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/70`}>
            <Medal className="w-4 h-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          </div>
        );
      case 'domestic':
        return (
          <div className={`${base} bg-stone-100 dark:bg-slate-800 border-stone-200 dark:border-slate-700`}>
            <Landmark className="w-4 h-4 text-stone-700 dark:text-slate-300" aria-hidden="true" />
          </div>
        );
      case 'venues':
        return (
          <div className={`${base} bg-stone-100 dark:bg-slate-800 border-stone-200 dark:border-slate-700`}>
            <Building2 className="w-4 h-4 text-stone-700 dark:text-slate-300" aria-hidden="true" />
          </div>
        );
      case 'passport':
        return (
          <div className={`${base} bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/70`}>
            <BadgeCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          </div>
        );
      case 'arcade':
        return (
          <div className={`${base} bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/70`}>
            <Gamepad2 className="w-4 h-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          </div>
        );
      case 'daily':
        return (
          <div className={`${base} bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800/70`}>
            <Flame className="w-4 h-4 text-rose-600 dark:text-rose-400" aria-hidden="true" />
          </div>
        );
      case 'quiz':
        return (
          <div className={`${base} bg-stone-100 dark:bg-slate-800 border-stone-200 dark:border-slate-700`}>
            <HelpCircle className="w-4 h-4 text-stone-700 dark:text-slate-300" aria-hidden="true" />
          </div>
        );
      case 'debates':
        return (
          <div className={`${base} bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/70`}>
            <Scale className="w-4 h-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          </div>
        );
      case 'fixtures':
        return (
          <div className={`${base} bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/70`}>
            <CalendarDays className="w-4 h-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          </div>
        );
      case 'info':
        return (
          <div className={`${base} bg-stone-100 dark:bg-slate-800 border-stone-200 dark:border-slate-700`}>
            <Info className="w-4 h-4 text-stone-700 dark:text-slate-300" aria-hidden="true" />
          </div>
        );
      default:
        return (
          <div className={`${base} bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/70`}>
            <Compass className="w-4 h-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          </div>
        );
    }
  };

  const renderCategoryIcon = (item: CommandSearchItem) => {
    if (item.category === 'vault' || item.category === 'moment') {
      return renderBadgeIcon(item.badgeKind);
    }
    if (item.category === 'player') {
      return (
        <PlayerAvatar
          name={item.avatarName || item.title}
          imageUrl={item.imageUrl}
          division={item.division}
          size="sm"
        />
      );
    }
    if (item.category === 'captain') {
      return item.imageUrl ? (
        <PlayerAvatar
          name={item.avatarName || item.title}
          imageUrl={item.imageUrl}
          division={item.division}
          size="sm"
        />
      ) : (
        <div className="w-10 h-10 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200/70 dark:border-amber-800/60 flex items-center justify-center shrink-0">
          <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        </div>
      );
    }
    if (item.category === 'district') {
      return (
        <div className="w-10 h-10 rounded-full bg-flag-50 dark:bg-emerald-950/60 border border-flag-100 dark:border-emerald-800/60 flex items-center justify-center shrink-0">
          <MapPin className="w-4 h-4 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
        </div>
      );
    }
    return (
      <div className="w-10 h-10 rounded-full bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 flex items-center justify-center shrink-0">
        <History className="w-4 h-4 text-stone-700 dark:text-slate-300" aria-hidden="true" />
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center px-3 pt-4 sm:pt-20 pb-4 sm:pb-6 bg-gray-950/60 dark:bg-slate-950/75 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.quickSearch.dialogLabel}
        onKeyDown={handleKeyDown}
        className="w-full max-w-2xl bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-700 overflow-hidden flex flex-col max-h-[85dvh] sm:max-h-[82vh]"
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-100 dark:border-slate-800">
          <Search className="w-5 h-5 text-flag-500 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={true}
            aria-controls="quick-search-results"
            aria-activedescendant={
              flatItems[activeIndex] ? `command-item-${flatItems[activeIndex].uid}` : undefined
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.quickSearch.placeholder}
            className="flex-1 bg-transparent text-base font-medium text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none min-w-0"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label={t.quickSearch.clearQuery}
              className="p-2.5 -mr-1 rounded-lg text-gray-400 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t.quickSearch.closeDialog}
            className="px-2.5 py-2 sm:px-2 sm:py-1 rounded-md border border-gray-200 dark:border-slate-700 text-[11px] font-mono font-semibold text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200 hover:border-gray-300 dark:hover:border-slate-600 transition-colors cursor-pointer shrink-0"
          >
            ESC
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1 px-4 py-2 bg-gray-50/80 dark:bg-slate-800/60 border-b border-gray-100 dark:border-slate-800 overflow-x-auto">
          {tabs.map((tab) => {
            const selected = activeCategory === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveCategory(tab.key);
                  inputRef.current?.focus();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  selected
                    ? 'bg-flag-500 text-white shadow-xs'
                    : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-slate-100 hover:bg-white dark:hover:bg-slate-800'
                }`}
              >
                <span>{tab.label}</span>
                {query.trim() && (
                  <span
                    className={`text-[11px] tabular-nums ${
                      selected ? 'text-white/80' : 'text-gray-400 dark:text-slate-400'
                    }`}
                  >
                    {formatNumber(tab.count, lang)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Division Filter + Sort Controls */}
        <div className="px-4 py-2 bg-gray-50/50 dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'all', en: 'All', bn: 'সব' },
                { id: 'men', en: "Men's", bn: 'পুরুষ' },
                { id: 'women', en: 'Tigresses', bn: 'বাঘিনী' },
              ] as const
            ).map((d) => {
              const active = divisionFilter === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setDivisionFilter(d.id);
                    inputRef.current?.focus();
                  }}
                  aria-pressed={active}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? d.id === 'women'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-gray-900 dark:bg-white text-white dark:text-slate-950 border-gray-900 dark:border-white'
                      : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-400'
                  }`}
                >
                  {lang === 'bn' ? d.bn : d.en}
                </button>
              );
            })}
          </div>

          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as 'relevance' | 'name' | 'popular')}
            aria-label={lang === 'bn' ? 'ফলাফল সাজান' : 'Sort search results'}
            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-[11px] font-bold text-gray-700 dark:text-slate-200 focus:outline-none cursor-pointer"
          >
            <option value="relevance">{lang === 'bn' ? 'সেরা মিল' : 'Best Match'}</option>
            <option value="popular">{lang === 'bn' ? 'জনপ্রিয়তা / পরিসংখ্যান' : 'Most Popular'}</option>
            <option value="name">{lang === 'bn' ? 'নাম অনুযায়ী (A–Z)' : 'Name (A–Z)'}</option>
          </select>
        </div>

        {/* Quick Suggestion Chips (shown when query is empty) */}
        {!query.trim() && (
          <div className="px-4 py-2 border-b border-gray-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-bold text-gray-400 dark:text-slate-500 shrink-0 mr-0.5">
              {lang === 'bn' ? 'জনপ্রিয়:' : 'Try:'}
            </span>
            {(
              lang === 'bn'
                ? ['সাকিব', 'বাঘিনী', 'ট্রফি', 'জার্সি', 'মিরপুর', 'হ্যাটট্রিক']
                : ['Shakib', 'Tigresses', 'Trophy', 'Jersey', 'Mirpur', 'Hat-trick']
            ).map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setQuery(chip);
                  setActiveCategory('all');
                  inputRef.current?.focus();
                }}
                className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-slate-800 hover:bg-flag-50 dark:hover:bg-emerald-950/60 hover:text-flag-700 dark:hover:text-emerald-300 text-[11px] font-bold text-gray-700 dark:text-slate-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        {/* Results List */}
        <div
          id="quick-search-results"
          ref={listRef}
          role="listbox"
          className="overflow-y-auto flex-1 divide-y divide-gray-100 dark:divide-slate-800"
        >
          {sections.length > 0 ? (
            sections.map((section) => (
              <div key={section.key} className="py-2">
                <div className="px-4 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-slate-400">
                    {section.label}
                  </span>
                  {section.key === 'recent' && (
                    <button
                      type="button"
                      onClick={() => {
                        clearRecentItems();
                        setRecentRefs([]);
                        inputRef.current?.focus();
                      }}
                      className="text-[11px] font-bold text-gray-400 hover:text-rose-600 dark:text-slate-500 dark:hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      {lang === 'bn' ? 'মুছে ফেলুন' : 'Clear'}
                    </button>
                  )}
                </div>
                <div>
                  {section.items.map((item) => {
                    runningIndex += 1;
                    const idx = runningIndex;
                    const isActive = idx === activeIndex;
                    const isRecent = item.uid.startsWith('recent:');

                    return (
                      <div
                        key={item.uid}
                        className={`w-full px-4 py-2 flex items-center justify-between gap-2 transition-colors ${
                          isActive
                            ? 'bg-flag-50/90 dark:bg-emerald-950/60'
                            : 'hover:bg-gray-50 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <button
                          id={`command-item-${item.uid}`}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          data-command-index={idx}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => selectItem(item)}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left py-0.5 cursor-pointer"
                        >
                          {renderCategoryIcon(item)}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`text-sm font-bold truncate ${
                                  isActive
                                    ? 'text-flag-600 dark:text-emerald-400'
                                    : 'text-gray-900 dark:text-slate-100'
                                }`}
                              >
                                {item.title}
                              </span>
                              {isRecent && (
                                <Clock
                                  className="w-3 h-3 text-gray-400 dark:text-slate-500 shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <p className="text-xs text-gray-500 dark:text-slate-400 truncate mt-0.5 tabular-nums">
                              {item.subtitle}
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0 text-xs text-gray-400 dark:text-slate-500">
                          {item.playerId && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleComparePick(item.playerId!, item.title);
                              }}
                              aria-pressed={comparePicks.some((p) => p.id === item.playerId)}
                              aria-label={
                                lang === 'bn'
                                  ? `${item.title} তুলনার জন্য নির্বাচন করুন`
                                  : `Select ${item.title} to compare`
                              }
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                comparePicks.some((p) => p.id === item.playerId)
                                  ? 'bg-flag-600 dark:bg-emerald-600 text-white border-flag-600 dark:border-emerald-600'
                                  : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-flag-500'
                              }`}
                            >
                              <ArrowLeftRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span className="hidden sm:inline">
                                {comparePicks.some((p) => p.id === item.playerId)
                                  ? lang === 'bn'
                                    ? 'বাছাইকৃত'
                                    : 'Picked'
                                  : lang === 'bn'
                                    ? 'তুলনা'
                                    : 'VS'}
                              </span>
                            </button>
                          )}
                          {item.category === 'captain' && (
                            <span className="hidden md:inline text-[11px] font-medium text-amber-700 dark:text-amber-400">
                              {t.quickSearch.captainRolePrefix}
                            </span>
                          )}
                          <CornerDownLeft
                            className={`w-4 h-4 transition-opacity ${
                              isActive
                                ? 'opacity-100 text-flag-500 dark:text-emerald-400'
                                : 'opacity-0'
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          ) : (
            <div className="py-14 px-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-slate-800 flex items-center justify-center mx-auto">
                <User className="w-5 h-5 text-gray-400 dark:text-slate-500" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900 dark:text-slate-100">
                  {t.quickSearch.noResultsTitle}
                </p>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                  {t.quickSearch.noResultsDesc}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {activeCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory('all');
                      inputRef.current?.focus();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    {lang === 'bn' ? 'সব বিভাগে খুঁজুন' : 'Search all categories'}
                  </button>
                )}
                {query.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setActiveCategory('all');
                      inputRef.current?.focus();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-800 dark:text-slate-200 text-xs font-bold cursor-pointer transition-colors"
                  >
                    {lang === 'bn' ? 'খোঁজ মুছুন' : 'Clear search'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Quick 2-Player Compare Dock */}
        {comparePicks.length > 0 && (
          <div className="px-4 py-2.5 bg-flag-50 dark:bg-emerald-950/60 border-t border-flag-200 dark:border-emerald-800/70 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-flag-800 dark:text-emerald-200 min-w-0">
              <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {comparePicks.length === 1
                  ? lang === 'bn'
                    ? `${comparePicks[0].name} বাছাইকৃত — আরেকজন খেলোয়াড় বেছে নিন`
                    : `${comparePicks[0].name} selected — pick 1 more player`
                  : `${comparePicks[0].name} vs ${comparePicks[1].name}`}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {comparePicks.length === 2 && (
                <button
                  type="button"
                  onClick={launchQuickCompare}
                  className="px-3 py-1.5 rounded-lg bg-flag-600 hover:bg-flag-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-bold cursor-pointer transition-colors"
                >
                  {lang === 'bn' ? 'তুলনা করুন' : 'Compare Now'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setComparePicks([])}
                className="text-xs font-semibold text-gray-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 cursor-pointer"
              >
                {lang === 'bn' ? 'মুছুন' : 'Clear'}
              </button>
            </div>
          </div>
        )}

        {/* Keyboard Navigation Legend */}
        <div className="px-4 py-2.5 bg-gray-50 dark:bg-slate-800/70 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-gray-500 dark:text-slate-400">
          <div className="flex items-center gap-4 tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 font-mono text-[10px] text-gray-600 dark:text-slate-300">
                ↑↓
              </kbd>
              <span>{t.quickSearch.navHint}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 font-mono text-[10px] text-gray-600 dark:text-slate-300">
                ↵
              </kbd>
              <span>{t.quickSearch.openHint}</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 font-mono text-[10px] text-gray-600 dark:text-slate-300">
                Esc
              </kbd>
              <span>{t.quickSearch.closeHint}</span>
            </span>
          </div>
          <span className="font-mono text-[10px] text-gray-400 dark:text-slate-500 hidden sm:inline">
            Ctrl / ⌘ + K
          </span>
        </div>
      </div>
    </div>
  );
}
