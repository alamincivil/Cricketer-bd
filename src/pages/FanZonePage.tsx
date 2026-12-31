import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Link, useSearchParams } from 'react-router-dom';
import { Heart, Users, TrendingUp, Zap, ArrowRight, History, Trash2, BookOpen, Wifi, WifiOff, RefreshCw, Download, CheckCircle2, Smartphone, Moon, Gamepad2, Scale, Search, BadgeCheck, X, Flame, Brain, Trophy, Bookmark } from 'lucide-react';
import { useFavorites } from '../hooks/useFavorites';
import { useRecentlyViewed } from '../hooks/useRecentlyViewed';
import { useOfflineReading } from '../hooks/useOfflineReading';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useData } from '../contexts/DataContext';
import { useFanSync } from '../contexts/FanSyncContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import { computeFanActivitySnapshot, evaluateTigerBadges } from '../utils/fanPassport';
import { getSyncedDailyStreakSnapshot } from '../utils/dailyStreakLoop';
import { loadLocalDebateVotes } from '../services/debateVotes';
import { readQuizBestScores } from '../utils/quizStorage';
import {
  useDebateBookmarks,
  useLocalArcadeStats,
  useQuizProgress,
} from '../services/fanActivityProgress';
import PlayerCard from '../components/PlayerCard';
import DreamXIBuilder from '../components/DreamXIBuilder';
import FanAccountCard from '../components/FanAccountCard';
import DailyCricketChallengeWidget from '../components/DailyCricketChallengeWidget';
import SEOHead from '../components/SEOHead';
import PWAInstallButton from '../components/PWAInstallButton';
import ThemeToggle from '../components/ThemeToggle';

type FavFormatFilter = 'all' | 'Test' | 'ODI' | 'T20I';
type FavRoleFilter = 'all' | 'batter' | 'bowler' | 'all-rounder' | 'wk';
type FavSortOption = 'saved' | 'runs' | 'wickets' | 'matches' | 'name';

function matchesFavRole(roleRaw: string | undefined, filter: FavRoleFilter): boolean {
  if (filter === 'all') return true;
  const role = (roleRaw || '').toLowerCase();
  if (filter === 'wk') return role.includes('keeper') || role.includes('wk');
  if (filter === 'all-rounder') return role.includes('all-round') || role.includes('allround');
  if (filter === 'bowler') return role.includes('bowl') && !role.includes('all-round');
  return (role.includes('bat') && !role.includes('all-round')) || (!role.includes('bowl') && !role.includes('all-round') && !role.includes('keeper'));
}

const BN_DIGIT_MAP: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

function normalizeDigits(value: string): string {
  return value.replace(/[০-৯]/g, (d) => BN_DIGIT_MAP[d] ?? d);
}

function getPlayerTotals(player: { statsSummary: { test?: { matches: number; runs: number; wickets: number }; odi?: { matches: number; runs: number; wickets: number }; t20i?: { matches: number; runs: number; wickets: number } } }) {
  let runs = 0;
  let wickets = 0;
  let matches = 0;
  Object.values(player.statsSummary).forEach((s) => {
    if (s) {
      runs += s.runs;
      wickets += s.wickets;
      matches += s.matches;
    }
  });
  return { runs, wickets, matches };
}

