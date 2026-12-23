import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, Flame, Trophy } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import {
  MAX_GUESS_ATTEMPTS,
  getDailyPuzzleNumber,
  getLocalDateKey,
  getNextDailyCountdown,
  loadGuessTigerStore,
} from '../utils/cricketMiniGames';
import { useDailyStreakLoop } from '../hooks/useDailyStreakLoop';

interface DailyChallengeBannerProps {
  compact?: boolean;
}

/**
 * Isolated 1-second countdown widget so ticking never re-renders the entire banner.
 * Automatically pauses updates when the browser tab is hidden.
 */
function DailyCountdown() {
  const [countdown, setCountdown] = useState(() => getNextDailyCountdown());

  useEffect(() => {
    let intervalId: number | null = null;

    const startTimer = () => {
      if (intervalId !== null || document.hidden) return;
      setCountdown(getNextDailyCountdown());
      intervalId = window.setInterval(() => {
        setCountdown(getNextDailyCountdown());
      }, 1000);
    };

    const stopTimer = () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopTimer();
      } else {
        startTimer();
      }
    };

    startTimer();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      stopTimer();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return <span>{countdown.formatted}</span>;
}

export default function DailyChallengeBanner({ compact = false }: DailyChallengeBannerProps) {
  const { lang, t } = useLanguage();
  const db = t.dailyBanner;
  const todayKey = useMemo(() => getLocalDateKey(), []);
  const puzzleNumber = useMemo(() => getDailyPuzzleNumber(todayKey), [todayKey]);
  const store = useMemo(() => loadGuessTigerStore(), []);
  const streakLoop = useDailyStreakLoop();

  const todayRecord = store.daily?.dateKey === todayKey ? store.daily : null;
  const status = todayRecord?.status ?? 'playing';
  const usedGuesses = todayRecord?.guessIds.length ?? 0;

  const ctaLabel =
    status === 'won'
      ? db.ctaWon
      : status === 'lost'
        ? db.ctaLost
        : usedGuesses > 0
          ? `${db.ctaContinue} (${formatNumber(usedGuesses, lang)}/${formatNumber(MAX_GUESS_ATTEMPTS, lang)})`
          : db.ctaPlay;

  return (
    <div
      className={`rounded-3xl bg-flag-600 dark:bg-[#042f24] text-white border border-emerald-800/40 overflow-hidden shadow-sm ${
        compact ? 'p-5 sm:p-6' : 'p-6 sm:p-8'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="min-w-0 max-w-2xl">
          <p className="text-[11px] font-bold tracking-wide text-flag-gold-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 mb-2 tabular-nums">
            <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {db.kickerPrefix} #{formatNumber(puzzleNumber, lang)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-100/90">
              {formatNumber(streakLoop.completedCount, lang)}/{formatNumber(streakLoop.totalMissions, lang)}{' '}
              {lang === 'bn' ? 'মিশন' : 'missions'}
            </span>
            {streakLoop.shields > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-100/90">
                  {formatNumber(streakLoop.shields, lang)}{' '}
                  {lang === 'bn' ? 'শিল্ড' : streakLoop.shields === 1 ? 'shield' : 'shields'}
                </span>
              </>
            )}
          </p>

          <h2
            className={`font-black tracking-tight text-white leading-tight ${
              compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
            }`}
          >
            {status === 'won' ? (
              <>
                {db.solvedPrefix}{' '}
                <span className="text-flag-gold-400 tabular-nums">
                  {formatNumber(usedGuesses, lang)}/{formatNumber(MAX_GUESS_ATTEMPTS, lang)}
                </span>{' '}
                {db.solvedSuffix}
              </>
            ) : (
              <>
                {db.guessPrefix}{' '}
                <span className="text-flag-gold-400">{db.guessHighlight}</span>{' '}
                {db.guessSuffix}
              </>
            )}
          </h2>

          <p className="mt-1.5 text-sm text-emerald-50/85 leading-relaxed">{db.desc}</p>
        </div>

        {/* Metrics + Action */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 shrink-0">
          <div className="flex items-center gap-5 px-4 py-3 rounded-2xl bg-black/25 border border-white/15">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-100/70">
                {db.streakLabel}
              </div>
              <div className="text-lg font-black text-flag-gold-400 tabular-nums flex items-center gap-1 mt-0.5">
                <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{formatNumber(store.dailyStreak, lang)}</span>
              </div>
            </div>

            <div className="w-px h-8 bg-white/15" aria-hidden="true" />

            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-100/70">
                {db.nextTigerLabel}
              </div>
              <div className="text-sm font-black text-white font-mono tabular-nums flex items-center gap-1 mt-1">
                <Clock className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
                <DailyCountdown />
              </div>
            </div>
          </div>

          <Link
            to="/daily"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-3.5 rounded-2xl bg-flag-gold-400 hover:bg-flag-gold-300 text-gray-950 font-black text-sm transition-colors whitespace-nowrap shrink-0 shadow-sm"
          >
            {status === 'won' && <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />}
            <span>{ctaLabel}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
