import { loadLocalDebateVotes } from '../services/debateVotes';
import { loadLocalMatchdayVotes } from '../services/matchdayPredictions';
import { getSavedLocalRecordVote } from '../services/recordVotes';
import { readStoredOfflineIds } from '../hooks/useOfflineReading';
import { loadDuelBestMap, loadGuessTigerStore } from './cricketMiniGames';
import { readDraftStore, readSavedSquads } from './dreamXiStorage';
import { readQuizBestScores } from './quizStorage';

export type PassportFavoriteFormat = 'Test' | 'ODI' | 'T20I' | 'All';

export interface FanPassportActivitySync {
  dailySolves: number;
  dailyBestStreak: number;
  duelBestStreak: number;
  debateVotesCount: number;
  matchdayVotesCount: number;
  hasRecordVote: boolean;
}

export interface FanPassportProfile {
  fanName: string;
  homeDistrict: string;
  favoriteFormat: PassportFavoriteFormat;
  favoriteLegendId: string;
  passportCode: string;
  updatedAtMs: number;
  syncedActivity: FanPassportActivitySync;
}

export interface FanActivitySnapshot {
  favoritesCount: number;
  offlineSavedCount: number;
  dreamXiSavedCount: number;
  hasCompleteDreamXi: boolean;
  quizCompletedCount: number;
  quizBestPct: number;
  dailySolves: number;
  dailyCurrentStreak: number;
  dailyBestStreak: number;
  duelBestStreak: number;
  debateVotesCount: number;
  matchdayPredictionsCount: number;
  hasRecordVote: boolean;
  hasPersonalizedPassport: boolean;
}

export type BadgeCategory = 'identity' | 'knowledge' | 'community' | 'collector';

export type BadgeIconKey =
  | 'passport'
  | 'heart'
  | 'bookmark'
  | 'users'
  | 'flame'
  | 'zap'
  | 'brain'
  | 'trophy'
  | 'swords'
  | 'scale'
  | 'calendar'
  | 'medal';

export interface TigerBadgeDefinition {
  id: string;
  category: BadgeCategory;
  icon: BadgeIconKey;
  xp: number;
  titleEn: string;
  titleBn: string;
  descEn: string;
  descBn: string;
  actionPath: string;
  actionLabelEn: string;
  actionLabelBn: string;
  evaluate: (activity: FanActivitySnapshot) => { current: number; target: number };
}

export interface EvaluatedTigerBadge extends TigerBadgeDefinition {
  current: number;
  target: number;
  unlocked: boolean;
  progressPct: number;
}

export interface FanRankTier {
  level: number;
  minXp: number;
  nextMinXp: number | null;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  accentHex: string;
}

export const PASSPORT_STORAGE_KEY = 'cricketer_bd_fan_passport_v1';
export const PASSPORT_CHANGED_EVENT = 'cricketer_bd_passport_changed';

export const PASSPORT_DISTRICTS: string[] = [
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Khulna',
  'Rajshahi',
  'Barishal',
  'Rangpur',
  'Mymensingh',
  'Bogura',
  'Cumilla',
  'Narayanganj',
  'Magura',
  'Narail',
  'Satkhira',
  'Jashore',
  'Brahmanbaria',
  'Gazipur',
  'Tangail',
  'Dinajpur',
  'Pabna',
  'Noakhali',
  'Feni',
  'Faridpur',
  'Kushtia',
  'Chandpur',
  "Cox's Bazar",
  'Narsingdi',
  'Jhenaidah',
  'Patuakhali',
  'Bagerhat',
  'Sunamganj',
  'Habiganj',
  'Moulvibazar',
  'Global Diaspora',
];

