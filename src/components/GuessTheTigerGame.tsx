import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  Eye,
  Flame,
  HelpCircle,
  ImageDown,
  Infinity as InfinityIcon,
  Lightbulb,
  MessageCircle,
  RotateCcw,
  Search,
  Send,
  Trophy,
  X,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  getLocalizedPlayerName,
  translateDistrict,
  translateEraTag,
  translateFormat,
  translateRole,
} from '../i18n/translations';
import { computeCareerDeeperStats, getPlayerDivision } from '../services/players';
import { Player } from '../types/player';
import {
  GuessEvaluation,
  GuessTigerStore,
  MAX_GUESS_ATTEMPTS,
  MatchStatus,
  NumericDirection,
  buildGuessShareText,
  evaluateTigerGuess,
  getDailyPuzzleNumber,
  getDivisionInfo,
  getLocalDateKey,
  getYesterdayDateKey,
  loadGuessTigerStore,
  pickDailyTiger,
  pickRandomEndlessTiger,
  playGameSound,
  saveGuessTigerStore,
} from '../utils/cricketMiniGames';
import PlayerAvatar from './PlayerAvatar';
import StatCardModal from './StatCardModal';
import {
  DailyCommunityStats,
  recordDailyCommunityCompletion,
} from '../services/dailyChallengeStats';
import { DailyStreakCardPayload } from '../utils/statCardCanvas';
import { ArcadeScoreReport } from './TigersGridGame';
import FriendChallengeActions from './FriendChallengeActions';
import { useFanSync } from '../contexts/FanSyncContext';
import { recordDailyMissionComplete } from '../utils/dailyStreakLoop';
import {
  FriendChallengePayload,
  decodeMysteryToken,
  encodeMysteryToken,
} from '../utils/challengeLinks';

interface GuessTheTigerGameProps {
  soundEnabled: boolean;
  lockedMode?: 'daily' | 'endless';
  communityStats?: DailyCommunityStats | null;
  incomingChallenge?: FriendChallengePayload | null;
  onChallengeComplete?: (result: {
    score: number;
    won?: boolean;
    rematchPayload?: FriendChallengePayload;
  }) => void;
  onDailyStoreChange?: (store: GuessTigerStore) => void;
  onDailyCommunityStatsUpdate?: (stats: DailyCommunityStats) => void;
  onPostScore?: (report: ArcadeScoreReport) => void;
  onShareCard?: (report: ArcadeScoreReport) => void;
}

type PuzzleMode = 'daily' | 'endless';

function tileClasses(status: MatchStatus): string {
  if (status === 'exact') {
    return 'bg-emerald-600 dark:bg-emerald-600 text-white border-emerald-700 dark:border-emerald-500';
  }
  if (status === 'close') {
    return 'bg-amber-500 dark:bg-amber-500 text-gray-950 border-amber-600 dark:border-amber-400';
  }
  return 'bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-slate-200 border-gray-200 dark:border-slate-700';
}

function StatusSymbol({
  status,
  direction,
}: {
  status: MatchStatus;
  direction?: NumericDirection;
}) {
  if (status === 'exact') {
    return <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  }
  if (direction === 'higher') {
    return <ArrowUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  }
  if (direction === 'lower') {
    return <ArrowDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  }
  if (status === 'close') {
    return (
      <span className="text-xs font-black leading-none" aria-hidden="true">
        ~
      </span>
    );
  }
  return <X className="w-3.5 h-3.5 shrink-0 opacity-65" aria-hidden="true" />;
}

