import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, ArrowUpRight, BarChart3, ChevronDown, Search, Trophy, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  getLocalizedPlayerName,
} from '../i18n/translations';
import { BANGLADESH_DIVISIONS, BangladeshDivisionId } from '../data/bangladeshGeo';
import { normalizeBnDigits } from '../services/recordsBookmarks';
import { Player } from '../types/player';
import {
  LeaderboardSortMetric,
  RegionLeaderboardRow,
  buildDistrictLeaderboard,
  buildDivisionLeaderboard,
  getRegionMetricValue,
  sortRegionLeaderboard,
} from '../utils/hometownXi';

type LeaderboardScope = 'districts' | 'divisions';

interface DistrictLeaderboardProps {
  allPlayers: Player[];
  selectedDistrict: string;
  onSelectDistrict: (districtId: string) => void;
}

const METRIC_OPTIONS: { id: LeaderboardSortMetric; en: string; bn: string }[] = [
  { id: 'players', en: 'Players', bn: 'খেলোয়াড়' },
  { id: 'runs', en: 'Runs', bn: 'রান' },
  { id: 'wickets', en: 'Wickets', bn: 'উইকেট' },
  { id: 'hundreds', en: '100s', bn: 'সেঞ্চুরি' },
  { id: 'fiveWickets', en: '5W Hauls', bn: '৫ উইকেট' },
];

const INITIAL_DISTRICTS_SHOWN = 10;