export const FAN_RANKS: FanRankTier[] = [
  {
    level: 1,
    minXp: 0,
    nextMinXp: 150,
    titleEn: 'Academy Rookie',
    titleBn: 'একাডেমি নবীন',
    subtitleEn: 'Fresh call-up to the Tigers Pavilion',
    subtitleBn: 'টাইগার্স প্যাভিলিয়নে নতুন ডাক পাওয়া ভক্ত',
    accentHex: '#94A3B8',
  },
  {
    level: 2,
    minXp: 150,
    nextMinXp: 350,
    titleEn: 'Dhaka Premier Regular',
    titleBn: 'ঢাকা প্রিমিয়ার তারকা',
    subtitleEn: 'Proven follower of Bangladesh cricket heritage',
    subtitleBn: 'বাংলাদেশ ক্রিকেট ঐতিহ্যের নিবেদিত অনুসারী',
    accentHex: '#38BDF8',
  },
  {
    level: 3,
    minXp: 350,
    nextMinXp: 600,
    titleEn: 'National Cap Holder',
    titleBn: 'জাতীয় ক্যাপধারী',
    subtitleEn: 'Earned your stripes across trivia, debates & matchdays',
    subtitleBn: 'কুইজ, বিতর্ক ও ম্যাচডে প্রেডিকশনে দক্ষ সমর্থক',
    accentHex: '#10B981',
  },
  {
    level: 4,
    minXp: 600,
    nextMinXp: 900,
    titleEn: 'Mirpur Centurion',
    titleBn: 'মিরপুর সেঞ্চুরিয়ান',
    subtitleEn: 'Elite supporter commanding every corner of the archive',
    subtitleBn: 'আর্কাইভের প্রতিটি বিভাগে পারদর্শী শীর্ষ ভক্ত',
    accentHex: '#F59E0B',
  },
  {
    level: 5,
    minXp: 900,
    nextMinXp: null,
    titleEn: 'Bengal Tiger Legend',
    titleBn: 'বেঙ্গল টাইগার কিংবদন্তি',
    subtitleEn: 'Hall-of-Fame custodian of Bangladesh cricket',
    subtitleBn: 'বাংলাদেশ ক্রিকেটের সর্বকালের সেরা সমর্থক',
    accentHex: '#FACC15',
  },
];