export default function GuessTheTigerGame({
  soundEnabled,
  lockedMode,
  communityStats,
  incomingChallenge,
  onChallengeComplete,
  onDailyStoreChange,
  onDailyCommunityStatsUpdate,
  onPostScore,
  onShareCard,
}: GuessTheTigerGameProps) {
  const { players } = useData();
  const { lang, t } = useLanguage();
  const { passport } = useFanSync();

  const challengerName =
    passport.fanName && passport.fanName !== 'Tiger Fan'
      ? passport.fanName
      : lang === 'bn'
        ? 'টাইগার ফ্যান'
        : 'Tiger Fan';

  const [mode, setMode] = useState<PuzzleMode>(
    lockedMode ?? (incomingChallenge ? 'endless' : 'daily')
  );
  const [store, setStore] = useState<GuessTigerStore>(() => loadGuessTigerStore());
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'bat' | 'bowl' | 'ar' | 'wk'>('all');
  const [hideGuessed, setHideGuessed] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const [copiedGrid, setCopiedGrid] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [streakCardOpen, setStreakCardOpen] = useState(false);

  useEffect(() => {
    if (lockedMode) {
      setMode(lockedMode);
    } else if (incomingChallenge) {
      setMode('endless');
    }
  }, [lockedMode, incomingChallenge]);

  useEffect(() => {
    onDailyStoreChange?.(store);
  }, [store, onDailyStoreChange]);

  // Endless session state
  const [endlessTargetId, setEndlessTargetId] = useState<string | null>(null);
  const [endlessGuessIds, setEndlessGuessIds] = useState<string[]>([]);
  const [endlessStatus, setEndlessStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [endlessHintRevealed, setEndlessHintRevealed] = useState(false);
  const [endlessHistoryIds, setEndlessHistoryIds] = useState<string[]>([]);

  const inputWrapperRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  const todayKey = useMemo(() => getLocalDateKey(), []);
  const puzzleNumber = useMemo(() => getDailyPuzzleNumber(todayKey), [todayKey]);

  const playerMap = useMemo(() => {
    const map = new Map<string, Player>();
    players.forEach((p) => map.set(p.id, p));
    return map;
  }, [players]);

  const dailyTarget = useMemo(() => pickDailyTiger(players, todayKey), [players, todayKey]);

  // Ensure daily record matches todayKey
  useEffect(() => {
    if (!dailyTarget) return;
    setStore((prev) => {
      if (prev.daily && prev.daily.dateKey === todayKey && prev.daily.targetId === dailyTarget.id) {
        return prev;
      }
      const next: GuessTigerStore = {
        ...prev,
        daily: {
          dateKey: todayKey,
          targetId: dailyTarget.id,
          guessIds: [],
          status: 'playing',
          hintRevealed: false,
        },
      };
      saveGuessTigerStore(next);
      return next;
    });
  }, [dailyTarget, todayKey]);

  // Seed initial endless target (respecting incoming head-to-head challenge token)
  const challengeTokenPlayerId = useMemo(() => {
    if (!incomingChallenge?.token) return null;
    return decodeMysteryToken(incomingChallenge.token);
  }, [incomingChallenge?.token]);

  const appliedChallengeTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (players.length === 0) return;
    if (
      challengeTokenPlayerId &&
      playerMap.has(challengeTokenPlayerId) &&
      appliedChallengeTokenRef.current !== incomingChallenge?.token
    ) {
      appliedChallengeTokenRef.current = incomingChallenge?.token ?? null;
      setEndlessTargetId(challengeTokenPlayerId);
      setEndlessGuessIds([]);
      setEndlessStatus('playing');
      setEndlessHintRevealed(false);
      setMode('endless');
      return;
    }
    if (endlessTargetId && playerMap.has(endlessTargetId)) return;
    const picked = pickRandomEndlessTiger(
      players,
      dailyTarget ? [dailyTarget.id] : []
    );
    if (picked) {
      setEndlessTargetId(picked.id);
    }
  }, [
    players,
    endlessTargetId,
    playerMap,
    dailyTarget,
    challengeTokenPlayerId,
    incomingChallenge?.token,
  ]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Close autocomplete on outside click
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (inputWrapperRef.current && !inputWrapperRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const activeTarget =
    mode === 'daily'
      ? dailyTarget
      : endlessTargetId
        ? playerMap.get(endlessTargetId) ?? null
        : null;

  const activeGuessIds =
    mode === 'daily'
      ? store.daily?.dateKey === todayKey
        ? store.daily.guessIds
        : []
      : endlessGuessIds;

  const activeStatus: 'playing' | 'won' | 'lost' =
    mode === 'daily'
      ? store.daily?.dateKey === todayKey
        ? store.daily.status
        : 'playing'
      : endlessStatus;

  const activeHintRevealed =
    mode === 'daily'
      ? Boolean(store.daily?.dateKey === todayKey && store.daily.hintRevealed)
      : endlessHintRevealed;

  const evaluations = useMemo<GuessEvaluation[]>(() => {
    if (!activeTarget) return [];
    return activeGuessIds
      .map((id) => playerMap.get(id))
      .filter((p): p is Player => Boolean(p))
      .map((guess) => evaluateTigerGuess(guess, activeTarget));
  }, [activeGuessIds, activeTarget, playerMap]);

  const guessedSet = useMemo(() => new Set(activeGuessIds), [activeGuessIds]);
  const guessesRemaining = Math.max(0, MAX_GUESS_ATTEMPTS - activeGuessIds.length);

  // Searchable autocomplete list with role & guessed quick filters
  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...players].sort((a, b) => {
      const aMatches = computeCareerDeeperStats(a.statsSummary).matches;
      const bMatches = computeCareerDeeperStats(b.statsSummary).matches;
      return bMatches - aMatches;
    });

    const filtered = sorted.filter((p) => {
      if (hideGuessed && guessedSet.has(p.id)) return false;
      if (roleFilter !== 'all') {
        const r = p.role.toLowerCase();
        if (roleFilter === 'wk' && !r.includes('wicket')) return false;
        if (roleFilter === 'ar' && !r.includes('all-rounder') && !r.includes('allrounder')) return false;
        if (roleFilter === 'bowl' && (!r.includes('bowl') || r.includes('all-rounder'))) return false;
        if (roleFilter === 'bat' && (!r.includes('bat') || r.includes('all-rounder') || r.includes('wicket'))) return false;
      }
      if (!q) return true;
      const bnShort = getLocalizedPlayerName(p, 'bn', 'short').toLowerCase();
      const bnFull = getLocalizedPlayerName(p, 'bn', 'full').toLowerCase();
      const bnDist = p.district ? translateDistrict(p.district, 'bn').toLowerCase() : '';
      return (
        p.knownAs.toLowerCase().includes(q) ||
        p.fullName.toLowerCase().includes(q) ||
        bnShort.includes(q) ||
        bnFull.includes(q) ||
        (p.district || '').toLowerCase().includes(q) ||
        bnDist.includes(q)
      );
    });

    return filtered.slice(0, 10);
  }, [players, query, roleFilter, hideGuessed, guessedSet]);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [query, mode, roleFilter, hideGuessed]);

  const handleSubmitGuess = (player: Player) => {
    if (!activeTarget || activeStatus !== 'playing' || guessedSet.has(player.id)) return;

    const nextIds = [...activeGuessIds, player.id];
    const evalResult = evaluateTigerGuess(player, activeTarget);
    const won = evalResult.isWin;
    const lost = !won && nextIds.length >= MAX_GUESS_ATTEMPTS;
    const nextStatus: 'playing' | 'won' | 'lost' = won ? 'won' : lost ? 'lost' : 'playing';

    if (won) {
      playGameSound('win', soundEnabled);
    } else if (lost) {
      playGameSound('lose', soundEnabled);
    } else {
      const hasAnyGreenOrClose =
        evalResult.role.status !== 'miss' ||
        evalResult.district.status !== 'miss' ||
        evalResult.era.status !== 'miss';
      playGameSound(hasAnyGreenOrClose ? 'close' : 'click', soundEnabled);
    }

    if (mode === 'daily') {
      let shouldReportToCommunity = false;
      setStore((prev) => {
        const yesterdayKey = getYesterdayDateKey();
        let nextDailyStreak = prev.dailyStreak;
        let nextBestDailyStreak = prev.bestDailyStreak;
        let nextLastWon = prev.lastWonDateKey;
        let nextTotalSolved = prev.totalSolved;
        let nextDailyPlayed = prev.dailyPlayed;
        const nextDist: [number, number, number, number, number, number] = [
          ...prev.guessDistribution,
        ] as [number, number, number, number, number, number];
        const nextHistory = { ...prev.dailyHistory };
        const nextReported = [...prev.reportedDates];

        if ((won || lost) && !prev.dailyHistory[todayKey]) {
          nextDailyPlayed = prev.dailyPlayed + 1;
          nextHistory[todayKey] = {
            status: won ? 'won' : 'lost',
            attempts: nextIds.length,
          };
          if (won && nextIds.length >= 1 && nextIds.length <= MAX_GUESS_ATTEMPTS) {
            nextDist[nextIds.length - 1] += 1;
          }
        }

        if (won && prev.lastWonDateKey !== todayKey) {
          nextDailyStreak = prev.lastWonDateKey === yesterdayKey ? prev.dailyStreak + 1 : 1;
          nextBestDailyStreak = Math.max(prev.bestDailyStreak, nextDailyStreak);
          nextLastWon = todayKey;
          nextTotalSolved = prev.totalSolved + 1;
        } else if (lost) {
          nextDailyStreak = 0;
        }

        if ((won || lost) && !prev.reportedDates.includes(todayKey)) {
          shouldReportToCommunity = true;
          nextReported.push(todayKey);
        }

        const next: GuessTigerStore = {
          ...prev,
          daily: {
            dateKey: todayKey,
            targetId: activeTarget.id,
            guessIds: nextIds,
            status: nextStatus,
            hintRevealed: activeHintRevealed,
          },
          dailyStreak: nextDailyStreak,
          bestDailyStreak: nextBestDailyStreak,
          lastWonDateKey: nextLastWon,
          totalSolved: nextTotalSolved,
          dailyPlayed: nextDailyPlayed,
          guessDistribution: nextDist,
          dailyHistory: nextHistory,
          reportedDates: nextReported,
        };
        saveGuessTigerStore(next);
        return next;
      });

      if (won || lost) {
        recordDailyMissionComplete('daily');
      }

      if (shouldReportToCommunity) {
        void recordDailyCommunityCompletion({
          dateKey: todayKey,
          won,
          attempts: nextIds.length,
        }).then((updated) => {
          if (updated) {
            onDailyCommunityStatsUpdate?.(updated);
          }
        });
      }
    } else {
      setEndlessGuessIds(nextIds);
      setEndlessStatus(nextStatus);
      if (won || lost) {
        if (incomingChallenge && onChallengeComplete) {
          onChallengeComplete({
            score: nextIds.length,
            won,
            rematchPayload: {
              v: 1,
              game: 'guess',
              from: challengerName,
              score: nextIds.length,
              won,
              token: encodeMysteryToken(activeTarget.id),
            },
          });
        }
        setStore((prev) => {
          const nextEndlessStreak = won ? prev.endlessStreak + 1 : 0;
          const next: GuessTigerStore = {
            ...prev,
            totalSolved: won ? prev.totalSolved + 1 : prev.totalSolved,
            endlessStreak: nextEndlessStreak,
            bestEndlessStreak: Math.max(prev.bestEndlessStreak, nextEndlessStreak),
          };
          saveGuessTigerStore(next);
          return next;
        });
      }
    }

    setQuery('');
    setDropdownOpen(false);
  };

  const handleRevealHint = () => {
    if (activeStatus !== 'playing' || activeGuessIds.length < 3 || activeHintRevealed) return;
    playGameSound('click', soundEnabled);
    if (mode === 'daily') {
      setStore((prev) => {
        if (!prev.daily || prev.daily.dateKey !== todayKey) return prev;
        const next: GuessTigerStore = {
          ...prev,
          daily: { ...prev.daily, hintRevealed: true },
        };
        saveGuessTigerStore(next);
        return next;
      });
    } else {
      setEndlessHintRevealed(true);
    }
  };

  const handleGiveUpEndless = () => {
    if (mode !== 'endless' || endlessStatus !== 'playing') return;
    playGameSound('lose', soundEnabled);
    setEndlessStatus('lost');
    setStore((prev) => {
      const next: GuessTigerStore = { ...prev, endlessStreak: 0 };
      saveGuessTigerStore(next);
      return next;
    });
  };

  const handleNextEndless = () => {
    playGameSound('click', soundEnabled);
    const updatedHistory = endlessTargetId
      ? [...endlessHistoryIds, endlessTargetId].slice(-18)
      : endlessHistoryIds;
    const exclude = dailyTarget ? [...updatedHistory, dailyTarget.id] : updatedHistory;
    const nextTiger = pickRandomEndlessTiger(players, exclude);
    setEndlessHistoryIds(updatedHistory);
    setEndlessTargetId(nextTiger?.id ?? null);
    setEndlessGuessIds([]);
    setEndlessStatus('playing');
    setEndlessHintRevealed(false);
    setQuery('');
    setCopiedGrid(false);
  };

  const shareGridText = useMemo(() => {
    if (!activeTarget || activeStatus === 'playing') return '';
    return buildGuessShareText({
      mode,
      puzzleNumber,
      won: activeStatus === 'won',
      evaluations,
      lang,
      streak: mode === 'daily' ? store.dailyStreak : undefined,
    });
  }, [activeTarget, activeStatus, mode, puzzleNumber, evaluations, lang, store.dailyStreak]);

  const dailyStreakCardPayload = useMemo<DailyStreakCardPayload | null>(() => {
    if (mode !== 'daily' || activeStatus === 'playing') return null;
    return {
      dateKey: todayKey,
      puzzleNumber,
      won: activeStatus === 'won',
      attempts: evaluations.length,
      maxAttempts: MAX_GUESS_ATTEMPTS,
      gridRows: evaluations.map((ev) => [
        ev.role.status,
        ev.district.status,
        ev.era.status,
        ev.formats.status,
        ev.matches.status,
        ev.runs.status,
      ]),
      currentStreak: store.dailyStreak,
      bestStreak: store.bestDailyStreak,
      totalSolved: store.totalSolved,
      communitySolveRatePct: communityStats?.solveRatePct ?? null,
      communityTotalPlays: communityStats?.totalPlays ?? null,
    };
  }, [mode, activeStatus, todayKey, puzzleNumber, evaluations, store, communityStats]);

  const challengeSharePayload = useMemo<FriendChallengePayload | null>(() => {
    if (!activeTarget || activeStatus === 'playing') return null;
    if (mode === 'daily') {
      return {
        v: 1,
        game: 'daily',
        from: challengerName,
        score: evaluations.length,
        won: activeStatus === 'won',
        puzzle: puzzleNumber,
      };
    }
    return {
      v: 1,
      game: 'guess',
      from: challengerName,
      score: evaluations.length,
      won: activeStatus === 'won',
      token: encodeMysteryToken(activeTarget.id),
    };
  }, [activeTarget, activeStatus, mode, challengerName, evaluations.length, puzzleNumber]);

  const handleCopyResult = async () => {
    if (!shareGridText) return;
    const text = shareGridText;

    const markCopied = () => {
      setCopiedGrid(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedGrid(false);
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

  const targetHintDetails = useMemo(() => {
    if (!activeTarget) return null;
    const localizedName = getLocalizedPlayerName(activeTarget, lang, 'short');
    const divInfo = getDivisionInfo(activeTarget.district);
    const stats = computeCareerDeeperStats(activeTarget.statsSummary);
    return {
      firstChar: localizedName.charAt(0),
      divisionName: lang === 'bn' ? divInfo.nameBn : divInfo.nameEn,
      wickets: stats.wickets,
    };
  }, [activeTarget, lang]);

  if (!activeTarget) {
    return null;
  }

  const targetLocalizedName = getLocalizedPlayerName(activeTarget, lang, 'short');
  const targetStats = computeCareerDeeperStats(activeTarget.statsSummary);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Top Game Bar & HUD */}
      <div className="p-6 sm:p-8 border-b border-gray-100 dark:border-slate-800 bg-gray-50/60 dark:bg-slate-950/40">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-flag-600 dark:text-emerald-400 mb-1.5">
              <span>
                {mode === 'daily'
                  ? `${t.guessTiger.dailyNumberPrefix} #${formatNumber(puzzleNumber, lang)}`
                  : t.guessTiger.modeEndless}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-gray-500 dark:text-slate-400 tabular-nums">
                {t.guessTiger.guessesLeft}: {formatNumber(guessesRemaining, lang)}/{formatNumber(MAX_GUESS_ATTEMPTS, lang)}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-slate-100 tracking-tight">
              {t.guessTiger.title}
            </h2>
            <p className="text-sm text-gray-600 dark:text-slate-300 mt-1 max-w-2xl leading-relaxed">
              {t.guessTiger.subtitle}
            </p>
          </div>

          {/* Mode Switcher + Clean Tabular HUD */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0">
            {!lockedMode && (
              <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 self-start">
                <button
                  type="button"
                  onClick={() => {
                    setMode('daily');
                    setCopiedGrid(false);
                  }}
                  aria-pressed={mode === 'daily'}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'daily'
                      ? 'bg-flag-500 text-white shadow-xs'
                      : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.guessTiger.modeDaily}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('endless');
                    setCopiedGrid(false);
                  }}
                  aria-pressed={mode === 'endless'}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'endless'
                      ? 'bg-flag-500 text-white shadow-xs'
                      : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  <InfinityIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.guessTiger.modeEndless}</span>
                </button>
              </div>
            )}

            <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-slate-400 tabular-nums border-l-0 sm:border-l border-gray-200 dark:border-slate-700 sm:pl-4">
              <div>
                <p className="text-[11px] font-medium">
                  {mode === 'daily' ? t.guessTiger.streakLabel : t.guessTiger.bestGuessLabel}
                </p>
                <p className="text-base font-black text-gray-900 dark:text-slate-100 flex items-center gap-1">
                  <Flame className="w-4 h-4 text-amber-500" aria-hidden="true" />
                  {formatNumber(
                    mode === 'daily' ? store.dailyStreak : store.endlessStreak,
                    lang
                  )}
                </p>
              </div>
              <div className="h-7 w-px bg-gray-200 dark:bg-slate-700" aria-hidden="true" />
              <div>
                <p className="text-[11px] font-medium">{t.guessTiger.solvedLabel}</p>
                <p className="text-base font-black text-flag-600 dark:text-emerald-400">
                  {formatNumber(store.totalSolved, lang)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Arena */}
      <div className="p-6 sm:p-8 space-y-6">
        {/* Search Input + Hint Row (while playing) */}
        {activeStatus === 'playing' && (
          <div className="space-y-3">
            <div className="flex flex-col md:flex-row gap-3">
              <div ref={inputWrapperRef} className="relative flex-1">
                <Search
                  className="w-4 h-4 text-gray-400 dark:text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={query}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setDropdownOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (!dropdownOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
                      setDropdownOpen(true);
                      return;
                    }
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setHighlightedIdx((prev) =>
                        suggestions.length > 0 ? (prev + 1) % suggestions.length : 0
                      );
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setHighlightedIdx((prev) =>
                        suggestions.length > 0
                          ? (prev - 1 + suggestions.length) % suggestions.length
                          : 0
                      );
                    } else if (e.key === 'Enter' && dropdownOpen && suggestions[highlightedIdx]) {
                      e.preventDefault();
                      const chosen = suggestions[highlightedIdx];
                      if (!guessedSet.has(chosen.id)) {
                        handleSubmitGuess(chosen);
                      }
                    } else if (e.key === 'Escape') {
                      setDropdownOpen(false);
                    }
                  }}
                  placeholder={t.guessTiger.searchPlaceholder}
                  aria-label={t.guessTiger.searchPlaceholder}
                  aria-expanded={dropdownOpen}
                  aria-autocomplete="list"
                  className="w-full pl-11 pr-10 py-3.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-sm font-semibold text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-flag-500/25 dark:focus:ring-emerald-400/25 focus:border-flag-500 dark:focus:border-emerald-400"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setDropdownOpen(true);
                    }}
                    aria-label={t.a11y.clearSearch}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}

                {dropdownOpen && (
                  <div
                    role="listbox"
                    className="absolute z-30 mt-2 w-full bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-700 shadow-xl overflow-hidden max-h-96 overflow-y-auto"
                  >
                    {/* Quick Role & Guessed Filters */}
                    <div className="sticky top-0 z-10 px-3 py-2 bg-gray-50/95 dark:bg-slate-900/95 border-b border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 backdrop-blur-xs">
                      <div className="flex items-center gap-1 overflow-x-auto">
                        {(
                          [
                            { id: 'all', en: 'All', bn: 'সব' },
                            { id: 'bat', en: 'Bat', bn: 'ব্যাটার' },
                            { id: 'bowl', en: 'Bowl', bn: 'বোলার' },
                            { id: 'ar', en: 'AR', bn: 'অলরা.' },
                            { id: 'wk', en: 'WK', bn: 'উইকেটর.' },
                          ] as const
                        ).map((opt) => {
                          const active = roleFilter === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => setRoleFilter(opt.id)}
                              className={`px-2.5 py-1 min-h-[28px] rounded-md text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                                active
                                  ? 'bg-flag-500 text-white dark:bg-emerald-500 dark:text-slate-950'
                                  : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300'
                              }`}
                            >
                              {lang === 'bn' ? opt.bn : opt.en}
                            </button>
                          );
                        })}
                      </div>
                      {activeGuessIds.length > 0 && (
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => setHideGuessed((prev) => !prev)}
                          aria-pressed={hideGuessed}
                          className={`px-2.5 py-1 min-h-[28px] rounded-md text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                            hideGuessed
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                              : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300'
                          }`}
                        >
                          {lang === 'bn' ? 'ব্যবহৃত লুকান' : 'Hide guessed'}
                        </button>
                      )}
                    </div>

                    {suggestions.length === 0 ? (
                      <div className="px-4 py-6 text-center space-y-2">
                        <p className="text-xs text-gray-500 dark:text-slate-400">
                          {t.guessTiger.noMatch}
                        </p>
                        {(query || roleFilter !== 'all' || hideGuessed) && (
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setQuery('');
                              setRoleFilter('all');
                              setHideGuessed(false);
                            }}
                            className="px-3 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[11px] font-bold text-gray-800 dark:text-slate-100 cursor-pointer"
                          >
                            {lang === 'bn' ? 'ফিল্টার রিসেট' : 'Reset filters'}
                          </button>
                        )}
                      </div>
                    ) : (
                      suggestions.map((player, idx) => {
                        const already = guessedSet.has(player.id);
                        const isHighlighted = idx === highlightedIdx;
                        const name = getLocalizedPlayerName(player, lang, 'short');
                        return (
                          <button
                            key={player.id}
                            type="button"
                            role="option"
                            aria-selected={isHighlighted}
                            disabled={already}
                            onMouseEnter={() => setHighlightedIdx(idx)}
                            onClick={() => handleSubmitGuess(player)}
                            className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors border-b last:border-b-0 border-gray-100 dark:border-slate-800 ${
                              already
                                ? 'opacity-45 cursor-not-allowed bg-gray-50 dark:bg-slate-800/40'
                                : isHighlighted
                                  ? 'bg-flag-50 dark:bg-emerald-950/60 cursor-pointer'
                                  : 'hover:bg-gray-50 dark:hover:bg-slate-800/70 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <PlayerAvatar
                                name={player.fullName}
                                imageUrl={player.imageUrl}
                                division={getPlayerDivision(player)}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-gray-900 dark:text-slate-100 truncate">
                                  {name}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-slate-400 truncate">
                                  {translateRole(player.role, lang)}
                                  {player.district
                                    ? ` · ${translateDistrict(player.district, lang)}`
                                    : ''}
                                </p>
                              </div>
                            </div>
                            {already && (
                              <span className="text-[11px] font-bold text-gray-400 dark:text-slate-500 whitespace-nowrap shrink-0">
                                {t.guessTiger.alreadyGuessed}
                              </span>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              {/* Action Controls: Hint + Give Up (Endless) */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleRevealHint}
                  disabled={activeGuessIds.length < 3 || activeHintRevealed}
                  title={
                    activeGuessIds.length < 3 ? t.guessTiger.hintUnlockedAfter : t.guessTiger.hintBtn
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-gray-700 dark:text-slate-200 hover:border-amber-500 dark:hover:border-amber-400 hover:text-amber-700 dark:hover:text-amber-300 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Lightbulb className="w-4 h-4 text-amber-500" aria-hidden="true" />
                  <span>{t.guessTiger.hintBtn}</span>
                </button>

                {mode === 'endless' && activeGuessIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleGiveUpEndless}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-3.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-gray-600 dark:text-slate-300 hover:border-flag-red-400 dark:hover:border-rose-500 hover:text-flag-red-600 dark:hover:text-rose-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Eye className="w-4 h-4" aria-hidden="true" />
                    <span>{t.guessTiger.hintGiveUp}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-slate-400">
              <span>
                {activeGuessIds.length < 3 && !activeHintRevealed
                  ? t.guessTiger.hintUnlockedAfter
                  : t.guessTiger.submitHint}
              </span>
              <button
                type="button"
                onClick={() => setShowRules((prev) => !prev)}
                className="inline-flex items-center gap-1 font-semibold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.guessTiger.howToPlayTitle}</span>
              </button>
            </div>

            {/* Revealed Extra Clue */}
            <AnimatePresence>
              {activeHintRevealed && targetHintDetails && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-950 dark:text-amber-100 flex flex-wrap items-center gap-x-4 gap-y-1.5"
                >
                  <span className="font-black text-amber-700 dark:text-amber-300">
                    {t.guessTiger.hintPrefix}
                  </span>
                  <span>
                    {t.guessTiger.hintFirstLetter}:{' '}
                    <strong className="font-black">“{targetHintDetails.firstChar}”</strong>
                  </span>
                  {targetHintDetails.divisionName && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t.guessTiger.hintDivision}:{' '}
                        <strong className="font-black">{targetHintDetails.divisionName}</strong>
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {t.guessTiger.hintWickets}:{' '}
                    <strong className="font-black">
                      {formatNumber(targetHintDetails.wickets, lang)}
                    </strong>
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Collapsible Clue Guide */}
        <AnimatePresence>
          {showRules && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="p-4 rounded-2xl bg-gray-50 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 text-xs text-gray-700 dark:text-slate-300 space-y-1.5"
            >
              <p className="font-bold text-gray-900 dark:text-slate-100">
                {t.guessTiger.howToPlayTitle}
              </p>
              <p>{t.guessTiger.howToPlayRole}</p>
              <p>{t.guessTiger.howToPlayDistrict}</p>
              <p>{t.guessTiger.howToPlayEra}</p>
              <p>{t.guessTiger.howToPlayStats}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* End-of-Round Result Panel */}
        <AnimatePresence>
          {activeStatus !== 'playing' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={`p-6 rounded-2xl border ${
                activeStatus === 'won'
                  ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70'
                  : 'bg-gray-50 dark:bg-slate-800/70 border-gray-200 dark:border-slate-700'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4 min-w-0">
                  <PlayerAvatar
                    name={activeTarget.fullName}
                    imageUrl={activeTarget.imageUrl}
                    division={getPlayerDivision(activeTarget)}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-black ${
                        activeStatus === 'won'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-flag-red-600 dark:text-rose-400'
                      }`}
                    >
                      {activeStatus === 'won' ? t.guessTiger.wonTitle : t.guessTiger.lostTitle}
                    </p>
                    <h3 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-slate-100 truncate mt-0.5">
                      {targetLocalizedName}
                    </h3>
                    <p className="text-xs text-gray-600 dark:text-slate-300 mt-0.5 tabular-nums">
                      {activeStatus === 'won'
                        ? t.guessTiger.wonDesc.replace(
                            '{count}',
                            formatNumber(evaluations.length, lang)
                          )
                        : mode === 'daily'
                          ? t.guessTiger.lostDesc
                          : t.guessTiger.endlessLostDesc}{' '}
                      · {translateRole(activeTarget.role, lang)}
                      {activeTarget.district
                        ? ` · ${translateDistrict(activeTarget.district, lang)}`
                        : ''}{' '}
                      · {formatNumber(targetStats.matches, lang)} {t.common.matches} ·{' '}
                      {formatNumber(targetStats.runs, lang)} {t.common.runs}
                    </p>
                    {mode === 'daily' && (
                      <p className="text-xs text-gray-500 dark:text-slate-400 mt-1.5">
                        {t.guessTiger.dailyDoneNote}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {activeStatus === 'won' && onPostScore && (
                    <button
                      type="button"
                      onClick={() =>
                        onPostScore({
                          game: 'guess',
                          score: Math.min(
                            1000,
                            Math.max(250, (MAX_GUESS_ATTEMPTS - evaluations.length + 1) * 165)
                          ),
                          detailLabel: `${mode === 'daily' ? 'Daily' : 'Endless'} · ${evaluations.length}/${MAX_GUESS_ATTEMPTS}`,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-flag-gold-400 hover:bg-amber-300 text-gray-950 text-xs font-black transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {lang === 'bn' ? 'লিডারবোর্ডে পোস্ট' : 'Post Score'}
                      </span>
                    </button>
                  )}

                  {activeStatus === 'won' && onShareCard && mode === 'endless' && (
                    <button
                      type="button"
                      onClick={() =>
                        onShareCard({
                          game: 'guess',
                          score: Math.min(
                            1000,
                            Math.max(250, (MAX_GUESS_ATTEMPTS - evaluations.length + 1) * 165)
                          ),
                          detailLabel: `Solved in ${evaluations.length}/${MAX_GUESS_ATTEMPTS}`,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-black dark:hover:bg-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <ImageDown className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'PNG কার্ড' : 'PNG Card'}</span>
                    </button>
                  )}

                  <a
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent(shareGridText)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'হোয়াটসঅ্যাপ শেয়ার' : 'WhatsApp Share'}</span>
                  </a>

                  {mode === 'daily' && dailyStreakCardPayload && (
                    <button
                      type="button"
                      onClick={() => setStreakCardOpen(true)}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <ImageDown className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'স্ট্রিক কার্ড (PNG)' : 'Streak Card (PNG)'}</span>
                    </button>
                  )}

                  {challengeSharePayload && (
                    <FriendChallengeActions
                      payload={challengeSharePayload}
                      compact
                      onShare={() => playGameSound('share', soundEnabled)}
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => void handleCopyResult()}
                    className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      copiedGrid
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-400'
                    }`}
                  >
                    {copiedGrid ? (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {copiedGrid ? t.guessTiger.copiedResultBtn : t.guessTiger.copyResultBtn}
                    </span>
                  </button>

                  <Link
                    to={`/players/${activeTarget.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-gray-800 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-400 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{t.guessTiger.viewProfileBtn}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>

                  {mode === 'endless' ? (
                    <button
                      type="button"
                      onClick={handleNextEndless}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.guessTiger.nextEndlessBtn}</span>
                    </button>
                  ) : lockedMode === 'daily' ? (
                    <Link
                      to="/games?game=guess"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-200 hover:border-flag-500 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                    >
                      <InfinityIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.guessTiger.tryEndlessBtn}</span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('endless');
                        setCopiedGrid(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <InfinityIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.guessTiger.tryEndlessBtn}</span>
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 6-Row Wordle Clue Grid */}
        <div className="overflow-x-auto -mx-2 px-2 pb-2">
          <div className="min-w-[740px] space-y-2.5">
            {/* Column Headers */}
            <div className="grid grid-cols-12 gap-2 px-1 text-[11px] font-bold text-gray-500 dark:text-slate-400">
              <div className="col-span-3">{t.guessTiger.colPlayer}</div>
              <div className="col-span-2 text-center">{t.guessTiger.colRole}</div>
              <div className="col-span-2 text-center">{t.guessTiger.colDistrict}</div>
              <div className="col-span-1 text-center">{t.guessTiger.colEra}</div>
              <div className="col-span-2 text-center">{t.guessTiger.colFormats}</div>
              <div className="col-span-1 text-center">{t.guessTiger.colMatches}</div>
              <div className="col-span-1 text-center">{t.guessTiger.colRuns}</div>
            </div>

            {/* Filled Guess Rows */}
            {evaluations.map((ev, rowIdx) => {
              const guessName = getLocalizedPlayerName(ev.guess, lang, 'short');
              const divisionLabel =
                lang === 'bn' ? ev.district.divisionBn : ev.district.divisionEn;
              return (
                <motion.div
                  key={`${mode}-${ev.guess.id}-${rowIdx}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18 }}
                  className="grid grid-cols-12 gap-2 items-stretch"
                >
                  {/* Player Identity Cell */}
                  <div
                    className={`col-span-3 px-3 py-2.5 rounded-xl border flex items-center gap-2.5 min-w-0 ${
                      ev.isWin
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 dark:border-emerald-600'
                        : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700'
                    }`}
                  >
                    <span className="text-[11px] font-mono font-bold text-gray-400 dark:text-slate-500 tabular-nums shrink-0">
                      {formatNumber(rowIdx + 1, lang)}.
                    </span>
                    <PlayerAvatar
                      name={ev.guess.fullName}
                      imageUrl={ev.guess.imageUrl}
                      division={getPlayerDivision(ev.guess)}
                      size="sm"
                    />
                    <span className="text-xs sm:text-sm font-bold text-gray-900 dark:text-slate-100 truncate">
                      {guessName}
                    </span>
                  </div>

                  {/* Role Tile */}
                  <div
                    className={`col-span-2 px-2 py-2.5 rounded-xl border flex flex-col items-center justify-center text-center gap-0.5 ${tileClasses(
                      ev.role.status
                    )}`}
                  >
                    <div className="flex items-center justify-center gap-1 max-w-full">
                      <StatusSymbol status={ev.role.status} />
                      <span className="text-xs font-bold leading-tight truncate">
                        {translateRole(ev.role.category, lang)}
                      </span>
                    </div>
                  </div>

                  {/* District Tile */}
                  <div
                    className={`col-span-2 px-2 py-2.5 rounded-xl border flex flex-col items-center justify-center text-center gap-0.5 ${tileClasses(
                      ev.district.status
                    )}`}
                  >
                    <div className="flex items-center justify-center gap-1 max-w-full">
                      <StatusSymbol status={ev.district.status} />
                      <span className="text-xs font-bold leading-tight truncate">
                        {translateDistrict(ev.district.value, lang)}
                      </span>
                    </div>
                    {ev.district.status === 'close' && divisionLabel && (
                      <span className="text-[10px] font-semibold opacity-85 truncate max-w-full">
                        {divisionLabel}
                      </span>
                    )}
                  </div>

                  {/* Era Tile */}
                  <div
                    className={`col-span-1 px-1.5 py-2.5 rounded-xl border flex flex-col items-center justify-center text-center gap-0.5 tabular-nums ${tileClasses(
                      ev.era.status
                    )}`}
                  >
                    <StatusSymbol status={ev.era.status} direction={ev.era.direction} />
                    <span className="text-xs font-black leading-none">
                      {lang === 'bn'
                        ? translateEraTag(ev.era.label, 'bn').replace('-এর দশক', '')
                        : ev.era.label}
                    </span>
                  </div>

                  {/* Formats Tile */}
                  <div
                    className={`col-span-2 px-2 py-2.5 rounded-xl border flex items-center justify-center text-center gap-1 ${tileClasses(
                      ev.formats.status
                    )}`}
                  >
                    <StatusSymbol status={ev.formats.status} />
                    <span className="text-[11px] font-bold leading-tight">
                      {ev.formats.list.map((f) => translateFormat(f, lang)).join(' · ')}
                    </span>
                  </div>

                  {/* Matches Tile */}
                  <div
                    className={`col-span-1 px-1.5 py-2.5 rounded-xl border flex flex-col items-center justify-center text-center gap-0.5 tabular-nums ${tileClasses(
                      ev.matches.status
                    )}`}
                  >
                    <StatusSymbol status={ev.matches.status} direction={ev.matches.direction} />
                    <span className="text-xs font-black leading-none">
                      {formatNumber(ev.matches.value, lang)}
                    </span>
                  </div>

                  {/* Runs Tile */}
                  <div
                    className={`col-span-1 px-1.5 py-2.5 rounded-xl border flex flex-col items-center justify-center text-center gap-0.5 tabular-nums ${tileClasses(
                      ev.runs.status
                    )}`}
                  >
                    <StatusSymbol status={ev.runs.status} direction={ev.runs.direction} />
                    <span className="text-xs font-black leading-none">
                      {formatNumber(ev.runs.value, lang)}
                    </span>
                  </div>
                </motion.div>
              );
            })}

            {/* Remaining Empty Attempt Slots */}
            {Array.from(
              { length: Math.max(0, MAX_GUESS_ATTEMPTS - evaluations.length) },
              (_, emptyIdx) => {
                const slotNum = evaluations.length + emptyIdx + 1;
                return (
                  <div
                    key={`empty-slot-${slotNum}`}
                    className="grid grid-cols-12 gap-2 items-center"
                    aria-hidden="true"
                  >
                    <div className="col-span-3 h-12 px-3 rounded-xl border border-dashed border-gray-200 dark:border-slate-800 bg-gray-50/40 dark:bg-slate-900/50 flex items-center">
                      <span className="text-xs font-mono font-bold text-gray-300 dark:text-slate-700 tabular-nums">
                        {formatNumber(slotNum, lang)}.
                      </span>
                    </div>
                    <div className="col-span-2 h-12 rounded-xl border border-dashed border-gray-200 dark:border-slate-800 bg-gray-50/40 dark:bg-slate-900/50" />
                    <div className="col-span-2 h-12 rounded-xl border border-dashed border-gray-200 dark:border-slate-800 bg-gray-50/40 dark:bg-slate-900/50" />
                    <div className="col-span-1 h-12 rounded-xl border border-dashed border-gray-200 dark:border-slate-800 bg-gray-50/40 dark:bg-slate-900/50" />
                    <div className="col-span-2 h-12 rounded-xl border border-dashed border-gray-200 dark:border-slate-800 bg-gray-50/40 dark:bg-slate-900/50" />
                    <div className="col-span-1 h-12 rounded-xl border border-dashed border-gray-200 dark:border-slate-800 bg-gray-50/40 dark:bg-slate-900/50" />
                    <div className="col-span-1 h-12 rounded-xl border border-dashed border-gray-200 dark:border-slate-800 bg-gray-50/40 dark:bg-slate-900/50" />
                  </div>
                );
              }
            )}
          </div>
        </div>

        {/* Clean Unboxed Legend Bar */}
        <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-sm bg-emerald-600 inline-flex items-center justify-center text-white">
              <Check className="w-2.5 h-2.5" aria-hidden="true" />
            </span>
            <span>{t.guessTiger.legendExact}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-sm bg-amber-500 inline-flex items-center justify-center text-gray-950 font-black text-[10px]">
              ~
            </span>
            <span>{t.guessTiger.legendClose}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-sm bg-gray-200 dark:bg-slate-700 inline-flex items-center justify-center text-gray-700 dark:text-slate-200">
              <X className="w-2.5 h-2.5" aria-hidden="true" />
            </span>
            <span>{t.guessTiger.legendMiss}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <ArrowUp className="w-3.5 h-3.5 text-gray-600 dark:text-slate-300" aria-hidden="true" />
            <span>{t.guessTiger.legendHigher}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <ArrowDown className="w-3.5 h-3.5 text-gray-600 dark:text-slate-300" aria-hidden="true" />
            <span>{t.guessTiger.legendLower}</span>
          </span>
        </div>
      </div>

      {dailyStreakCardPayload && (
        <StatCardModal
          isOpen={streakCardOpen}
          onClose={() => setStreakCardOpen(false)}
          mode="daily"
          daily={dailyStreakCardPayload}
        />
      )}
    </div>
  );
}
