import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Flame,
  Lightbulb,
  Share2,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber, getLocalizedQuizText } from '../i18n/translations';
import { DEFAULT_QUIZ_QUESTIONS, QuizCategory } from '../data/defaultQuiz';
import {
  getDailyPuzzleNumber,
  getGameSoundEnabled,
  getLocalDateKey,
  getNextDailyCountdown,
  getRecentDateKeys,
  playGameSound,
  setGameSoundEnabled,
} from '../utils/cricketMiniGames';
import { celebrateStreak } from '../utils/streakCelebration';

const STORAGE_KEY = 'cricketer_bd_fanzone_daily_q_v1';

interface DailyAnswerRecord {
  questionId: string;
  selectedOption: string;
  isCorrect: boolean;
  answeredAt: number;
}

interface DailyChallengeStore {
  currentStreak: number;
  bestStreak: number;
  totalAnswered: number;
  totalCorrect: number;
  lastAnsweredDateKey: string | null;
  history: Record<string, DailyAnswerRecord>;
}

const EMPTY_STORE: DailyChallengeStore = {
  currentStreak: 0,
  bestStreak: 0,
  totalAnswered: 0,
  totalCorrect: 0,
  lastAnsweredDateKey: null,
  history: {},
};

function parseDateKeyUtc(dateKey: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function diffCalendarDays(olderKey: string, newerKey: string): number {
  const a = parseDateKeyUtc(olderKey);
  const b = parseDateKeyUtc(newerKey);
  if (a === null || b === null) return 999;
  return Math.round((b - a) / 86400000);
}

function loadStore(): DailyChallengeStore {
  if (typeof window === 'undefined') return EMPTY_STORE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STORE;
    const parsed = JSON.parse(raw) as Partial<DailyChallengeStore>;
    const history: Record<string, DailyAnswerRecord> = {};
    if (parsed.history && typeof parsed.history === 'object') {
      for (const [k, v] of Object.entries(parsed.history)) {
        if (
          /^\d{4}-\d{2}-\d{2}$/.test(k) &&
          v &&
          typeof v.questionId === 'string' &&
          typeof v.selectedOption === 'string' &&
          typeof v.isCorrect === 'boolean'
        ) {
          history[k] = {
            questionId: v.questionId,
            selectedOption: v.selectedOption,
            isCorrect: v.isCorrect,
            answeredAt: typeof v.answeredAt === 'number' ? v.answeredAt : Date.now(),
          };
        }
      }
    }
    const currentStreak =
      typeof parsed.currentStreak === 'number' && Number.isFinite(parsed.currentStreak)
        ? Math.max(0, Math.floor(parsed.currentStreak))
        : 0;
    const bestStreak =
      typeof parsed.bestStreak === 'number' && Number.isFinite(parsed.bestStreak)
        ? Math.max(currentStreak, Math.floor(parsed.bestStreak))
        : currentStreak;
    const totalAnswered =
      typeof parsed.totalAnswered === 'number' && Number.isFinite(parsed.totalAnswered)
        ? Math.max(0, Math.floor(parsed.totalAnswered))
        : Object.keys(history).length;
    const totalCorrect =
      typeof parsed.totalCorrect === 'number' && Number.isFinite(parsed.totalCorrect)
        ? Math.max(0, Math.floor(parsed.totalCorrect))
        : Object.values(history).filter((r) => r.isCorrect).length;

    return {
      currentStreak,
      bestStreak,
      totalAnswered,
      totalCorrect,
      lastAnsweredDateKey:
        typeof parsed.lastAnsweredDateKey === 'string' ? parsed.lastAnsweredDateKey : null,
      history,
    };
  } catch {
    return EMPTY_STORE;
  }
}

