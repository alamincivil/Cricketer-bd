import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookMarked,
  Brain,
  Calendar,
  Check,
  Clock,
  Flame,
  Gamepad2,
  Globe,
  Trophy,
  Target,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import GuessTheTigerGame from '../components/GuessTheTigerGame';
import DailyChallengeRecapCard from '../components/DailyChallengeRecapCard';
import DailyStreakLoopCard from '../components/DailyStreakLoopCard';
import FriendChallengeBanner from '../components/FriendChallengeBanner';
import StatCardModal from '../components/StatCardModal';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatDecimal, formatNumber } from '../i18n/translations';
import {
  GuessEvaluation,
  GuessTigerStore,
  MAX_GUESS_ATTEMPTS,
  evaluateTigerGuess,
  getDailyPuzzleNumber,
  getGameSoundEnabled,
  getLocalDateKey,
  getNextDailyCountdown,
  getRecentDateKeys,
  loadGuessTigerStore,
  playGameSound,
  setGameSoundEnabled,
} from '../utils/cricketMiniGames';
import { DailyStreakCardPayload, DailyTileStatus } from '../utils/statCardCanvas';
import {
  DailyCommunityStats,
  fetchDailyCommunityStats,
} from '../services/dailyChallengeStats';
import {
  FriendChallengePayload,
  decodeChallengePayload,
} from '../utils/challengeLinks';
import {
  getAverageGuessesFromDistribution,
  getNextStreakMilestone,
} from '../services/fanActivityProgress';
import { celebrateStreak } from '../utils/streakCelebration';
import { useFanSync } from '../contexts/FanSyncContext';