export const TIGER_BADGES: TigerBadgeDefinition[] = [
  {
    id: 'passport-holder',
    category: 'identity',
    icon: 'passport',
    xp: 50,
    titleEn: 'Official Tiger Citizen',
    titleBn: 'অফিশিয়াল টাইগার নাগরিক',
    descEn: 'Personalize your Home District and Favorite Legend on your Fan Passport.',
    descBn: 'আপনার ফ্যান পাসপোর্টে নিজ জেলা ও প্রিয় কিংবদন্তি যুক্ত করুন।',
    actionPath: '/passport',
    actionLabelEn: 'Edit Passport',
    actionLabelBn: 'পাসপোর্ট সাজান',
    evaluate: (a) => ({ current: a.hasPersonalizedPassport ? 1 : 0, target: 1 }),
  },
  {
    id: 'first-favorite',
    category: 'collector',
    icon: 'heart',
    xp: 50,
    titleEn: 'Squad Scout',
    titleBn: 'স্কোয়াড স্কাউট',
    descEn: 'Save at least 3 Bangladesh cricketers to your Favorites list.',
    descBn: 'অন্তত ৩ জন বাংলাদেশি ক্রিকেটারকে প্রিয় তালিকায় সংরক্ষণ করুন।',
    actionPath: '/players',
    actionLabelEn: 'Browse Players',
    actionLabelBn: 'খেলোয়াড় দেখুন',
    evaluate: (a) => ({ current: Math.min(a.favoritesCount, 3), target: 3 }),
  },
  {
    id: 'tiger-collector',
    category: 'collector',
    icon: 'bookmark',
    xp: 100,
    titleEn: 'Archive Curator',
    titleBn: 'আর্কাইভ কিউরেটর',
    descEn: 'Build a personal collection of 10+ saved favorites or offline bios.',
    descBn: 'প্রিয় তালিকা ও অফলাইন সংগ্রহ মিলিয়ে ১০+ খেলোয়াড় সংরক্ষণ করুন।',
    actionPath: '/players',
    actionLabelEn: 'Explore Directory',
    actionLabelBn: 'ডিরেক্টরি দেখুন',
    evaluate: (a) => ({
      current: Math.min(a.favoritesCount + a.offlineSavedCount, 10),
      target: 10,
    }),
  },
  {
    id: 'dream-xi-selector',
    category: 'collector',
    icon: 'users',
    xp: 100,
    titleEn: 'Chief Selector',
    titleBn: 'প্রধান নির্বাচক',
    descEn: 'Assemble a full 11-player Bangladesh Dream XI squad in the Fan Zone.',
    descBn: 'ফ্যান জোনে পূর্ণ ১১ সদস্যের বাংলাদেশ ড্রিম একাদশ তৈরি করুন।',
    actionPath: '/fanzone',
    actionLabelEn: 'Open Dream XI',
    actionLabelBn: 'ড্রিম একাদশ খুলুন',
    evaluate: (a) => ({ current: a.hasCompleteDreamXi ? 1 : 0, target: 1 }),
  },
  {
    id: 'daily-debut',
    category: 'knowledge',
    icon: 'flame',
    xp: 75,
    titleEn: 'Mystery Solver',
    titleBn: 'রহস্যভেদী টাইগার',
    descEn: 'Crack your first Daily Mystery Tiger challenge.',
    descBn: 'প্রথমবারের মতো দৈনিক টাইগার চ্যালেঞ্জ সমাধান করুন।',
    actionPath: '/daily',
    actionLabelEn: 'Play Daily',
    actionLabelBn: 'দৈনিক চ্যালেঞ্জ',
    evaluate: (a) => ({ current: Math.min(a.dailySolves, 1), target: 1 }),
  },
  {
    id: 'daily-streak-3',
    category: 'knowledge',
    icon: 'zap',
    xp: 125,
    titleEn: 'Mirpur Regular',
    titleBn: 'মিরপুরের নিয়মিত মুখ',
    descEn: 'Achieve a 3-day solving streak in the Daily Mystery Tiger challenge.',
    descBn: 'দৈনিক টাইগার চ্যালেঞ্জে টানা ৩ দিনের জয়ের ধারা গড়ুন।',
    actionPath: '/daily',
    actionLabelEn: 'Build Streak',
    actionLabelBn: 'ধারা ধরে রাখুন',
    evaluate: (a) => ({ current: Math.min(a.dailyBestStreak, 3), target: 3 }),
  },
  {
    id: 'trivia-debut',
    category: 'knowledge',
    icon: 'brain',
    xp: 75,
    titleEn: 'Cricket Scholar',
    titleBn: 'ক্রিকেট গবেষক',
    descEn: 'Complete at least one Bangladesh Cricket Trivia Quiz round.',
    descBn: 'অন্তত একটি বাংলাদেশ ক্রিকেট কুইজ রাউন্ড সম্পন্ন করুন।',
    actionPath: '/quiz',
    actionLabelEn: 'Take Quiz',
    actionLabelBn: 'কুইজ খেলুন',
    evaluate: (a) => ({ current: Math.min(a.quizCompletedCount, 1), target: 1 }),
  },
  {
    id: 'trivia-centurion',
    category: 'knowledge',
    icon: 'trophy',
    xp: 150,
    titleEn: 'Quiz Centurion',
    titleBn: 'কুইজ সেঞ্চুরিয়ান',
    descEn: 'Score 80% or higher in any Bangladesh Cricket Trivia Quiz.',
    descBn: 'যেকোনো ক্রিকেট কুইজে ৮০% বা তার বেশি নম্বর অর্জন করুন।',
    actionPath: '/quiz',
    actionLabelEn: 'Beat 80%',
    actionLabelBn: '৮০%+ স্কোর করুন',
    evaluate: (a) => ({ current: Math.min(a.quizBestPct, 80), target: 80 }),
  },
  {
    id: 'duel-striker',
    category: 'knowledge',
    icon: 'swords',
    xp: 100,
    titleEn: 'Stat Duel Striker',
    titleBn: 'স্ট্যাট ডুয়েল স্ট্রাইকার',
    descEn: 'Reach a streak of 5+ in the Higher-or-Lower Stat Duel mini-game.',
    descBn: 'স্ট্যাট ডুয়েল মিনি-গেমে টানা ৫+ সঠিক উত্তর দিন।',
    actionPath: '/games',
    actionLabelEn: 'Play Stat Duel',
    actionLabelBn: 'স্ট্যাট ডুয়েল খেলুন',
    evaluate: (a) => ({ current: Math.min(a.duelBestStreak, 5), target: 5 }),
  },
  {
    id: 'debate-juror',
    category: 'community',
    icon: 'scale',
    xp: 100,
    titleEn: 'Debate Arena Juror',
    titleBn: 'বিতর্ক মঞ্চের বিচারক',
    descEn: 'Cast your live verdict in at least 3 All-Time Cricket Debates.',
    descBn: 'সর্বকালের বিতর্ক মঞ্চে অন্তত ৩টি লড়াইয়ে ভোট দিন।',
    actionPath: '/debates',
    actionLabelEn: 'Vote Debates',
    actionLabelBn: 'বিতর্কে ভোট দিন',
    evaluate: (a) => ({ current: Math.min(a.debateVotesCount, 3), target: 3 }),
  },
  {
    id: 'matchday-oracle',
    category: 'community',
    icon: 'calendar',
    xp: 100,
    titleEn: 'Matchday Predictor',
    titleBn: 'ম্যাচডে প্রেডিক্টর',
    descEn: 'Submit predictions on at least 2 upcoming Bangladesh fixtures.',
    descBn: 'আসন্ন অন্তত ২টি বাংলাদেশ ম্যাচে আপনার প্রেডিকশন দিন।',
    actionPath: '/fixtures',
    actionLabelEn: 'Predict Matches',
    actionLabelBn: 'ম্যাচ প্রেডিক্ট করুন',
    evaluate: (a) => ({ current: Math.min(a.matchdayPredictionsCount, 2), target: 2 }),
  },
  {
    id: 'record-keeper',
    category: 'community',
    icon: 'medal',
    xp: 75,
    titleEn: 'Record Book Guardian',
    titleBn: 'রেকর্ড বুক রক্ষক',
    descEn: 'Cast your ballot in the Unbreakable Bangladesh Record poll.',
    descBn: 'বাংলাদেশের অটুট রেকর্ড ভোটাভুটিতে আপনার রায় দিন।',
    actionPath: '/records',
    actionLabelEn: 'Open Record Book',
    actionLabelBn: 'রেকর্ড বুক দেখুন',
    evaluate: (a) => ({ current: a.hasRecordVote ? 1 : 0, target: 1 }),
  },
];

