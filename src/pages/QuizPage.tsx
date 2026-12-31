import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Trophy,
  Star,
  CheckCircle,
  XCircle,
  ArrowRight,
  Brain,
  RotateCcw,
  History,
  BookOpen,
  Zap,
  Clock,
  Lightbulb,
  Cloud,
  Send,
  Check,
  Target,
  Trash2,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import QuizLeaderboard from '../components/QuizLeaderboard';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { useFanSync } from '../contexts/FanSyncContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTrackEvent } from '../hooks/useTrackEvent';
import { formatNumber, getLocalizedQuizText } from '../i18n/translations';
import {
  DEFAULT_QUIZ_QUESTIONS,
  QUIZ_CATEGORIES,
  QuizQuestionItem,
  getDefaultQuizMeta,
} from '../data/defaultQuiz';
import {
  QUIZ_BEST_CHANGED_EVENT,
  QuizBestMap,
  QuizBestRecord,
  QuizCategoryFilter,
  QuizDifficulty,
  QuizMode,
  makeQuizBestKey,
  readQuizBestScores,
  writeQuizBestScores,
} from '../utils/quizStorage';
import { recordDailyMissionComplete } from '../utils/dailyStreakLoop';
import {
  recordQuizRound,
  useQuizProgress,
} from '../services/fanActivityProgress';
import FriendChallengeBanner from '../components/FriendChallengeBanner';
import FriendChallengeActions from '../components/FriendChallengeActions';
import ChallengeLinkGenerator from '../components/ChallengeLinkGenerator';
import {
  FriendChallengePayload,
  decodeChallengePayload,
  generateChallengeSeed,
  seededShuffle,
} from '../utils/challengeLinks';

type QuizState = 'START' | 'QUESTION' | 'RESULTS';

const BLITZ_SECONDS_PER_QUESTION = 15;
const TIMEOUT_SENTINEL = '__TIMEOUT__';

