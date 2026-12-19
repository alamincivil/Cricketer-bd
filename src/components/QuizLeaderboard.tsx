import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, RefreshCw, Trophy, Zap } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import {
  QuizCategoryFilter,
  QuizDifficulty,
  QuizLeaderboardEntry,
  fetchQuizLeaderboard,
} from '../utils/quizStorage';

type DifficultyFilter = 'all' | QuizDifficulty;

interface QuizLeaderboardProps {
  defaultCategory?: QuizCategoryFilter;
  refreshTrigger?: number;
}

const CATEGORIES: QuizCategoryFilter[] = [
  'all',
  'world-cups',
  'womens-tigers',
  'test-history',
  'captains',
];

export default function QuizLeaderboard({
  defaultCategory = 'all',
  refreshTrigger = 0,
}: QuizLeaderboardProps) {
  const { user } = useAuth();
  const { lang, t } = useLanguage();

  const [entries, setEntries] = useState<QuizLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<QuizCategoryFilter>(defaultCategory);
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyFilter>('all');

  useEffect(() => {
    setSelectedCategory(defaultCategory);
  }, [defaultCategory]);

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchQuizLeaderboard();
      setEntries(data);
    } catch {
      setError('Unable to load the leaderboard right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLeaderboard();
  }, [loadLeaderboard, refreshTrigger]);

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

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (selectedCategory !== 'all' && entry.category !== selectedCategory) {
        return false;
      }
      if (selectedDifficulty !== 'all' && entry.difficulty !== selectedDifficulty) {
        return false;
      }
      return true;
    });
  }, [entries, selectedCategory, selectedDifficulty]);

  const topEntries = useMemo(() => filteredEntries.slice(0, 20), [filteredEntries]);

  const currentUserBest = useMemo(() => {
    if (!user?.uid) return null;
    const idx = filteredEntries.findIndex((e) => e.uid === user.uid);
    if (idx === -1) return null;
    return { rank: idx + 1, entry: filteredEntries[idx] };
  }, [filteredEntries, user?.uid]);

  return (
    <section
      aria-label={t.quizLeaderboard.title}
      className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden text-left"
    >
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-gray-100 dark:border-slate-800 bg-gray-50/60 dark:bg-slate-950/40 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-flag-600 dark:text-emerald-400">
            {t.quizLeaderboard.kicker}
          </p>
          <h3 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-slate-100 tracking-tight mt-0.5 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-flag-500 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span>{t.quizLeaderboard.title}</span>
          </h3>
          <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300 mt-1 leading-relaxed">
            {t.quizLeaderboard.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadLeaderboard()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-400 text-xs font-bold text-gray-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{t.quizLeaderboard.refreshBtn}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="px-5 sm:px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t.quizPage.categoryLabel}>
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-flag-500 text-white'
                    : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                }`}
              >
                {getCategoryLabel(cat)}
              </button>
            );
          })}
        </div>

        <div
          className="inline-flex items-center p-1 bg-gray-100 dark:bg-slate-800 rounded-xl self-start md:self-auto shrink-0"
          role="group"
          aria-label={t.quizPage.difficultyLabel}
        >
          {(
            [
              { key: 'all', label: t.quizLeaderboard.allDifficulty },
              { key: 'standard', label: t.quizPage.standardMode },
              { key: 'blitz', label: t.quizPage.blitzMode },
            ] as { key: DifficultyFilter; label: string }[]
          ).map((item) => {
            const active = selectedDifficulty === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSelectedDifficulty(item.key)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 shadow-xs'
                    : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Signed-in Fan's Current Rank Summary */}
      {currentUserBest && (
        <div className="px-5 sm:px-6 py-3 bg-flag-50/70 dark:bg-emerald-950/50 border-b border-flag-100 dark:border-emerald-900/60 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
          <span className="font-bold text-flag-700 dark:text-emerald-300 flex items-center gap-1.5">
            <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {t.quizLeaderboard.yourRankLabel}: #{formatNumber(currentUserBest.rank, lang)}
            </span>
          </span>
          <span className="font-black text-gray-900 dark:text-slate-100">
            {formatNumber(currentUserBest.entry.score, lang)}/
            {formatNumber(currentUserBest.entry.total, lang)} (
            {formatNumber(currentUserBest.entry.pct, lang)}%)
          </span>
        </div>
      )}

      {/* Table / List Body */}
      <div className="p-5 sm:p-6">
        {loading ? (
          <div className="py-10 text-center text-sm font-medium text-gray-500 dark:text-slate-400">
            {t.quizLeaderboard.loadingText}
          </div>
        ) : error ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-sm font-medium text-amber-700 dark:text-amber-400">{error}</p>
            <button
              type="button"
              onClick={() => void loadLeaderboard()}
              className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 text-xs font-bold text-gray-800 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              {t.quizLeaderboard.refreshBtn}
            </button>
          </div>
        ) : topEntries.length === 0 ? (
          <div className="py-10 px-4 text-center rounded-2xl bg-gray-50 dark:bg-slate-800/50 border border-dashed border-gray-200 dark:border-slate-700">
            <p className="text-sm font-bold text-gray-800 dark:text-slate-200">
              {t.quizLeaderboard.emptyTitle}
            </p>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
              {t.quizLeaderboard.emptyDesc}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-5 sm:-mx-6 px-5 sm:px-6">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                  <th className="pb-2.5 pr-3 w-12">{t.quizLeaderboard.colRank}</th>
                  <th className="pb-2.5 pr-3">{t.quizLeaderboard.colFan}</th>
                  <th className="pb-2.5 pr-3 hidden sm:table-cell">{t.quizLeaderboard.colCategory}</th>
                  <th className="pb-2.5 pr-3 text-right">{t.quizLeaderboard.colScore}</th>
                  <th className="pb-2.5 text-right">{t.quizLeaderboard.colAccuracy}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 text-sm tabular-nums">
                {topEntries.map((entry, idx) => {
                  const rank = idx + 1;
                  const isMe = Boolean(user?.uid && entry.uid === user.uid);
                  const rankClass =
                    rank === 1
                      ? 'text-amber-600 dark:text-amber-400'
                      : rank === 2
                        ? 'text-slate-500 dark:text-slate-300'
                        : rank === 3
                          ? 'text-orange-600 dark:text-orange-400'
                          : 'text-gray-400 dark:text-slate-500';

                  return (
                    <tr
                      key={entry.id}
                      className={
                        isMe
                          ? 'bg-flag-50/50 dark:bg-emerald-950/35'
                          : 'hover:bg-gray-50/70 dark:hover:bg-slate-800/40'
                      }
                    >
                      <td className={`py-3 pr-3 font-black ${rankClass}`}>
                        #{formatNumber(rank, lang)}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-bold text-gray-900 dark:text-slate-100 truncate max-w-[180px] sm:max-w-[240px]">
                            {entry.displayName}
                          </span>
                          {isMe && (
                            <span className="text-[10px] font-black uppercase tracking-wider text-flag-600 dark:text-emerald-400 shrink-0">
                              · {t.quizLeaderboard.youTag}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-gray-500 dark:text-slate-400 sm:hidden mt-0.5">
                          {getCategoryLabel(entry.category)} ·{' '}
                          {entry.mode === 'quick10'
                            ? t.quizLeaderboard.quick10Short
                            : t.quizLeaderboard.fullShort}
                          {entry.difficulty === 'blitz' ? ` · ${t.quizPage.blitzMode}` : ''}
                        </p>
                      </td>
                      <td className="py-3 pr-3 hidden sm:table-cell text-xs text-gray-600 dark:text-slate-300">
                        <span className="font-semibold">{getCategoryLabel(entry.category)}</span>
                        <span className="text-gray-400 dark:text-slate-500"> · </span>
                        <span>
                          {entry.mode === 'quick10'
                            ? t.quizLeaderboard.quick10Short
                            : t.quizLeaderboard.fullShort}
                        </span>
                        {entry.difficulty === 'blitz' && (
                          <span className="inline-flex items-center gap-0.5 ml-1.5 text-amber-600 dark:text-amber-400 font-bold">
                            <Zap className="w-3 h-3" aria-hidden="true" />
                            <span>{t.quizPage.blitzMode}</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3 text-right font-bold text-gray-700 dark:text-slate-200">
                        {formatNumber(entry.score, lang)}/{formatNumber(entry.total, lang)}
                      </td>
                      <td className="py-3 text-right font-black text-flag-600 dark:text-emerald-400">
                        {formatNumber(entry.pct, lang)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
