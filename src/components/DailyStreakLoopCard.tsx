import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Brain,
  Check,
  Flame,
  Grid3x3,
  Scale,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import { useDailyStreakLoop } from '../hooks/useDailyStreakLoop';
import { DailyMissionId } from '../utils/dailyStreakLoop';

interface DailyStreakLoopCardProps {
  compact?: boolean;
}

function getDayShortLabel(dateKey: string, lang: 'en' | 'bn'): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return '';
  const dt = new Date(y, m - 1, d);
  const en = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const bn = ['র', 'সো', 'ম', 'বু', 'বৃ', 'শু', 'শ'];
  return (lang === 'bn' ? bn : en)[dt.getDay()] ?? '';
}

export default function DailyStreakLoopCard({ compact = false }: DailyStreakLoopCardProps) {
  const { lang } = useLanguage();
  const {
    currentStreak,
    bestStreak,
    shields,
    maxShields,
    shieldAtRisk,
    completedMissions,
    completedCount,
    totalMissions,
    isPerfectDay,
    recent7Dates,
  } = useDailyStreakLoop();

  const completedSet = new Set<DailyMissionId>(completedMissions);

  const missions: {
    id: DailyMissionId;
    title: string;
    detail: string;
    to: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'daily',
      title: lang === 'bn' ? 'দৈনিক টাইগার' : 'Daily Mystery Tiger',
      detail: lang === 'bn' ? 'আজকের পাজল খেলুন' : 'Finish today’s puzzle',
      to: '/daily',
      icon: <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'duel',
      title: lang === 'bn' ? 'স্ট্যাট ডুয়েল' : 'Stat Duel Warmup',
      detail: lang === 'bn' ? 'টানা ৩টি সঠিক উত্তর' : 'Reach a streak of 3',
      to: '/games?game=duel',
      icon: <Scale className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'grid_or_quiz',
      title: lang === 'bn' ? 'গ্রিড বা কুইজ' : 'Grid or Trivia Round',
      detail: lang === 'bn' ? '১টি বোর্ড বা কুইজ শেষ করুন' : 'Complete a grid or quiz',
      to: '/games?game=grid',
      icon: <Grid3x3 className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
  ];

  const progressPct = Math.round((completedCount / Math.max(1, totalMissions)) * 100);

  return (
    <section
      aria-labelledby="daily-streak-loop-heading"
      className={`rounded-3xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 ${
        compact ? 'p-5 sm:p-6' : 'p-6 sm:p-7'
      }`}
    >
      {/* Top Row: Unified Streak + Shield + 7-Day Activity */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5 border-b border-gray-100 dark:border-slate-800">
        <div className="min-w-0">
          <div className="text-xs text-gray-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
            <span className="font-semibold text-flag-600 dark:text-emerald-400">
              {lang === 'bn' ? 'আজকের মিশন' : 'Today’s Missions'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {formatNumber(completedCount, lang)}/{formatNumber(totalMissions, lang)}{' '}
              {lang === 'bn' ? 'সম্পন্ন' : 'done'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {lang === 'bn' ? 'সেরা ধারা' : 'Best'} {formatNumber(bestStreak, lang)}
            </span>
          </div>

          <h2
            id="daily-streak-loop-heading"
            className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-gray-900 dark:text-white flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums"
          >
            <span className="inline-flex items-center gap-1.5">
              <Flame className="w-5 h-5 text-amber-500 shrink-0" aria-hidden="true" />
              <span>
                {formatNumber(currentStreak, lang)}{' '}
                {lang === 'bn' ? 'দিনের ধারা' : currentStreak === 1 ? 'day streak' : 'day streak'}
              </span>
            </span>
            <span className="text-sm font-medium text-gray-500 dark:text-slate-400 inline-flex items-center gap-1">
              {shields > 0 ? (
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              ) : (
                <Shield className="w-4 h-4 text-gray-400 dark:text-slate-500 shrink-0" aria-hidden="true" />
              )}
              <span>
                {formatNumber(shields, lang)}/{formatNumber(maxShields, lang)}{' '}
                {lang === 'bn' ? 'শিল্ড' : shields === 1 ? 'shield' : 'shields'}
              </span>
            </span>
          </h2>

          <p className="mt-1 text-xs sm:text-sm text-gray-600 dark:text-slate-400 leading-relaxed">
            {isPerfectDay
              ? lang === 'bn'
                ? 'পারফেক্ট ডে সম্পন্ন! আপনার স্ট্রিক ও শিল্ড সুরক্ষিত আছে।'
                : 'Perfect day complete! Your streak and shield reward are locked in.'
              : shieldAtRisk
                ? lang === 'bn'
                  ? 'আজ ১টি মিশন খেললে আপনার শিল্ড বেঁচে যাবে এবং ধারা অক্ষত থাকবে।'
                  : 'Complete any mission today to keep your streak alive and save your shield.'
                : lang === 'bn'
                  ? '১টি মিশন শেষ করলেই ধারা চালু থাকবে। ৩/৩ করলে ১টি স্ট্রিক শিল্ড পাবেন।'
                  : 'Finish any 1 mission to keep your streak. Hit 3/3 to earn a Streak Shield.'}
          </p>
        </div>

        {/* 7-Day Rolling Mini Calendar */}
        <div className="shrink-0">
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {recent7Dates.map((day) => {
              const dayNum = Number(day.dateKey.split('-')[2]);
              const label = getDayShortLabel(day.dateKey, lang);
              return (
                <div
                  key={day.dateKey}
                  title={day.dateKey}
                  className={`w-9 sm:w-10 py-1.5 rounded-xl text-center border tabular-nums ${
                    day.isPerfect
                      ? 'bg-flag-600 dark:bg-emerald-600 border-flag-700 dark:border-emerald-500 text-white'
                      : day.count > 0
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                        : day.usedShield
                          ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                          : day.isToday
                            ? 'bg-gray-50 dark:bg-slate-800 border-flag-500/60 dark:border-emerald-500/60 text-gray-900 dark:text-white'
                            : 'bg-gray-50 dark:bg-slate-950 border-gray-200 dark:border-slate-800 text-gray-400 dark:text-slate-500'
                  }`}
                >
                  <div className="text-[10px] font-medium leading-none">{label}</div>
                  <div className="text-xs font-bold mt-1 leading-none">
                    {formatNumber(dayNum, lang)}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-flag-600 dark:bg-emerald-500 transition-transform origin-left duration-200"
              style={{ transform: `scaleX(${progressPct / 100})` }}
            />
          </div>
        </div>
      </div>

      {/* 3 Daily Mission Tap Rows */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        {missions.map((mission) => {
          const done = completedSet.has(mission.id);
          return (
            <Link
              key={mission.id}
              to={mission.to}
              className={`min-h-[56px] px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 transition-colors ${
                done
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800'
                  : 'bg-gray-50/70 dark:bg-slate-950 border-gray-200 dark:border-slate-800 hover:border-flag-500/50 dark:hover:border-emerald-500/50'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    done
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 border border-gray-200 dark:border-slate-700'
                  }`}
                >
                  {done ? <Check className="w-4 h-4" aria-hidden="true" /> : mission.icon}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-gray-900 dark:text-white truncate">
                    {mission.title}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-slate-400 truncate">
                    {done
                      ? lang === 'bn'
                        ? 'আজ সম্পন্ন হয়েছে'
                        : 'Completed today'
                      : mission.detail}
                  </div>
                </div>
              </div>

              {!done && (
                <ArrowRight
                  className="w-4 h-4 text-gray-400 dark:text-slate-500 shrink-0"
                  aria-hidden="true"
                />
              )}
            </Link>
          );
        })}
      </div>

      {/* Subtle shortcut to Trivia Quiz for mission 3 */}
      {!completedSet.has('grid_or_quiz') && (
        <div className="mt-3 flex justify-end">
          <Link
            to="/quiz"
            className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-semibold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
          >
            <Brain className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'bn'
                ? 'বা ক্রিকেট কুইজ খেলে মিশন সম্পন্ন করুন'
                : 'Or finish mission with Trivia Quiz'}
            </span>
          </Link>
        </div>
      )}
    </section>
  );
}
