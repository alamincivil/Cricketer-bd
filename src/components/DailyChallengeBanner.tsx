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

interface DailyChallengeBannerProps {
  compact?: boolean;
}

export default function DailyChallengeBanner({ compact = false }: DailyChallengeBannerProps) {
  const { lang } = useLanguage();
  const [countdown, setCountdown] = useState(() => getNextDailyCountdown());
  const todayKey = useMemo(() => getLocalDateKey(), []);
  const puzzleNumber = useMemo(() => getDailyPuzzleNumber(todayKey), [todayKey]);
  const store = useMemo(() => loadGuessTigerStore(), []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getNextDailyCountdown());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const todayRecord = store.daily?.dateKey === todayKey ? store.daily : null;
  const status = todayRecord?.status ?? 'playing';
  const usedGuesses = todayRecord?.guessIds.length ?? 0;

  const ctaLabel =
    status === 'won'
      ? lang === 'bn'
        ? 'স্ট্রিক ও কার্ড দেখুন'
        : 'View Streak & Card'
      : status === 'lost'
        ? lang === 'bn'
          ? 'আজকের ফলাফল দেখুন'
          : 'View Today’s Result'
        : usedGuesses > 0
          ? lang === 'bn'
            ? `খেলা চালিয়ে যান (${formatNumber(usedGuesses, 'bn')}/${formatNumber(MAX_GUESS_ATTEMPTS, 'bn')})`
            : `Continue (${usedGuesses}/${MAX_GUESS_ATTEMPTS})`
          : lang === 'bn'
            ? 'আজকের টাইগার চিনুন'
            : 'Play Today’s Tiger';

  return (
    <div
      className={`rounded-3xl bg-flag-600 dark:bg-[#042f24] text-white border border-emerald-800/40 overflow-hidden shadow-sm ${
        compact ? 'p-5 sm:p-6' : 'p-6 sm:p-8'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="min-w-0 max-w-2xl">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-flag-gold-400 flex items-center gap-1.5 mb-2">
            <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'bn'
                ? `দৈনিক টাইগার চ্যালেঞ্জ #${formatNumber(puzzleNumber, 'bn')} · ${todayKey}`
                : `DAILY MYSTERY TIGER #${puzzleNumber} · ${todayKey}`}
            </span>
          </p>

          <h2
            className={`font-black tracking-tight text-white leading-tight ${
              compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
            }`}
          >
            {status === 'won' ? (
              lang === 'bn' ? (
                <>
                  আজকের টাইগার সমাধান করেছেন{' '}
                  <span className="text-flag-gold-400 tabular-nums">
                    {formatNumber(usedGuesses, 'bn')}/{formatNumber(MAX_GUESS_ATTEMPTS, 'bn')}
                  </span>{' '}
                  চেষ্টায়!
                </>
              ) : (
                <>
                  Solved Today’s Tiger in{' '}
                  <span className="text-flag-gold-400 tabular-nums">
                    {usedGuesses}/{MAX_GUESS_ATTEMPTS}
                  </span>{' '}
                  Tries!
                </>
              )
            ) : lang === 'bn' ? (
              <>
                ৬ চেষ্টায় আজকের <span className="text-flag-gold-400">রহস্যময় টাইগার</span> চিনুন
              </>
            ) : (
              <>
                Guess Today’s <span className="text-flag-gold-400">Mystery Tiger</span> in 6 Tries
              </>
            )}
          </h2>

          <p className="mt-1.5 text-sm text-emerald-50/85 leading-relaxed">
            {lang === 'bn'
              ? 'ভূমিকা, জেলা, যুগ, ফরম্যাট ও ক্যারিয়ার পরিসংখ্যানের সূত্র ধরে প্রতিদিন একজন বাংলাদেশি ক্রিকেটার খুঁজুন এবং হোয়াটসঅ্যাপে স্ট্রিক কার্ড শেয়ার করুন।'
              : 'Use Wordle-style role, district, era, format, and career stat clues to identify today’s shared Bangladesh cricketer and share your spoiler-free streak on WhatsApp.'}
          </p>
        </div>

        {/* Metrics + Action */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 shrink-0">
          <div className="flex items-center gap-5 px-4 py-3 rounded-2xl bg-black/25 border border-white/15">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-100/70">
                {lang === 'bn' ? 'দৈনিক ধারা' : 'STREAK'}
              </div>
              <div className="text-lg font-black text-flag-gold-400 tabular-nums flex items-center gap-1 mt-0.5">
                <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{formatNumber(store.dailyStreak, lang)}</span>
              </div>
            </div>

            <div className="w-px h-8 bg-white/15" aria-hidden="true" />

            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-100/70">
                {lang === 'bn' ? 'পরবর্তী পাজল' : 'NEXT TIGER'}
              </div>
              <div className="text-sm font-black text-white font-mono tabular-nums flex items-center gap-1 mt-1">
                <Clock className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
                <span>{countdown.formatted}</span>
              </div>
            </div>
          </div>

          <Link
            to="/daily"
            className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-flag-gold-400 hover:bg-flag-gold-300 text-gray-950 font-black text-sm transition-colors whitespace-nowrap shrink-0 shadow-sm"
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