export function generatePassportCode(): string {
  const year = new Date().getFullYear();
  const num = Math.floor(1000 + Math.random() * 9000);
  return `BD-TGR-${year}-${num}`;
}

export function createEmptySyncedActivity(): FanPassportActivitySync {
  return {
    dailySolves: 0,
    dailyBestStreak: 0,
    duelBestStreak: 0,
    debateVotesCount: 0,
    matchdayVotesCount: 0,
    hasRecordVote: false,
  };
}

export function sanitizeFavoriteFormat(val: unknown): PassportFavoriteFormat {
  if (val === 'Test' || val === 'ODI' || val === 'T20I' || val === 'All') {
    return val;
  }
  return 'ODI';
}

export function sanitizeSyncedActivity(raw: unknown): FanPassportActivitySync {
  if (!raw || typeof raw !== 'object') return createEmptySyncedActivity();
  const obj = raw as Record<string, unknown>;
  const clampInt = (v: unknown, max: number) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0
      ? Math.min(max, Math.floor(v))
      : 0;
  return {
    dailySolves: clampInt(obj.dailySolves, 5000),
    dailyBestStreak: clampInt(obj.dailyBestStreak, 2000),
    duelBestStreak: clampInt(obj.duelBestStreak, 500),
    debateVotesCount: clampInt(obj.debateVotesCount, 100),
    matchdayVotesCount: clampInt(obj.matchdayVotesCount, 200),
    hasRecordVote: Boolean(obj.hasRecordVote),
  };
}

