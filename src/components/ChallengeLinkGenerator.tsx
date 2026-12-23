import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Brain,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Flame,
  Grid3x3,
  MessageCircle,
  Play,
  Scale,
  Search,
  Shuffle,
  Swords,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useFanSync } from '../contexts/FanSyncContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import { QUIZ_CATEGORIES } from '../data/defaultQuiz';
import {
  StatDuelCategory,
  StatDuelFormat,
  getDailyPuzzleNumber,
  getEligibleGuessTargets,
  getLocalDateKey,
  loadDuelBestMap,
  loadGuessTigerStore,
  makeDuelBestKey,
  playGameSound,
} from '../utils/cricketMiniGames';
import {
  QuizCategoryFilter,
  QuizDifficulty,
  QuizMode,
  makeQuizBestKey,
  readQuizBestScores,
} from '../utils/quizStorage';
import { TIGERS_GRID_BOARDS, getDailyGridBoard, loadTigersGridStats } from '../utils/tigersGrid';
import {
  ChallengeGame,
  FriendChallengePayload,
  buildChallengePath,
  buildChallengeUrl,
  buildWhatsAppChallengeUrl,
  encodeMysteryToken,
  generateChallengeSeed,
} from '../utils/challengeLinks';

interface ChallengeLinkGeneratorProps {
  defaultGame?: ChallengeGame;
  defaultExpanded?: boolean;
  soundEnabled?: boolean;
  initialQuizCategory?: QuizCategoryFilter;
  initialQuizDifficulty?: QuizDifficulty;
  initialQuizMode?: QuizMode;
  initialQuizTotal?: number;
  initialQuizScore?: number;
}

const GAME_OPTIONS: {
  id: ChallengeGame;
  labelEn: string;
  labelBn: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'quiz',
    labelEn: 'Trivia Quiz',
    labelBn: 'ক্রিকেট কুইজ',
    icon: <Brain className="w-4 h-4 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'grid',
    labelEn: 'Grid 3×3',
    labelBn: 'গ্রিড ৩×৩',
    icon: <Grid3x3 className="w-4 h-4 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'guess',
    labelEn: 'Guess Tiger',
    labelBn: 'টাইগার অনুমান',
    icon: <Search className="w-4 h-4 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'duel',
    labelEn: 'Stat Duel',
    labelBn: 'স্ট্যাট ডুয়েল',
    icon: <Scale className="w-4 h-4 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'daily',
    labelEn: 'Daily Tiger',
    labelBn: 'দৈনিক টাইগার',
    icon: <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />,
  },
];