export default function FanZonePage() {
  const { favoriteIds } = useFavorites();
  const { recentIds, clearRecent } = useRecentlyViewed();
  const { offlineIds, saveManyOffline, cachePortraitsForPlayers } = useOfflineReading();
  const { isOnline, offlineReady } = useOnlineStatus();
  const { players: allPlayers, debates, lastSyncedAt, refreshCatalog } = useData();
  const { passport } = useFanSync();
  const { lang, t } = useLanguage();
  const { progress: quizProgress, missedCount: quizMissedCount } = useQuizProgress();
  const { totalPlays: arcadeTotalPlays } = useLocalArcadeStats();
  const { count: debateBookmarkCount } = useDebateBookmarks();
  const [searchParams, setSearchParams] = useSearchParams();
  const hasSharedXi = Boolean(searchParams.get('xi') && searchParams.get('p'));
  const [syncingCatalog, setSyncingCatalog] = useState(false);
  const [cachingPortraits, setCachingPortraits] = useState(false);
  const [portraitStatus, setPortraitStatus] = useState<string | null>(null);
  const [favSearch, setFavSearch] = useState('');

  const rawFavFormat = searchParams.get('favFormat');
  const favFormat: FavFormatFilter =
    rawFavFormat === 'Test' || rawFavFormat === 'ODI' || rawFavFormat === 'T20I'
      ? rawFavFormat
      : 'all';

  const rawFavRole = searchParams.get('favRole');
  const favRole: FavRoleFilter =
    rawFavRole === 'batter' ||
    rawFavRole === 'bowler' ||
    rawFavRole === 'all-rounder' ||
    rawFavRole === 'wk'
      ? rawFavRole
      : 'all';

  const rawFavSort = searchParams.get('favSort');
  const favSort: FavSortOption =
    rawFavSort === 'runs' ||
    rawFavSort === 'wickets' ||
    rawFavSort === 'matches' ||
    rawFavSort === 'name'
      ? rawFavSort
      : 'saved';

  const updateFavParams = (next: {
    favFormat?: FavFormatFilter;
    favRole?: FavRoleFilter;
    favSort?: FavSortOption;
  }) => {
    const params = new URLSearchParams(searchParams);
    if (next.favFormat !== undefined) {
      if (next.favFormat === 'all') params.delete('favFormat');
      else params.set('favFormat', next.favFormat);
    }
    if (next.favRole !== undefined) {
      if (next.favRole === 'all') params.delete('favRole');
      else params.set('favRole', next.favRole);
    }
    if (next.favSort !== undefined) {
      if (next.favSort === 'saved') params.delete('favSort');
      else params.set('favSort', next.favSort);
    }
    setSearchParams(params, { replace: true });
  };

  const passportSummary = useMemo(() => {
    const snap = computeFanActivitySnapshot(favoriteIds, passport);
    return evaluateTigerBadges(snap);
  }, [favoriteIds, passport]);

  const dailySnapshot = useMemo(() => getSyncedDailyStreakSnapshot(), []);
  const quizBestPct = useMemo(() => {
    const map = readQuizBestScores();
    const vals = Object.values(map).map((r) => r.pct);
    return vals.length > 0 ? Math.max(...vals) : 0;
  }, [quizProgress.history.length]);
  const debatesVotedCount = useMemo(() => {
    const votes = loadLocalDebateVotes();
    return debates.filter((d) => Boolean(votes[d.id])).length;
  }, [debates]);

  const favoritePlayers = useMemo(() => {
    return allPlayers.filter(player => favoriteIds.includes(player.id));
  }, [allPlayers, favoriteIds]);

  const filteredFavoritePlayers = useMemo(() => {
    const q = normalizeDigits(favSearch.trim().toLowerCase());
    const list = favoritePlayers.filter((p) => {
      if (favFormat !== 'all' && !p.formats.some((f) => f.toLowerCase() === favFormat.toLowerCase())) {
        return false;
      }
      if (!matchesFavRole(p.role, favRole)) {
        return false;
      }
      if (!q) return true;
      const haystack = normalizeDigits(
        [p.knownAs, p.fullName, p.nameBn, p.fullNameBn, p.district, p.role]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
      );
      return haystack.includes(q);
    });

    if (favSort === 'saved') return list;
    return [...list].sort((a, b) => {
      if (favSort === 'name') {
        const na = lang === 'bn' ? a.nameBn || a.knownAs : a.knownAs;
        const nb = lang === 'bn' ? b.nameBn || b.knownAs : b.knownAs;
        return na.localeCompare(nb);
      }
      const ta = getPlayerTotals(a);
      const tb = getPlayerTotals(b);
      if (favSort === 'runs') return tb.runs - ta.runs;
      if (favSort === 'wickets') return tb.wickets - ta.wickets;
      return tb.matches - ta.matches;
    });
  }, [favoritePlayers, favFormat, favRole, favSearch, favSort, lang]);

  const hasActiveFavFilters =
    favFormat !== 'all' || favRole !== 'all' || favSort !== 'saved' || favSearch.trim().length > 0;

  const recentPlayers = useMemo(() => {
    return recentIds
      .map((id) => allPlayers.find((p) => p.id === id))
      .filter((p): p is (typeof allPlayers)[number] => Boolean(p));
  }, [allPlayers, recentIds]);

  const offlinePlayers = useMemo(() => {
    return offlineIds
      .map((id) => allPlayers.find((p) => p.id === id))
      .filter((p): p is (typeof allPlayers)[number] => Boolean(p));
  }, [allPlayers, offlineIds]);

  const handleSyncCatalog = async () => {
    setSyncingCatalog(true);
    try {
      await refreshCatalog(true);
    } finally {
      setSyncingCatalog(false);
    }
  };

  const handleCachePortraits = async () => {
    const targets = offlinePlayers.length > 0 ? offlinePlayers : favoritePlayers;
    if (targets.length === 0) return;
    setCachingPortraits(true);
    setPortraitStatus(null);
    try {
      const result = await cachePortraitsForPlayers(targets);
      setPortraitStatus(
        `${formatNumber(result.cached, lang)} / ${formatNumber(result.total, lang)} ${t.pwa.portraitsCachedMsg}`
      );
    } finally {
      setCachingPortraits(false);
    }
  };

  const handlePinFavoritesOffline = async () => {
    if (favoritePlayers.length === 0) return;
    await saveManyOffline(favoritePlayers);
    setCachingPortraits(true);
    try {
      const result = await cachePortraitsForPlayers(favoritePlayers);
      setPortraitStatus(
        `${formatNumber(result.cached, lang)} / ${formatNumber(result.total, lang)} ${t.pwa.portraitsCachedMsg}`
      );
    } finally {
      setCachingPortraits(false);
    }
  };

  const formattedLastSynced = lastSyncedAt
    ? new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(lastSyncedAt)
    : t.pwa.bundledFallback;

  const stats = useMemo(() => {
    let totalRuns = 0;
    let totalWickets = 0;
    const formats = new Set<string>();

    favoritePlayers.forEach(player => {
      Object.values(player.statsSummary).forEach(s => {
        if (s) {
          totalRuns += s.runs;
          totalWickets += s.wickets;
        }
      });
      player.formats.forEach(f => formats.add(f));
    });

    return {
      totalRuns,
      totalWickets,
      formatsCount: formats.size
    };
  }, [favoritePlayers]);

  const hasFavorites = favoritePlayers.length > 0;

  return (
    <div className="bg-gray-50 dark:bg-slate-950 min-h-screen pb-20">
      <SEOHead 
        title={t.fanZonePage.seoTitle}
        description={t.fanZonePage.seoDesc}
      />

      {/* Hero Header */}
      <div className="bg-flag-500 dark:bg-[#043628] py-14 md:py-20 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 relative z-10 text-center">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center space-x-2 bg-white/10 px-4 py-1.5 rounded-full border border-white/20 mb-5"
          >
            <Heart className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-white/90">{t.fanZonePage.badge}</span>
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-4xl md:text-6xl font-extrabold text-white uppercase tracking-tight leading-tight mb-4"
          >
            {t.fanZonePage.titlePrefix} <span className="text-flag-gold-400">{t.fanZonePage.titleHighlight}</span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-base md:text-lg text-white/80 font-medium max-w-xl mx-auto mb-6"
          >
            {t.fanZonePage.subtitle}
          </motion.p>

          {hasFavorites && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="inline-flex items-center space-x-2 bg-flag-red-500 px-4 py-2 rounded-full shadow-lg"
            >
              <Users className="w-4 h-4 text-white" />
              <span className="text-sm font-bold text-white uppercase tracking-tight tabular-nums">
                {formatNumber(favoritePlayers.length, lang)} {t.fanZonePage.playersSaved}
              </span>
            </motion.div>
          )}
        </div>
        
        {/* Decorative Background */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 opacity-10 pointer-events-none">
          <Heart className="w-96 h-96 text-white" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 -mt-10 relative z-20 space-y-10 sm:space-y-12">
        {/* Mobile-First Quick-Jump Section Strip */}
        <nav
          aria-label={lang === 'bn' ? 'ফ্যান জোন দ্রুত নেভিগেশন' : 'Fan Zone quick navigation'}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm p-2 flex items-center gap-1.5 overflow-x-auto"
        >
          <a
            href="#daily-challenge"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-flag-50 dark:bg-emerald-950/60 text-flag-700 dark:text-emerald-300 whitespace-nowrap shrink-0 transition-colors"
          >
            <Flame className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            <span>{lang === 'bn' ? 'দৈনিক চ্যালেঞ্জ' : 'Daily Challenge'}</span>
          </a>
          <a
            href="#fan-passport"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 whitespace-nowrap shrink-0 transition-colors"
          >
            <BadgeCheck className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            <span>{lang === 'bn' ? 'পাসপোর্ট' : 'Passport'}</span>
          </a>
          <a
            href="#fan-debates"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <Scale className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400" aria-hidden="true" />
            <span>{lang === 'bn' ? 'বিতর্ক মঞ্চ' : 'Debates'}</span>
          </a>
          <a
            href="#saved-tigers"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors tabular-nums"
          >
            <Heart className="w-3.5 h-3.5 text-flag-red-500" aria-hidden="true" />
            <span>
              {lang === 'bn'
                ? `সংরক্ষিত (${formatNumber(favoritePlayers.length, 'bn')})`
                : `Favorites (${favoritePlayers.length})`}
            </span>
          </a>
          <a
            href="#fan-arcade"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <Gamepad2 className="w-3.5 h-3.5 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
            <span>{lang === 'bn' ? 'মিনি গেমস' : 'Arcade'}</span>
          </a>
          <a
            href="#dream-xi"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>{lang === 'bn' ? 'ড্রিম একাদশ' : 'Dream XI'}</span>
          </a>
          {recentPlayers.length > 0 && (
            <a
              href="#recent-tigers"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
            >
              <History className="w-3.5 h-3.5 text-gray-500" aria-hidden="true" />
              <span>{lang === 'bn' ? 'সাম্প্রতিক' : 'Recent'}</span>
            </a>
          )}
          <a
            href="#offline-reading"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <span>{lang === 'bn' ? 'অফলাইন' : 'Offline'}</span>
          </a>
        </nav>

        {/* Zero-Firestore Personal Progress & Streaks Dashboard */}
        <section
          aria-label={lang === 'bn' ? 'আপনার অগ্রগতি ও ধারা' : "Today's Progress & Streaks"}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-flag-600 dark:text-emerald-400">
                {lang === 'bn' ? 'ডিভাইসে সংরক্ষিত অগ্রগতি' : 'Saved On This Device'}
              </p>
              <h2 className="text-base sm:text-lg font-black text-gray-900 dark:text-slate-100">
                {lang === 'bn' ? 'আজকের অগ্রগতি ও আপনার ধারা' : "Today's Progress & Local Streaks"}
              </h2>
            </div>
            <span className="text-xs font-bold text-gray-500 dark:text-slate-400 tabular-nums">
              {lang === 'bn'
                ? `${formatNumber(dailySnapshot.completedCount, 'bn')}/${formatNumber(dailySnapshot.totalMissions, 'bn')} দৈনিক মিশন`
                : `${dailySnapshot.completedCount}/${dailySnapshot.totalMissions} daily missions`}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            <Link
              to="/daily"
              className="group rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-200/80 dark:border-slate-700/80 hover:border-flag-500 dark:hover:border-emerald-500 p-3 transition-colors"
            >
              <div className="flex items-center justify-between gap-1.5 mb-1">
                <Flame className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-flag-600 dark:text-emerald-400">
                  {dailySnapshot.completedMissions.includes('daily')
                    ? lang === 'bn'
                      ? 'সম্পন্ন'
                      : 'Done'
                    : lang === 'bn'
                      ? 'প্রস্তুত'
                      : 'Ready'}
                </span>
              </div>
              <div className="text-xl font-black text-gray-900 dark:text-white tabular-nums">
                {formatNumber(dailySnapshot.currentStreak, lang)}
                <span className="text-xs font-bold text-gray-500 dark:text-slate-400 ml-1">
                  {lang === 'bn' ? 'দিন' : 'd'}
                </span>
              </div>
              <div className="text-[11px] font-semibold text-gray-600 dark:text-slate-300 mt-0.5 truncate">
                {lang === 'bn' ? 'দৈনিক টাইগার ধারা' : 'Daily Tiger Streak'}
              </div>
            </Link>

            <Link
              to="/quiz"
              className="group rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-200/80 dark:border-slate-700/80 hover:border-flag-500 dark:hover:border-emerald-500 p-3 transition-colors"
            >
              <div className="flex items-center justify-between gap-1.5 mb-1">
                <Brain className="w-4 h-4 text-flag-500 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                {quizMissedCount > 0 && (
                  <span className="text-[10px] font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
                    {lang === 'bn'
                      ? `${formatNumber(quizMissedCount, 'bn')} ভুল`
                      : `${quizMissedCount} to retry`}
                  </span>
                )}
              </div>
              <div className="text-xl font-black text-gray-900 dark:text-white tabular-nums">
                {formatNumber(quizBestPct, lang)}%
              </div>
              <div className="text-[11px] font-semibold text-gray-600 dark:text-slate-300 mt-0.5 truncate">
                {lang === 'bn'
                  ? `কুইজ সেরা · ${formatNumber(quizProgress.passStreak, 'bn')} ধারা`
                  : `Quiz Best · ${quizProgress.passStreak} pass run`}
              </div>
            </Link>

            <Link
              to="/debates"
              className="group rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-200/80 dark:border-slate-700/80 hover:border-flag-500 dark:hover:border-emerald-500 p-3 transition-colors"
            >
              <div className="flex items-center justify-between gap-1.5 mb-1">
                <Scale className="w-4 h-4 text-sky-500 shrink-0" aria-hidden="true" />
                {debateBookmarkCount > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
                    <Bookmark className="w-2.5 h-2.5" aria-hidden="true" />
                    {formatNumber(debateBookmarkCount, lang)}
                  </span>
                )}
              </div>
              <div className="text-xl font-black text-gray-900 dark:text-white tabular-nums">
                {formatNumber(debatesVotedCount, lang)}/{formatNumber(debates.length, lang)}
              </div>
              <div className="text-[11px] font-semibold text-gray-600 dark:text-slate-300 mt-0.5 truncate">
                {lang === 'bn' ? 'বিতর্ক রায় দেওয়া' : 'Debates Settled'}
              </div>
            </Link>

            <Link
              to="/games"
              className="group rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-200/80 dark:border-slate-700/80 hover:border-flag-500 dark:hover:border-emerald-500 p-3 transition-colors"
            >
              <div className="flex items-center justify-between gap-1.5 mb-1">
                <Trophy className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
                <span className="text-[10px] font-extrabold text-gray-500 dark:text-slate-400 tabular-nums">
                  {lang === 'bn'
                    ? `${formatNumber(passportSummary.unlockedCount, 'bn')}/${formatNumber(passportSummary.badges.length, 'bn')} ব্যাজ`
                    : `${passportSummary.unlockedCount}/${passportSummary.badges.length} badges`}
                </span>
              </div>
              <div className="text-xl font-black text-gray-900 dark:text-white tabular-nums">
                {formatNumber(arcadeTotalPlays, lang)}
              </div>
              <div className="text-[11px] font-semibold text-gray-600 dark:text-slate-300 mt-0.5 truncate">
                {lang === 'bn' ? 'আর্কেড রাউন্ড সম্পন্ন' : 'Arcade Rounds Played'}
              </div>
            </Link>
          </div>
        </section>

        {/* Bilingual Daily Cricket Challenge Widget (localStorage streak & share badge) */}
        <DailyCricketChallengeWidget />

        {hasSharedXi && <DreamXIBuilder />}
        <FanAccountCard />

        {/* Tigers Fan Passport & Unlockable Badges Hub Banner */}
        <section id="fan-passport" className="scroll-mt-24 rounded-2xl bg-[#03261d] text-white border border-amber-400/35 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center shrink-0">
              <BadgeCheck className="w-6 h-6 text-amber-300" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-black uppercase tracking-[0.16em] text-amber-300 tabular-nums">
                {lang === 'bn'
                  ? `স্তর ${formatNumber(passportSummary.rank.level, 'bn')} · ${passportSummary.rank.titleBn} · ${formatNumber(passportSummary.unlockedCount, 'bn')}/${formatNumber(passportSummary.badges.length, 'bn')} ব্যাজ`
                  : `Tier ${passportSummary.rank.level} · ${passportSummary.rank.titleEn} · ${passportSummary.unlockedCount}/${passportSummary.badges.length} Badges`}
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white leading-snug mt-0.5">
                {lang === 'bn'
                  ? `${passport.fanName} — টাইগার্স ফ্যান পাসপোর্ট`
                  : `${passport.fanName} — Tigers Fan Passport`}
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/85 mt-1">
                {lang === 'bn'
                  ? 'নিজ জেলা ও প্রিয় কিংবদন্তি সেট করুন, ১২টি টাইগার ব্যাজ আনলক করুন এবং হোয়াটসঅ্যাপের জন্য PNG পাসপোর্ট কার্ড ডাউনলোড করুন।'
                  : 'Customize your Home District & Favorite Legend, unlock 12 cross-portal Tiger Badges, and download bilingual PNG Passport Cards.'}
              </p>
            </div>
          </div>

          <Link
            to="/passport"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 self-start sm:self-center shadow-xs"
          >
            <span>{lang === 'bn' ? 'পাসপোর্ট খুলুন' : 'Open Fan Passport'}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Link>
        </section>

        {/* All-Time Debate Arena Entry Banner */}
        <section id="fan-debates" className="scroll-mt-24 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-flag-50 dark:bg-emerald-950/60 border border-flag-200/70 dark:border-emerald-900/70 flex items-center justify-center shrink-0">
              <Scale className="w-6 h-6 text-flag-600 dark:text-emerald-400" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-black uppercase tracking-[0.16em] text-flag-600 dark:text-emerald-400">
                {lang === 'bn' ? 'লাইভ ফ্যান ভোটিং ও যুগের লড়াই' : 'Live Community Showdowns'}
              </div>
              <h2 className="text-lg sm:text-xl font-black text-gray-900 dark:text-slate-100 leading-snug mt-0.5">
                {lang === 'bn'
                  ? 'সর্বকালের বিতর্ক মঞ্চ — আপনার রায় দিন'
                  : 'All-Time Debate Arena & Era Battle Hub'}
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-400 mt-1">
                {lang === 'bn'
                  ? '২০০৭ বনাম ২০১৫ বিশ্বকাপ, তামিম বনাম মুশফিক, মাশরাফি বনাম সাকিব ও নারী টাইগ্রেস বিতর্কে ভোট দিন এবং PNG রায় কার্ড শেয়ার করুন।'
                  : 'Settle 10 classic Bangladesh cricket debates—Era Battles, Player Duels, Greatest Wins & Tigresses milestones—and export bilingual PNG Verdict Cards.'}
              </p>
            </div>
          </div>

          <Link
            to="/debates"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-flag-600 hover:bg-flag-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 self-start sm:self-center shadow-xs"
          >
            <span>{lang === 'bn' ? 'বিতর্ক মঞ্চে প্রবেশ করুন' : 'Enter Debate Arena'}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Link>
        </section>

        <AnimatePresence mode="wait">
          {!hasFavorites ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-6"
            >
              <div className="flex items-center gap-4 text-center sm:text-left">
                <div className="w-14 h-14 bg-gray-50 dark:bg-slate-800 rounded-xl flex items-center justify-center shrink-0 mx-auto sm:mx-0">
                  <Heart className="w-7 h-7 text-gray-300 dark:text-slate-600" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight">
                    {t.fanZonePage.noFavorites}
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-slate-400 font-medium mt-0.5">
                    {t.fanZonePage.noFavoritesDesc}
                  </p>
                </div>
              </div>

              <Link
                to="/players"
                className="inline-flex items-center space-x-2 px-6 py-3 bg-flag-500 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-flag-600 transition-all shadow-sm whitespace-nowrap shrink-0"
              >
                <span>{t.common.browsePlayers}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </motion.div>
          ) : (
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-12"
            >
              {/* Stats Bar */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-gray-100 dark:border-slate-800 overflow-hidden">
                <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-gray-100 dark:divide-slate-800">
                  <div className="p-8 text-center">
                    <div className="flex items-center justify-center space-x-2 text-flag-500 dark:text-emerald-400 mb-2">
                      <TrendingUp className="w-4 h-4" />
                      <span className="text-[10px] font-black uppercase tracking-widest">{t.fanZonePage.totalRuns}</span>
                    </div>
                    <div className="text-4xl font-black text-gray-900 dark:text-slate-100 tabular-nums">
                      {formatNumber(stats.totalRuns, lang)}
                    </div>
                  </div>
                  
                  <div className="p-8 text-center">
                    <div className="flex items-center justify-center space-x-2 text-flag-red-500 dark:text-rose-400 mb-2">
                      <Zap className="w-4 h-4" />
                      <span className="text-[10px] font-black uppercase tracking-widest">{t.fanZonePage.totalWickets}</span>
                    </div>
                    <div className="text-4xl font-black text-gray-900 dark:text-slate-100 tabular-nums">
                      {formatNumber(stats.totalWickets, lang)}
                    </div>
                  </div>

                  <div className="p-8 text-center">
                    <div className="flex items-center justify-center space-x-2 text-amber-500 dark:text-amber-400 mb-2">
                      <Users className="w-4 h-4" />
                      <span className="text-[10px] font-black uppercase tracking-widest">{t.fanZonePage.formatsLabel}</span>
                    </div>
                    <div className="text-4xl font-black text-gray-900 dark:text-slate-100 tabular-nums">
                      {formatNumber(stats.formatsCount, lang)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Grid Section */}
              <section id="saved-tigers" className="scroll-mt-24">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-5 gap-4">
                  <div>
                    <h2 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">{t.fanZonePage.yourTigers}</h2>
                    <p className="text-2xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight">
                      {t.fanZonePage.collection}{' '}
                      <span className="text-flag-500 dark:text-emerald-400 tabular-nums">
                        ({formatNumber(filteredFavoritePlayers.length, lang)}
                        {hasActiveFavFilters ? ` / ${formatNumber(favoritePlayers.length, lang)}` : ''})
                      </span>
                    </p>
                  </div>
                  {!hasSharedXi && (
                    <a
                      href="#dream-xi"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-flag-50 dark:bg-emerald-950/60 text-flag-600 dark:text-emerald-400 hover:bg-flag-100 dark:hover:bg-emerald-900/60 text-xs font-bold transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
                    >
                      <span>{t.dreamXI.jumpToBuilder}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>

                {/* Interactive Saved Tigers Search, Format Filter & Sort Bar */}
                {favoritePlayers.length > 1 && (
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-3.5 sm:p-4 mb-6 space-y-3">
                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                        <input
                          type="text"
                          value={favSearch}
                          onChange={(e) => setFavSearch(e.target.value)}
                          placeholder={
                            lang === 'bn'
                              ? 'নাম, জেলা বা ভূমিকা দিয়ে খুঁজুন...'
                              : 'Search favorites by name, district, or role...'
                          }
                          className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-sm text-gray-900 dark:text-slate-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-flag-500"
                        />
                        {favSearch && (
                          <button
                            type="button"
                            onClick={() => setFavSearch('')}
                            aria-label={lang === 'bn' ? 'সার্চ মুছুন' : 'Clear search'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <select
                        value={favSort}
                        onChange={(e) => updateFavParams({ favSort: e.target.value as FavSortOption })}
                        aria-label={lang === 'bn' ? 'সাজানোর ক্রম' : 'Sort favorites'}
                        className="px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-gray-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-flag-500 cursor-pointer"
                      >
                        <option value="saved">{lang === 'bn' ? 'সংরক্ষণের ক্রম' : 'Saved Order'}</option>
                        <option value="runs">{lang === 'bn' ? 'সর্বাধিক রান' : 'Most Runs'}</option>
                        <option value="wickets">{lang === 'bn' ? 'সর্বাধিক উইকেট' : 'Most Wickets'}</option>
                        <option value="matches">{lang === 'bn' ? 'সর্বাধিক ম্যাচ' : 'Most Matches'}</option>
                        <option value="name">{lang === 'bn' ? 'নাম (ক–হ / A–Z)' : 'Name (A–Z)'}</option>
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={lang === 'bn' ? 'ফরম্যাট ফিল্টার' : 'Filter by format'}>
                        {(['all', 'Test', 'ODI', 'T20I'] as FavFormatFilter[]).map((fmt) => {
                          const active = favFormat === fmt;
                          const label =
                            fmt === 'all'
                              ? lang === 'bn'
                                ? 'সব ফরম্যাট'
                                : 'All Formats'
                              : lang === 'bn'
                                ? fmt === 'Test'
                                  ? 'টেস্ট'
                                  : fmt === 'ODI'
                                    ? 'ওয়ানডে'
                                    : 'টি-টোয়েন্টি'
                                : fmt;
                          return (
                            <button
                              key={fmt}
                              type="button"
                              onClick={() => updateFavParams({ favFormat: fmt })}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                active
                                  ? 'bg-flag-500 text-white'
                                  : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={lang === 'bn' ? 'ভূমিকা ফিল্টার' : 'Filter by role'}>
                        {(
                          [
                            { id: 'all' as const, en: 'All Roles', bn: 'সব ভূমিকা' },
                            { id: 'batter' as const, en: 'Batters', bn: 'ব্যাটার' },
                            { id: 'bowler' as const, en: 'Bowlers', bn: 'বোলার' },
                            { id: 'all-rounder' as const, en: 'All-rounders', bn: 'অলরাউন্ডার' },
                            { id: 'wk' as const, en: 'WK', bn: 'উইকেটকিপার' },
                          ] as const
                        ).map((roleItem) => {
                          const active = favRole === roleItem.id;
                          return (
                            <button
                              key={roleItem.id}
                              type="button"
                              onClick={() => updateFavParams({ favRole: roleItem.id })}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                active
                                  ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900'
                                  : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              {lang === 'bn' ? roleItem.bn : roleItem.en}
                            </button>
                          );
                        })}
                      </div>

                      {hasActiveFavFilters && (
                        <button
                          type="button"
                          onClick={() => {
                            setFavSearch('');
                            updateFavParams({ favFormat: 'all', favRole: 'all', favSort: 'saved' });
                          }}
                          className="text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer"
                        >
                          {lang === 'bn' ? 'ফিল্টার রিসেট' : 'Reset Filters'}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {filteredFavoritePlayers.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-gray-300 dark:border-slate-700 p-8 text-center">
                    <p className="text-sm font-bold text-gray-700 dark:text-slate-300">
                      {lang === 'bn'
                        ? 'এই ফিল্টারের সাথে কোনো সংরক্ষিত ক্রিকেটার মেলেনি।'
                        : 'No saved Tigers match your current filter.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setFavSearch('');
                        updateFavParams({ favFormat: 'all', favSort: 'saved' });
                      }}
                      className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      {lang === 'bn' ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}
                    </button>
                  </div>
                ) : (
                  <motion.div 
                    layout
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
                  >
                    <AnimatePresence mode="popLayout">
                      {filteredFavoritePlayers.map((player) => (
                        <motion.div
                          key={player.id}
                          layout
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                          transition={{ duration: 0.2 }}
                        >
                          <PlayerCard player={player} />
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </motion.div>
                )}

                <div className="mt-10 text-center">
                  <p className="text-xs font-medium text-gray-500 dark:text-slate-400 italic">
                    {t.fanZonePage.removeHint}
                  </p>
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tigers Mini-Games Arcade Launch Strip */}
        <section id="fan-arcade" className="scroll-mt-24 bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 shadow-sm p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-flag-50 dark:bg-emerald-950/70 text-flag-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Gamepad2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-flag-600 dark:text-emerald-400">
                {t.gamesPage.fanZonePromoBadge}
              </p>
              <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-slate-100 tracking-tight mt-0.5">
                {t.gamesPage.fanZonePromoTitle}
              </h2>
              <p className="text-sm text-gray-600 dark:text-slate-300 mt-1 max-w-2xl leading-relaxed">
                {t.gamesPage.fanZonePromoDesc}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/games?game=guess"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.gamesPage.playGuessBtn}</span>
            </Link>
            <Link
              to="/games?game=duel"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-900 dark:bg-slate-800 hover:bg-black dark:hover:bg-slate-700 text-white text-xs font-bold transition-colors border border-transparent dark:border-slate-700 whitespace-nowrap shrink-0"
            >
              <Scale className="w-3.5 h-3.5 text-flag-gold-400" aria-hidden="true" />
              <span>{t.gamesPage.playDuelBtn}</span>
            </Link>
          </div>
        </section>

        {!hasSharedXi && <DreamXIBuilder />}

        {/* Recently Viewed Players */}
        {recentPlayers.length > 0 && (
          <section id="recent-tigers" className="mt-14 scroll-mt-24">
            <div className="flex items-end justify-between mb-6">
              <div>
                <h2 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-flag-500 dark:text-emerald-400" />
                  {t.fanZonePage.recentHistory}
                </h2>
                <p className="text-2xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight">
                  {t.fanZonePage.recentlyViewed} <span className="text-flag-500 dark:text-emerald-400 tabular-nums">({formatNumber(recentPlayers.length, lang)})</span>
                </p>
              </div>
              <button
                type="button"
                onClick={clearRecent}
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 hover:text-flag-red-500 dark:hover:text-rose-400 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t.fanZonePage.clearHistory}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {recentPlayers.map((player) => (
                <PlayerCard key={`recent-${player.id}`} player={player} />
              ))}
            </div>
          </section>
        )}

        {/* PWA & Offline Reading Mode Hub */}
        <section id="offline-reading" className="mt-14 scroll-mt-24">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
            <div className="bg-gradient-to-r from-flag-600 to-flag-500 dark:from-[#03251B] dark:to-[#043628] p-6 sm:p-8 text-white">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div>
                  <div className="inline-flex items-center gap-2 bg-white/15 border border-white/20 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-widest mb-3">
                    <BookOpen className="w-3.5 h-3.5 text-flag-gold-400" aria-hidden="true" />
                    <span>{t.pwa.hubBadge}</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight">{t.pwa.hubTitle}</h2>
                  <p className="text-white/80 text-sm mt-1.5 max-w-2xl leading-relaxed">{t.pwa.hubDesc}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${
                      isOnline
                        ? 'bg-emerald-400/20 text-emerald-100 border-emerald-300/30'
                        : 'bg-amber-400/20 text-amber-100 border-amber-300/30'
                    }`}
                  >
                    {isOnline ? (
                      <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {isOnline ? t.pwa.statusOnline : t.pwa.statusOffline}
                  </span>
                  {offlineReady && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-white/15 text-white border border-white/20">
                      <CheckCircle2 className="w-3.5 h-3.5 text-flag-gold-400" aria-hidden="true" />
                      {t.pwa.offlineReadyBadge}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-8">
              {/* Display Theme Preference Strip */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gray-50 dark:bg-slate-800/70 rounded-2xl p-4 sm:px-5 border border-gray-100 dark:border-slate-700/80">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-flag-50 dark:bg-emerald-950/70 text-flag-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Moon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-bold text-gray-900 dark:text-slate-100">
                    {t.theme.selectorLabel}
                  </p>
                </div>
                <ThemeToggle variant="segmented" />
              </div>

              {/* Metrics + Install Card */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-gray-50 dark:bg-slate-800/70 rounded-2xl p-4 border border-gray-100 dark:border-slate-700/80">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      {t.pwa.cachedProfilesLabel}
                    </p>
                    <p className="text-2xl font-black text-gray-900 dark:text-slate-100 mt-1 tabular-nums">
                      {formatNumber(allPlayers.length, lang)}
                    </p>
                  </div>
                  <div className="bg-gray-50 dark:bg-slate-800/70 rounded-2xl p-4 border border-gray-100 dark:border-slate-700/80">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      {t.pwa.savedOfflineLabel}
                    </p>
                    <p className="text-2xl font-black text-flag-600 dark:text-emerald-400 mt-1 tabular-nums">
                      {formatNumber(offlinePlayers.length, lang)}
                    </p>
                  </div>
                  <div className="bg-gray-50 dark:bg-slate-800/70 rounded-2xl p-4 border border-gray-100 dark:border-slate-700/80">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      {t.pwa.lastSyncedLabel}
                    </p>
                    <p className="text-sm font-bold text-gray-900 dark:text-slate-100 mt-2">{formattedLastSynced}</p>
                  </div>

                  <div className="sm:col-span-3 flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleSyncCatalog()}
                      disabled={!isOnline || syncingCatalog}
                      className="inline-flex items-center gap-2 rounded-xl bg-flag-500 hover:bg-flag-600 disabled:opacity-50 px-4 py-2.5 text-xs font-bold text-white transition-colors cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${syncingCatalog ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{syncingCatalog ? t.pwa.syncingCacheBtn : t.pwa.refreshCacheBtn}</span>
                    </button>

                    {favoritePlayers.length > 0 && (
                      <button
                        type="button"
                        onClick={() => void handlePinFavoritesOffline()}
                        disabled={!isOnline || cachingPortraits}
                        className="inline-flex items-center gap-2 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 disabled:opacity-50 px-4 py-2.5 text-xs font-bold text-gray-800 dark:text-slate-200 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400" aria-hidden="true" />
                        <span>{t.pwa.syncFavoritesOffline}</span>
                      </button>
                    )}

                    {(offlinePlayers.length > 0 || favoritePlayers.length > 0) && (
                      <button
                        type="button"
                        onClick={() => void handleCachePortraits()}
                        disabled={!isOnline || cachingPortraits}
                        className="inline-flex items-center gap-2 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 disabled:opacity-50 px-4 py-2.5 text-xs font-bold text-gray-800 dark:text-slate-200 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400" aria-hidden="true" />
                        <span>{cachingPortraits ? t.pwa.cachingPortraitsBtn : t.pwa.cachePortraitsBtn}</span>
                      </button>
                    )}

                    {portraitStatus && (
                      <span className="text-xs font-semibold text-flag-600 dark:text-emerald-400" role="status">
                        {portraitStatus}
                      </span>
                    )}
                  </div>
                </div>

                {/* App Install Box */}
                <div className="bg-flag-50/70 dark:bg-emerald-950/40 rounded-2xl p-5 border border-flag-100 dark:border-emerald-900/60 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-flag-700 dark:text-emerald-300 font-black text-sm mb-1.5">
                      <Smartphone className="w-4 h-4 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
                      <h3>{t.pwa.installCardTitle}</h3>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed">{t.pwa.installCardDesc}</p>
                  </div>
                  <div>
                    <PWAInstallButton variant="card" />
                  </div>
                </div>
              </div>

              {/* Pinned Offline Biographies */}
              <div className="pt-2 border-t border-gray-100 dark:border-slate-800">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-lg font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight">
                    {t.pwa.savedShelfTitle}{' '}
                    <span className="text-flag-500 dark:text-emerald-400 tabular-nums">
                      ({formatNumber(offlinePlayers.length, lang)})
                    </span>
                  </h3>
                </div>

                {offlinePlayers.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-slate-400 bg-gray-50 dark:bg-slate-800/60 rounded-2xl p-6 border border-dashed border-gray-200 dark:border-slate-700">
                    {t.pwa.savedShelfEmpty}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                    {offlinePlayers.map((player) => (
                      <PlayerCard key={`offline-${player.id}`} player={player} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