export default function QuizPage() {
  const { quizQuestions: rawQuizQuestions } = useData();
  const { signInWithGoogle, authReady } = useAuth();
  const { isSignedIn, leaderboardOptIn, publishQuizScore } = useFanSync();
  const { lang, t } = useLanguage();
  const { track } = useTrackEvent();
  const [state, setState] = useState<QuizState>('START');
  const [searchParams, setSearchParams] = useSearchParams();

  const parseCatParam = (raw: string | null): QuizCategoryFilter => {
    if (
      raw === 'world-cups' ||
      raw === 'womens-tigers' ||
      raw === 'test-history' ||
      raw === 'captains'
    ) {
      return raw;
    }
    return 'all';
  };
  const parseDiffParam = (raw: string | null): QuizDifficulty =>
    raw === 'blitz' ? 'blitz' : 'standard';
  const parseModeParam = (raw: string | null): QuizMode =>
    raw === 'quick10' ? 'quick10' : 'all';

  const [categoryFilter, setCategoryFilter] = useState<QuizCategoryFilter>(() =>
    parseCatParam(searchParams.get('cat'))
  );
  const [quizMode, setQuizMode] = useState<QuizMode>(() =>
    parseModeParam(searchParams.get('mode'))
  );
  const [difficulty, setDifficulty] = useState<QuizDifficulty>(() =>
    parseDiffParam(searchParams.get('diff'))
  );
  const [reviewFilter, setReviewFilter] = useState<'all' | 'correct' | 'missed'>('all');

  const [activeCategory, setActiveCategory] = useState<QuizCategoryFilter>('all');
  const [activeMode, setActiveMode] = useState<QuizMode>('all');
  const [activeDifficulty, setActiveDifficulty] = useState<QuizDifficulty>('standard');
  const [activeQuestions, setActiveQuestions] = useState<QuizQuestionItem[] | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [timeLeft, setTimeLeft] = useState(BLITZ_SECONDS_PER_QUESTION);
  const [userAnswers, setUserAnswers] = useState<
    { questionIndex: number; selectedOption: string; isCorrect: boolean }[]
  >([]);
  const [bestByKey, setBestByKey] = useState<QuizBestMap>(() => readQuizBestScores());
  const { passport } = useFanSync();
  const [postingScore, setPostingScore] = useState(false);
  const [scorePosted, setScorePosted] = useState(false);
  const [leaderboardVersion, setLeaderboardVersion] = useState(0);
  const [activeSeed, setActiveSeed] = useState<number>(() => generateChallengeSeed());
  const [isMissedPractice, setIsMissedPractice] = useState(false);
  const appliedChallengeRef = useRef<string | null>(null);
  const {
    progress: quizProgress,
    averagePct: quizAvgPct,
    missedCount: quizMissedCount,
    clearHistory: clearQuizHistory,
    clearMissed: clearQuizMissed,
  } = useQuizProgress();

  const updateQuizUrlParams = useCallback(
    (next: { cat?: QuizCategoryFilter; diff?: QuizDifficulty; mode?: QuizMode }) => {
      const params = new URLSearchParams(searchParams);
      if (next.cat !== undefined) {
        if (next.cat === 'all') params.delete('cat');
        else params.set('cat', next.cat);
      }
      if (next.diff !== undefined) {
        if (next.diff === 'standard') params.delete('diff');
        else params.set('diff', next.diff);
      }
      if (next.mode !== undefined) {
        if (next.mode === 'all') params.delete('mode');
        else params.set('mode', next.mode);
      }
      setSearchParams(params, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const selectCategory = (cat: QuizCategoryFilter) => {
    setCategoryFilter(cat);
    updateQuizUrlParams({ cat });
  };
  const selectDifficulty = (diff: QuizDifficulty) => {
    setDifficulty(diff);
    updateQuizUrlParams({ diff });
  };
  const selectQuizMode = (mode: QuizMode) => {
    setQuizMode(mode);
    updateQuizUrlParams({ mode });
  };
  const resetQuizFilters = () => {
    setCategoryFilter('all');
    setDifficulty('standard');
    setQuizMode('all');
    updateQuizUrlParams({ cat: 'all', diff: 'standard', mode: 'all' });
  };

  const rawChallengeParam = searchParams.get('ch');
  const incomingChallenge = useMemo(() => {
    const decoded = decodeChallengePayload(rawChallengeParam);
    return decoded && decoded.game === 'quiz' ? decoded : null;
  }, [rawChallengeParam]);

  const challengerDisplayName =
    passport.fanName && passport.fanName !== 'Tiger Fan'
      ? passport.fanName
      : lang === 'bn'
        ? 'টাইগার ফ্যান'
        : 'Tiger Fan';

  // Auto-apply topic, pace, and round mode when a friend quiz challenge link is opened
  useEffect(() => {
    if (!incomingChallenge || !rawChallengeParam) return;
    if (appliedChallengeRef.current === rawChallengeParam) return;
    appliedChallengeRef.current = rawChallengeParam;
    if (incomingChallenge.qCat) setCategoryFilter(incomingChallenge.qCat);
    if (incomingChallenge.qDiff) setDifficulty(incomingChallenge.qDiff);
    if (incomingChallenge.qMode) setQuizMode(incomingChallenge.qMode);
    if (incomingChallenge.qSeed) setActiveSeed(incomingChallenge.qSeed);
    setState('START');
  }, [incomingChallenge, rawChallengeParam]);

  const handleDismissChallenge = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('ch');
    setSearchParams(next, { replace: true });
    appliedChallengeRef.current = null;
  };

  useEffect(() => {
    const syncBest = () => {
      setBestByKey(readQuizBestScores());
    };
    window.addEventListener(QUIZ_BEST_CHANGED_EVENT, syncBest);
    window.addEventListener('storage', syncBest);
    return () => {
      window.removeEventListener(QUIZ_BEST_CHANGED_EVENT, syncBest);
      window.removeEventListener('storage', syncBest);
    };
  }, []);

  const enrichedQuestions = useMemo(() => {
    // If Firestore was seeded prior to quiz-21..24, transparently include missing built-in questions
    const isLegacyBuiltInSeedOnly =
      rawQuizQuestions.length === 20 &&
      rawQuizQuestions.every((q) => {
        const match = /^quiz-(\d+)$/.exec(q.id);
        return Boolean(match && Number(match[1]) <= 20);
      });

    const combined = isLegacyBuiltInSeedOnly
      ? [
          ...rawQuizQuestions,
          ...DEFAULT_QUIZ_QUESTIONS.filter(
            (defQ) => !rawQuizQuestions.some((rawQ) => rawQ.id === defQ.id)
          ),
        ]
      : rawQuizQuestions;

    return combined
      .map((q) => {
        const meta = getDefaultQuizMeta(q.id);
        return {
          ...q,
          category: q.category || meta?.category,
          explanationEn: q.explanationEn?.trim() || meta?.explanationEn || '',
          explanationBn: q.explanationBn?.trim() || meta?.explanationBn || '',
        };
      })
      .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
  }, [rawQuizQuestions]);

  const categoryCounts = useMemo(() => {
    const counts: Record<QuizCategoryFilter, number> = {
      all: enrichedQuestions.length,
      'world-cups': 0,
      'womens-tigers': 0,
      'test-history': 0,
      captains: 0,
    };
    for (const q of enrichedQuestions) {
      if (q.category && q.category in counts) {
        counts[q.category] += 1;
      }
    }
    return counts;
  }, [enrichedQuestions]);

  const filteredQuestions = useMemo(() => {
    if (categoryFilter === 'all') return enrichedQuestions;
    return enrichedQuestions.filter((q) => q.category === categoryFilter);
  }, [enrichedQuestions, categoryFilter]);

  const missedQuestionsPool = useMemo(() => {
    if (quizProgress.missedIds.length === 0) return [];
    const missedSet = new Set(quizProgress.missedIds);
    return enrichedQuestions.filter((q) => missedSet.has(q.id));
  }, [enrichedQuestions, quizProgress.missedIds]);

  const effectiveSelectedMode: QuizMode =
    filteredQuestions.length > 10 ? quizMode : 'all';

  const QUIZ_QUESTIONS = activeQuestions ?? filteredQuestions;
  const currentQuestion = QUIZ_QUESTIONS[currentQuestionIndex];

  const getCategoryLabel = useCallback(
    (cat: QuizCategoryFilter): string => {
      switch (cat) {
        case 'world-cups':
          return t.quizPage.catWorldCups;
        case 'womens-tigers':
          return t.quizPage.catWomensTigers;
        case 'test-history':
          return t.quizPage.catTestHistory;
        case 'captains':
          return t.quizPage.catCaptains;
        default:
          return t.quizPage.allCategories;
      }
    },
    [t]
  );

  const getLocalizedExplanation = useCallback(
    (q: QuizQuestionItem): string => {
      const meta = getDefaultQuizMeta(q.id);
      const enText = q.explanationEn?.trim() || meta?.explanationEn || '';
      const bnText = q.explanationBn?.trim() || meta?.explanationBn || '';
      if (lang === 'bn') {
        return bnText || enText;
      }
      return enText || bnText;
    },
    [lang]
  );

  const handleStartQuiz = (modeOverride?: QuizMode, practiceMissed = false) => {
    const useMissedPool = practiceMissed && missedQuestionsPool.length > 0;
    const pool = useMissedPool
      ? missedQuestionsPool
      : filteredQuestions.length > 0
        ? filteredQuestions
        : enrichedQuestions;
    const mode: QuizMode = useMissedPool
      ? 'all'
      : pool.length > 10
        ? (modeOverride ?? effectiveSelectedMode)
        : 'all';
    const useChallengeSeed = !useMissedPool && Boolean(incomingChallenge?.qSeed && mode === 'quick10');
    const roundSeed = useChallengeSeed ? incomingChallenge!.qSeed! : generateChallengeSeed();
    let selected = pool;
    if (!useMissedPool && mode === 'quick10' && pool.length > 10) {
      selected = seededShuffle(pool, roundSeed).slice(0, 10);
    }

    setIsMissedPractice(useMissedPool);
    setActiveSeed(roundSeed);
    setActiveCategory(useMissedPool ? 'all' : categoryFilter);
    setActiveMode(mode);
    setActiveDifficulty(difficulty);
    setActiveQuestions(selected);
    setState('QUESTION');
    setCurrentQuestionIndex(0);
    setScore(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setTimeLeft(BLITZ_SECONDS_PER_QUESTION);
    setUserAnswers([]);
    setReviewFilter('all');
    setScorePosted(false);
    setPostingScore(false);
    track('quiz_start', {
      mode,
      difficulty,
      category: useMissedPool ? 'missed-review' : categoryFilter,
      total: selected.length,
    });
  };

  const lockAnswer = useCallback(
    (option: string) => {
      if (isAnswered || !currentQuestion) return;

      const isCorrect = option !== TIMEOUT_SENTINEL && option === currentQuestion.answer;
      setSelectedOption(option);
      setIsAnswered(true);

      if (isCorrect) {
        setScore((prev) => prev + 1);
      }

      setUserAnswers((prev) => {
        if (prev.some((a) => a.questionIndex === currentQuestionIndex)) {
          return prev;
        }
        return [
          ...prev,
          {
            questionIndex: currentQuestionIndex,
            selectedOption: option,
            isCorrect,
          },
        ];
      });
    },
    [isAnswered, currentQuestion, currentQuestionIndex]
  );

  // Blitz countdown timer
  useEffect(() => {
    if (state !== 'QUESTION' || activeDifficulty !== 'blitz' || isAnswered) {
      return;
    }

    if (timeLeft <= 0) {
      lockAnswer(TIMEOUT_SENTINEL);
      return;
    }

    const timerId = window.setTimeout(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearTimeout(timerId);
  }, [state, activeDifficulty, isAnswered, timeLeft, lockAnswer]);

  const handleOptionClick = (option: string) => {
    lockAnswer(option);
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < QUIZ_QUESTIONS.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      setTimeLeft(BLITZ_SECONDS_PER_QUESTION);
    } else {
      const total = QUIZ_QUESTIONS.length;
      const pct = total > 0 ? Math.round((score / total) * 100) : 0;

      // Save local round history & update missed-questions practice queue (zero Firestore)
      const correctQuestionIds: string[] = [];
      const missedQuestionIds: string[] = [];
      QUIZ_QUESTIONS.forEach((q, idx) => {
        const ans = userAnswers.find((a) => a.questionIndex === idx);
        if (ans?.isCorrect) correctQuestionIds.push(q.id);
        else missedQuestionIds.push(q.id);
      });
      recordQuizRound({
        category: activeCategory,
        mode: activeMode,
        difficulty: activeDifficulty,
        score,
        total,
        pct,
        correctQuestionIds,
        missedQuestionIds,
        isMissedPractice,
      });

      if (!isMissedPractice) {
        const candidate: QuizBestRecord = { score, total, pct };
        const bestKey = makeQuizBestKey(activeCategory, activeMode, activeDifficulty);
        const prevModeBest = bestByKey[bestKey];
        if (
          !prevModeBest ||
          pct > prevModeBest.pct ||
          (pct === prevModeBest.pct && score > prevModeBest.score)
        ) {
          const updatedBest: QuizBestMap = { ...bestByKey, [bestKey]: candidate };
          setBestByKey(updatedBest);
          writeQuizBestScores(updatedBest, true);
        }
      }
      track('quiz_complete', { score, total });
      recordDailyMissionComplete('grid_or_quiz');
      setState('RESULTS');

      // If signed in and opted into the community leaderboard, auto-post standard rounds
      if (!isMissedPractice && isSignedIn && leaderboardOptIn && total > 0) {
        setPostingScore(true);
        void publishQuizScore({
          category: activeCategory,
          mode: activeMode,
          difficulty: activeDifficulty,
          score,
          total,
          pct,
        })
          .then((ok) => {
            if (ok) {
              setScorePosted(true);
              setLeaderboardVersion((v) => v + 1);
            }
          })
          .finally(() => {
            setPostingScore(false);
          });
      }
    }
  };

  const handlePublishToLeaderboard = async (forceOptIn = false) => {
    const total = QUIZ_QUESTIONS.length;
    if (total <= 0 || postingScore) return;
    const pct = Math.round((score / total) * 100);
    setPostingScore(true);
    try {
      const ok = await publishQuizScore({
        category: activeCategory,
        mode: activeMode,
        difficulty: activeDifficulty,
        score,
        total,
        pct,
        forceOptIn,
      });
      if (ok) {
        setScorePosted(true);
        setLeaderboardVersion((v) => v + 1);
      }
    } finally {
      setPostingScore(false);
    }
  };

  const getPerformanceLabel = () => {
    const pct = QUIZ_QUESTIONS.length > 0 ? score / QUIZ_QUESTIONS.length : 0;
    if (pct >= 0.85) return t.quizPage.perfLegend;
    if (pct >= 0.65) return t.quizPage.perfOutstanding;
    if (pct >= 0.45) return t.quizPage.perfGood;
    if (pct >= 0.25) return t.quizPage.perfLearning;
    return t.quizPage.perfStart;
  };

  const getScoreColor = () => {
    const pct = QUIZ_QUESTIONS.length > 0 ? score / QUIZ_QUESTIONS.length : 0;
    if (pct >= 0.65) return 'text-[#006a4e] dark:text-emerald-400';
    if (pct >= 0.4) return 'text-amber-500 dark:text-amber-400';
    return 'text-[#f42a41] dark:text-rose-400';
  };

  const localizedCurrentQuestion = currentQuestion
    ? getLocalizedQuizText(currentQuestion.id, currentQuestion.question, '', lang, {
        questionBn: currentQuestion.questionBn,
      }).question
    : '';

  const currentFact = currentQuestion ? getLocalizedExplanation(currentQuestion) : '';
  const startBestKey = makeQuizBestKey(categoryFilter, effectiveSelectedMode, difficulty);
  const startBestRecord = bestByKey[startBestKey];
  const activeBestKey = makeQuizBestKey(activeCategory, activeMode, activeDifficulty);
  const activeBestRecord = bestByKey[activeBestKey];

  const availableCategoryFilters: QuizCategoryFilter[] = [
    'all',
    ...QUIZ_CATEGORIES.filter((cat) => categoryCounts[cat] > 0),
  ];

  const plannedQuestionCount =
    effectiveSelectedMode === 'quick10' && filteredQuestions.length > 10
      ? 10
      : filteredQuestions.length;

  const getCategoryBestPct = useCallback(
    (cat: QuizCategoryFilter): number | null => {
      const candidates: QuizBestRecord[] = [];
      (['all', 'quick10'] as QuizMode[]).forEach((m) => {
        (['standard', 'blitz'] as QuizDifficulty[]).forEach((d) => {
          const rec = bestByKey[makeQuizBestKey(cat, m, d)];
          if (rec) candidates.push(rec);
        });
      });
      if (candidates.length === 0) return null;
      return Math.max(...candidates.map((c) => c.pct));
    },
    [bestByKey]
  );

  const hasNonDefaultFilters =
    categoryFilter !== 'all' || difficulty !== 'standard' || quizMode !== 'all';

  const correctAnswerCount = useMemo(
    () => userAnswers.filter((a) => a.isCorrect).length,
    [userAnswers]
  );
  const missedAnswerCount = Math.max(0, QUIZ_QUESTIONS.length - correctAnswerCount);

  return (
    <div className="bg-gray-50 dark:bg-slate-950 min-h-screen pb-20">
      <SEOHead
        title={t.quizPage.seoTitle}
        description={`${enrichedQuestions.length} ${t.quizPage.subtitleSuffix}`}
      />

      {/* Hero Header */}
      <div className="bg-flag-500 dark:bg-[#043628] py-14 md:py-20 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center space-x-2 bg-white/10 px-4 py-1.5 rounded-full border border-white/20 mb-5"
          >
            <Brain className="w-3.5 h-3.5 text-flag-gold-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-white/90">
              {t.quizPage.badge}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-4xl md:text-6xl font-extrabold text-white uppercase tracking-tight leading-tight mb-4"
          >
            {t.quizPage.titlePrefix}{' '}
            <span className="text-flag-gold-400">{t.quizPage.titleHighlight}</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-base md:text-lg text-white/80 font-medium max-w-xl mx-auto tabular-nums"
          >
            {formatNumber(enrichedQuestions.length, lang)} {t.quizPage.subtitleSuffix}
          </motion.p>
        </div>

        {/* Decorative Background */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 opacity-10 pointer-events-none">
          <Brain className="w-96 h-96 text-white" />
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 -mt-10 relative z-20 space-y-6">
        {incomingChallenge && (
          <FriendChallengeBanner
            challenge={incomingChallenge}
            playerResult={
              state === 'RESULTS'
                ? { score, total: QUIZ_QUESTIONS.length }
                : null
            }
            rematchPayload={
              state === 'RESULTS'
                ? ({
                    v: 1,
                    game: 'quiz',
                    from: challengerDisplayName,
                    score,
                    total: QUIZ_QUESTIONS.length,
                    qCat: activeCategory,
                    qDiff: activeDifficulty,
                    qMode: activeMode,
                    qSeed: activeMode === 'quick10' ? activeSeed : undefined,
                  } as FriendChallengePayload)
                : null
            }
            onDismiss={handleDismissChallenge}
          />
        )}

        <AnimatePresence mode="wait">
          {state === 'START' && (
            <motion.div
              key="start"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-10 shadow-sm border border-gray-100 dark:border-slate-800 text-center">
              <div className="w-16 h-16 bg-flag-50 dark:bg-emerald-950/60 rounded-2xl flex items-center justify-center mx-auto mb-5">
                <Trophy className="w-8 h-8 text-flag-500 dark:text-emerald-400" />
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight mb-6">
                {t.quizPage.readyTitle}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div className="bg-gray-50 dark:bg-slate-800/70 p-4 rounded-2xl border border-gray-100 dark:border-slate-800">
                  <Brain className="w-6 h-6 text-[#006a4e] dark:text-emerald-400 mx-auto mb-2" />
                  <p className="text-[10px] font-black text-gray-500 dark:text-slate-400 uppercase tracking-widest tabular-nums">
                    {formatNumber(plannedQuestionCount, lang)} {t.quizPage.questionsLabel}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-slate-800/70 p-4 rounded-2xl border border-gray-100 dark:border-slate-800">
                  <History className="w-6 h-6 text-[#006a4e] dark:text-emerald-400 mx-auto mb-2" />
                  <p className="text-[10px] font-black text-gray-500 dark:text-slate-400 uppercase tracking-widest">
                    {t.quizPage.cricketHistory}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-slate-800/70 p-4 rounded-2xl border border-gray-100 dark:border-slate-800">
                  <Star className="w-6 h-6 text-[#006a4e] dark:text-emerald-400 mx-auto mb-2" />
                  <p className="text-[10px] font-black text-gray-500 dark:text-slate-400 uppercase tracking-widest">
                    {t.quizPage.instantResults}
                  </p>
                </div>
              </div>

              {/* Category Filter */}
              <div className="mb-7 text-left">
                <div className="flex items-center justify-center gap-3 mb-3">
                  <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-400">
                    {t.quizPage.categoryLabel}
                  </p>
                  {hasNonDefaultFilters && (
                    <button
                      type="button"
                      onClick={resetQuizFilters}
                      className="text-[10px] font-black uppercase tracking-wider text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      {lang === 'bn' ? 'রিসেট' : 'Reset'}
                    </button>
                  )}
                </div>
                <div
                  className="flex flex-wrap items-center justify-center gap-2"
                  role="group"
                  aria-label={t.quizPage.categoryLabel}
                >
                  {availableCategoryFilters.map((cat) => {
                    const active = categoryFilter === cat;
                    const bestPct = getCategoryBestPct(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => selectCategory(cat)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer tabular-nums ${
                          active
                            ? 'bg-[#006a4e] text-white border-[#006a4e] shadow-sm'
                            : 'bg-gray-50 dark:bg-slate-800/70 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-[#006a4e] dark:hover:border-emerald-400 hover:text-[#006a4e] dark:hover:text-emerald-400'
                        }`}
                      >
                        <span>
                          {getCategoryLabel(cat)} ({formatNumber(categoryCounts[cat], lang)})
                        </span>
                        {bestPct !== null && (
                          <span
                            className={`text-[10px] font-black px-1.5 py-0.5 rounded-md ${
                              active
                                ? 'bg-white/20 text-white'
                                : 'bg-flag-50 dark:bg-emerald-950/70 text-flag-700 dark:text-emerald-300'
                            }`}
                          >
                            {formatNumber(bestPct, lang)}%
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Difficulty / Pace Selector */}
              <div className="mb-7 text-left">
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-400 mb-3 text-center">
                  {t.quizPage.difficultyLabel}
                </p>
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg mx-auto"
                  role="group"
                  aria-label={t.quizPage.difficultyLabel}
                >
                  <button
                    type="button"
                    onClick={() => selectDifficulty('standard')}
                    className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-3 ${
                      difficulty === 'standard'
                        ? 'border-[#006a4e] dark:border-emerald-500 bg-flag-50/70 dark:bg-emerald-950/60'
                        : 'border-gray-100 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/60 hover:border-gray-200 dark:hover:border-slate-700'
                    }`}
                  >
                    <BookOpen
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        difficulty === 'standard' ? 'text-[#006a4e] dark:text-emerald-400' : 'text-gray-400 dark:text-slate-500'
                      }`}
                    />
                    <div>
                      <p className="text-xs font-black uppercase tracking-wide text-gray-900 dark:text-slate-100">
                        {t.quizPage.standardMode}
                      </p>
                      <p className="text-[11px] text-gray-500 dark:text-slate-400 mt-0.5">{t.quizPage.standardDesc}</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectDifficulty('blitz')}
                    className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-3 ${
                      difficulty === 'blitz'
                        ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/50'
                        : 'border-gray-100 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/60 hover:border-gray-200 dark:hover:border-slate-700'
                    }`}
                  >
                    <Zap
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        difficulty === 'blitz' ? 'text-amber-600 dark:text-amber-400' : 'text-gray-400 dark:text-slate-500'
                      }`}
                    />
                    <div>
                      <p className="text-xs font-black uppercase tracking-wide text-gray-900 dark:text-slate-100">
                        {t.quizPage.blitzMode}
                      </p>
                      <p className="text-[11px] text-gray-500 dark:text-slate-400 mt-0.5">{t.quizPage.blitzDesc}</p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Round Length Toggle */}
              {filteredQuestions.length > 10 && (
                <div
                  className="inline-flex items-center p-1 bg-gray-100 dark:bg-slate-800 rounded-xl mb-6"
                  role="group"
                  aria-label={t.quizPage.questionsLabel}
                >
                  <button
                    type="button"
                    onClick={() => selectQuizMode('all')}
                    className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer tabular-nums ${
                      effectiveSelectedMode === 'all'
                        ? 'bg-[#006a4e] text-white shadow-sm'
                        : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    {t.quizPage.allQuestionsMode} ({formatNumber(filteredQuestions.length, lang)})
                  </button>
                  <button
                    type="button"
                    onClick={() => selectQuizMode('quick10')}
                    className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer tabular-nums ${
                      effectiveSelectedMode === 'quick10'
                        ? 'bg-[#006a4e] text-white shadow-sm'
                        : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    {t.quizPage.quickMixMode} ({formatNumber(10, lang)})
                  </button>
                </div>
              )}

              {/* Quick Topic Launch Presets */}
              <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
                {missedQuestionsPool.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleStartQuiz('all', true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px] font-bold hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors cursor-pointer tabular-nums"
                  >
                    <Target className="w-3 h-3" aria-hidden="true" />
                    <span>
                      {lang === 'bn'
                        ? `ভুল প্রশ্ন অনুশীলন (${formatNumber(missedQuestionsPool.length, 'bn')})`
                        : `Retry Missed (${missedQuestionsPool.length})`}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('all');
                    setDifficulty('blitz');
                    setQuizMode('quick10');
                    updateQuizUrlParams({ cat: 'all', diff: 'blitz', mode: 'quick10' });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[11px] font-bold hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors cursor-pointer"
                >
                  <Zap className="w-3 h-3" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'কুইক ১০ ব্লিটজ' : 'Quick 10 Blitz'}</span>
                </button>
                <Link
                  to="/daily"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 text-[11px] font-bold hover:border-[#006a4e] dark:hover:border-emerald-400 transition-colors"
                >
                  <span>{lang === 'bn' ? 'দৈনিক চ্যালেঞ্জ' : 'Daily Challenge'}</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </Link>
                <Link
                  to="/games"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 text-[11px] font-bold hover:border-[#006a4e] dark:hover:border-emerald-400 transition-colors"
                >
                  <span>{lang === 'bn' ? 'মিনি গেমস আর্কেড' : 'Mini-Games Arcade'}</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </Link>
              </div>

              {startBestRecord && (
                <p className="text-xs font-bold text-gray-500 dark:text-slate-400 mb-6 tabular-nums">
                  {t.quizPage.personalBest}{' '}
                  <span className="text-[#006a4e] dark:text-emerald-400">
                    {formatNumber(startBestRecord.score, lang)}/
                    {formatNumber(startBestRecord.total, lang)} (
                    {formatNumber(startBestRecord.pct, lang)}%)
                  </span>
                </p>
              )}

                <button
                  onClick={() => handleStartQuiz(undefined, false)}
                  disabled={filteredQuestions.length === 0}
                  className="w-full py-5 bg-[#006a4e] text-white rounded-2xl font-black uppercase tracking-widest hover:bg-[#005a42] transition-all shadow-lg hover:shadow-xl active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  {t.quizPage.startQuiz}
                </button>
              </div>

              {/* Local Progress, Pass Streak & Recent Rounds (zero Firestore) */}
              {(quizProgress.history.length > 0 || quizMissedCount > 0) && (
                <section
                  aria-label={lang === 'bn' ? 'সাম্প্রতিক কুইজ ইতিহাস' : 'Recent Quiz History'}
                  className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 shadow-sm border border-gray-100 dark:border-slate-800 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
                    <div>
                      <h3 className="text-sm font-black uppercase tracking-wider text-gray-900 dark:text-slate-100">
                        {lang === 'bn' ? 'আপনার স্থানীয় কুইজ অগ্রগতি' : 'Your Recent Rounds & Streak'}
                      </h3>
                      <p className="text-[11px] text-gray-500 dark:text-slate-400">
                        {lang === 'bn'
                          ? '৭০% বা বেশি স্কোরে পাসের ধারা বাড়ে — কেবল এই ডিভাইসে সংরক্ষিত।'
                          : 'Score 70%+ to build your pass streak. Stored locally on this device.'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {quizMissedCount > 0 && (
                        <button
                          type="button"
                          onClick={clearQuizMissed}
                          className="text-[11px] font-bold text-gray-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                        >
                          {lang === 'bn' ? 'ভুল তালিকা মুছুন' : 'Clear Missed'}
                        </button>
                      )}
                      {quizProgress.history.length > 0 && (
                        <button
                          type="button"
                          onClick={clearQuizHistory}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                          <span>{lang === 'bn' ? 'ইতিহাস মুছুন' : 'Clear History'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="rounded-xl bg-gray-50 dark:bg-slate-800/70 p-3">
                      <div className="text-lg font-black text-[#006a4e] dark:text-emerald-400 tabular-nums">
                        {formatNumber(quizProgress.passStreak, lang)}
                      </div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                        {lang === 'bn' ? 'পাস ধারা' : 'Pass Streak'}
                      </div>
                    </div>
                    <div className="rounded-xl bg-gray-50 dark:bg-slate-800/70 p-3">
                      <div className="text-lg font-black text-gray-900 dark:text-white tabular-nums">
                        {formatNumber(quizAvgPct, lang)}%
                      </div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                        {lang === 'bn' ? 'গড় নির্ভুলতা' : 'Avg Accuracy'}
                      </div>
                    </div>
                    <div className="rounded-xl bg-gray-50 dark:bg-slate-800/70 p-3">
                      <div className="text-lg font-black text-rose-600 dark:text-rose-400 tabular-nums">
                        {formatNumber(quizMissedCount, lang)}
                      </div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                        {lang === 'bn' ? 'বাকি ভুল প্রশ্ন' : 'Missed Queue'}
                      </div>
                    </div>
                  </div>

                  {quizProgress.history.length > 0 && (
                    <div className="space-y-1.5">
                      {quizProgress.history.slice(0, 5).map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-gray-50/80 dark:bg-slate-800/40 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0 flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                item.pct >= 70 ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}
                            />
                            <span className="font-bold text-gray-800 dark:text-slate-200 truncate">
                              {item.isMissedPractice
                                ? lang === 'bn'
                                  ? 'ভুল প্রশ্ন অনুশীলন'
                                  : 'Missed Review'
                                : getCategoryLabel(item.category)}
                            </span>
                            <span className="text-[10px] font-semibold uppercase text-gray-400 dark:text-slate-500 shrink-0">
                              {item.difficulty === 'blitz'
                                ? lang === 'bn'
                                  ? 'ব্লিটজ'
                                  : 'Blitz'
                                : lang === 'bn'
                                  ? 'স্ট্যান্ডার্ড'
                                  : 'Std'}
                            </span>
                          </div>
                          <span className="font-black text-gray-900 dark:text-white tabular-nums shrink-0">
                            {formatNumber(item.score, lang)}/{formatNumber(item.total, lang)} ({formatNumber(item.pct, lang)}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              <ChallengeLinkGenerator
                defaultGame="quiz"
                initialQuizCategory={categoryFilter}
                initialQuizDifficulty={difficulty}
                initialQuizMode={effectiveSelectedMode}
                initialQuizTotal={plannedQuestionCount}
                initialQuizScore={startBestRecord?.score}
              />

              <QuizLeaderboard
                defaultCategory={categoryFilter}
                refreshTrigger={leaderboardVersion}
              />
            </motion.div>
          )}

          {state === 'QUESTION' && currentQuestion && (
            <motion.div
              key={`question-${currentQuestion.id}-${currentQuestionIndex}`}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              {/* Progress Bar & Blitz Timer */}
              <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800">
                <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
                  <div className="flex items-center gap-2 text-[10px] font-black text-gray-400 dark:text-slate-400 uppercase tracking-widest tabular-nums">
                    <span>
                      {t.quizPage.questionWord} {formatNumber(currentQuestionIndex + 1, lang)}{' '}
                      {t.quizPage.ofWord} {formatNumber(QUIZ_QUESTIONS.length, lang)}
                    </span>
                    {currentQuestion.category && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#006a4e] dark:text-emerald-400">
                          {getCategoryLabel(currentQuestion.category)}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    {activeDifficulty === 'blitz' && (
                      <div
                        className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black tabular-nums border ${
                          timeLeft <= 4 && !isAnswered
                            ? 'bg-red-50 dark:bg-rose-950/60 text-[#f42a41] dark:text-rose-400 border-red-200 dark:border-rose-800'
                            : timeLeft <= 7 && !isAnswered
                            ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                            : 'bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {formatNumber(timeLeft, lang)}
                          {t.quizPage.secondsShort}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center space-x-1.5 bg-flag-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full">
                      <Star className="w-3 h-3 text-[#006a4e] dark:text-emerald-400 fill-[#006a4e] dark:fill-emerald-400" />
                      <span className="text-xs font-black text-[#006a4e] dark:text-emerald-400 tabular-nums">
                        {t.quizPage.scoreLabel} {formatNumber(score, lang)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{
                      width: `${((currentQuestionIndex + 1) / QUIZ_QUESTIONS.length) * 100}%`,
                    }}
                    className="h-full bg-[#006a4e] dark:bg-emerald-400"
                  />
                </div>

                {activeDifficulty === 'blitz' && (
                  <div className="h-1 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden mt-2">
                    <div
                      className={`h-full transition-all duration-500 ${
                        timeLeft <= 4
                          ? 'bg-[#f42a41]'
                          : timeLeft <= 7
                          ? 'bg-amber-500'
                          : 'bg-amber-400'
                      }`}
                      style={{
                        width: `${(timeLeft / BLITZ_SECONDS_PER_QUESTION) * 100}%`,
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Question Card */}
              <div className="bg-white dark:bg-slate-900 p-6 sm:p-10 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800">
                <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 dark:text-slate-100 mb-6 leading-snug">
                  {localizedCurrentQuestion}
                </h2>

                {isAnswered && selectedOption === TIMEOUT_SENTINEL && (
                  <div className="mb-6 px-4 py-3 rounded-2xl bg-red-50 dark:bg-rose-950/60 border border-red-200 dark:border-rose-800 text-[#f42a41] dark:text-rose-300 flex items-center gap-2 text-xs font-black uppercase tracking-wider">
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>{t.quizPage.timeUpLabel}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4">
                  {currentQuestion.options.map((option, idx) => {
                    let buttonClass =
                      'bg-white dark:bg-slate-800/70 border-gray-100 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-[#006a4e] dark:hover:border-emerald-400 hover:bg-flag-50 dark:hover:bg-emerald-950/50';
                    let Icon = null;

                    if (isAnswered) {
                      if (option === currentQuestion.answer) {
                        buttonClass = 'bg-[#006a4e] border-[#006a4e] text-white';
                        Icon = CheckCircle;
                      } else if (option === selectedOption) {
                        buttonClass = 'bg-[#f42a41] border-[#f42a41] text-white';
                        Icon = XCircle;
                      } else {
                        buttonClass =
                          'bg-white dark:bg-slate-900 border-gray-100 dark:border-slate-800 text-gray-300 dark:text-slate-600 opacity-50';
                      }
                    }

                    const displayOption = getLocalizedQuizText(
                      currentQuestion.id,
                      currentQuestion.question,
                      option,
                      lang,
                      {
                        questionBn: currentQuestion.questionBn,
                        optionsBn: currentQuestion.optionsBn,
                        optionIndex: idx,
                      }
                    ).option;

                    return (
                      <motion.button
                        key={`${option}-${idx}`}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        disabled={isAnswered}
                        onClick={() => handleOptionClick(option)}
                        className={`flex items-center justify-between p-5 rounded-2xl border-2 font-bold text-left transition-all cursor-pointer disabled:cursor-default ${buttonClass}`}
                      >
                        <span>{displayOption}</span>
                        {Icon && <Icon className="w-5 h-5 flex-shrink-0" />}
                      </motion.button>
                    );
                  })}
                </div>

                <AnimatePresence>
                  {isAnswered && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-8 space-y-5"
                    >
                      {currentFact && (
                        <div className="p-5 rounded-2xl bg-flag-50/60 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-900/60 border-l-4 border-l-[#006a4e] dark:border-l-emerald-400 text-left">
                          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-[#006a4e] dark:text-emerald-400 mb-1.5">
                            <Lightbulb className="w-3.5 h-3.5" />
                            <span>{t.quizPage.historicalFactLabel}</span>
                          </div>
                          <p className="text-sm text-gray-700 dark:text-slate-200 leading-relaxed font-medium">
                            {currentFact}
                          </p>
                        </div>
                      )}

                      <button
                        onClick={handleNextQuestion}
                        className="w-full py-4 bg-gray-900 dark:bg-emerald-600 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-black dark:hover:bg-emerald-500 transition-all flex items-center justify-center space-x-2 cursor-pointer"
                      >
                        <span>
                          {currentQuestionIndex === QUIZ_QUESTIONS.length - 1
                            ? t.quizPage.seeResults
                            : t.quizPage.nextQuestion}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}

          {state === 'RESULTS' && (
            <motion.div
              key="results"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8"
            >
              {/* Score Card */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-10 shadow-sm border border-gray-100 dark:border-slate-800 text-center">
                <div className="w-16 h-16 bg-flag-50 dark:bg-emerald-950/60 rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <Trophy className="w-8 h-8 text-flag-500 dark:text-emerald-400" />
                </div>

                <p className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  {getCategoryLabel(activeCategory)} ·{' '}
                  {activeDifficulty === 'blitz' ? t.quizPage.blitzMode : t.quizPage.standardMode}
                </p>
                <p className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                  {t.quizPage.yourFinalScore}
                </p>
                <h2 className={`text-6xl sm:text-7xl font-extrabold mb-4 tabular-nums ${getScoreColor()}`}>
                  {formatNumber(score, lang)}{' '}
                  <span className="text-gray-300 dark:text-slate-700 text-3xl sm:text-4xl">
                    / {formatNumber(QUIZ_QUESTIONS.length, lang)}
                  </span>
                </h2>

                <p className="text-2xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight mb-4">
                  {getPerformanceLabel()}
                </p>

                {activeBestRecord && (
                  <p className="text-xs font-bold text-gray-500 dark:text-slate-400 mb-8 tabular-nums">
                    {t.quizPage.personalBest}{' '}
                    <span className="text-flag-500 dark:text-emerald-400">
                      {formatNumber(activeBestRecord.score, lang)}/
                      {formatNumber(activeBestRecord.total, lang)} (
                      {formatNumber(activeBestRecord.pct, lang)}%)
                    </span>
                  </p>
                )}

                {/* Optional Community Trivia Leaderboard Publish Box */}
                <div className="mb-6 p-4 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700/80 text-left">
                  {isSignedIn ? (
                    scorePosted ? (
                      <div className="flex items-center justify-between gap-3 text-xs font-bold text-flag-600 dark:text-emerald-400">
                        <span className="inline-flex items-center gap-2">
                          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{t.quizLeaderboard.postedBadge}</span>
                        </span>
                      </div>
                    ) : leaderboardOptIn ? (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <p className="text-xs font-medium text-gray-600 dark:text-slate-300">
                          {t.quizLeaderboard.subtitle}
                        </p>
                        <button
                          type="button"
                          onClick={() => void handlePublishToLeaderboard(false)}
                          disabled={postingScore}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                        >
                          <Send className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {postingScore
                              ? t.fanSync.syncingLabel
                              : t.quizLeaderboard.postScoreBtn}
                          </span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <p className="text-xs font-medium text-gray-600 dark:text-slate-300">
                          {t.fanSync.optInDesc}
                        </p>
                        <button
                          type="button"
                          onClick={() => void handlePublishToLeaderboard(true)}
                          disabled={postingScore}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                        >
                          <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {postingScore
                              ? t.fanSync.syncingLabel
                              : t.quizLeaderboard.optInAndPostBtn}
                          </span>
                        </button>
                      </div>
                    )
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs font-medium text-gray-600 dark:text-slate-300 leading-relaxed">
                        {t.quizLeaderboard.signInPrompt}
                      </p>
                      <button
                        type="button"
                        onClick={() => void signInWithGoogle()}
                        disabled={!authReady}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 hover:border-flag-500 dark:hover:border-emerald-400 text-gray-900 dark:text-slate-100 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        <Cloud className="w-3.5 h-3.5 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
                        <span>{t.fanSync.signInGoogleBtn}</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="mb-6 flex justify-center">
                  <FriendChallengeActions
                    payload={{
                      v: 1,
                      game: 'quiz',
                      from: challengerDisplayName,
                      score,
                      total: QUIZ_QUESTIONS.length,
                      qCat: activeCategory,
                      qDiff: activeDifficulty,
                      qMode: activeMode,
                      qSeed: activeMode === 'quick10' ? activeSeed : undefined,
                    }}
                  />
                </div>

                <div className="flex flex-col md:flex-row gap-3">
                  <button
                    onClick={() => handleStartQuiz(activeMode, isMissedPractice)}
                    className="flex-1 py-3.5 bg-flag-500 text-white rounded-xl font-bold uppercase tracking-wider text-xs hover:bg-flag-600 transition-all flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{t.quizPage.playAgain}</span>
                  </button>
                  {missedQuestionsPool.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleStartQuiz('all', true)}
                      className="flex-1 py-3.5 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-xl font-bold uppercase tracking-wider text-xs hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-all flex items-center justify-center gap-1.5 cursor-pointer tabular-nums"
                    >
                      <Target className="w-4 h-4" />
                      <span>
                        {lang === 'bn'
                          ? `ভুল অনুশীলন (${formatNumber(missedQuestionsPool.length, 'bn')})`
                          : `Retry Missed (${missedQuestionsPool.length})`}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setState('START')}
                    className="flex-1 py-3.5 bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-slate-200 rounded-xl font-bold uppercase tracking-wider text-xs hover:bg-gray-200 dark:hover:bg-slate-700 transition-all cursor-pointer"
                  >
                    {t.quizPage.categoryLabel}
                  </button>
                  <Link
                    to="/milestones"
                    className="flex-1 py-3.5 bg-gray-900 dark:bg-slate-800 dark:border dark:border-slate-700 text-white rounded-xl font-bold uppercase tracking-wider text-xs hover:bg-black dark:hover:bg-slate-700 transition-all flex items-center justify-center space-x-2"
                  >
                    <History className="w-4 h-4" />
                    <span>{t.quizPage.viewMilestones}</span>
                  </Link>
                </div>
              </div>

              {/* Community Trivia Leaderboard */}
              <QuizLeaderboard
                defaultCategory={activeCategory}
                refreshTrigger={leaderboardVersion}
              />

              {/* Summary List */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-10 shadow-sm border border-gray-100 dark:border-slate-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 border-b border-gray-100 dark:border-slate-800 pb-4">
                  <h3 className="text-xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight">
                    {t.quizPage.questionSummary}
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={lang === 'bn' ? 'ফলাফল ফিল্টার' : 'Filter summary'}>
                    {(
                      [
                        { id: 'all' as const, labelEn: `All (${QUIZ_QUESTIONS.length})`, labelBn: `সব (${formatNumber(QUIZ_QUESTIONS.length, 'bn')})` },
                        { id: 'correct' as const, labelEn: `Correct (${correctAnswerCount})`, labelBn: `সঠিক (${formatNumber(correctAnswerCount, 'bn')})` },
                        { id: 'missed' as const, labelEn: `Missed (${missedAnswerCount})`, labelBn: `ভুল (${formatNumber(missedAnswerCount, 'bn')})` },
                      ] as const
                    ).map((pill) => {
                      const active = reviewFilter === pill.id;
                      return (
                        <button
                          key={pill.id}
                          type="button"
                          onClick={() => setReviewFilter(pill.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                            active
                              ? 'bg-[#006a4e] text-white'
                              : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          {lang === 'bn' ? pill.labelBn : pill.labelEn}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-6">
                  {QUIZ_QUESTIONS.map((q, idx) => ({ q, idx }))
                    .filter(({ idx }) => {
                      const ans = userAnswers.find((a) => a.questionIndex === idx);
                      if (reviewFilter === 'correct') return Boolean(ans?.isCorrect);
                      if (reviewFilter === 'missed') return !ans?.isCorrect;
                      return true;
                    })
                    .map(({ q, idx }) => {
                    const answer = userAnswers.find((a) => a.questionIndex === idx);
                    const isTimeout = answer?.selectedOption === TIMEOUT_SENTINEL;
                    const locQ = getLocalizedQuizText(q.id, q.question, q.answer, lang, {
                      questionBn: q.questionBn,
                      optionsBn: q.optionsBn,
                      optionIndex: q.options.indexOf(q.answer),
                    });
                    const locUser = isTimeout
                      ? t.quizPage.timedOutAnswer
                      : answer
                      ? getLocalizedQuizText(q.id, q.question, answer.selectedOption, lang, {
                          questionBn: q.questionBn,
                          optionsBn: q.optionsBn,
                          optionIndex: q.options.indexOf(answer.selectedOption),
                        }).option
                      : '';
                    const fact = getLocalizedExplanation(q);

                    return (
                      <div
                        key={q.id}
                        className="flex items-start space-x-4 pb-6 border-b border-gray-100 dark:border-slate-800 last:border-b-0 last:pb-0"
                      >
                        <div
                          className={`mt-1 flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${
                            answer?.isCorrect
                              ? 'bg-flag-50 dark:bg-emerald-950/60 text-[#006a4e] dark:text-emerald-400'
                              : 'bg-red-50 dark:bg-rose-950/60 text-[#f42a41] dark:text-rose-400'
                          }`}
                        >
                          {answer?.isCorrect ? (
                            <CheckCircle className="w-4 h-4" />
                          ) : (
                            <XCircle className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span
                              className={`text-[10px] font-black uppercase tracking-widest ${
                                answer?.isCorrect
                                  ? 'text-[#006a4e] dark:text-emerald-400'
                                  : 'text-[#f42a41] dark:text-rose-400'
                              }`}
                            >
                              {answer?.isCorrect
                                ? t.quizPage.correctBadge
                                : isTimeout
                                ? t.quizPage.timeUpLabel
                                : t.quizPage.incorrectBadge}
                            </span>
                            {q.category && (
                              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-400">
                                · {getCategoryLabel(q.category)}
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-bold text-gray-900 dark:text-slate-100 mb-1">{locQ.question}</p>
                          <p className="text-xs text-gray-500 dark:text-slate-400">
                            {t.quizPage.correctAnswer}{' '}
                            <span className="font-bold text-[#006a4e] dark:text-emerald-400">{locQ.option}</span>
                          </p>
                          {!answer?.isCorrect && (
                            <p className="text-xs text-[#f42a41] dark:text-rose-400 mt-0.5">
                              {t.quizPage.yourAnswer} <span className="font-bold">{locUser}</span>
                            </p>
                          )}
                          {fact && (
                            <p className="text-xs text-gray-600 dark:text-slate-300 mt-2 pl-3 border-l-2 border-emerald-200 dark:border-emerald-800 leading-relaxed">
                              {fact}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