export function normalizePassportProfile(
  raw: unknown,
  fallbackName = 'Tiger Supporter'
): FanPassportProfile {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const cleanName =
    typeof obj.fanName === 'string' && obj.fanName.trim().length > 0
      ? obj.fanName.trim().slice(0, 40)
      : fallbackName.trim().slice(0, 40) || 'Tiger Supporter';

  const homeDistrict =
    typeof obj.homeDistrict === 'string' ? obj.homeDistrict.trim().slice(0, 60) : '';

  const favoriteLegendId =
    typeof obj.favoriteLegendId === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(obj.favoriteLegendId)
      ? obj.favoriteLegendId
      : '';

  const passportCode =
    typeof obj.passportCode === 'string' && /^[A-Z0-9-]{6,24}$/.test(obj.passportCode.trim())
      ? obj.passportCode.trim()
      : generatePassportCode();

  const updatedAtMs =
    typeof obj.updatedAtMs === 'number' && Number.isFinite(obj.updatedAtMs) && obj.updatedAtMs >= 0
      ? Math.floor(obj.updatedAtMs)
      : 0;

  return {
    fanName: cleanName,
    homeDistrict,
    favoriteFormat: sanitizeFavoriteFormat(obj.favoriteFormat),
    favoriteLegendId,
    passportCode,
    updatedAtMs,
    syncedActivity: sanitizeSyncedActivity(obj.syncedActivity),
  };
}