export default function ChallengeLinkGenerator({
  defaultGame = 'quiz',
  defaultExpanded = false,
  soundEnabled = false,
  initialQuizCategory = 'all',
  initialQuizDifficulty = 'standard',
  initialQuizMode = 'quick10',
  initialQuizTotal = 10,
  initialQuizScore,
}: ChallengeLinkGeneratorProps) {
  const { players, quizQuestions } = useData();
  const { passport } = useFanSync();
  const { lang } = useLanguage();

  const [expanded, setExpanded] = useState(defaultExpanded);
  const [game, setGame] = useState<ChallengeGame>(defaultGame);
  const [senderName, setSenderName] = useState(() =>
    passport.fanName && passport.fanName !== 'Tiger Fan' ? passport.fanName : ''
  );

  // Quiz options
  const [qCat, setQCat] = useState<QuizCategoryFilter>(initialQuizCategory);
  const [qDiff, setQDiff] = useState<QuizDifficulty>(initialQuizDifficulty);
  const [qMode, setQMode] = useState<QuizMode>(initialQuizMode);
  const [qSeed, setQSeed] = useState<number>(() => generateChallengeSeed());
  const [quizTargetScore, setQuizTargetScore] = useState<number>(initialQuizScore ?? 0);

  // Stat Duel options
  const [duelCat, setDuelCat] = useState<StatDuelCategory>('all');
  const [duelFmt, setDuelFmt] = useState<StatDuelFormat>('All');
  const [duelTarget, setDuelTarget] = useState<number>(() => {
    const map = loadDuelBestMap();
    return Math.max(3, map[makeDuelBestKey('all', 'All')] ?? 5);
  });

  // Grid options
  const dailyBoard = useMemo(() => getDailyGridBoard(), []);
  const [boardId, setBoardId] = useState<string>(dailyBoard.id);
  const [gridTarget, setGridTarget] = useState<number>(() => {
    const s = loadTigersGridStats();
    return s.bestScore > 0 ? s.bestScore : 900;
  });

  // Guess / Daily options
  const todayPuzzle = useMemo(() => getDailyPuzzleNumber(getLocalDateKey()), []);
  const [guessTries, setGuessTries] = useState<number>(() => {
    const g = loadGuessTigerStore();
    return g.daily?.status === 'won' && g.daily.guessIds.length > 0
      ? g.daily.guessIds.length
      : 4;
  });
  const [mysterySeedIdx, setMysterySeedIdx] = useState<number>(() =>
    Math.floor(Math.random() * 50)
  );

  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Pre-fill sender name once passport finishes hydrating
  useEffect(() => {
    if (!senderName && passport.fanName && passport.fanName !== 'Tiger Fan') {
      setSenderName(passport.fanName);
    }
  }, [passport.fanName, senderName]);

  // Compute question pool count for chosen quiz category
  const availableQuizCount = useMemo(() => {
    if (qCat === 'all') return Math.max(initialQuizTotal, quizQuestions.length, 20);
    const matches = quizQuestions.filter((q) => q.category === qCat).length;
    return matches > 0 ? matches : 10;
  }, [qCat, quizQuestions, initialQuizTotal]);

  const effectiveQuizMode: QuizMode = availableQuizCount > 10 ? qMode : 'all';
  const effectiveQuizTotal =
    effectiveQuizMode === 'quick10' && availableQuizCount > 10 ? 10 : availableQuizCount;

  // Auto-populate quiz personal best score when user hasn't passed an explicit score
  useEffect(() => {
    if (typeof initialQuizScore === 'number') return;
    const bestMap = readQuizBestScores();
    const record = bestMap[makeQuizBestKey(qCat, effectiveQuizMode, qDiff)];
    if (record && record.total === effectiveQuizTotal) {
      setQuizTargetScore(record.score);
    } else if (quizTargetScore > effectiveQuizTotal) {
      setQuizTargetScore(effectiveQuizTotal);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qCat, effectiveQuizMode, qDiff, effectiveQuizTotal, initialQuizScore]);

  const eligibleGuessPlayers = useMemo(() => getEligibleGuessTargets(players), [players]);
  const chosenMysteryPlayer =
    eligibleGuessPlayers.length > 0
      ? eligibleGuessPlayers[mysterySeedIdx % eligibleGuessPlayers.length]
      : null;

  const payload: FriendChallengePayload = useMemo(() => {
    const cleanName =
      senderName.trim() || (lang === 'bn' ? 'টাইগার ফ্যান' : 'Tiger Fan');

    if (game === 'quiz') {
      return {
        v: 1,
        game: 'quiz',
        from: cleanName,
        score: Math.max(0, Math.min(effectiveQuizTotal, quizTargetScore)),
        total: effectiveQuizTotal,
        qCat,
        qDiff,
        qMode: effectiveQuizMode,
        qSeed: effectiveQuizMode === 'quick10' ? qSeed : undefined,
      };
    }

    if (game === 'duel') {
      return {
        v: 1,
        game: 'duel',
        from: cleanName,
        score: Math.max(1, Math.min(200, duelTarget)),
        cat: duelCat,
        fmt: duelFmt,
      };
    }

    if (game === 'grid') {
      return {
        v: 1,
        game: 'grid',
        from: cleanName,
        score: Math.max(100, Math.min(2100, gridTarget)),
        cells: Math.min(9, Math.max(1, Math.round(gridTarget / 180))),
        boardId,
      };
    }

    if (game === 'daily') {
      return {
        v: 1,
        game: 'daily',
        from: cleanName,
        score: Math.max(1, Math.min(6, guessTries)),
        won: true,
        puzzle: todayPuzzle,
      };
    }

    return {
      v: 1,
      game: 'guess',
      from: cleanName,
      score: Math.max(1, Math.min(6, guessTries)),
      won: true,
      token: chosenMysteryPlayer ? encodeMysteryToken(chosenMysteryPlayer.id) : undefined,
    };
  }, [
    game,
    senderName,
    lang,
    effectiveQuizTotal,
    quizTargetScore,
    qCat,
    qDiff,
    effectiveQuizMode,
    qSeed,
    duelTarget,
    duelCat,
    duelFmt,
    gridTarget,
    boardId,
    guessTries,
    todayPuzzle,
    chosenMysteryPlayer,
  ]);

  const challengeUrl = useMemo(() => buildChallengeUrl(payload), [payload]);
  const challengePath = useMemo(() => buildChallengePath(payload), [payload]);
  const whatsappUrl = useMemo(() => buildWhatsAppChallengeUrl(payload, lang), [payload, lang]);

  const handleCopy = async () => {
    const markCopied = () => {
      setCopied(true);
      playGameSound('share', soundEnabled);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 2400);
    };

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(challengeUrl);
        markCopied();
        return;
      }
    } catch {
      // Fallback below
    }

    try {
      const ta = document.createElement('textarea');
      ta.value = challengeUrl;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      if (document.execCommand('copy')) markCopied();
      document.body.removeChild(ta);
    } catch {
      // Ignore copy error
    }
  };

  const getQuizCatLabel = (cat: QuizCategoryFilter): string => {
    switch (cat) {
      case 'world-cups':
        return lang === 'bn' ? 'বিশ্বকাপ' : 'World Cups';
      case 'womens-tigers':
        return lang === 'bn' ? 'নারী দল' : "Women's Tigers";
      case 'test-history':
        return lang === 'bn' ? 'টেস্ট ইতিহাস' : 'Test History';
      case 'captains':
        return lang === 'bn' ? 'অধিনায়ক' : 'Captains';
      default:
        return lang === 'bn' ? 'সব বিভাগ' : 'All Topics';
    }
  };

  const duelCategories: { id: StatDuelCategory; labelEn: string; labelBn: string }[] = [
    { id: 'all', labelEn: 'All Stats', labelBn: 'সব স্ট্যাট' },
    { id: 'runs', labelEn: 'Runs', labelBn: 'রান' },
    { id: 'wickets', labelEn: 'Wickets', labelBn: 'উইকেট' },
    { id: 'matches', labelEn: 'Matches', labelBn: 'ম্যাচ' },
    { id: 'hundreds', labelEn: 'Centuries', labelBn: 'সেঞ্চুরি' },
  ];

  const duelFormats: StatDuelFormat[] = ['All', 'Test', 'ODI', 'T20I'];

  return (
    <section
      aria-labelledby="challenge-link-generator-heading"
      className="rounded-3xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 overflow-hidden"
    >
      {/* Header / Collapsible Trigger */}
      <button
        type="button"
        onClick={() => {
          playGameSound('click', soundEnabled);
          setExpanded((prev) => !prev);
        }}
        aria-expanded={expanded}
        className="w-full px-5 sm:px-7 py-5 flex items-center justify-between gap-4 text-left hover:bg-gray-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-flag-50 dark:bg-emerald-950/60 text-flag-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Swords className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-xs text-gray-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2">
              <span className="font-semibold text-flag-600 dark:text-emerald-400">
                {lang === 'bn' ? 'বন্ধুদের চ্যালেঞ্জ' : 'Friend Challenge'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'bn'
                  ? 'কুইজ ও আর্কেড লিঙ্ক জেনারেটর'
                  : 'Custom Quiz & Arcade Link Builder'}
              </span>
            </div>
            <h2
              id="challenge-link-generator-heading"
              className="text-base sm:text-xl font-bold text-gray-900 dark:text-white tracking-tight truncate mt-0.5"
            >
              {lang === 'bn'
                ? 'বন্ধুকে পরীক্ষা করতে শেয়ারযোগ্য চ্যালেঞ্জ লিঙ্ক তৈরি করুন'
                : 'Build a Shareable Challenge Link'}
            </h2>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-gray-100 dark:bg-slate-800 text-xs font-bold text-gray-700 dark:text-slate-200 whitespace-nowrap shrink-0">
          <span className="hidden sm:inline">
            {expanded
              ? lang === 'bn'
                ? 'লুকান'
                : 'Hide'
              : lang === 'bn'
                ? 'লিঙ্ক তৈরি করুন'
                : 'Create Link'}
          </span>
          {expanded ? (
            <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="px-5 sm:px-7 pb-6 pt-2 border-t border-gray-100 dark:border-slate-800 space-y-6">
          {/* 1. Game Selector */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold text-gray-600 dark:text-slate-400 block">
              {lang === 'bn' ? 'কোন গেমে চ্যালেঞ্জ করবেন?' : 'Choose Game'}
            </label>
            <div className="flex flex-wrap gap-2">
              {GAME_OPTIONS.map((opt) => {
                const active = game === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      playGameSound('tab', soundEnabled);
                      setGame(opt.id);
                    }}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-flag-600 dark:bg-emerald-600 text-white border-flag-700 dark:border-emerald-500'
                        : 'bg-gray-50 dark:bg-slate-800/70 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-flag-500/50 dark:hover:border-emerald-400/50'
                    }`}
                  >
                    {opt.icon}
                    <span>{lang === 'bn' ? opt.labelBn : opt.labelEn}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Sender Name + Mode-Specific Options */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-4 space-y-2">
              <label
                htmlFor="challenge-sender-name"
                className="text-xs font-semibold text-gray-600 dark:text-slate-400 block"
              >
                {lang === 'bn' ? 'আপনার নাম' : 'Your Name'}
              </label>
              <input
                id="challenge-sender-name"
                type="text"
                maxLength={24}
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder={lang === 'bn' ? 'যেমন: রাফিক' : 'e.g. Rafiq'}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-sm text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-flag-500/30 focus:border-flag-500"
              />
            </div>

            {/* Quiz Options */}
            {game === 'quiz' && (
              <>
                <div className="md:col-span-4 space-y-2">
                  <label
                    htmlFor="challenge-quiz-cat"
                    className="text-xs font-semibold text-gray-600 dark:text-slate-400 block"
                  >
                    {lang === 'bn' ? 'কুইজের বিষয়' : 'Trivia Topic'}
                  </label>
                  <select
                    id="challenge-quiz-cat"
                    value={qCat}
                    onChange={(e) => setQCat(e.target.value as QuizCategoryFilter)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-flag-500/30"
                  >
                    <option value="all">{getQuizCatLabel('all')}</option>
                    {QUIZ_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {getQuizCatLabel(cat)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-4 space-y-2">
                  <label
                    htmlFor="challenge-quiz-target"
                    className="text-xs font-semibold text-gray-600 dark:text-slate-400 block tabular-nums"
                  >
                    {lang === 'bn'
                      ? `লক্ষ্য স্কোর (০ = ওপেন, সর্বোচ্চ ${formatNumber(effectiveQuizTotal, 'bn')})`
                      : `Score to Beat (0 = open, max ${effectiveQuizTotal})`}
                  </label>
                  <input
                    id="challenge-quiz-target"
                    type="number"
                    min={0}
                    max={effectiveQuizTotal}
                    value={quizTargetScore}
                    onChange={(e) =>
                      setQuizTargetScore(
                        Math.max(0, Math.min(effectiveQuizTotal, Number(e.target.value) || 0))
                      )
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-sm font-bold tabular-nums text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-flag-500/30"
                  />
                </div>

                <div className="md:col-span-12 flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-gray-100 dark:bg-slate-800">
                    {(['standard', 'blitz'] as QuizDifficulty[]).map((diff) => (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => setQDiff(diff)}
                        className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          qDiff === diff
                            ? 'bg-white dark:bg-slate-900 text-gray-900 dark:text-white shadow-xs'
                            : 'text-gray-600 dark:text-slate-300'
                        }`}
                      >
                        {diff === 'blitz'
                          ? lang === 'bn'
                            ? 'ব্লিটজ (১৫ সে.)'
                            : 'Blitz 15s'
                          : lang === 'bn'
                            ? 'স্ট্যান্ডার্ড'
                            : 'Standard'}
                      </button>
                    ))}
                  </div>

                  {availableQuizCount > 10 && (
                    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-gray-100 dark:bg-slate-800">
                      <button
                        type="button"
                        onClick={() => setQMode('quick10')}
                        className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          effectiveQuizMode === 'quick10'
                            ? 'bg-white dark:bg-slate-900 text-gray-900 dark:text-white shadow-xs'
                            : 'text-gray-600 dark:text-slate-300'
                        }`}
                      >
                        {lang === 'bn' ? 'কুইক ১০ প্রশ্ন' : 'Quick 10'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setQMode('all')}
                        className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                          effectiveQuizMode === 'all'
                            ? 'bg-white dark:bg-slate-900 text-gray-900 dark:text-white shadow-xs'
                            : 'text-gray-600 dark:text-slate-300'
                        }`}
                      >
                        {lang === 'bn'
                          ? `সব (${formatNumber(availableQuizCount, 'bn')})`
                          : `All (${availableQuizCount})`}
                      </button>
                    </div>
                  )}

                  {effectiveQuizMode === 'quick10' && (
                    <button
                      type="button"
                      onClick={() => {
                        playGameSound('click', soundEnabled);
                        setQSeed(generateChallengeSeed());
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-semibold text-gray-700 dark:text-slate-300 hover:border-flag-500/50 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Shuffle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {lang === 'bn'
                          ? `প্রশ্ন সেট বদলান (#${formatNumber(qSeed % 1000, 'bn')})`
                          : `Shuffle Set (#${qSeed % 1000})`}
                      </span>
                    </button>
                  )}
                </div>
              </>
            )}

            {/* Stat Duel Options */}
            {game === 'duel' && (
              <>
                <div className="md:col-span-4 space-y-2">
                  <label
                    htmlFor="challenge-duel-cat"
                    className="text-xs font-semibold text-gray-600 dark:text-slate-400 block"
                  >
                    {lang === 'bn' ? 'স্ট্যাট বিভাগ' : 'Stat Category'}
                  </label>
                  <select
                    id="challenge-duel-cat"
                    value={duelCat}
                    onChange={(e) => setDuelCat(e.target.value as StatDuelCategory)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-sm text-gray-900 dark:text-white"
                  >
                    {duelCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {lang === 'bn' ? c.labelBn : c.labelEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2 space-y-2">
                  <label
                    htmlFor="challenge-duel-fmt"
                    className="text-xs font-semibold text-gray-600 dark:text-slate-400 block"
                  >
                    {lang === 'bn' ? 'ফরম্যাট' : 'Format'}
                  </label>
                  <select
                    id="challenge-duel-fmt"
                    value={duelFmt}
                    onChange={(e) => setDuelFmt(e.target.value as StatDuelFormat)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-sm text-gray-900 dark:text-white"
                  >
                    {duelFormats.map((f) => (
                      <option key={f} value={f}>
                        {f === 'All' ? (lang === 'bn' ? 'সব' : 'All') : f}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2 space-y-2">
                  <label
                    htmlFor="challenge-duel-target"
                    className="text-xs font-semibold text-gray-600 dark:text-slate-400 block"
                  >
                    {lang === 'bn' ? 'লক্ষ্য স্ট্রিক' : 'Streak'}
                  </label>
                  <input
                    id="challenge-duel-target"
                    type="number"
                    min={1}
                    max={200}
                    value={duelTarget}
                    onChange={(e) =>
                      setDuelTarget(Math.max(1, Math.min(200, Number(e.target.value) || 1)))
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-sm font-bold tabular-nums text-gray-900 dark:text-white"
                  />
                </div>
              </>
            )}

            {/* Tigers Grid Options */}
            {game === 'grid' && (
              <>
                <div className="md:col-span-5 space-y-2">
                  <label
                    htmlFor="challenge-grid-board"
                    className="text-xs font-semibold text-gray-600 dark:text-slate-400 block"
                  >
                    {lang === 'bn' ? 'গ্রিড বোর্ড' : 'Grid Board'}
                  </label>
                  <select
                    id="challenge-grid-board"
                    value={boardId}
                    onChange={(e) => setBoardId(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-sm text-gray-900 dark:text-white"
                  >
                    {TIGERS_GRID_BOARDS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {lang === 'bn' ? b.titleBn : b.titleEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-3 space-y-2">
                  <label
                    htmlFor="challenge-grid-target"
                    className="text-xs font-semibold text-gray-600 dark:text-slate-400 block"
                  >
                    {lang === 'bn' ? 'লক্ষ্য পয়েন্ট' : 'Points to Beat'}
                  </label>
                  <input
                    id="challenge-grid-target"
                    type="number"
                    min={100}
                    max={2100}
                    step={50}
                    value={gridTarget}
                    onChange={(e) =>
                      setGridTarget(Math.max(100, Math.min(2100, Number(e.target.value) || 100)))
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-sm font-bold tabular-nums text-gray-900 dark:text-white"
                  />
                </div>
              </>
            )}

            {/* Guess / Daily Options */}
            {(game === 'guess' || game === 'daily') && (
              <>
                <div className="md:col-span-4 space-y-2">
                  <label
                    htmlFor="challenge-guess-tries"
                    className="text-xs font-semibold text-gray-600 dark:text-slate-400 block"
                  >
                    {lang === 'bn' ? 'কত চেষ্টায় সমাধান করেছেন? (১–৬)' : 'Tries to Beat (1–6)'}
                  </label>
                  <input
                    id="challenge-guess-tries"
                    type="number"
                    min={1}
                    max={6}
                    value={guessTries}
                    onChange={(e) =>
                      setGuessTries(Math.max(1, Math.min(6, Number(e.target.value) || 1)))
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-sm font-bold tabular-nums text-gray-900 dark:text-white"
                  />
                </div>

                {game === 'guess' && (
                  <div className="md:col-span-4 flex items-end">
                    <button
                      type="button"
                      onClick={() => {
                        playGameSound('click', soundEnabled);
                        setMysterySeedIdx((prev) => prev + 1 + Math.floor(Math.random() * 17));
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs font-bold text-gray-700 dark:text-slate-200 hover:border-flag-500/50 cursor-pointer whitespace-nowrap"
                    >
                      <Shuffle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {lang === 'bn'
                          ? 'নতুন গোপন ক্রিকেটার বেছে নিন'
                          : 'Shuffle Mystery Tiger'}
                      </span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* 3. Live Share Link Preview & Actions */}
          <div className="pt-4 border-t border-gray-100 dark:border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <input
                type="text"
                readOnly
                value={challengeUrl}
                onFocus={(e) => e.currentTarget.select()}
                aria-label={lang === 'bn' ? 'শেয়ারযোগ্য চ্যালেঞ্জ লিঙ্ক' : 'Shareable challenge link'}
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 text-xs font-mono text-gray-600 dark:text-slate-300 truncate focus:outline-none"
              />

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    copied
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-100 hover:border-flag-500 dark:hover:border-emerald-400'
                  }`}
                >
                  {copied ? (
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {copied
                      ? lang === 'bn'
                        ? 'কপি হয়েছে'
                        : 'Copied'
                      : lang === 'bn'
                        ? 'লিঙ্ক কপি'
                        : 'Copy Link'}
                  </span>
                </button>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playGameSound('share', soundEnabled)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
                </a>

                <Link
                  to={challengePath}
                  onClick={() => {
                    playGameSound('click', soundEnabled);
                    setExpanded(false);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'নিজে খেলুন' : 'Play Link'}</span>
                </Link>
              </div>
            </div>

            <p className="text-xs text-gray-500 dark:text-slate-400">
              {game === 'quiz' && effectiveQuizMode === 'quick10'
                ? lang === 'bn'
                  ? 'এই লিঙ্কটি খুললে আপনার বন্ধু হুবহু একই ১০টি প্রশ্ন পাবেন এবং শেষে দুইজনের স্কোর তুলনা হবে।'
                  : 'Friends who open this link get the exact same 10 questions and an instant score comparison.'
                : game === 'guess'
                  ? lang === 'bn'
                    ? 'আপনার বন্ধু ঠিক একই গোপন বাংলাদেশি ক্রিকেটারকে ধরার চেষ্টা করবেন — নামটি লিঙ্কে গোপন রাখা হয়েছে।'
                    : 'Your friend will guess the exact same hidden Bangladesh cricketer — the name stays masked in the link.'
                  : lang === 'bn'
                    ? 'কোনো লগইন বা ডেটাবেস লাগে না — লিঙ্কটি সরাসরি হোয়াটসঅ্যাপ, মেসেঞ্জার বা যেকোনো চ্যাটে শেয়ার করুন।'
                    : 'No login required — share directly on WhatsApp, Messenger, or group chats to compare scores.'}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
