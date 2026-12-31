import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Crown, Grid3x3, MapPin, RefreshCw, Scale, Search, Trophy } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import {
  ArcadeGameId,
  ArcadeScoreEntry,
  computeArcadeChampionPoints,
  fetchArcadeLeaderboard,
} from '../services/arcadeLeaderboard';
import { playGameSound } from '../utils/cricketMiniGames';

type LeaderboardTab = 'champions' | ArcadeGameId;

interface ArcadeLeaderboardProps {
  refreshTrigger?: number;
  highlightEntryId?: string | null;
  soundEnabled?: boolean;
}

export default function ArcadeLeaderboard({
  refreshTrigger = 0,
  highlightEntryId = null,
  soundEnabled = true,
}: ArcadeLeaderboardProps) {
  const { lang } = useLanguage();
  const [tab, setTab] = useState<LeaderboardTab>('champions');
  const [entries, setEntries] = useState<ArcadeScoreEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (force = false) => {
    setLoading(true);
    const data = await fetchArcadeLeaderboard(force);
    setEntries(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load(false);
  }, [load, refreshTrigger]);

  const rankedRows = useMemo(() => {
    if (tab === 'champions') {
      return [...entries]
        .map((entry) => ({
          entry,
          rankScore: computeArcadeChampionPoints(entry),
          displayScore: `${formatNumber(computeArcadeChampionPoints(entry), lang)} ${lang === 'bn' ? 'এক্সপি' : 'XP'}`,
        }))
        .sort((a, b) => b.rankScore - a.rankScore || b.entry.createdAtMs - a.entry.createdAtMs)
        .slice(0, 15);
    }

    return entries
      .filter((e) => e.game === tab)
      .sort((a, b) => b.score - a.score || b.createdAtMs - a.createdAtMs)
      .slice(0, 15)
      .map((entry) => ({
        entry,
        rankScore: entry.score,
        displayScore:
          tab === 'duel'
            ? `${formatNumber(entry.score, lang)} ${lang === 'bn' ? 'স্ট্রিক' : 'Streak'}`
            : `${formatNumber(entry.score, lang)} ${lang === 'bn' ? 'পয়েন্ট' : 'PTS'}`,
      }));
  }, [entries, tab, lang]);

  const getGameBadgeLabel = (g: ArcadeGameId): string => {
    if (g === 'grid') return lang === 'bn' ? 'গ্রিড ৩×৩' : 'Tigers Grid';
    if (g === 'duel') return lang === 'bn' ? 'স্ট্যাট ডুয়েল' : 'Stat Duel';
    return lang === 'bn' ? 'টাইগার অনুমান' : 'Guess Tiger';
  };

  return (
    <section
      id="arcade-leaderboard"
      className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200 dark:border-slate-800 shadow-xs overflow-hidden"
    >
      <div className="px-5 sm:px-7 py-5 border-b border-stone-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.18em] text-flag-600 dark:text-emerald-400">
            <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'bn' ? 'লাইভ গ্লোবাল র‍্যাংকিং' : 'Live Global Arcade Rankings'}
            </span>
          </div>
          <h2 className="mt-1 text-xl sm:text-2xl font-black tracking-tight text-gray-900 dark:text-white">
            {lang === 'bn'
              ? 'ক্রিকেটার.বিডি আর্কেড লিডারবোর্ড'
              : 'Global Arcade Leaderboard'}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            playGameSound('reset', soundEnabled);
            void load(true);
          }}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 text-xs font-bold text-gray-700 dark:text-slate-300 hover:border-flag-500/50 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="px-5 sm:px-7 py-3 bg-stone-50/70 dark:bg-slate-800/40 border-b border-stone-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto">
        {(
          [
            {
              id: 'champions' as LeaderboardTab,
              label: lang === 'bn' ? 'অল-আর্কেড চ্যাম্পিয়নস' : 'All-Arcade Champions',
              icon: Crown,
            },
            {
              id: 'grid' as LeaderboardTab,
              label: lang === 'bn' ? 'টাইগার্স গ্রিড ৩×৩' : 'Tigers Grid 3×3',
              icon: Grid3x3,
            },
            {
              id: 'duel' as LeaderboardTab,
              label: lang === 'bn' ? 'স্ট্যাট ডুয়েল' : 'Stat Duel',
              icon: Scale,
            },
            {
              id: 'guess' as LeaderboardTab,
              label: lang === 'bn' ? 'টাইগার অনুমান' : 'Guess the Tiger',
              icon: Search,
            },
          ]
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                playGameSound('tab', soundEnabled);
                setTab(item.id);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                active
                  ? 'bg-flag-600 dark:bg-emerald-700 text-white border-flag-600 dark:border-emerald-600'
                  : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:border-flag-500/40'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Rankings Table */}
      <div className="p-5 sm:p-7">
        {loading ? (
          <div className="py-10 text-center text-sm font-semibold text-gray-500 dark:text-slate-400">
            {lang === 'bn' ? 'লিডারবোর্ড লোড হচ্ছে...' : 'Loading live rankings...'}
          </div>
        ) : rankedRows.length === 0 ? (
          <div className="py-10 text-center max-w-md mx-auto">
            <Trophy className="w-8 h-8 text-gray-300 dark:text-slate-600 mx-auto mb-2" aria-hidden="true" />
            <p className="text-sm font-bold text-gray-700 dark:text-slate-200">
              {lang === 'bn'
                ? 'এই বিভাগে এখনো কোনো স্কোর জমা পড়েনি।'
                : 'No scores posted in this category yet.'}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
              {lang === 'bn'
                ? 'উপরের যেকোনো একটি গেম খেলে প্রথম চ্যাম্পিয়ন হিসেবে আপনার নাম তুলুন!'
                : 'Finish a round above to claim the first #1 spot on the global board.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-stone-100 dark:divide-slate-800">
            {rankedRows.map(({ entry, displayScore }, idx) => {
              const isHighlighted = highlightEntryId === entry.id;
              return (
                <div
                  key={entry.id}
                  className={`py-3 px-3 rounded-xl flex items-center justify-between gap-3 transition-colors ${
                    isHighlighted
                      ? 'bg-flag-50 dark:bg-emerald-950/35 ring-1 ring-flag-500/40'
                      : idx === 0
                        ? 'bg-amber-50/60 dark:bg-amber-950/15'
                        : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 text-sm font-black tabular-nums shrink-0 ${
                        idx === 0
                          ? 'text-amber-600 dark:text-flag-gold-400'
                          : idx === 1
                            ? 'text-slate-500 dark:text-slate-300'
                            : idx === 2
                              ? 'text-amber-800 dark:text-amber-500'
                              : 'text-gray-400 dark:text-slate-500'
                      }`}
                    >
                      #{formatNumber(idx + 1, lang)}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-gray-900 dark:text-white truncate">
                          {entry.nickname}
                        </span>
                        {tab === 'champions' && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-flag-600 dark:text-emerald-400 shrink-0">
                            {getGameBadgeLabel(entry.game)}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-medium text-gray-500 dark:text-slate-400">
                        {entry.district && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                            {entry.district}
                          </span>
                        )}
                        {entry.detailLabel && <span>{entry.detailLabel}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-sm sm:text-base font-black tabular-nums text-flag-700 dark:text-flag-gold-400">
                      {displayScore}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