export function readStoredPassport(fallbackName = 'Tiger Supporter'): FanPassportProfile {
  if (typeof window === 'undefined') {
    return normalizePassportProfile({}, fallbackName);
  }
  try {
    const raw = window.localStorage.getItem(PASSPORT_STORAGE_KEY);
    if (!raw) {
      const fresh = normalizePassportProfile({}, fallbackName);
      window.localStorage.setItem(PASSPORT_STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return normalizePassportProfile(JSON.parse(raw), fallbackName);
  } catch {
    return normalizePassportProfile({}, fallbackName);
  }
}

export function writeStoredPassport(profile: FanPassportProfile, silent = false): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PASSPORT_STORAGE_KEY, JSON.stringify(profile));
    if (!silent) {
      window.dispatchEvent(new CustomEvent(PASSPORT_CHANGED_EVENT));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function collectLocalActivityForSync(): FanPassportActivitySync {
  const guessStore = loadGuessTigerStore();
  const duelMap = loadDuelBestMap();
  const duelBestStreak = Object.values(duelMap).reduce((m, v) => Math.max(m, v), 0);
  const debateVotesCount = Object.keys(loadLocalDebateVotes()).length;
  const matchdayVotes = loadLocalMatchdayVotes();
  const matchdayVotesCount = Object.values(matchdayVotes).filter(
    (entry) => Boolean(entry.winner || entry.star)
  ).length;
  const hasRecordVote = Boolean(getSavedLocalRecordVote());

  return {
    dailySolves: guessStore.totalSolved,
    dailyBestStreak: guessStore.bestDailyStreak,
    duelBestStreak,
    debateVotesCount,
    matchdayVotesCount,
    hasRecordVote,
  };
}

export function mergePassportProfiles(
  local: FanPassportProfile,
  cloud: FanPassportProfile
): FanPassportProfile {
  const localNewer = local.updatedAtMs > cloud.updatedAtMs;
  const primary = localNewer ? local : cloud;
  const secondary = localNewer ? cloud : local;

  const localAct = local.syncedActivity;
  const cloudAct = cloud.syncedActivity;

  return {
    fanName: primary.fanName || secondary.fanName || 'Tiger Supporter',
    homeDistrict: primary.homeDistrict || secondary.homeDistrict,
    favoriteFormat: primary.favoriteFormat || secondary.favoriteFormat,
    favoriteLegendId: primary.favoriteLegendId || secondary.favoriteLegendId,
    passportCode: cloud.passportCode || local.passportCode,
    updatedAtMs: Math.max(local.updatedAtMs, cloud.updatedAtMs),
    syncedActivity: {
      dailySolves: Math.max(localAct.dailySolves, cloudAct.dailySolves),
      dailyBestStreak: Math.max(localAct.dailyBestStreak, cloudAct.dailyBestStreak),
      duelBestStreak: Math.max(localAct.duelBestStreak, cloudAct.duelBestStreak),
      debateVotesCount: Math.max(localAct.debateVotesCount, cloudAct.debateVotesCount),
      matchdayVotesCount: Math.max(localAct.matchdayVotesCount, cloudAct.matchdayVotesCount),
      hasRecordVote: localAct.hasRecordVote || cloudAct.hasRecordVote,
    },
  };
}

export function computeFanActivitySnapshot(
  favoriteIds: string[],
  passport: FanPassportProfile
): FanActivitySnapshot {
  const offlineIds = readStoredOfflineIds();
  const savedSquads = readSavedSquads();
  const drafts = readDraftStore();
  const quizBest = readQuizBestScores();
  const guessStore = loadGuessTigerStore();
  const localAct = collectLocalActivityForSync();
  const synced = passport.syncedActivity;

  const hasDraftXi = Object.values(drafts).some((d) => d && d.playerIds.length >= 11);
  const hasCompleteDreamXi = savedSquads.length > 0 || hasDraftXi;

  const quizEntries = Object.values(quizBest);
  const quizBestPct = quizEntries.reduce((max, entry) => Math.max(max, entry.pct || 0), 0);

  return {
    favoritesCount: favoriteIds.length,
    offlineSavedCount: offlineIds.length,
    dreamXiSavedCount: savedSquads.length,
    hasCompleteDreamXi,
    quizCompletedCount: quizEntries.length,
    quizBestPct,
    dailySolves: Math.max(localAct.dailySolves, synced.dailySolves),
    dailyCurrentStreak: guessStore.dailyStreak,
    dailyBestStreak: Math.max(localAct.dailyBestStreak, synced.dailyBestStreak),
    duelBestStreak: Math.max(localAct.duelBestStreak, synced.duelBestStreak),
    debateVotesCount: Math.max(localAct.debateVotesCount, synced.debateVotesCount),
    matchdayPredictionsCount: Math.max(
      localAct.matchdayVotesCount,
      synced.matchdayVotesCount
    ),
    hasRecordVote: localAct.hasRecordVote || synced.hasRecordVote,
    hasPersonalizedPassport: Boolean(
      passport.homeDistrict.trim().length > 0 && passport.favoriteLegendId.trim().length > 0
    ),
  };
}

export function evaluateTigerBadges(activity: FanActivitySnapshot): {
  badges: EvaluatedTigerBadge[];
  unlockedCount: number;
  totalXp: number;
  maxXp: number;
  rank: FanRankTier;
  nextRank: FanRankTier | null;
  xpIntoCurrentRank: number;
  xpNeededForNextRank: number;
  rankProgressPct: number;
} {
  const badges: EvaluatedTigerBadge[] = TIGER_BADGES.map((def) => {
    const { current, target } = def.evaluate(activity);
    const unlocked = current >= target;
    const progressPct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
    return {
      ...def,
      current,
      target,
      unlocked,
      progressPct,
    };
  });

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const totalXp = badges.reduce((sum, b) => (b.unlocked ? sum + b.xp : sum), 0);
  const maxXp = badges.reduce((sum, b) => sum + b.xp, 0);

  let rankIndex = 0;
  for (let i = FAN_RANKS.length - 1; i >= 0; i--) {
    if (totalXp >= FAN_RANKS[i].minXp) {
      rankIndex = i;
      break;
    }
  }

  const rank = FAN_RANKS[rankIndex];
  const nextRank = rankIndex < FAN_RANKS.length - 1 ? FAN_RANKS[rankIndex + 1] : null;
  const xpIntoCurrentRank = totalXp - rank.minXp;
  const xpNeededForNextRank = nextRank ? nextRank.minXp - rank.minXp : 0;
  const rankProgressPct = nextRank
    ? Math.min(100, Math.round((xpIntoCurrentRank / Math.max(1, xpNeededForNextRank)) * 100))
    : 100;

  return {
    badges,
    unlockedCount,
    totalXp,
    maxXp,
    rank,
    nextRank,
    xpIntoCurrentRank,
    xpNeededForNextRank,
    rankProgressPct,
  };
}