export default function DistrictLeaderboard({
  allPlayers,
  selectedDistrict,
  onSelectDistrict,
}: DistrictLeaderboardProps) {
  const { lang } = useLanguage();
  const [scope, setScope] = useState<LeaderboardScope>('districts');
  const [metric, setMetric] = useState<LeaderboardSortMetric>('players');
  const [divisionFilter, setDivisionFilter] = useState<'all' | BangladeshDivisionId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAll, setShowAll] = useState(false);

  const districtRows = useMemo(() => buildDistrictLeaderboard(allPlayers), [allPlayers]);
  const divisionRows = useMemo(() => buildDivisionLeaderboard(allPlayers), [allPlayers]);

  const activeRows = scope === 'districts' ? districtRows : divisionRows;

  const [compareA, setCompareA] = useState<string>('');
  const [compareB, setCompareB] = useState<string>('');

  // Keep comparison defaults sensible when scope or selected district changes
  useEffect(() => {
    if (activeRows.length === 0) return;
    const ranked = sortRegionLeaderboard(activeRows, 'players');
    const defaultA =
      scope === 'districts' && ranked.some((r) => r.id === selectedDistrict)
        ? selectedDistrict
        : ranked[0]?.id || '';
    const defaultB = ranked.find((r) => r.id !== defaultA)?.id || ranked[0]?.id || '';
    setCompareA((prev) => (prev && activeRows.some((r) => r.id === prev) ? prev : defaultA));
    setCompareB((prev) =>
      prev && activeRows.some((r) => r.id === prev) && prev !== defaultA ? prev : defaultB
    );
  }, [scope, activeRows, selectedDistrict]);

  const sortedRows = useMemo(() => {
    const q = normalizeBnDigits(searchQuery.trim()).toLowerCase();
    const filtered = activeRows.filter((row) => {
      if (scope === 'districts' && divisionFilter !== 'all' && row.divisionId !== divisionFilter) {
        return false;
      }
      if (q) {
        const hay = `${row.nameEn} ${row.nameBn} ${row.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortRegionLeaderboard(filtered, metric);
  }, [scope, activeRows, divisionFilter, searchQuery, metric]);

  const maxValue = useMemo(
    () => (sortedRows.length > 0 ? Math.max(1, getRegionMetricValue(sortedRows[0], metric)) : 1),
    [sortedRows, metric]
  );

  const displayedRows =
    scope === 'districts' && !showAll && !searchQuery.trim() && divisionFilter === 'all'
      ? sortedRows.slice(0, INITIAL_DISTRICTS_SHOWN)
      : sortedRows;

  const regionA = useMemo(
    () => activeRows.find((r) => r.id === compareA) || activeRows[0] || null,
    [activeRows, compareA]
  );
  const regionB = useMemo(
    () =>
      activeRows.find((r) => r.id === compareB) ||
      activeRows.find((r) => r.id !== regionA?.id) ||
      null,
    [activeRows, compareB, regionA]
  );

  const getMetricUnit = (m: LeaderboardSortMetric): string => {
    switch (m) {
      case 'runs':
        return lang === 'bn' ? 'রান' : 'runs';
      case 'wickets':
        return lang === 'bn' ? 'উইকেট' : 'wkts';
      case 'hundreds':
        return lang === 'bn' ? 'সেঞ্চুরি' : '100s';
      case 'fiveWickets':
        return lang === 'bn' ? '৫ উই.' : '5W';
      default:
        return lang === 'bn' ? 'জন' : 'players';
    }
  };

  const handleRowClick = (row: RegionLeaderboardRow) => {
    if (scope === 'districts') {
      onSelectDistrict(row.id);
      return;
    }
    // For division click, select the top-producing district inside that division
    const topDistrictInDivision = sortRegionLeaderboard(
      districtRows.filter((d) => d.divisionId === row.id),
      'players'
    )[0];
    if (topDistrictInDivision) {
      onSelectDistrict(topDistrictInDivision.id);
    }
  };

  const topRow = sortedRows[0];

  return (
    <section
      aria-labelledby="district-leaderboard-heading"
      className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-gray-100 dark:border-slate-800 p-5 sm:p-7 space-y-5"
    >
      {/* Header + Scope Toggle */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-gray-100 dark:border-slate-800">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-flag-600 dark:text-emerald-400 flex items-center gap-1.5 mb-1">
            <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {lang === 'bn' ? 'বাংলাদেশের ক্রিকেট মানচিত্র র‍্যাংকিং' : 'TALENT MAP LEADERBOARD'}
            </span>
          </p>
          <h2
            id="district-leaderboard-heading"
            className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight"
          >
            {lang === 'bn'
              ? 'জেলা ও বিভাগভিত্তিক শীর্ষ তালিকা'
              : 'District & Division Leaderboard'}
          </h2>
          {topRow && (
            <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'bn'
                  ? `শীর্ষে ${topRow.nameBn} (${formatNumber(getRegionMetricValue(topRow, metric), 'bn')} ${getMetricUnit(metric)}) · যেকোনো সারিতে ট্যাপ করে মানচিত্রে দেখুন`
                  : `${topRow.nameEn} leads with ${getRegionMetricValue(topRow, metric).toLocaleString()} ${getMetricUnit(metric)} · Tap any row to jump on the map`}
              </span>
            </p>
          )}
        </div>

        <div
          className="inline-flex items-center p-1 rounded-xl bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 self-start md:self-auto shrink-0"
          role="tablist"
          aria-label={lang === 'bn' ? 'র‍্যাংকিং পরিসর' : 'Leaderboard scope'}
        >
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'districts'}
            onClick={() => {
              setScope('districts');
              setShowAll(false);
            }}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              scope === 'districts'
                ? 'bg-flag-500 text-white shadow-xs'
                : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {lang === 'bn'
              ? `জেলা (${formatNumber(districtRows.length, 'bn')})`
              : `Districts (${districtRows.length})`}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'divisions'}
            onClick={() => setScope('divisions')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              scope === 'divisions'
                ? 'bg-flag-500 text-white shadow-xs'
                : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {lang === 'bn'
              ? `বিভাগ (${formatNumber(divisionRows.length, 'bn')})`
              : `Divisions (${divisionRows.length})`}
          </button>
        </div>
      </div>

      {/* Metric Sort Selector + Search & Division Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {METRIC_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMetric(opt.id)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                metric === opt.id
                  ? 'bg-gray-900 dark:bg-white text-white dark:text-slate-950 border-gray-900 dark:border-white'
                  : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-800 hover:border-gray-400'
              }`}
            >
              {lang === 'bn' ? opt.bn : opt.en}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {scope === 'districts' && (
            <select
              value={divisionFilter}
              onChange={(e) => setDivisionFilter(e.target.value as 'all' | BangladeshDivisionId)}
              aria-label={lang === 'bn' ? 'বিভাগ অনুযায়ী বাছাই' : 'Filter by division'}
              className="min-h-[36px] px-3 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-800 dark:text-slate-100 cursor-pointer"
            >
              <option value="all" className="dark:bg-slate-900">
                {lang === 'bn' ? 'সকল বিভাগ' : 'All Divisions'}
              </option>
              {BANGLADESH_DIVISIONS.map((d) => (
                <option key={d.id} value={d.id} className="dark:bg-slate-900">
                  {lang === 'bn' ? d.nameBn : d.nameEn}
                </option>
              ))}
            </select>
          )}

          <div className="relative flex-1 sm:w-48 sm:flex-initial">
            <Search
              className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                scope === 'districts'
                  ? lang === 'bn'
                    ? 'জেলা খুঁজুন...'
                    : 'Search district...'
                  : lang === 'bn'
                    ? 'বিভাগ খুঁজুন...'
                    : 'Search division...'
              }
              aria-label={lang === 'bn' ? 'অঞ্চল অনুসন্ধান' : 'Search region'}
              className="w-full min-h-[36px] pl-8 pr-7 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-flag-500/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={lang === 'bn' ? 'মুছুন' : 'Clear search'}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {(divisionFilter !== 'all' || searchQuery.trim()) && (
            <button
              type="button"
              onClick={() => {
                setDivisionFilter('all');
                setSearchQuery('');
              }}
              className="text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer px-1"
            >
              {lang === 'bn' ? 'রিসেট' : 'Reset'}
            </button>
          )}
        </div>
      </div>

      {/* Ranked Horizontal Bar List */}
      <div className="divide-y divide-gray-100 dark:divide-slate-800 border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        {displayedRows.length === 0 && (
          <div className="p-8 text-center text-xs font-bold text-gray-500 dark:text-slate-400">
            {lang === 'bn' ? 'কোনো মিল পাওয়া যায়নি।' : 'No matching regions found.'}
          </div>
        )}
        {displayedRows.map((row, idx) => {
          const val = getRegionMetricValue(row, metric);
          const pct = Math.max(val > 0 ? 4 : 0, Math.round((val / maxValue) * 100));
          const isSelected = scope === 'districts' && row.id === selectedDistrict;
          const rank = idx + 1;
          const starName = row.topStar ? getLocalizedPlayerName(row.topStar, lang, 'short') : null;

          return (
            <div
              key={row.id}
              onClick={() => handleRowClick(row)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleRowClick(row);
                }
              }}
              className={`px-4 py-3 flex flex-col gap-2 transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-flag-50/80 dark:bg-emerald-950/50'
                  : 'hover:bg-gray-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 text-xs font-black tabular-nums shrink-0 ${
                      rank === 1
                        ? 'text-amber-600 dark:text-amber-400'
                        : rank <= 3
                          ? 'text-flag-600 dark:text-emerald-400'
                          : 'text-gray-400 dark:text-slate-500'
                    }`}
                  >
                    #{formatNumber(rank, lang)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-gray-900 dark:text-white truncate">
                      {lang === 'bn' ? row.nameBn : row.nameEn}
                      {isSelected && (
                        <span className="ml-2 text-[10px] font-bold uppercase tracking-wider text-flag-600 dark:text-emerald-400">
                          {lang === 'bn' ? 'নির্বাচিত' : 'Selected'}
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] font-medium text-gray-500 dark:text-slate-400 truncate tabular-nums">
                      {formatNumber(row.playerCount, lang)}{' '}
                      {lang === 'bn' ? 'খেলোয়াড়' : 'players'} ·{' '}
                      {formatNumber(row.totalRuns, lang)} {lang === 'bn' ? 'রান' : 'runs'} ·{' '}
                      {formatNumber(row.totalWickets, lang)} {lang === 'bn' ? 'উই.' : 'wkts'}
                      {row.topStar && starName && (
                        <>
                          {' '}
                          ·{' '}
                          <Link
                            to={`/players/${row.topStar.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-0.5 font-bold text-gray-700 dark:text-slate-200 hover:text-flag-600 dark:hover:text-emerald-400 hover:underline"
                          >
                            {starName}
                            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                          </Link>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-base font-black text-gray-900 dark:text-white tabular-nums">
                    {formatNumber(val, lang)}
                  </span>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500">
                    {getMetricUnit(metric)}
                  </span>
                </div>
              </div>

              <div className="h-1.5 w-full rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    rank === 1
                      ? 'bg-amber-500'
                      : isSelected
                        ? 'bg-flag-500 dark:bg-emerald-400'
                        : 'bg-flag-500/80 dark:bg-emerald-500/80'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Expand / Collapse for Districts */}
      {scope === 'districts' &&
        !searchQuery.trim() &&
        divisionFilter === 'all' &&
        sortedRows.length > INITIAL_DISTRICTS_SHOWN && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-400 text-xs font-bold text-gray-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <ChevronDown
                className={`w-4 h-4 transition-transform ${showAll ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
              <span>
                {showAll
                  ? lang === 'bn'
                    ? 'শীর্ষ ১০ দেখান'
                    : 'Show Top 10'
                  : lang === 'bn'
                    ? `সব ${formatNumber(sortedRows.length, 'bn')} জেলা দেখুন`
                    : `Show All ${sortedRows.length} Districts`}
              </span>
            </button>
          </div>
        )}

      {/* Head-to-Head Region Comparison Explorer */}
      {regionA && regionB && (
        <div
          id="district-compare"
          className="scroll-mt-24 pt-5 border-t border-gray-100 dark:border-slate-800 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-flag-600 dark:text-emerald-400 flex items-center gap-1.5">
                <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {scope === 'districts'
                    ? lang === 'bn'
                      ? 'জেলা বনাম জেলা তুলনা'
                      : 'HEAD-TO-HEAD DISTRICT COMPARE'
                    : lang === 'bn'
                      ? 'বিভাগ বনাম বিভাগ তুলনা'
                      : 'HEAD-TO-HEAD DIVISION COMPARE'}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCompareA(regionB.id);
                setCompareB(regionA.id);
              }}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-slate-800 text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700 cursor-pointer min-h-[32px]"
            >
              <ArrowLeftRight className="w-3 h-3" aria-hidden="true" />
              <span>{lang === 'bn' ? 'অদলবদল করুন' : 'Swap'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={regionA.id}
              onChange={(e) => setCompareA(e.target.value)}
              aria-label={lang === 'bn' ? 'প্রথম অঞ্চল' : 'First region to compare'}
              className="w-full min-h-[40px] px-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-flag-500/35 dark:border-emerald-500/40 text-sm font-black text-gray-900 dark:text-white cursor-pointer"
            >
              {sortRegionLeaderboard(activeRows, 'players').map((r) => (
                <option key={r.id} value={r.id} className="dark:bg-slate-900">
                  {lang === 'bn' ? r.nameBn : r.nameEn} ({formatNumber(r.playerCount, lang)})
                </option>
              ))}
            </select>
            <select
              value={regionB.id}
              onChange={(e) => setCompareB(e.target.value)}
              aria-label={lang === 'bn' ? 'দ্বিতীয় অঞ্চল' : 'Second region to compare'}
              className="w-full min-h-[40px] px-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-500/35 dark:border-amber-500/40 text-sm font-black text-gray-900 dark:text-white cursor-pointer"
            >
              {sortRegionLeaderboard(activeRows, 'players').map((r) => (
                <option key={r.id} value={r.id} className="dark:bg-slate-900">
                  {lang === 'bn' ? r.nameBn : r.nameEn} ({formatNumber(r.playerCount, lang)})
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-2xl bg-gray-50 dark:bg-slate-800/50 border border-gray-200/80 dark:border-slate-800 p-4 space-y-3.5">
            {(
              [
                {
                  key: 'players',
                  en: 'Total Players',
                  bn: 'মোট খেলোয়াড়',
                  valA: regionA.playerCount,
                  valB: regionB.playerCount,
                },
                {
                  key: 'runs',
                  en: 'Combined Runs',
                  bn: 'সম্মিলিত রান',
                  valA: regionA.totalRuns,
                  valB: regionB.totalRuns,
                },
                {
                  key: 'wickets',
                  en: 'Combined Wickets',
                  bn: 'সম্মিলিত উইকেট',
                  valA: regionA.totalWickets,
                  valB: regionB.totalWickets,
                },
                {
                  key: 'hundreds',
                  en: 'Centuries (100s)',
                  bn: 'সেঞ্চুরি (১০০+)',
                  valA: regionA.totalHundreds,
                  valB: regionB.totalHundreds,
                },
                {
                  key: 'fiveWickets',
                  en: '5-Wicket Hauls',
                  bn: '৫ উইকেট',
                  valA: regionA.totalFiveWickets,
                  valB: regionB.totalFiveWickets,
                },
              ] as const
            ).map((row) => {
              const total = row.valA + row.valB;
              const pctA = total > 0 ? Math.round((row.valA / total) * 100) : 50;
              const pctB = 100 - pctA;
              const aLeads = row.valA > row.valB;
              const bLeads = row.valB > row.valA;
              return (
                <div key={row.key} className="space-y-1">
                  <div className="grid grid-cols-3 items-baseline gap-2 text-xs tabular-nums">
                    <span
                      className={`font-black ${
                        aLeads ? 'text-flag-600 dark:text-emerald-400' : 'text-gray-700 dark:text-slate-300'
                      }`}
                    >
                      {formatNumber(row.valA, lang)}
                    </span>
                    <span className="text-center text-[11px] font-bold text-gray-500 dark:text-slate-400">
                      {lang === 'bn' ? row.bn : row.en}
                    </span>
                    <span
                      className={`text-right font-black ${
                        bLeads ? 'text-amber-700 dark:text-amber-400' : 'text-gray-700 dark:text-slate-300'
                      }`}
                    >
                      {formatNumber(row.valB, lang)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-gray-200 dark:bg-slate-700">
                    <div
                      className="h-full bg-flag-500 dark:bg-emerald-500 transition-all duration-300"
                      style={{ width: `${pctA}%` }}
                    />
                    <div
                      className="h-full bg-amber-500 dark:bg-amber-400 transition-all duration-300 border-l-2 border-white dark:border-slate-900"
                      style={{ width: `${pctB}%` }}
                    />
                  </div>
                </div>
              );
            })}

            <div className="pt-2 border-t border-gray-200/70 dark:border-slate-700/70 flex items-center justify-between gap-2 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => handleRowClick(regionA)}
                className="text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                {lang === 'bn' ? `${regionA.nameBn} দেখুন` : `Explore ${regionA.nameEn}`} →
              </button>
              <button
                type="button"
                onClick={() => handleRowClick(regionB)}
                className="text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
              >
                {lang === 'bn' ? `${regionB.nameBn} দেখুন` : `Explore ${regionB.nameEn}`} →
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