function saveStore(store: DailyChallengeStore): void {
  if (typeof window === 'undefined') return;
  try {
    const trimmedEntries = Object.entries(store.history)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-60);
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...store,
        history: Object.fromEntries(trimmedEntries),
      })
    );
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function getEffectiveStreak(store: DailyChallengeStore, todayKey: string): number {
  if (!store.lastAnsweredDateKey) return 0;
  const gap = diffCalendarDays(store.lastAnsweredDateKey, todayKey);
  if (gap <= 1) return store.currentStreak;
  return 0;
}

function getCategoryLabel(cat: QuizCategory | undefined, lang: 'en' | 'bn'): string {
  switch (cat) {
    case 'world-cups':
      return lang === 'bn' ? 'বিশ্বকাপ ও আইসিসি' : 'World Cups';
    case 'womens-tigers':
      return lang === 'bn' ? 'নারী টাইগ্রেস' : 'Tigresses';
    case 'test-history':
      return lang === 'bn' ? 'টেস্ট ইতিহাস' : 'Test History';
    case 'captains':
      return lang === 'bn' ? 'অধিনায়ক' : 'Captains';
    default:
      return lang === 'bn' ? 'ক্রিকেট ট্রিভিয়া' : 'Cricket Trivia';
  }
}

function getStreakBadgeMeta(streak: number) {
  if (streak >= 14) {
    return { en: 'Tiger Legend', bn: 'টাইগার কিংবদন্তি', color: '#facc15' };
  }
  if (streak >= 7) {
    return { en: 'Unstoppable Fan', bn: 'অপ্রতিরোধ্য ফ্যান', color: '#34d399' };
  }
  if (streak >= 3) {
    return { en: 'Hot Streak', bn: 'টানা ছন্দে', color: '#fbbf24' };
  }
  return { en: 'Daily Challenger', bn: 'দৈনিক চ্যালেঞ্জার', color: '#86efac' };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export default function DailyCricketChallengeWidget() {
  const { lang } = useLanguage();
  const [todayKey, setTodayKey] = useState<string>(() => getLocalDateKey());
  const [countdown, setCountdown] = useState(() => getNextDailyCountdown());
  const [store, setStore] = useState<DailyChallengeStore>(() => loadStore());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => getGameSoundEnabled());
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      setGameSoundEnabled(next);
      if (next) playGameSound('click', true, { volume: 0.3 });
      return next;
    });
  };

  // Tick countdown every second and automatically rotate when local date rolls over
  useEffect(() => {
    const id = window.setInterval(() => {
      const nowKey = getLocalDateKey();
      setTodayKey((prev) => (prev === nowKey ? prev : nowKey));
      setCountdown(getNextDailyCountdown());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const puzzleNumber = useMemo(() => getDailyPuzzleNumber(todayKey), [todayKey]);

  const todayQuestion = useMemo(() => {
    const pool = DEFAULT_QUIZ_QUESTIONS;
    // Deterministic daily rotation that cycles through all verified Bangladesh questions
    const index = Math.abs(puzzleNumber * 7 + 3) % pool.length;
    return pool[index];
  }, [puzzleNumber]);

  const recent7Days = useMemo(() => getRecentDateKeys(7), [todayKey]);
  const todayRecord = store.history[todayKey] ?? null;
  const effectiveStreak = getEffectiveStreak(store, todayKey);
  const badgeMeta = getStreakBadgeMeta(effectiveStreak);

  const accuracyPct =
    store.totalAnswered > 0
      ? Math.round((store.totalCorrect / store.totalAnswered) * 100)
      : 0;

  const localizedQuestion = useMemo(
    () =>
      getLocalizedQuizText(todayQuestion.id, todayQuestion.question, todayQuestion.answer, lang, {
        questionBn: todayQuestion.questionBn,
        optionsBn: todayQuestion.optionsBn,
        optionIndex: todayQuestion.options.indexOf(todayQuestion.answer),
      }),
    [todayQuestion, lang]
  );

  const handleSelectOption = (option: string) => {
    if (todayRecord) return;
    const isCorrect = option === todayQuestion.answer;
    const prevGap = store.lastAnsweredDateKey
      ? diffCalendarDays(store.lastAnsweredDateKey, todayKey)
      : null;

    const nextStreak = prevGap === 1 ? store.currentStreak + 1 : 1;
    const nextBest = Math.max(store.bestStreak, nextStreak);

    const nextStore: DailyChallengeStore = {
      currentStreak: nextStreak,
      bestStreak: nextBest,
      totalAnswered: store.totalAnswered + 1,
      totalCorrect: store.totalCorrect + (isCorrect ? 1 : 0),
      lastAnsweredDateKey: todayKey,
      history: {
        ...store.history,
        [todayKey]: {
          questionId: todayQuestion.id,
          selectedOption: option,
          isCorrect,
          answeredAt: Date.now(),
        },
      },
    };
    setStore(nextStore);
    saveStore(nextStore);

    if (nextStreak >= 3) {
      celebrateStreak(nextStreak, soundEnabled);
    } else if (soundEnabled) {
      playGameSound(isCorrect ? 'correct' : 'wrong', true, { volume: 0.35 });
    }
  };

  const shareText = useMemo(() => {
    const emojiRow = recent7Days
      .map((d) => {
        const rec = store.history[d];
        if (!rec) return '⬜';
        return rec.isCorrect ? '🟩' : '🟨';
      })
      .join('');
    const resultEmoji = todayRecord?.isCorrect ? '✅' : '🏏';
    const url = typeof window !== 'undefined' ? `${window.location.origin}/fanzone#daily-challenge` : 'https://cricketer.bd/fanzone';
    if (lang === 'bn') {
      return `Cricketer.bd দৈনিক ক্রিকেট চ্যালেঞ্জ #${formatNumber(puzzleNumber, 'bn')} ${resultEmoji}\nব্যাজ: ${badgeMeta.bn} | ধারা: ${formatNumber(effectiveStreak, 'bn')} দিন 🔥\n৭ দিনের লগ: ${emojiRow}\nআজকের প্রশ্ন খেলুন: ${url}`;
    }
    return `Cricketer.bd Daily Cricket Challenge #${puzzleNumber} ${resultEmoji}\nBadge: ${badgeMeta.en} | Streak: ${effectiveStreak}d 🔥\n7-Day Log: ${emojiRow}\nPlay today's question: ${url}`;
  }, [lang, puzzleNumber, todayRecord, effectiveStreak, badgeMeta, recent7Days, store.history]);

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback for restricted clipboard environments
      const textarea = document.createElement('textarea');
      textarea.value = shareText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title:
            lang === 'bn'
              ? `Cricketer.bd দৈনিক চ্যালেঞ্জ #${formatNumber(puzzleNumber, 'bn')}`
              : `Cricketer.bd Daily Challenge #${puzzleNumber}`,
          text: shareText,
        });
        return;
      } catch {
        // User cancelled or share failed; ignore silently
      }
    }
    await handleCopyShare();
  };

  const handleDownloadBadgePng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background gradient (Bangladesh cricket flag bottle green)
    const bg = ctx.createLinearGradient(0, 0, 960, 540);
    bg.addColorStop(0, '#022c22');
    bg.addColorStop(0.55, '#006a4e');
    bg.addColorStop(1, '#043628');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 960, 540);

    // Subtle crimson sun crest inspired by Bangladesh flag
    ctx.beginPath();
    ctx.arc(820, 140, 130, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(244, 42, 65, 0.22)';
    ctx.fill();

    // Inner framed card
    drawRoundedRect(ctx, 42, 42, 876, 456, 28);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Brand kicker
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
    ctx.fillText('CRICKETER.BD · DAILY CRICKET CHALLENGE', 84, 108);

    // Main title
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 48px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      lang === 'bn'
        ? `দৈনিক চ্যালেঞ্জ #${formatNumber(puzzleNumber, 'bn')}`
        : `Daily Challenge #${puzzleNumber}`,
      84,
      176
    );

    // Badge tier pill
    drawRoundedRect(ctx, 84, 206, 320, 54, 14);
    ctx.fillStyle = badgeMeta.color;
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      lang === 'bn' ? badgeMeta.bn : badgeMeta.en.toUpperCase(),
      108,
      241
    );

    // Result line
    ctx.fillStyle = todayRecord?.isCorrect ? '#6ee7b7' : '#fde68a';
    ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      todayRecord?.isCorrect
        ? lang === 'bn'
          ? 'আজকের উত্তর সঠিক হয়েছে!'
          : 'Solved Correctly Today!'
        : lang === 'bn'
          ? 'আজকের চ্যালেঞ্জ সম্পন্ন!'
          : 'Challenge Completed Today!',
      84,
      320
    );

    // Streak & Best stats boxes
    drawRoundedRect(ctx, 84, 356, 220, 96, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fill();
    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
    ctx.fillText(lang === 'bn' ? 'বর্তমান ধারা' : 'CURRENT STREAK', 106, 388);
    ctx.fillStyle = '#facc15';
    ctx.font = '900 38px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      lang === 'bn' ? `${formatNumber(effectiveStreak, 'bn')} দিন` : `${effectiveStreak} Days`,
      106,
      432
    );

    drawRoundedRect(ctx, 324, 356, 220, 96, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fill();
    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
    ctx.fillText(lang === 'bn' ? 'সর্বোচ্চ ধারা' : 'BEST STREAK', 346, 388);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 38px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      lang === 'bn' ? `${formatNumber(store.bestStreak, 'bn')} দিন` : `${store.bestStreak} Days`,
      346,
      432
    );

    drawRoundedRect(ctx, 564, 356, 310, 96, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fill();
    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
    ctx.fillText(lang === 'bn' ? '৭ দিনের লগ' : 'LAST 7 DAYS', 586, 388);

    // 7-day dots on canvas
    recent7Days.forEach((d, idx) => {
      const rec = store.history[d];
      const cx = 602 + idx * 40;
      const cy = 422;
      drawRoundedRect(ctx, cx - 14, cy - 14, 28, 28, 7);
      ctx.fillStyle = !rec
        ? 'rgba(255,255,255,0.18)'
        : rec.isCorrect
          ? '#10b981'
          : '#f59e0b';
      ctx.fill();
    });

    // Footer date
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '600 16px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${todayKey} · cricketer.bd/fanzone`, 84, 480);

    const link = document.createElement('a');
    link.download = `cricketer-bd-daily-${todayKey}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();

    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2200);
  };

  const factText =
    lang === 'bn'
      ? todayQuestion.explanationBn || todayQuestion.explanationEn || ''
      : todayQuestion.explanationEn || todayQuestion.explanationBn || '';

  return (
    <section
      id="daily-challenge"
      aria-labelledby="daily-challenge-widget-heading"
      className="scroll-mt-24 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden"
    >
      {/* Top Emerald Header Bar */}
      <div className="bg-flag-600 dark:bg-[#043628] text-white px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-black uppercase tracking-[0.16em] text-flag-gold-400 tabular-nums">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'bn'
                ? `দৈনিক ক্রিকেট চ্যালেঞ্জ #${formatNumber(puzzleNumber, 'bn')}`
                : `Daily Cricket Challenge #${puzzleNumber}`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-100/90">
              {getCategoryLabel(todayQuestion.category, lang)}
            </span>
          </div>
          <h2
            id="daily-challenge-widget-heading"
            className="text-lg sm:text-xl font-black text-white mt-0.5"
          >
            {lang === 'bn' ? 'আজকের এক-মিনিটের টাইগার প্রশ্ন' : "Today's One-Minute Tiger Question"}
          </h2>
        </div>

        {/* Streak Counter + Next Rotation Timer + Sound Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/25 border border-white/15">
            <Flame className="w-4 h-4 text-flag-gold-400 shrink-0" aria-hidden="true" />
            <div className="leading-none">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-100/75">
                {lang === 'bn' ? 'ধারা' : 'Streak'}
              </div>
              <div className="text-sm font-black text-white tabular-nums mt-0.5">
                {formatNumber(effectiveStreak, lang)}
                {lang === 'bn' ? ' দিন' : 'd'}
              </div>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/25 border border-white/15">
            <Clock className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
            <div className="leading-none">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-100/75">
                {lang === 'bn' ? 'নতুন প্রশ্ন' : 'Next in'}
              </div>
              <div className="text-xs font-black text-white font-mono tabular-nums mt-0.5">
                {countdown.formatted}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleSound}
            aria-pressed={soundEnabled}
            aria-label={
              soundEnabled
                ? lang === 'bn'
                  ? 'সাউন্ড বন্ধ করুন'
                  : 'Mute sound effects'
                : lang === 'bn'
                  ? 'সাউন্ড চালু করুন'
                  : 'Enable sound effects'
            }
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-black/25 hover:bg-black/40 border border-white/15 text-white transition-colors cursor-pointer shrink-0"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-flag-gold-400" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4 text-white/60" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6 space-y-5">
        {/* Rolling 7-Day Visual Streak Dots */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
          <div className="flex items-center gap-1.5">
            {recent7Days.map((dateKey) => {
              const rec = store.history[dateKey];
              const isToday = dateKey === todayKey;
              const dayNum = Number(dateKey.split('-')[2]);
              return (
                <div
                  key={dateKey}
                  title={dateKey}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-black tabular-nums border transition-colors ${
                    rec?.isCorrect
                      ? 'bg-emerald-600 text-white border-emerald-700'
                      : rec
                        ? 'bg-amber-400 text-slate-950 border-amber-500'
                        : isToday
                          ? 'bg-flag-50 dark:bg-emerald-950/60 text-flag-700 dark:text-emerald-300 border-flag-500 dark:border-emerald-400 ring-1 ring-flag-500/30'
                          : 'bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-500 border-gray-200/80 dark:border-slate-700'
                  }`}
                >
                  {formatNumber(dayNum, lang)}
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-4 text-xs font-bold text-gray-500 dark:text-slate-400 tabular-nums">
            <span>
              {lang === 'bn' ? 'সেরা: ' : 'Best: '}
              <strong className="text-gray-900 dark:text-white">
                {formatNumber(store.bestStreak, lang)}
                {lang === 'bn' ? ' দিন' : 'd'}
              </strong>
            </span>
            {store.totalAnswered > 0 && (
              <span>
                {lang === 'bn' ? 'সঠিক: ' : 'Accuracy: '}
                <strong className="text-flag-600 dark:text-emerald-400">
                  {formatNumber(accuracyPct, lang)}%
                </strong>
              </span>
            )}
          </div>
        </div>

        {/* Question Prompt */}
        <p className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-slate-100 leading-snug">
          {localizedQuestion.question}
        </p>

        {/* Answer Options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {todayQuestion.options.map((opt, idx) => {
            const locOpt = getLocalizedQuizText(
              todayQuestion.id,
              todayQuestion.question,
              opt,
              lang,
              {
                questionBn: todayQuestion.questionBn,
                optionsBn: todayQuestion.optionsBn,
                optionIndex: idx,
              }
            ).option;

            const isCorrectOpt = opt === todayQuestion.answer;
            const isSelected = todayRecord?.selectedOption === opt;
            const answered = Boolean(todayRecord);

            let btnStyle =
              'bg-gray-50 dark:bg-slate-800/70 border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-100 hover:border-flag-500 dark:hover:border-emerald-400 hover:bg-flag-50/60 dark:hover:bg-emerald-950/40 cursor-pointer';

            if (answered) {
              if (isCorrectOpt) {
                btnStyle =
                  'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 dark:border-emerald-400 text-emerald-900 dark:text-emerald-200 cursor-default';
              } else if (isSelected && !isCorrectOpt) {
                btnStyle =
                  'bg-rose-50 dark:bg-rose-950/60 border-rose-500 dark:border-rose-400 text-rose-900 dark:text-rose-200 cursor-default';
              } else {
                btnStyle =
                  'bg-gray-50 dark:bg-slate-800/40 border-gray-200/70 dark:border-slate-800 text-gray-400 dark:text-slate-500 cursor-default opacity-75';
              }
            }

            return (
              <button
                key={opt}
                type="button"
                disabled={answered}
                onClick={() => handleSelectOption(opt)}
                className={`min-h-[46px] px-4 py-3 rounded-xl border-2 text-left text-sm font-bold transition-all flex items-center justify-between gap-2 ${btnStyle}`}
              >
                <span className="min-w-0">{locOpt}</span>
                {answered && isCorrectOpt && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                )}
                {answered && isSelected && !isCorrectOpt && (
                  <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {/* Post-Answer Fact Reveal + Social Share Badge */}
        {todayRecord && (
          <div className="space-y-4 pt-2">
            {factText && (
              <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-900/60 p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-gray-700 dark:text-slate-200 leading-relaxed">
                <Lightbulb className="w-4 h-4 text-flag-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="font-black text-flag-700 dark:text-emerald-300 mr-1.5">
                    {todayRecord.isCorrect
                      ? lang === 'bn'
                        ? 'সঠিক!'
                        : 'Spot on!'
                      : lang === 'bn'
                        ? 'ভালো চেষ্টা!'
                        : 'Good try!'}
                  </span>
                  {factText}
                </div>
              </div>
            )}

            {/* Earned Social Share Badge Card */}
            <div className="rounded-xl bg-[#03261d] text-white border border-amber-400/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                  {effectiveStreak >= 3 ? (
                    <Trophy className="w-5 h-5 text-amber-300" aria-hidden="true" />
                  ) : (
                    <Award className="w-5 h-5 text-amber-300" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-300 tabular-nums">
                    {lang === 'bn'
                      ? `ব্যাজ অর্জিত · ${formatNumber(effectiveStreak, 'bn')} দিনের ধারা`
                      : `Badge Earned · ${effectiveStreak}-Day Streak`}
                  </div>
                  <div className="text-sm sm:text-base font-black text-white truncate">
                    {lang === 'bn' ? badgeMeta.bn : badgeMeta.en}
                  </div>
                  <p className="text-[11px] text-emerald-100/80">
                    {lang === 'bn'
                      ? 'স্পয়লার-মুক্ত ব্যাজ কার্ড বন্ধুদের সাথে শেয়ার করুন।'
                      : 'Share your spoiler-free streak badge with friends.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {effectiveStreak >= 3 && (
                  <button
                    type="button"
                    onClick={() => celebrateStreak(effectiveStreak, soundEnabled)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-flag-gold-400 border border-amber-400/35 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'উদযাপন' : 'Celebrate'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleCopyShare()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {copied
                      ? lang === 'bn'
                        ? 'কপি হয়েছে'
                        : 'Copied!'
                      : lang === 'bn'
                        ? 'কপি'
                        : 'Copy'}
                  </span>
                </button>

                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition-colors whitespace-nowrap"
                >
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
                </a>

                <button
                  type="button"
                  onClick={handleDownloadBadgePng}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition-colors cursor-pointer whitespace-nowrap"
                >
                  {downloaded ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {downloaded
                      ? lang === 'bn'
                        ? 'সেভ হয়েছে'
                        : 'Saved!'
                      : lang === 'bn'
                        ? 'PNG ব্যাজ'
                        : 'PNG Badge'}
                  </span>
                </button>

                {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                  <button
                    type="button"
                    onClick={() => void handleNativeShare()}
                    aria-label={lang === 'bn' ? 'শেয়ার করুন' : 'Share badge'}
                    className="inline-flex items-center justify-center p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
