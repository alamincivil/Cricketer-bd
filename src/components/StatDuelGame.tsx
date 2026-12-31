import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  Flame,
  ImageDown,
  RotateCcw,
  Search,
  Send,
  Shuffle,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  getLocalizedPlayerName,
  translateDistrict,
  translateFormat,
  translateRole,
} from '../i18n/translations';
import { getPlayerDivision } from '../services/players';
import {
  DuelBestMap,
  DuelPair,
  StatDuelCategory,
  StatDuelFormat,
  StatDuelMetric,
  createDuelPair,
  getPlayerIntlFormats,
  loadDuelBestMap,
  makeDuelBestKey,
  playGameSound,
  saveDuelBestMap,
} from '../utils/cricketMiniGames';
import PlayerAvatar from './PlayerAvatar';
import { ArcadeScoreReport } from './TigersGridGame';
import FriendChallengeActions from './FriendChallengeActions';
import { useFanSync } from '../contexts/FanSyncContext';
import { recordDailyMissionComplete } from '../utils/dailyStreakLoop';
import { FriendChallengePayload } from '../utils/challengeLinks';

interface StatDuelGameProps {
  soundEnabled: boolean;
  incomingChallenge?: FriendChallengePayload | null;
  onChallengeComplete?: (result: {
    score: number;
    won?: boolean;
    rematchPayload?: FriendChallengePayload;
  }) => void;
  onPostScore?: (report: ArcadeScoreReport) => void;
  onShareCard?: (report: ArcadeScoreReport) => void;
}

type DuelPhase = 'PLAYING' | 'REVEAL_WIN' | 'GAME_OVER';

interface DuelHistoryEntry {
  pair: DuelPair;
  choice: 'higher' | 'lower';
  won: boolean;
}