export default function DailyPage() {
  const { players } = useData();
  const { lang } = useLanguage();
  const { passport } = useFanSync();
  const [searchParams, setSearchParams] = useSearchParams();
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => getGameSoundEnabled());
  const [store, setStore] = useState<GuessTigerStore>(() => loadGuessTigerStore());
  const [communityStats, setCommunityStats] = useState<DailyCommunityStats | null>(null);
  const [loadingCommunity, setLoadingCommunity] = useState(true);
  const [countdown, setCountdown] = useState(() => getNextDailyCountdown());
  const [recapModalOpen, setRecapModalOpen] = useState(false);
  const [calendarDays, setCalendarDays] = useState<7 | 14 | 30>(14);
  const [calendarFilter, setCalendarFilter] = useState<'all' | 'won' | 'lost'>('all');
  const [selectedDayKey, setSelectedDayKey] = useState<string>(() => getLocalDateKey());
  const prevDailyStatusRef = useRef<'playing' | 'won' | 'lost'>(
    store.daily?.dateKey === getLocalDateKey() ? store.daily.status : 'playing'
  );

  const handleDailyStoreUpdate = (nextStore: GuessTigerStore) => {
    const nextStatus =
      nextStore.daily?.dateKey === todayKey ? nextStore.daily.status : 'playing';
    if (
      prevDailyStatusRef.current === 'playing' &&
      nextStatus === 'won' &&
      nextStore.dailyStreak >= 3
    ) {
      celebrateStreak(nextStore.dailyStreak, soundEnabled);
    }
    prevDailyStatusRef.current = nextStatus;
    setStore(nextStore);
  };

  const incomingChallenge = useMemo(() => {
    const decoded = decodeChallengePayload(searchParams.get('ch'));
    return decoded && decoded.game === 'daily' ? decoded : null;
  }, [searchParams]);

  const handleDismissChallenge = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('ch');
    setSearchParams(next, { replace: true });
  };

  const todayKey = useMemo(() => getLocalDateKey(), []);
  const puzzleNumber = useMemo(() => getDailyPuzzleNumber(todayKey), [todayKey]);
  const recentDates = useMemo(() => getRecentDateKeys(calendarDays), [calendarDays]);
  const nextMilestone = useMemo(
    () => getNextStreakMilestone(store.dailyStreak),
    [store.dailyStreak]
  );
  const averageGuesses = useMemo(
    () => getAverageGuessesFromDistribution(store.guessDistribution),
    [store.guessDistribution]
  );

  // Tick countdown every second until next daily puzzle
  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getNextDailyCountdown());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Fetch today's live community stats from Firestore
  useEffect(() => {
    let active = true;
    setLoadingCommunity(true);
    fetchDailyCommunityStats(todayKey)
      .then((stats) => {
        if (active) setCommunityStats(stats);
      })
      .finally(() => {
        if (active) setLoadingCommunity(false);
      });
    return () => {
      active = false;
    };
  }, [todayKey]);

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      setGameSoundEnabled(next);
      if (next) playGameSound('click', true);
      return next;
    });
  };

  const personalSolveRate = useMemo(() => {
    if (store.dailyPlayed <= 0) return 0;
    const historyWins = Object.values(store.dailyHistory).filter((h) => h.status === 'won').length;
    const wins = Math.max(historyWins, Math.min(store.totalSolved, store.dailyPlayed));
    return Math.min(100, Math.round((wins / store.dailyPlayed) * 100));
  }, [store.dailyPlayed, store.dailyHistory, store.totalSolved]);

  const todayStatus =
    store.daily?.dateKey === todayKey ? store.daily.status : 'playing';
  const todayAttempts =
    store.daily?.dateKey === todayKey ? store.daily.guessIds.length : 0;

  const todayEvaluations = useMemo<GuessEvaluation[]>(() => {
    if (!store.daily || store.daily.dateKey !== todayKey || store.daily.guessIds.length === 0) {
      return [];
    }
    const target = players.find((p) => p.id === store.daily?.targetId);
    if (!target) return [];
    return store.daily.guessIds
      .map((gid) => players.find((p) => p.id === gid))
      .filter((p): p is (typeof players)[number] => Boolean(p))
      .map((guessPlayer) => evaluateTigerGuess(guessPlayer, target));
  }, [store.daily, todayKey, players]);

  const dailyCardPayload = useMemo<DailyStreakCardPayload | null>(() => {
    if (todayStatus === 'playing' || todayEvaluations.length === 0) return null;
    const gridRows: DailyTileStatus[][] = todayEvaluations.map((ev) => [
      ev.role.status,
      ev.district.status,
      ev.era.status,
      ev.formats.status,
      ev.matches.status,
      ev.runs.status,
    ]);
    return {
      dateKey: todayKey,
      puzzleNumber,
      won: todayStatus === 'won',
      attempts: todayAttempts,
      maxAttempts: MAX_GUESS_ATTEMPTS,
      gridRows,
      currentStreak: store.dailyStreak,
      bestStreak: store.bestDailyStreak,
      totalSolved: store.totalSolved,
      communitySolveRatePct: communityStats?.solveRatePct ?? null,
      communityTotalPlays: communityStats?.totalPlays ?? null,
    };
  }, [
    todayStatus,
    todayEvaluations,
    todayKey,
    puzzleNumber,
    todayAttempts,
    store.dailyStreak,
    store.bestDailyStreak,
    store.totalSolved,
    communityStats,
  ]);

  const personalMaxBucket = Math.max(1, ...store.guessDistribution);

  const communityBuckets = useMemo(() => {
    if (!communityStats) return [];
    return [
      { label: '1', count: communityStats.g1, isFail: false },
      { label: '2', count: communityStats.g2, isFail: false },
      { label: '3', count: communityStats.g3, isFail: false },
      { label: '4', count: communityStats.g4, isFail: false },
      { label: '5', count: communityStats.g5, isFail: false },
      { label: '6', count: communityStats.g6, isFail: false },
      { label: 'X', count: communityStats.fails, isFail: true },
    ];
  }, [communityStats]);

  const communityMaxBucket = useMemo(
    () => Math.max(1, ...communityBuckets.map((b) => b.count)),
    [communityBuckets]
  );

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-slate-950 pb-20 transition-colors">
      <SEOHead
        title={
          lang === 'bn'
            ? `দৈনিক টাইগার চ্যালেঞ্জ #${formatNumber(puzzleNumber, 'bn')} | Cricketer.bd`
            : `Daily Mystery Tiger Challenge #${puzzleNumber} | Cricketer.bd`
        }
        description={
          lang === 'bn'
            ? 'প্রতিদিন নতুন বাংলাদেশি ক্রিকেটারকে ৬ চেষ্টায় চিনুন, দৈনিক ধারা গড়ুন এবং স্পয়লার-মুক্ত গ্রিড ও PNG স্ট্রিক কার্ড হোয়াটসঅ্যাপে শেয়ার করুন।'
            : 'Guess today’s mystery Bangladesh cricketer in 6 tries using Wordle-style role, district, era, format, and stats clues. Track your streak and share spoiler-free WhatsApp cards.'
        }
      />

      {/* Flagship Daily Challenge Hero */}
      <section className="bg-flag-600 dark:bg-[#03261d] text-white border-b border-emerald-900/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-flag-gold-400 mb-2.5 flex items-center gap-2">
                <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {lang === 'bn'
                    ? `দৈনিক ক্রিকেট চ্যালেঞ্জ · পাজল #${formatNumber(puzzleNumber, 'bn')} · ${todayKey}`
                    : `DAILY CRICKET CHALLENGE · PUZZLE #${puzzleNumber} · ${todayKey}`}
                </span>
              </p>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-[1.08]">
                {lang === 'bn' ? (
                  <>
                    দৈনিক <span className="text-flag-gold-400">টাইগার</span> চ্যালেঞ্জ
                  </>
                ) : (
                  <>
                    Daily <span className="text-flag-gold-400">Mystery Tiger</span>
                  </>
                )}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-emerald-50/85 leading-relaxed">
                {lang === 'bn'
                  ? 'সবার জন্য প্রতিদিন একই একজন বাংলাদেশি ক্রিকেটার। ৬ চেষ্টায় চিনুন, দৈনিক ধারা ধরে রাখুন এবং স্পয়লার-মুক্ত ইমোজি গ্রিড বা PNG কার্ড হোয়াটসঅ্যাপে শেয়ার করুন।'
                  : 'One shared Bangladesh cricketer for every fan each day. Solve in 6 guesses, build your daily streak, and share spoiler-free emoji grids or bilingual PNG Streak Cards on WhatsApp.'}
              </p>
            </div>

            {/* Countdown + Sound Control */}
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="px-4 py-2.5 rounded-xl bg-black/25 border border-white/15 flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-flag-gold-400 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-100/70 leading-none">
                    {lang === 'bn' ? 'পরবর্তী টাইগার' : 'NEXT TIGER IN'}
                  </div>
                  <div className="text-sm font-black text-white font-mono tabular-nums mt-0.5">
                    {countdown.formatted}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleSound}
                aria-pressed={soundEnabled}
                className="inline-flex items-center gap-2 px-3.5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-flag-gold-400" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4 text-white/60" aria-hidden="true" />
                )}
                <span>
                  {soundEnabled
                    ? lang === 'bn'
                      ? 'সাউন্ড চালু'
                      : 'Sound On'
                    : lang === 'bn'
                      ? 'সাউন্ড বন্ধ'
                      : 'Sound Off'}
                </span>
              </button>
            </div>
          </div>

          {/* Hairline 4-KPI Streak & Community Strip */}
          <div className="mt-8 pt-6 border-t border-white/15 grid grid-cols-2 md:grid-cols-4 gap-5">
            <div>
              <div className="text-2xl sm:text-3xl font-black text-flag-gold-400 tabular-nums">
                {formatNumber(store.dailyStreak, lang)}
              </div>
              <div className="text-xs font-semibold text-emerald-100/80 mt-0.5">
                {lang === 'bn' ? 'বর্তমান দৈনিক ধারা' : 'Current Daily Streak'}
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-white tabular-nums">
                {formatNumber(store.bestDailyStreak, lang)}
              </div>
              <div className="text-xs font-semibold text-emerald-100/80 mt-0.5">
                {lang === 'bn' ? 'সর্বোচ্চ ধারা' : 'Best Streak'}
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-white tabular-nums">
                {formatNumber(personalSolveRate, lang)}%
              </div>
              <div className="text-xs font-semibold text-emerald-100/80 mt-0.5">
                {lang === 'bn' ? 'আপনার সাফল্যের হার' : 'Your Solve Rate'}
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-300 tabular-nums">
                {loadingCommunity
                  ? '—'
                  : communityStats && communityStats.totalPlays > 0
                    ? `${formatNumber(communityStats.solveRatePct, lang)}%`
                    : formatNumber(0, lang)}
              </div>
              <div className="text-xs font-semibold text-emerald-100/80 mt-0.5">
                {communityStats && communityStats.totalPlays > 0
                  ? lang === 'bn'
                    ? `আজ ফ্যানদের সমাধান (${formatNumber(communityStats.totalPlays, 'bn')} জন)`
                    : `Fans Solved Today (${communityStats.totalPlays} played)`
                  : lang === 'bn'
                    ? 'আজকের প্রথম সমাধানকারী হন'
                    : 'Be Today’s First Solver'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 sm:mt-8 space-y-6 sm:space-y-8">
        {/* Mobile-First Quick Jump Strip */}
        <nav
          aria-label={lang === 'bn' ? 'দৈনিক চ্যালেঞ্জ দ্রুত নেভিগেশন' : 'Daily challenge quick navigation'}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs p-2 flex items-center gap-1.5 overflow-x-auto"
        >
          <a
            href="#daily-puzzle"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-flag-50 dark:bg-emerald-950/60 text-flag-700 dark:text-emerald-300 whitespace-nowrap shrink-0 transition-colors"
          >
            <Flame className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{lang === 'bn' ? 'আজকের পাজল' : "Today's Puzzle"}</span>
          </a>
          <a
            href="#daily-streak-loop"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            <span>{lang === 'bn' ? 'মিশন ও শিল্ড' : 'Streak & Shield'}</span>
          </a>
          <a
            href="#daily-personal-stats-heading"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <Calendar className="w-3.5 h-3.5 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
            <span>{lang === 'bn' ? '১৪ দিনের লগ' : '14-Day Log'}</span>
          </a>
          <a
            href="#daily-community-stats-heading"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-sky-500" aria-hidden="true" />
            <span>{lang === 'bn' ? 'ফ্যান পরিসংখ্যান' : 'Community'}</span>
          </a>
          <Link
            to="/games"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <span>{lang === 'bn' ? 'আর্কেড' : 'Arcade'}</span>
            <ArrowRight className="w-3 h-3 opacity-70" aria-hidden="true" />
          </Link>
        </nav>

        {incomingChallenge && (
          <FriendChallengeBanner
            challenge={incomingChallenge}
            playerResult={
              todayStatus !== 'playing'
                ? { score: todayAttempts, won: todayStatus === 'won' }
                : null
            }
            rematchPayload={
              todayStatus !== 'playing'
                ? ({
                    v: 1,
                    game: 'daily',
                    from:
                      passport.fanName && passport.fanName !== 'Tiger Fan'
                        ? passport.fanName
                        : lang === 'bn'
                          ? 'টাইগার ফ্যান'
                          : 'Tiger Fan',
                    score: todayAttempts,
                    won: todayStatus === 'won',
                    puzzle: puzzleNumber,
                  } as FriendChallengePayload)
                : null
            }
            onDismiss={handleDismissChallenge}
          />
        )}

        {/* Core Daily Mystery Tiger Wordle Grid */}
        <div id="daily-puzzle" className="scroll-mt-24">
          <GuessTheTigerGame
            soundEnabled={soundEnabled}
            lockedMode="daily"
            communityStats={communityStats}
            onDailyStoreChange={handleDailyStoreUpdate}
            onDailyCommunityStatsUpdate={setCommunityStats}
          />
        </div>

        {/* Daily Challenge Recap & WhatsApp Rematch Card */}
        {todayStatus !== 'playing' && todayEvaluations.length > 0 && (
          <DailyChallengeRecapCard
            puzzleNumber={puzzleNumber}
            won={todayStatus === 'won'}
            attempts={todayAttempts}
            evaluations={todayEvaluations}
            currentStreak={store.dailyStreak}
            bestStreak={store.bestDailyStreak}
            solveRatePct={personalSolveRate}
            countdownFormatted={countdown.formatted}
            senderName={
              passport.fanName && passport.fanName !== 'Tiger Fan'
                ? passport.fanName
                : lang === 'bn'
                  ? 'টাইগার ফ্যান'
                  : 'Tiger Fan'
            }
            onOpenPoster={() => setRecapModalOpen(true)}
          />
        )}

        {/* Unified 3-Mission Daily Streak Loop & Streak Shield */}
        <div id="daily-streak-loop" className="scroll-mt-24">
          <DailyStreakLoopCard />
        </div>

        {/* Streak Calendar + Live Firestore Community Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Personal 14-Day Streak Calendar & Guess Distribution */}
          <section
            aria-labelledby="daily-personal-stats-heading"
            className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-6 sm:p-7 space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-gray-100 dark:border-slate-800">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-flag-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {lang === 'bn'
                      ? `আপনার ${formatNumber(calendarDays, 'bn')} দিনের ইতিহাস`
                      : `YOUR ${calendarDays}-DAY STREAK LOG`}
                  </span>
                </p>
                <h2
                  id="daily-personal-stats-heading"
                  className="text-xl font-black text-gray-900 dark:text-white mt-1"
                >
                  {lang === 'bn' ? 'দৈনিক ধারা ও অনুমান বিশ্লেষণ' : 'Streak Calendar & Guess Breakdown'}
                </h2>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right">
                  <div className="text-lg font-black text-flag-600 dark:text-emerald-400 tabular-nums">
                    {averageGuesses !== null ? formatDecimal(averageGuesses, lang, 1) : '—'}
                  </div>
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-slate-400">
                    {lang === 'bn' ? 'গড় চেষ্টা' : 'Avg Tries'}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-black text-gray-900 dark:text-white tabular-nums">
                    {formatNumber(store.dailyPlayed, lang)}
                  </div>
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-slate-400">
                    {lang === 'bn' ? 'মোট খেলেছেন' : 'Days Played'}
                  </div>
                </div>
              </div>
            </div>

            {/* Next Streak Milestone Progress Bar (zero Firestore) */}
            <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 px-4 py-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-black text-amber-900 dark:text-amber-200">
                  <Target className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                  <span>
                    {nextMilestone.reachedMax
                      ? lang === 'bn'
                        ? 'সর্বোচ্চ ৩৬৫ দিনের মাইলফলক অর্জিত!'
                        : 'Legend 365-Day Milestone Reached!'
                      : lang === 'bn'
                        ? `পরবর্তী মাইলফলক: ${formatNumber(nextMilestone.next, 'bn')} দিনের ধারা`
                        : `Next Milestone: ${nextMilestone.next}-Day Streak`}
                  </span>
                </span>
                <span className="font-bold text-amber-800 dark:text-amber-300 tabular-nums shrink-0">
                  {nextMilestone.reachedMax
                    ? '100%'
                    : lang === 'bn'
                      ? `আরো ${formatNumber(nextMilestone.daysLeft, 'bn')} দিন`
                      : `${nextMilestone.daysLeft}d left`}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-amber-200/60 dark:bg-amber-900/50 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-500 dark:bg-amber-400 transition-all duration-500"
                  style={{ width: `${nextMilestone.progressPct}%` }}
                />
              </div>
            </div>

            {/* Interactive Rolling Window & Status Filter Pills */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={lang === 'bn' ? 'ক্যালেন্ডার ফিল্টার' : 'Filter streak log'}>
                {(
                  [
                    {
                      id: 'all' as const,
                      labelEn: `All ${calendarDays}d`,
                      labelBn: `সব ${formatNumber(calendarDays, 'bn')} দিন`,
                    },
                    {
                      id: 'won' as const,
                      labelEn: `Won (${recentDates.filter((d) => store.dailyHistory[d]?.status === 'won').length})`,
                      labelBn: `জয় (${formatNumber(recentDates.filter((d) => store.dailyHistory[d]?.status === 'won').length, 'bn')})`,
                    },
                    {
                      id: 'lost' as const,
                      labelEn: `Missed (${recentDates.filter((d) => store.dailyHistory[d]?.status === 'lost').length})`,
                      labelBn: `মিস (${formatNumber(recentDates.filter((d) => store.dailyHistory[d]?.status === 'lost').length, 'bn')})`,
                    },
                  ] as const
                ).map((pill) => {
                  const active = calendarFilter === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setCalendarFilter(pill.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                        active
                          ? 'bg-flag-500 text-white'
                          : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {lang === 'bn' ? pill.labelBn : pill.labelEn}
                    </button>
                  );
                })}
              </div>

              <div className="inline-flex items-center p-0.5 rounded-lg bg-gray-100 dark:bg-slate-800" role="group" aria-label={lang === 'bn' ? 'সময়ের পরিসর' : 'Calendar window'}>
                {([7, 14, 30] as const).map((days) => {
                  const active = calendarDays === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setCalendarDays(days)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer tabular-nums ${
                        active
                          ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-white shadow-xs'
                          : 'text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200'
                      }`}
                    >
                      {lang === 'bn' ? `${formatNumber(days, 'bn')}দি` : `${days}d`}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Rolling Streak Calendar Strip */}
            <div className={`grid gap-2 ${calendarDays === 30 ? 'grid-cols-6 sm:grid-cols-10' : 'grid-cols-7'}`}>
              {recentDates.map((dateKey) => {
                const entry = store.dailyHistory[dateKey];
                const isToday = dateKey === todayKey;
                const isSelected = dateKey === selectedDayKey;
                const dayNum = Number(dateKey.split('-')[2]);
                const dimmed =
                  (calendarFilter === 'won' && entry?.status !== 'won') ||
                  (calendarFilter === 'lost' && entry?.status !== 'lost');

                return (
                  <button
                    key={dateKey}
                    type="button"
                    onClick={() => setSelectedDayKey(dateKey)}
                    aria-pressed={isSelected}
                    title={dateKey}
                    className={`rounded-xl p-2 text-center border transition-all cursor-pointer ${
                      dimmed ? 'opacity-30' : 'opacity-100'
                    } ${
                      isSelected ? 'ring-2 ring-flag-gold-400 ring-offset-1 dark:ring-offset-slate-900' : ''
                    } ${
                      entry?.status === 'won'
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : entry?.status === 'lost'
                          ? 'bg-flag-red-500 text-white border-flag-red-600'
                          : isToday
                            ? 'bg-flag-50 dark:bg-emerald-950/60 text-flag-700 dark:text-emerald-300 border-flag-500 dark:border-emerald-500'
                            : 'bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-slate-500 border-gray-200/80 dark:border-slate-800 hover:border-gray-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="text-[10px] font-bold opacity-80 tabular-nums">
                      {formatNumber(dayNum, lang)}
                    </div>
                    <div className="mt-1 h-5 flex items-center justify-center">
                      {entry?.status === 'won' ? (
                        <span className="text-xs font-black tabular-nums">
                          {formatNumber(entry.attempts, lang)}/{formatNumber(MAX_GUESS_ATTEMPTS, lang)}
                        </span>
                      ) : entry?.status === 'lost' ? (
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : isToday ? (
                        <Flame className="w-3.5 h-3.5 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
                      ) : (
                        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-30" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Day Inspector */}
            {(() => {
              const selEntry = store.dailyHistory[selectedDayKey];
              const selPuzzleNum = getDailyPuzzleNumber(selectedDayKey);
              const selIsToday = selectedDayKey === todayKey;
              return (
                <div className="rounded-xl bg-gray-50 dark:bg-slate-950 border border-gray-200/80 dark:border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400 tabular-nums">
                      {selectedDayKey} · #{formatNumber(selPuzzleNum, lang)}
                      {selIsToday ? (lang === 'bn' ? ' · আজ' : ' · Today') : ''}
                    </div>
                    <div className="text-sm font-black text-gray-900 dark:text-slate-100 mt-0.5 tabular-nums">
                      {selEntry?.status === 'won'
                        ? lang === 'bn'
                          ? `${formatNumber(selEntry.attempts, 'bn')}/${formatNumber(MAX_GUESS_ATTEMPTS, 'bn')} চেষ্টায় সমাধান`
                          : `Solved in ${selEntry.attempts}/${MAX_GUESS_ATTEMPTS} tries`
                        : selEntry?.status === 'lost'
                          ? lang === 'bn'
                            ? 'এই দিনে সমাধান করা হয়নি'
                            : 'Missed on this day'
                          : selIsToday && todayStatus === 'playing'
                            ? lang === 'bn'
                              ? 'আজকের চ্যালেঞ্জ এখনো বাকি'
                              : "Today's puzzle is ready to play"
                            : lang === 'bn'
                              ? 'এই দিনে খেলা হয়নি'
                              : 'Not played on this day'}
                    </div>
                  </div>
                  {selIsToday && todayStatus === 'playing' && (
                    <a
                      href="#daily-puzzle"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-flag-500 hover:bg-flag-600 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>{lang === 'bn' ? 'এখন খেলুন' : 'Play Now'}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              );
            })()}

            {/* Personal Guess Distribution */}
            <div className="space-y-2.5 pt-2">
              <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                <span className="flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'চেষ্টার বণ্টন' : 'Your Guess Distribution'}</span>
                </span>
                <span>{lang === 'bn' ? 'সমাধান সংখ্যা' : 'Solves'}</span>
              </div>

              {store.guessDistribution.map((count, idx) => {
                const attemptNum = idx + 1;
                const widthPct = Math.max(count > 0 ? 10 : 4, Math.round((count / personalMaxBucket) * 100));
                const isTodayRow = todayStatus === 'won' && todayAttempts === attemptNum;

                return (
                  <div key={attemptNum} className="flex items-center gap-3 text-xs">
                    <span className="w-4 font-black text-gray-700 dark:text-slate-300 tabular-nums">
                      {formatNumber(attemptNum, lang)}
                    </span>
                    <div className="flex-1 h-6 rounded-lg bg-gray-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-lg flex items-center justify-end px-2 font-black tabular-nums transition-all ${
                          isTodayRow
                            ? 'bg-flag-500 text-white'
                            : count > 0
                              ? 'bg-emerald-600/80 dark:bg-emerald-600 text-white'
                              : 'bg-gray-200 dark:bg-slate-700 text-gray-500 dark:text-slate-400'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      >
                        {formatNumber(count, lang)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right: Live Bangladesh Community Daily Stats (Firestore) */}
          <section
            aria-labelledby="daily-community-stats-heading"
            className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-6 sm:p-7 flex flex-col justify-between gap-6"
          >
            <div className="space-y-5">
              <div className="pb-4 border-b border-gray-100 dark:border-slate-800">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-flag-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'আজকের বাংলাদেশ লাইভ পরিসংখ্যান' : 'LIVE COMMUNITY STATS TODAY'}</span>
                </p>
                <h2
                  id="daily-community-stats-heading"
                  className="text-xl font-black text-gray-900 dark:text-white mt-1"
                >
                  {lang === 'bn'
                    ? `পাজল #${formatNumber(puzzleNumber, 'bn')} ফ্যান ফলাফল`
                    : `Puzzle #${puzzleNumber} Community Board`}
                </h2>
              </div>

              {/* 3 Compact Community KPIs */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-gray-50 dark:bg-slate-950 border border-gray-200/80 dark:border-slate-800 p-3 text-center">
                  <div className="text-xl font-black text-gray-900 dark:text-white tabular-nums">
                    {loadingCommunity ? '—' : formatNumber(communityStats?.totalPlays ?? 0, lang)}
                  </div>
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 mt-0.5">
                    {lang === 'bn' ? 'মোট অংশগ্রহণ' : 'Played'}
                  </div>
                </div>
                <div className="rounded-xl bg-gray-50 dark:bg-slate-950 border border-gray-200/80 dark:border-slate-800 p-3 text-center">
                  <div className="text-xl font-black text-flag-600 dark:text-emerald-400 tabular-nums">
                    {loadingCommunity
                      ? '—'
                      : `${formatNumber(communityStats?.solveRatePct ?? 0, lang)}%`}
                  </div>
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 mt-0.5">
                    {lang === 'bn' ? 'সফলতা' : 'Solved'}
                  </div>
                </div>
                <div className="rounded-xl bg-gray-50 dark:bg-slate-950 border border-gray-200/80 dark:border-slate-800 p-3 text-center">
                  <div className="text-xl font-black text-gray-900 dark:text-white tabular-nums">
                    {loadingCommunity
                      ? '—'
                      : communityStats?.avgGuesses !== null && communityStats?.avgGuesses !== undefined
                        ? formatDecimal(communityStats.avgGuesses, lang, 1)
                        : '—'}
                  </div>
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 mt-0.5">
                    {lang === 'bn' ? 'গড় চেষ্টা' : 'Avg Tries'}
                  </div>
                </div>
              </div>

              {/* Community Guess Distribution Bars */}
              <div className="space-y-2">
                {communityBuckets.map((bucket) => {
                  const pct =
                    communityStats && communityStats.totalPlays > 0
                      ? Math.round((bucket.count / communityStats.totalPlays) * 100)
                      : 0;
                  const barW = Math.max(
                    bucket.count > 0 ? 12 : 4,
                    Math.round((bucket.count / communityMaxBucket) * 100)
                  );
                  return (
                    <div key={bucket.label} className="flex items-center gap-3 text-xs">
                      <span className="w-4 font-black text-gray-600 dark:text-slate-300 tabular-nums">
                        {bucket.isFail ? 'X' : formatNumber(Number(bucket.label), lang)}
                      </span>
                      <div className="flex-1 h-5 rounded-md bg-gray-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-md flex items-center justify-end px-2 text-[11px] font-bold tabular-nums transition-all ${
                            bucket.isFail
                              ? 'bg-flag-red-500/80 text-white'
                              : bucket.count > 0
                                ? 'bg-flag-500 dark:bg-emerald-500 text-white'
                                : 'bg-gray-200 dark:bg-slate-700 text-gray-500 dark:text-slate-400'
                          }`}
                          style={{ width: `${barW}%` }}
                        >
                          {bucket.count > 0 ? `${formatNumber(pct, lang)}%` : '0'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Today status note */}
            <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-3 text-xs text-gray-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                {todayStatus === 'won' ? (
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
                ) : (
                  <Trophy className="w-4 h-4 text-flag-gold-500 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {todayStatus === 'playing'
                    ? lang === 'bn'
                      ? 'শেষ করলে আপনার ফলাফল লাইভ বোর্ডে যুক্ত হবে।'
                      : 'Finish today’s puzzle to add your score live.'
                    : lang === 'bn'
                      ? 'আজকের ফলাফল সংরক্ষিত হয়েছে — আগামীকাল আবার আসুন!'
                      : 'Today’s result is logged — come back tomorrow!'}
                </span>
              </span>
            </div>
          </section>
        </div>

        {/* Keep Playing Navigation Strip */}
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-extrabold text-gray-900 dark:text-white">
              {lang === 'bn'
                ? 'আজকের চ্যালেঞ্জ শেষ? আরও ক্রিকেট চ্যালেঞ্জ খেলুন'
                : 'Done with Today’s Tiger? Keep Playing'}
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-400 mt-0.5">
              {lang === 'bn'
                ? 'অবিরাম টাইগার চেনো, স্ট্যাট ডুয়েল, ক্রিকেট ট্রিভিয়া বা বাংলাদেশ রেকর্ড বুক ঘুরে দেখুন।'
                : 'Try Endless Guess the Tiger, Stat Duel, Cricket Trivia, or explore the Bangladesh Record Book.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/games?game=duel"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs font-extrabold transition-colors whitespace-nowrap shrink-0"
            >
              <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'bn' ? 'মিনি-গেমস' : 'Mini-Games'}</span>
            </Link>
            <Link
              to="/quiz"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-800 dark:text-slate-200 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0"
            >
              <Brain className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'bn' ? 'ক্রিকেট কুইজ' : 'Trivia Quiz'}</span>
            </Link>
            <Link
              to="/records"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-800 dark:text-slate-200 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0"
            >
              <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'bn' ? 'রেকর্ড বুক' : 'Record Book'}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>

      {dailyCardPayload && (
        <StatCardModal
          isOpen={recapModalOpen}
          onClose={() => setRecapModalOpen(false)}
          mode="daily"
          daily={dailyCardPayload}
        />
      )}
    </div>
  );
}