export default function StatDuelGame({
  soundEnabled,
  incomingChallenge,
  onChallengeComplete,
  onPostScore,
  onShareCard,
}: StatDuelGameProps) {
  const { players } = useData();
  const { lang, t } = useLanguage();
  const { passport } = useFanSync();

  const fanSenderName =
    passport.fanName && passport.fanName !== 'Tiger Fan'
      ? passport.fanName
      : lang === 'bn'
        ? 'টাইগার ফ্যান'
        : 'Tiger Fan';

  const [category, setCategory] = useState<StatDuelCategory>(
    incomingChallenge?.cat ?? 'all'
  );
  const [format, setFormat] = useState<StatDuelFormat>(
    incomingChallenge?.fmt ?? 'All'
  );
  const [phase, setPhase] = useState<DuelPhase>('PLAYING');
  const [streak, setStreak] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);
  const [bestMap, setBestMap] = useState<DuelBestMap>(() => loadDuelBestMap());
  const [pair, setPair] = useState<DuelPair | null>(null);
  const [history, setHistory] = useState<DuelHistoryEntry[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [lastChoice, setLastChoice] = useState<'higher' | 'lower' | null>(null);
  const [copiedScore, setCopiedScore] = useState(false);
  const [recapQuery, setRecapQuery] = useState('');

  const autoNextTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const bestKey = makeDuelBestKey(category, format);
  const currentBest = bestMap[bestKey] ?? 0;

  const clearAutoTimer = useCallback(() => {
    if (autoNextTimerRef.current !== null) {
      window.clearTimeout(autoNextTimerRef.current);
      autoNextTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearAutoTimer();
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, [clearAutoTimer]);

  const startFreshRun = useCallback(
    (nextCat: StatDuelCategory, nextFmt: StatDuelFormat) => {
      clearAutoTimer();
      if (players.length < 2) return;
      const firstPair = createDuelPair({
        players,
        category: nextCat,
        format: nextFmt,
        streak: 0,
      });
      setPair(firstPair);
      setPhase('PLAYING');
      setStreak(0);
      setIsNewBest(false);
      setHistory([]);
      setLastChoice(null);
      setCopiedScore(false);
      setRecapQuery('');
      setRecentIds(
        firstPair ? [firstPair.benchmark.id, firstPair.challenger.id] : []
      );
    },
    [players, clearAutoTimer]
  );

  // Sync incoming challenge category/format when a challenge link opens
  useEffect(() => {
    if (!incomingChallenge) return;
    if (incomingChallenge.cat) setCategory(incomingChallenge.cat);
    if (incomingChallenge.fmt) setFormat(incomingChallenge.fmt);
  }, [incomingChallenge]);

  // Initialize first pair when players load or settings change
  useEffect(() => {
    startFreshRun(category, format);
  }, [category, format, startFreshRun]);

  const advanceToNextDuel = useCallback(
    (previousPair: DuelPair, nextStreak: number, currentRecentIds: string[]) => {
      clearAutoTimer();
      const nextPair = createDuelPair({
        players,
        category,
        format,
        streak: nextStreak,
        carryBenchmark: previousPair.challenger,
        recentIds: currentRecentIds,
      });
      if (!nextPair) {
        setPhase('GAME_OVER');
        return;
      }
      setPair(nextPair);
      setPhase('PLAYING');
      setLastChoice(null);
      setRecentIds((prev) =>
        [...prev, nextPair.benchmark.id, nextPair.challenger.id].slice(-12)
      );
    },
    [players, category, format, clearAutoTimer]
  );

  const handleGuess = useCallback(
    (choice: 'higher' | 'lower') => {
      if (phase !== 'PLAYING' || !pair) return;

      const isChallengerHigher = pair.challengerValue > pair.benchmarkValue;
      const isCorrect =
        (choice === 'higher' && isChallengerHigher) ||
        (choice === 'lower' && !isChallengerHigher);

      setLastChoice(choice);
      const entry: DuelHistoryEntry = { pair, choice, won: isCorrect };
      setHistory((prev) => [...prev, entry]);

      if (isCorrect) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        const streakIntensity = Math.min(1, (nextStreak - 1) / 8);
        playGameSound('bat_hit', soundEnabled, { intensity: streakIntensity });

        if (nextStreak >= 3) {
          recordDailyMissionComplete('duel');
        }

        if (nextStreak > currentBest) {
          setIsNewBest(true);
          setBestMap((prev) => {
            const updated = { ...prev, [bestKey]: nextStreak };
            saveDuelBestMap(updated);
            return updated;
          });
        }

        setPhase('REVEAL_WIN');
        const nextRecent = [...recentIds, pair.challenger.id].slice(-12);
        autoNextTimerRef.current = window.setTimeout(() => {
          advanceToNextDuel(pair, nextStreak, nextRecent);
        }, 1450);
      } else {
        playGameSound('wrong', soundEnabled);
        setPhase('GAME_OVER');
        if (incomingChallenge && onChallengeComplete) {
          onChallengeComplete({
            score: streak,
            rematchPayload: {
              v: 1,
              game: 'duel',
              from: fanSenderName,
              score: streak,
              cat: category,
              fmt: format,
            },
          });
        }
      }
    },
    [
      phase,
      pair,
      streak,
      soundEnabled,
      currentBest,
      bestKey,
      recentIds,
      advanceToNextDuel,
      incomingChallenge,
      onChallengeComplete,
      fanSenderName,
      category,
      format,
    ]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (phase === 'PLAYING') {
        if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'h') {
          e.preventDefault();
          handleGuess('higher');
        } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 'l') {
          e.preventDefault();
          handleGuess('lower');
        }
      } else if (phase === 'REVEAL_WIN' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        if (pair) {
          advanceToNextDuel(pair, streak, recentIds);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, pair, streak, recentIds, handleGuess, advanceToNextDuel]);

  const getMetricTitle = (metric: StatDuelMetric): string => {
    const base =
      metric === 'runs'
        ? t.statDuel.metricPromptRuns
        : metric === 'wickets'
          ? t.statDuel.metricPromptWickets
          : metric === 'matches'
            ? t.statDuel.metricPromptMatches
            : t.statDuel.metricPromptHundreds;
    if (format === 'All') return base;
    const fmtLabel = translateFormat(format, lang);
    const shortMetric =
      metric === 'runs'
        ? t.common.runs
        : metric === 'wickets'
          ? t.common.wickets
          : metric === 'matches'
            ? t.common.matches
            : t.statDuel.unitHundreds;
    return t.statDuel.metricPromptFormatPrefix
      .replace('{format}', fmtLabel)
      .replace('{metric}', shortMetric);
  };

  const getMetricUnit = (metric: StatDuelMetric): string => {
    switch (metric) {
      case 'runs':
        return t.statDuel.unitRuns;
      case 'wickets':
        return t.statDuel.unitWickets;
      case 'matches':
        return t.statDuel.unitMatches;
      case 'hundreds':
        return t.statDuel.unitHundreds;
    }
  };

  const getCategoryLabel = (cat: StatDuelCategory): string => {
    switch (cat) {
      case 'all':
        return t.statDuel.catAll;
      case 'runs':
        return t.statDuel.catRuns;
      case 'wickets':
        return t.statDuel.catWickets;
      case 'matches':
        return t.statDuel.catMatches;
      case 'hundreds':
        return t.statDuel.catHundreds;
    }
  };

  const handleCopyScore = async () => {
    const catLabel = getCategoryLabel(category);
    const fmtLabel = format === 'All' ? t.statDuel.formatAll : translateFormat(format, lang);
    const text =
      lang === 'bn'
        ? `Cricketer.bd — স্ট্যাট ডুয়েল (${catLabel} · ${fmtLabel})\nআমার স্ট্রিক: ${formatNumber(streak, 'bn')} 🔥 (সর্বোচ্চ: ${formatNumber(Math.max(currentBest, streak), 'bn')})\nhttps://cricketer.bd/games?game=duel`
        : `Cricketer.bd — Stat Duel (${catLabel} · ${fmtLabel})\nStreak: ${streak} 🔥 (Best: ${Math.max(currentBest, streak)})\nhttps://cricketer.bd/games?game=duel`;

    const markCopied = () => {
      setCopiedScore(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedScore(false);
        copyTimerRef.current = null;
      }, 2400);
    };

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        markCopied();
        return;
      }
    } catch {
      // Fallback below
    }

    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      if (document.execCommand('copy')) markCopied();
      document.body.removeChild(ta);
    } catch {
      // Ignore clipboard failure
    }
  };

  const categories: { key: StatDuelCategory; label: string; disabled?: boolean }[] = [
    { key: 'all', label: t.statDuel.catAll },
    { key: 'runs', label: t.statDuel.catRuns },
    { key: 'wickets', label: t.statDuel.catWickets },
    { key: 'matches', label: t.statDuel.catMatches },
    { key: 'hundreds', label: t.statDuel.catHundreds, disabled: format === 'T20I' },
  ];

  const formats: { key: StatDuelFormat; label: string }[] = [
    { key: 'All', label: t.statDuel.formatAll },
    { key: 'Test', label: translateFormat('Test', lang) },
    { key: 'ODI', label: translateFormat('ODI', lang) },
    { key: 'T20I', label: translateFormat('T20I', lang) },
  ];

  const decidingDuel = useMemo(
    () => (history.length > 0 ? history[history.length - 1] : null),
    [history]
  );

  if (!pair) return null;

  const benchmarkName = getLocalizedPlayerName(pair.benchmark, lang, 'short');
  const challengerName = getLocalizedPlayerName(pair.challenger, lang, 'short');
  const benchmarkFormats = getPlayerIntlFormats(pair.benchmark)
    .map((f) => translateFormat(f, lang))
    .join(' · ');
  const challengerFormats = getPlayerIntlFormats(pair.challenger)
    .map((f) => translateFormat(f, lang))
    .join(' · ');

  const isRevealed = phase === 'REVEAL_WIN' || phase === 'GAME_OVER';
  const benchmarkWins = pair.benchmarkValue > pair.challengerValue;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Top Bar: Title, Category/Format Filters & Streak HUD */}
      <div className="p-6 sm:p-8 border-b border-gray-100 dark:border-slate-800 bg-gray-50/60 dark:bg-slate-950/40 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-slate-100 tracking-tight">
              {t.statDuel.title}
            </h2>
            <p className="text-sm text-gray-600 dark:text-slate-300 mt-1 max-w-2xl leading-relaxed">
              {t.statDuel.subtitle}
            </p>
          </div>

          {/* Streak HUD */}
          <div className="flex items-center gap-5 shrink-0 tabular-nums">
            <div>
              <p className="text-[11px] font-medium text-gray-500 dark:text-slate-400">
                {t.statDuel.streakLabel}
              </p>
              <p className="text-2xl font-black text-gray-900 dark:text-slate-100 flex items-center gap-1.5">
                <Flame className="w-5 h-5 text-amber-500" aria-hidden="true" />
                <span>{formatNumber(streak, lang)}</span>
              </p>
            </div>
            <div className="h-9 w-px bg-gray-200 dark:bg-slate-700" aria-hidden="true" />
            <div>
              <p className="text-[11px] font-medium text-gray-500 dark:text-slate-400 flex items-center gap-1.5">
                <span>{t.statDuel.bestLabel}</span>
                {isNewBest && (
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                    · {t.statDuel.newBestBadge}
                  </span>
                )}
              </p>
              <p className="text-2xl font-black text-flag-600 dark:text-emerald-400 flex items-center gap-1.5">
                <Trophy className="w-5 h-5" aria-hidden="true" />
                <span>{formatNumber(currentBest, lang)}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Category & Format Segmented Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-gray-500 dark:text-slate-400 mr-1">
              {t.statDuel.categoryLabel}:
            </span>
            {categories.map((cat) => {
              const active = category === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  disabled={cat.disabled}
                  onClick={() => {
                    playGameSound('click', soundEnabled);
                    setCategory(cat.key);
                  }}
                  aria-pressed={active}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    active
                      ? 'bg-flag-500 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-flag-500/50 dark:hover:border-emerald-400/50'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-gray-500 dark:text-slate-400 mr-1">
              {t.statDuel.formatLabel}:
            </span>
            {formats.map((fmt) => {
              const active = format === fmt.key;
              return (
                <button
                  key={fmt.key}
                  type="button"
                  onClick={() => {
                    playGameSound('click', soundEnabled);
                    if (fmt.key === 'T20I' && category === 'hundreds') {
                      setCategory('all');
                    }
                    setFormat(fmt.key);
                  }}
                  aria-pressed={active}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-gray-900 dark:bg-emerald-500 text-white dark:text-slate-950'
                      : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 hover:border-gray-400 dark:hover:border-slate-500'
                  }`}
                >
                  {fmt.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                playGameSound('click', soundEnabled);
                const fmtPool: StatDuelFormat[] = ['All', 'Test', 'ODI', 'T20I'];
                const nextFmt = fmtPool[Math.floor(Math.random() * fmtPool.length)];
                const catPool: StatDuelCategory[] =
                  nextFmt === 'T20I'
                    ? ['all', 'runs', 'wickets', 'matches']
                    : ['all', 'runs', 'wickets', 'matches', 'hundreds'];
                const nextCat = catPool[Math.floor(Math.random() * catPool.length)];
                setFormat(nextFmt);
                setCategory(nextCat);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-flag-500/50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Shuffle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{lang === 'bn' ? 'র‍্যান্ডম' : 'Random'}</span>
            </button>

            {(category !== 'all' || format !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  playGameSound('click', soundEnabled);
                  setCategory('all');
                  setFormat('All');
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white cursor-pointer whitespace-nowrap shrink-0"
              >
                {lang === 'bn' ? 'রিসেট' : 'Reset'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Active Arena or Game Over */}
      <div className="p-6 sm:p-8">
        <AnimatePresence mode="wait">
          {phase === 'GAME_OVER' ? (
            <motion.div
              key="game-over"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Summary Header */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-6 border-b border-gray-100 dark:border-slate-800">
                <div>
                  <p className="text-xs font-black text-flag-red-600 dark:text-rose-400 mb-1">
                    {t.statDuel.gameOverTitle}
                    {isNewBest ? ` · ${t.statDuel.newBestBadge}` : ''}
                  </p>
                  <h3 className="text-3xl sm:text-4xl font-black text-gray-900 dark:text-slate-100 tabular-nums">
                    {formatNumber(streak, lang)} {t.statDuel.streakLabel}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-slate-300 mt-1">
                    {t.statDuel.gameOverDesc
                      .replace('{streak}', formatNumber(streak, lang))
                      .replace('{category}', getCategoryLabel(category))}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {streak > 0 && onPostScore && (
                    <button
                      type="button"
                      onClick={() =>
                        onPostScore({
                          game: 'duel',
                          score: Math.min(200, streak),
                          detailLabel: `${category.toUpperCase()} · ${format}`,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-flag-gold-400 hover:bg-amber-300 text-gray-950 text-xs font-black transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {lang === 'bn' ? 'লিডারবোর্ডে পোস্ট' : 'Post Score'}
                      </span>
                    </button>
                  )}

                  {streak > 0 && onShareCard && (
                    <button
                      type="button"
                      onClick={() =>
                        onShareCard({
                          game: 'duel',
                          score: Math.min(200, streak),
                          detailLabel: `${category.toUpperCase()} · ${format}`,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-black dark:hover:bg-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <ImageDown className="w-4 h-4" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'PNG কার্ড' : 'PNG Card'}</span>
                    </button>
                  )}

                  {streak > 0 && (
                    <FriendChallengeActions
                      payload={{
                        v: 1,
                        game: 'duel',
                        from: fanSenderName,
                        score: streak,
                        cat: category,
                        fmt: format,
                      }}
                      compact
                      onShare={() => playGameSound('share', soundEnabled)}
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => void handleCopyScore()}
                    className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 py-3 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      copiedScore
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-400'
                    }`}
                  >
                    {copiedScore ? (
                      <Check className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Copy className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>
                      {copiedScore ? t.statDuel.copiedStreakBtn : t.statDuel.copyStreakBtn}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playGameSound('click', soundEnabled);
                      startFreshRun(category, format);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>{t.statDuel.playAgainBtn}</span>
                  </button>
                </div>
              </div>

              {/* The Deciding Duel */}
              {decidingDuel && (
                <div className="space-y-3">
                  <p className="text-xs font-bold text-gray-500 dark:text-slate-400">
                    {t.statDuel.decidingDuelTitle} · {getMetricTitle(decidingDuel.pair.metric)}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      {
                        player: decidingDuel.pair.benchmark,
                        val: decidingDuel.pair.benchmarkValue,
                        leads:
                          decidingDuel.pair.benchmarkValue > decidingDuel.pair.challengerValue,
                      },
                      {
                        player: decidingDuel.pair.challenger,
                        val: decidingDuel.pair.challengerValue,
                        leads:
                          decidingDuel.pair.challengerValue > decidingDuel.pair.benchmarkValue,
                      },
                    ].map((side) => (
                      <Link
                        key={side.player.id}
                        to={`/players/${side.player.id}`}
                        className={`p-4 rounded-2xl border flex items-center justify-between gap-4 transition-colors ${
                          side.leads
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-700'
                            : 'bg-gray-50 dark:bg-slate-800/60 border-gray-200 dark:border-slate-700 hover:border-flag-500/50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <PlayerAvatar
                            name={side.player.fullName}
                            imageUrl={side.player.imageUrl}
                            division={getPlayerDivision(side.player)}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-black text-gray-900 dark:text-slate-100 truncate">
                              {getLocalizedPlayerName(side.player, lang, 'short')}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-slate-400 truncate">
                              {translateRole(side.player.role, lang)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0 tabular-nums">
                          <p
                            className={`text-xl font-black ${
                              side.leads
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-gray-700 dark:text-slate-300'
                            }`}
                          >
                            {formatNumber(side.val, lang)}
                          </p>
                          <p className="text-[11px] font-semibold text-gray-500 dark:text-slate-400">
                            {getMetricUnit(decidingDuel.pair.metric)}
                            {side.leads ? ` · ${t.statDuel.leadsLabel}` : ''}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Past Rounds Recap */}
              {history.length > 1 && (() => {
                const priorRounds = history.slice(0, -1);
                const rq = recapQuery.trim().toLowerCase();
                const filteredRounds = rq
                  ? priorRounds.filter((item) => {
                      const bEn = item.pair.benchmark.knownAs.toLowerCase();
                      const cEn = item.pair.challenger.knownAs.toLowerCase();
                      const bBn = getLocalizedPlayerName(item.pair.benchmark, 'bn', 'short').toLowerCase();
                      const cBn = getLocalizedPlayerName(item.pair.challenger, 'bn', 'short').toLowerCase();
                      const unit = getMetricUnit(item.pair.metric).toLowerCase();
                      return (
                        bEn.includes(rq) ||
                        cEn.includes(rq) ||
                        bBn.includes(rq) ||
                        cBn.includes(rq) ||
                        unit.includes(rq)
                      );
                    })
                  : priorRounds;

                return (
                  <div className="space-y-2.5 pt-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <p className="text-xs font-bold text-gray-500 dark:text-slate-400">
                        {t.statDuel.recapTitle} ({formatNumber(filteredRounds.length, lang)}/{formatNumber(priorRounds.length, lang)})
                      </p>
                      {priorRounds.length >= 2 && (
                        <div className="relative w-full sm:w-60">
                          <Search
                            className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            type="text"
                            value={recapQuery}
                            onChange={(e) => setRecapQuery(e.target.value)}
                            placeholder={lang === 'bn' ? 'রাউন্ড খুঁজুন...' : 'Filter rounds...'}
                            aria-label={lang === 'bn' ? 'রাউন্ড খুঁজুন' : 'Filter rounds'}
                            className="w-full pl-8 pr-8 py-1.5 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-medium text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-flag-500/30"
                          />
                          {recapQuery && (
                            <button
                              type="button"
                              onClick={() => setRecapQuery('')}
                              aria-label={lang === 'bn' ? 'খোঁজ মুছুন' : 'Clear filter'}
                              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="divide-y divide-gray-100 dark:divide-slate-800 border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden max-h-60 overflow-y-auto">
                      {filteredRounds.length === 0 ? (
                        <div className="px-4 py-6 text-center text-xs text-gray-500 dark:text-slate-400 space-y-2">
                          <p>{lang === 'bn' ? 'কোনো রাউন্ড পাওয়া যায়নি' : 'No rounds match your filter'}</p>
                          <button
                            type="button"
                            onClick={() => setRecapQuery('')}
                            className="px-3 py-1 rounded-lg bg-gray-100 dark:bg-slate-800 text-xs font-bold text-gray-800 dark:text-slate-200 cursor-pointer"
                          >
                            {lang === 'bn' ? 'সব দেখুন' : 'Show all'}
                          </button>
                        </div>
                      ) : (
                        filteredRounds.map((item, idx) => (
                          <div
                            key={`recap-${idx}`}
                            className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs bg-white dark:bg-slate-900 tabular-nums"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <CheckCircle2
                                className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                                aria-hidden="true"
                              />
                              <span className="font-bold text-gray-900 dark:text-slate-100 truncate">
                                {getLocalizedPlayerName(item.pair.benchmark, lang, 'short')} (
                                {formatNumber(item.pair.benchmarkValue, lang)})
                              </span>
                              <span className="text-gray-400 dark:text-slate-500">vs</span>
                              <span className="font-bold text-gray-900 dark:text-slate-100 truncate">
                                {getLocalizedPlayerName(item.pair.challenger, lang, 'short')} (
                                {formatNumber(item.pair.challengerValue, lang)})
                              </span>
                            </div>
                            <span className="text-gray-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                              {getMetricUnit(item.pair.metric)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })()}
            </motion.div>
          ) : (
            <motion.div
              key={`duel-${pair.benchmark.id}-${pair.challenger.id}-${streak}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="space-y-6"
            >
              {/* Active Stat Metric Banner */}
              <div className="text-center space-y-1">
                <p className="text-xs font-bold text-flag-600 dark:text-emerald-400">
                  {t.statDuel.benchmarkTag} {t.statDuel.vsLabel} {t.statDuel.challengerTag}
                </p>
                <h3 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-slate-100">
                  {getMetricTitle(pair.metric)}
                </h3>
              </div>

              {/* Head-to-Head Card Table */}
              <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
                {/* LEFT CARD: Benchmark Tiger (Revealed Stat) */}
                <div
                  className={`p-6 sm:p-7 rounded-2xl border flex flex-col justify-between gap-6 transition-colors ${
                    isRevealed && benchmarkWins
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-400 dark:border-emerald-600'
                      : 'bg-gray-50/70 dark:bg-slate-800/50 border-gray-200 dark:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-xs font-bold text-gray-500 dark:text-slate-400">
                      {t.statDuel.benchmarkTag}
                    </span>
                    {isRevealed && benchmarkWins && (
                      <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-700 dark:text-emerald-400">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        {t.statDuel.leadsLabel}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col items-center text-center gap-3">
                    <PlayerAvatar
                      name={pair.benchmark.fullName}
                      imageUrl={pair.benchmark.imageUrl}
                      division={getPlayerDivision(pair.benchmark)}
                      size="lg"
                    />
                    <div>
                      <h4 className="text-2xl font-black text-gray-900 dark:text-slate-100">
                        {benchmarkName}
                      </h4>
                      <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                        {translateRole(pair.benchmark.role, lang)}
                        {pair.benchmark.district
                          ? ` · ${translateDistrict(pair.benchmark.district, lang)}`
                          : ''}{' '}
                        · {benchmarkFormats}
                      </p>
                    </div>
                  </div>

                  <div className="pt-5 border-t border-gray-200/80 dark:border-slate-700/80 text-center tabular-nums">
                    <p className="text-4xl sm:text-5xl font-black text-flag-600 dark:text-emerald-400 tracking-tight">
                      {formatNumber(pair.benchmarkValue, lang)}
                    </p>
                    <p className="text-xs font-bold text-gray-500 dark:text-slate-400 mt-1">
                      {getMetricUnit(pair.metric)}
                    </p>
                  </div>
                </div>

                {/* Center VS Medallion on Desktop */}
                <div
                  className="hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-950 font-black text-xs items-center justify-center shadow-lg border-4 border-white dark:border-slate-900"
                  aria-hidden="true"
                >
                  {t.statDuel.vsLabel}
                </div>

                {/* RIGHT CARD: Challenger Tiger (Higher / Lower Decision) */}
                <div
                  className={`p-6 sm:p-7 rounded-2xl border flex flex-col justify-between gap-6 transition-colors ${
                    isRevealed && !benchmarkWins
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-400 dark:border-emerald-600'
                      : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-xs font-bold text-flag-600 dark:text-emerald-400">
                      {t.statDuel.challengerTag}
                    </span>
                    {isRevealed && !benchmarkWins && (
                      <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-700 dark:text-emerald-400">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        {t.statDuel.leadsLabel}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col items-center text-center gap-3">
                    <PlayerAvatar
                      name={pair.challenger.fullName}
                      imageUrl={pair.challenger.imageUrl}
                      division={getPlayerDivision(pair.challenger)}
                      size="lg"
                    />
                    <div>
                      <h4 className="text-2xl font-black text-gray-900 dark:text-slate-100">
                        {challengerName}
                      </h4>
                      <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                        {translateRole(pair.challenger.role, lang)}
                        {pair.challenger.district
                          ? ` · ${translateDistrict(pair.challenger.district, lang)}`
                          : ''}{' '}
                        · {challengerFormats}
                      </p>
                    </div>
                  </div>

                  {/* Interactive Decision Controls OR Revealed Stat */}
                  <div className="pt-5 border-t border-gray-200/80 dark:border-slate-700/80">
                    {phase === 'PLAYING' ? (
                      <div className="space-y-3">
                        <p className="text-xs font-semibold text-center text-gray-600 dark:text-slate-300">
                          {t.statDuel.questionPrefix.replace('{name}', challengerName)}{' '}
                          <strong className="text-gray-900 dark:text-white">
                            {t.statDuel.higherBtn}
                          </strong>{' '}
                          /
                          {' '}
                          <strong className="text-gray-900 dark:text-white">
                            {t.statDuel.lowerBtn}
                          </strong>
                          ?
                        </p>
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => handleGuess('higher')}
                            aria-label={t.statDuel.higherAria}
                            className="inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-flag-500 hover:bg-flag-600 text-white font-black text-sm transition-colors cursor-pointer whitespace-nowrap shadow-xs min-h-[48px]"
                          >
                            <ArrowUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{t.statDuel.higherBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleGuess('lower')}
                            aria-label={t.statDuel.lowerAria}
                            className="inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-gray-900 dark:bg-slate-700 hover:bg-black dark:hover:bg-slate-600 text-white font-black text-sm transition-colors cursor-pointer whitespace-nowrap shadow-xs min-h-[48px]"
                          >
                            <ArrowDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{t.statDuel.lowerBtn}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.18 }}
                        className="text-center space-y-3 tabular-nums"
                      >
                        <div>
                          <p className="text-4xl sm:text-5xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
                            {formatNumber(pair.challengerValue, lang)}
                          </p>
                          <p className="text-xs font-bold text-gray-500 dark:text-slate-400 mt-1">
                            {getMetricUnit(pair.metric)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-700 dark:text-emerald-400">
                            {lastChoice ? (
                              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <XCircle className="w-4 h-4" aria-hidden="true" />
                            )}
                            <span>{t.statDuel.correctFeedback}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => advanceToNextDuel(pair, streak, recentIds)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-flag-500 hover:bg-flag-600 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <span>{t.statDuel.nextDuelBtn}</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </div>
              </div>

              {/* Quiet Keyboard Hint */}
              <p className="text-center text-xs text-gray-400 dark:text-slate-500 hidden sm:block">
                {t.statDuel.keyboardHint}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
