import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Clock,
  Crown,
  Filter,
  Flag,
  LayoutGrid,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import {
  TournamentCampaign,
  TournamentCategory,
  TournamentFormat,
} from '../data/tournaments';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  translateCaptainName,
  translateFormat,
} from '../i18n/translations';

type CategoryFilter = 'all' | TournamentCategory;
type FormatFilter = 'all' | TournamentFormat;
type DecadeFilter = 'all' | '1990s' | '2000s' | '2010s' | '2020s';
type DivisionFilter = 'all' | 'men' | 'women' | 'u19';
type SortMode = 'newest' | 'oldest' | 'wins' | 'winrate';
type ViewMode = 'grid' | 'timeline';

function getCampaignDivision(c: TournamentCampaign): 'men' | 'women' | 'u19' {
  const txt = `${c.id} ${c.titleEn}`.toLowerCase();
  if (txt.includes('u19') || txt.includes('u-19') || txt.includes('under-19') || txt.includes('youth')) {
    return 'u19';
  }
  if (txt.includes('women') || txt.includes('tigress')) {
    return 'women';
  }
  return 'men';
}

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
function normalizeDigits(str: string): string {
  return str.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

const VALID_CATEGORIES: CategoryFilter[] = ['all', 'odi-wc', 'icc-other', 'womens-youth', 'series'];
const VALID_FORMATS: FormatFilter[] = ['all', 'ODI', 'T20I', 'Test'];
const VALID_DECADES: DecadeFilter[] = ['all', '1990s', '2000s', '2010s', '2020s'];
const VALID_DIVISIONS: DivisionFilter[] = ['all', 'men', 'women', 'u19'];
const VALID_SORTS: SortMode[] = ['newest', 'oldest', 'wins', 'winrate'];
const VALID_VIEWS: ViewMode[] = ['grid', 'timeline'];

export default function TournamentsHub() {
  const { players, tournaments } = useData();
  const { lang, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawCat = searchParams.get('category') as CategoryFilter | null;
  const rawFmt = searchParams.get('format') as FormatFilter | null;
  const rawDecade = searchParams.get('decade') as DecadeFilter | null;
  const rawDiv = searchParams.get('division') as DivisionFilter | null;
  const rawSort = searchParams.get('sort') as SortMode | null;
  const rawView = searchParams.get('view') as ViewMode | null;

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>(
    rawCat && VALID_CATEGORIES.includes(rawCat) ? rawCat : 'all'
  );
  const [formatFilter, setFormatFilter] = useState<FormatFilter>(
    rawFmt && VALID_FORMATS.includes(rawFmt) ? rawFmt : 'all'
  );
  const [decadeFilter, setDecadeFilter] = useState<DecadeFilter>(
    rawDecade && VALID_DECADES.includes(rawDecade) ? rawDecade : 'all'
  );
  const [divisionFilter, setDivisionFilter] = useState<DivisionFilter>(
    rawDiv && VALID_DIVISIONS.includes(rawDiv) ? rawDiv : 'all'
  );
  const [sortMode, setSortMode] = useState<SortMode>(
    rawSort && VALID_SORTS.includes(rawSort) ? rawSort : 'newest'
  );
  const [viewMode, setViewMode] = useState<ViewMode>(
    rawView && VALID_VIEWS.includes(rawView) ? rawView : 'grid'
  );
  const [highlightsOnly, setHighlightsOnly] = useState(searchParams.get('highlights') === '1');
  const [searchQuery, setSearchQuery] = useState('');

  const highlightedId = searchParams.get('campaign') || '';

  const updateParams = (updates: {
    category?: CategoryFilter;
    format?: FormatFilter;
    decade?: DecadeFilter;
    division?: DivisionFilter;
    sort?: SortMode;
    view?: ViewMode;
    highlights?: boolean;
  }) => {
    const next = new URLSearchParams(searchParams);
    if (updates.category !== undefined) {
      if (updates.category === 'all') next.delete('category');
      else next.set('category', updates.category);
    }
    if (updates.format !== undefined) {
      if (updates.format === 'all') next.delete('format');
      else next.set('format', updates.format);
    }
    if (updates.decade !== undefined) {
      if (updates.decade === 'all') next.delete('decade');
      else next.set('decade', updates.decade);
    }
    if (updates.division !== undefined) {
      if (updates.division === 'all') next.delete('division');
      else next.set('division', updates.division);
    }
    if (updates.sort !== undefined) {
      if (updates.sort === 'newest') next.delete('sort');
      else next.set('sort', updates.sort);
    }
    if (updates.view !== undefined) {
      if (updates.view === 'grid') next.delete('view');
      else next.set('view', updates.view);
    }
    if (updates.highlights !== undefined) {
      if (!updates.highlights) next.delete('highlights');
      else next.set('highlights', '1');
    }
    setSearchParams(next, { replace: true });
  };

  const playerLookup = useMemo(() => {
    const map = new Map<string, (typeof players)[number]>();
    players.forEach((p) => map.set(p.id, p));
    return map;
  }, [players]);

  useEffect(() => {
    if (!highlightedId) return;
    const el = document.getElementById(`campaign-${highlightedId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightedId]);

  const summaryStats = useMemo(() => {
    const totalCampaigns = tournaments.length;
    const titlesCount = tournaments.filter((c) => c.tier === 'champion').length;
    const knockoutsCount = tournaments.filter((c) => c.tier === 'knockout').length;
    const totalWins = tournaments.reduce((sum, c) => sum + c.record.won, 0);
    return { totalCampaigns, titlesCount, knockoutsCount, totalWins };
  }, [tournaments]);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: tournaments.length,
      'odi-wc': 0,
      'icc-other': 0,
      'womens-youth': 0,
      series: 0,
    };
    tournaments.forEach((c) => {
      counts[c.category] += 1;
    });
    return counts;
  }, [tournaments]);

  const filteredCampaigns = useMemo(() => {
    const q = normalizeDigits(searchQuery.trim()).toLowerCase();
    const matches = tournaments.filter((c) => {
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (formatFilter !== 'all' && c.format !== formatFilter) return false;
      if (divisionFilter !== 'all' && getCampaignDivision(c) !== divisionFilter) return false;
      if (decadeFilter === '1990s' && c.year >= 2000) return false;
      if (decadeFilter === '2000s' && (c.year < 2000 || c.year >= 2010)) return false;
      if (decadeFilter === '2010s' && (c.year < 2010 || c.year >= 2020)) return false;
      if (decadeFilter === '2020s' && c.year < 2020) return false;
      if (highlightsOnly && c.tier === 'landmark') return false;
      if (q) {
        const starNames = c.standoutPlayerIds.flatMap((pid) => {
          const p = playerLookup.get(pid);
          return p ? [p.fullName, p.knownAs, p.nameBn || ''] : [pid];
        });
        const haystack = normalizeDigits(
          [
            String(c.year),
            c.titleEn,
            c.titleBn,
            c.hostEn,
            c.hostBn,
            c.finishEn,
            c.finishBn,
            c.captainNameEn,
            c.captainNameBn,
            c.summaryEn,
            c.summaryBn,
            ...starNames,
          ].join(' ')
        ).toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const getWinRate = (c: TournamentCampaign) =>
      c.record.played > 0 ? c.record.won / c.record.played : 0;

    return matches.sort((a, b) => {
      switch (sortMode) {
        case 'oldest':
          return a.year - b.year || a.id.localeCompare(b.id);
        case 'wins':
          return b.record.won - a.record.won || b.year - a.year;
        case 'winrate':
          return getWinRate(b) - getWinRate(a) || b.record.won - a.record.won;
        default:
          return b.year - a.year || a.id.localeCompare(b.id);
      }
    });
  }, [tournaments, categoryFilter, formatFilter, divisionFilter, decadeFilter, highlightsOnly, searchQuery, sortMode, playerLookup]);

  const timelineYears = useMemo(() => {
    const yrs = Array.from(new Set(filteredCampaigns.map((c) => c.year)));
    return yrs.sort((a, b) => (sortMode === 'oldest' ? a - b : b - a));
  }, [filteredCampaigns, sortMode]);

  const scrollToCampaignYear = (year: number) => {
    const match = filteredCampaigns.find((c) => c.year === year);
    if (!match) return;
    const el = document.getElementById(`campaign-${match.id}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const hasActiveFilters =
    categoryFilter !== 'all' ||
    formatFilter !== 'all' ||
    decadeFilter !== 'all' ||
    divisionFilter !== 'all' ||
    sortMode !== 'newest' ||
    highlightsOnly ||
    searchQuery.trim() !== '';

  const resetFilters = () => {
    setCategoryFilter('all');
    setFormatFilter('all');
    setDecadeFilter('all');
    setDivisionFilter('all');
    setSortMode('newest');
    setHighlightsOnly(false);
    setSearchQuery('');
    const next = new URLSearchParams(searchParams);
    next.delete('category');
    next.delete('format');
    next.delete('decade');
    next.delete('division');
    next.delete('sort');
    next.delete('highlights');
    next.delete('campaign');
    setSearchParams(next, { replace: true });
  };

  const getPlayerLabel = (id: string, fallback: string) => {
    const p = playerLookup.get(id);
    if (!p) return lang === 'bn' ? translateCaptainName(fallback, 'bn', id) : fallback;
    return lang === 'bn' ? translateCaptainName(p.knownAs, 'bn', p.id) : p.knownAs;
  };

  const getTierMeta = (campaign: TournamentCampaign) => {
    if (campaign.tier === 'champion') {
      return {
        icon: Trophy,
        label: lang === 'bn' ? campaign.finishBn : campaign.finishEn,
        className: 'text-amber-700 dark:text-amber-400',
      };
    }
    if (campaign.tier === 'knockout') {
      return {
        icon: Award,
        label: lang === 'bn' ? campaign.finishBn : campaign.finishEn,
        className: 'text-[#006a4e] dark:text-emerald-400',
      };
    }
    return {
      icon: Flag,
      label: lang === 'bn' ? campaign.finishBn : campaign.finishEn,
      className: 'text-gray-600 dark:text-slate-400',
    };
  };

  const categories: { key: CategoryFilter; label: string }[] = [
    { key: 'all', label: t.tournamentsHub.catAll },
    { key: 'odi-wc', label: t.tournamentsHub.catOdiWc },
    { key: 'icc-other', label: t.tournamentsHub.catIccOther },
    { key: 'womens-youth', label: t.tournamentsHub.catWomensYouth },
    { key: 'series', label: t.tournamentsHub.catSeries },
  ];

  const formats: FormatFilter[] = ['all', 'ODI', 'T20I', 'Test'];

  return (
    <div className="space-y-8">
      {/* Operational Summary Strip */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-gray-200 dark:divide-slate-800">
        <div className="p-5 text-center">
          <p className="text-3xl font-black text-gray-900 dark:text-slate-100 tabular-nums">
            {formatNumber(summaryStats.totalCampaigns, lang)}
          </p>
          <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 mt-1">
            {t.tournamentsHub.campaignsLabel}
          </p>
        </div>
        <div className="p-5 text-center">
          <p className="text-3xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
            {formatNumber(summaryStats.titlesCount, lang)}
          </p>
          <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 mt-1">
            {t.tournamentsHub.titlesWonLabel}
          </p>
        </div>
        <div className="p-5 text-center">
          <p className="text-3xl font-black text-[#006a4e] dark:text-emerald-400 tabular-nums">
            {formatNumber(summaryStats.knockoutsCount, lang)}
          </p>
          <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 mt-1">
            {t.tournamentsHub.knockoutRunsLabel}
          </p>
        </div>
        <div className="p-5 text-center">
          <p className="text-3xl font-black text-gray-900 dark:text-slate-100 tabular-nums">
            {formatNumber(summaryStats.totalWins, lang)}
          </p>
          <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 mt-1">
            {t.tournamentsHub.totalWinsLabel}
          </p>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Category Segmented Controls */}
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label={t.tournamentsHub.catAll}
          >
            {categories.map((cat) => {
              const active = categoryFilter === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat.key);
                    updateParams({ category: cat.key });
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                    active
                      ? 'bg-[#006a4e] text-white'
                      : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {cat.label} ({formatNumber(categoryCounts[cat.key], lang)})
                </button>
              );
            })}
          </div>

          {/* Search Box */}
          <div className="relative w-full lg:w-72 shrink-0">
            <Search
              className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.tournamentsHub.searchPlaceholder}
              className="w-full pl-9 pr-8 py-2 text-sm bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#006a4e] dark:focus:ring-emerald-400 focus:bg-white dark:focus:bg-slate-900"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={t.tournamentsHub.clearFilters}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Format, Decade, Sort & Outcome Filter Row */}
        <div className="space-y-3 pt-3 border-t border-gray-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex items-center p-1 bg-gray-100 dark:bg-slate-800 rounded-lg"
                role="group"
                aria-label={t.tournamentsHub.formatAll}
              >
                {formats.map((fmt) => {
                  const active = formatFilter === fmt;
                  return (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => {
                        setFormatFilter(fmt);
                        updateParams({ format: fmt });
                      }}
                      className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-white shadow-sm'
                          : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                      }`}
                    >
                      {fmt === 'all' ? t.tournamentsHub.formatAll : translateFormat(fmt, lang)}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = !highlightsOnly;
                  setHighlightsOnly(next);
                  updateParams({ highlights: next });
                }}
                aria-pressed={highlightsOnly}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  highlightsOnly
                    ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                    : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600'
                }`}
              >
                <Filter className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.tournamentsHub.championsKnockoutsOnly}</span>
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-slate-400 tabular-nums">
              <span>
                {t.tournamentsHub.showingPrefix}{' '}
                <strong className="text-gray-900 dark:text-slate-100">
                  {formatNumber(filteredCampaigns.length, lang)}
                </strong>{' '}
                {t.tournamentsHub.campaignsSuffix}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-[#006a4e] dark:text-emerald-400 font-bold hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t.tournamentsHub.clearFilters}
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', en: 'All Decades', bn: 'সব দশক' },
                  { id: '1990s', en: '1990s', bn: '১৯৯০ দশক' },
                  { id: '2000s', en: '2000s', bn: '২০০০ দশক' },
                  { id: '2010s', en: '2010s', bn: '২০১০ দশক' },
                  { id: '2020s', en: '2020s', bn: '২০২০ দশক' },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={decadeFilter === d.id}
                  onClick={() => {
                    setDecadeFilter(d.id);
                    updateParams({ decade: d.id });
                  }}
                  className={`px-2.5 py-1.5 min-h-[32px] rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    decadeFilter === d.id
                      ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'bg-gray-100 dark:bg-slate-800/80 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {lang === 'bn' ? d.bn : d.en}
                </button>
              ))}

              <span className="h-4 w-px bg-gray-200 dark:bg-slate-700 mx-1 hidden sm:inline-block" aria-hidden="true" />

              {(
                [
                  { id: 'all', en: 'All Teams', bn: 'সব দল' },
                  { id: 'men', en: "Men's", bn: 'পুরুষ' },
                  { id: 'women', en: "Women's", bn: 'নারী' },
                  { id: 'u19', en: 'U19', bn: 'অনূর্ধ্ব-১৯' },
                ] as const
              ).map((div) => (
                <button
                  key={div.id}
                  type="button"
                  aria-pressed={divisionFilter === div.id}
                  onClick={() => {
                    setDivisionFilter(div.id);
                    updateParams({ division: div.id });
                  }}
                  className={`px-2.5 py-1.5 min-h-[32px] rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    divisionFilter === div.id
                      ? 'bg-[#006a4e] text-white'
                      : 'bg-gray-100 dark:bg-slate-800/80 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {lang === 'bn' ? div.bn : div.en}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div
                className="inline-flex items-center p-1 bg-gray-100 dark:bg-slate-800 rounded-lg"
                role="group"
                aria-label={lang === 'bn' ? 'দেখার ধরন' : 'View mode'}
              >
                <button
                  type="button"
                  aria-pressed={viewMode === 'grid'}
                  onClick={() => {
                    setViewMode('grid');
                    updateParams({ view: 'grid' });
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-white shadow-sm'
                      : 'text-gray-600 dark:text-slate-300'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'কার্ড' : 'Cards'}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === 'timeline'}
                  onClick={() => {
                    setViewMode('timeline');
                    updateParams({ view: 'timeline' });
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                    viewMode === 'timeline'
                      ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-white shadow-sm'
                      : 'text-gray-600 dark:text-slate-300'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'টাইমলাইন' : 'Timeline'}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="tournaments-sort"
                  className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 whitespace-nowrap"
                >
                  {lang === 'bn' ? 'সাজান:' : 'Sort:'}
                </label>
                <select
                  id="tournaments-sort"
                  value={sortMode}
                  onChange={(e) => {
                    const val = e.target.value as SortMode;
                    setSortMode(val);
                    updateParams({ sort: val });
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#006a4e] dark:focus:ring-emerald-400 cursor-pointer"
                >
                  <option value="newest">{lang === 'bn' ? 'নতুন → পুরাতন' : 'Newest First'}</option>
                  <option value="oldest">{lang === 'bn' ? 'পুরাতন → নতুন' : 'Oldest First'}</option>
                  <option value="wins">{lang === 'bn' ? 'সর্বাধিক জয়' : 'Most Wins'}</option>
                  <option value="winrate">{lang === 'bn' ? 'সেরা জয়ের হার' : 'Best Win %'}</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Campaign Archive Cards or Chronological Timeline */}
      {filteredCampaigns.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-12 text-center">
          <Trophy className="w-10 h-10 text-gray-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100">{t.tournamentsHub.noResultsTitle}</h3>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1 mb-5">{t.tournamentsHub.noResultsDesc}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 bg-[#006a4e] text-white text-xs font-bold rounded-lg hover:bg-[#005a42] transition-colors cursor-pointer"
          >
            {t.tournamentsHub.clearFilters}
          </button>
        </div>
      ) : viewMode === 'timeline' ? (
        <div className="space-y-5">
          {timelineYears.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 whitespace-nowrap shrink-0 mr-1">
                {lang === 'bn' ? 'বছরে যান:' : 'Jump:'}
              </span>
              {timelineYears.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => scrollToCampaignYear(yr)}
                  className="px-2.5 py-1.5 min-h-[32px] rounded-lg text-[11px] font-bold tabular-nums bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 hover:border-[#006a4e] dark:hover:border-emerald-400 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  {lang === 'bn' ? formatNumber(yr, lang) : yr}
                </button>
              ))}
            </div>
          )}

          <div className="relative pl-6 sm:pl-10 space-y-5 before:content-[''] before:absolute before:left-[9px] sm:before:left-[13px] before:top-3 before:bottom-3 before:w-0.5 before:bg-gray-200 dark:before:bg-slate-700">
            {filteredCampaigns.map((campaign) => {
              const tierMeta = getTierMeta(campaign);
              const TierIcon = tierMeta.icon;
              const title = lang === 'bn' ? campaign.titleBn : campaign.titleEn;
              const dateLabel = lang === 'bn' ? campaign.dateLabelBn : campaign.dateLabelEn;
              const host = lang === 'bn' ? campaign.hostBn : campaign.hostEn;
              const summary = lang === 'bn' ? campaign.summaryBn : campaign.summaryEn;
              const captainValid = playerLookup.has(campaign.captainId);
              const captainLabel =
                lang === 'bn'
                  ? translateCaptainName(campaign.captainNameBn, 'bn', campaign.captainId)
                  : campaign.captainNameEn;
              const winPct =
                campaign.record.played > 0
                  ? Math.round((campaign.record.won / campaign.record.played) * 100)
                  : 0;
              const dotClass =
                campaign.tier === 'champion'
                  ? 'bg-amber-500'
                  : campaign.tier === 'knockout'
                    ? 'bg-[#006a4e]'
                    : 'bg-gray-400 dark:bg-slate-500';

              return (
                <article
                  key={campaign.id}
                  id={`campaign-${campaign.id}`}
                  className="relative bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 sm:p-6 scroll-mt-24"
                >
                  <span
                    className={`absolute -left-6 sm:-left-10 top-6 w-5 h-5 sm:w-6 sm:h-6 rounded-full ${dotClass} ring-4 ring-stone-50 dark:ring-slate-950 flex items-center justify-center`}
                    aria-hidden="true"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  </span>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs pb-2.5 border-b border-gray-100 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-2 tabular-nums">
                      <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-slate-800 font-black text-gray-900 dark:text-slate-100">
                        {lang === 'bn' ? formatNumber(campaign.year, lang) : campaign.year}
                      </span>
                      <span className="font-semibold text-gray-500 dark:text-slate-400">{dateLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-gray-600 dark:text-slate-300">
                        {translateFormat(campaign.format, lang)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-gray-500 dark:text-slate-400">{host}</span>
                    </div>
                    <div className={`inline-flex items-center gap-1 font-bold ${tierMeta.className}`}>
                      <TierIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{tierMeta.label}</span>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg sm:text-xl font-black text-gray-900 dark:text-slate-100 leading-snug">
                        {title}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                        {summary}
                      </p>
                    </div>
                    <div className="shrink-0 sm:text-right tabular-nums bg-gray-50 dark:bg-slate-800/60 rounded-xl px-3.5 py-2 border border-gray-100 dark:border-slate-800">
                      <div className="text-lg font-black text-[#006a4e] dark:text-emerald-400 leading-tight">
                        {formatNumber(campaign.record.won, lang)}–{formatNumber(campaign.record.lost, lang)}
                      </div>
                      <div className="text-[11px] font-bold text-gray-500 dark:text-slate-400">
                        {lang === 'bn'
                          ? `${formatNumber(winPct, lang)}% জয়`
                          : `${winPct}% Win`}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 text-gray-600 dark:text-slate-300">
                      <Crown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                      <span>{t.tournamentsHub.captainLabel}</span>
                      {captainValid ? (
                        <Link
                          to={`/players/${campaign.captainId}`}
                          className="font-bold text-gray-900 dark:text-slate-100 hover:text-[#006a4e] dark:hover:text-emerald-400 hover:underline"
                        >
                          {captainLabel}
                        </Link>
                      ) : (
                        <span className="font-bold text-gray-900 dark:text-slate-100">{captainLabel}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setViewMode('grid');
                        updateParams({ view: 'grid' });
                        window.setTimeout(() => {
                          document.getElementById(`campaign-${campaign.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }, 100);
                      }}
                      className="text-xs font-bold text-[#006a4e] dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      {lang === 'bn' ? 'বিস্তারিত কার্ড →' : 'Full Card →'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredCampaigns.map((campaign) => {
            const tierMeta = getTierMeta(campaign);
            const TierIcon = tierMeta.icon;
            const title = lang === 'bn' ? campaign.titleBn : campaign.titleEn;
            const dateLabel = lang === 'bn' ? campaign.dateLabelBn : campaign.dateLabelEn;
            const host = lang === 'bn' ? campaign.hostBn : campaign.hostEn;
            const summary = lang === 'bn' ? campaign.summaryBn : campaign.summaryEn;
            const moments =
              lang === 'bn' ? campaign.signatureMomentsBn : campaign.signatureMomentsEn;
            const isHighlighted = highlightedId === campaign.id;

            const captainValid = playerLookup.has(campaign.captainId);
            const captainLabel =
              lang === 'bn'
                ? translateCaptainName(campaign.captainNameBn, 'bn', campaign.captainId)
                : campaign.captainNameEn;

            const compareIds = campaign.standoutPlayerIds.filter((pid) => playerLookup.has(pid));

            return (
              <article
                key={campaign.id}
                id={`campaign-${campaign.id}`}
                className={`bg-white dark:bg-slate-900 rounded-2xl border p-6 md:p-7 flex flex-col justify-between transition-colors ${
                  isHighlighted ? 'border-[#006a4e] dark:border-emerald-400 ring-2 ring-[#006a4e]/20 dark:ring-emerald-400/20' : 'border-gray-200 dark:border-slate-800'
                }`}
              >
                <div>
                  {/* Quiet Unboxed Metadata Line */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-slate-400 pb-3 border-b border-gray-100 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-2 tabular-nums">
                      <span className="font-bold text-gray-900 dark:text-slate-100">{dateLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{translateFormat(campaign.format, lang)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{host}</span>
                    </div>
                    <div className={`inline-flex items-center gap-1.5 font-bold ${tierMeta.className}`}>
                      <TierIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{tierMeta.label}</span>
                    </div>
                  </div>

                  {/* Campaign Headline */}
                  <h3 className="text-2xl font-black text-gray-900 dark:text-slate-100 tracking-tight mt-4 mb-2">
                    {title}
                  </h3>

                  {/* Quantitative Match Record Strip (inline text, zero-pill) */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600 dark:text-slate-300 mb-4 tabular-nums">
                    <span>
                      {t.tournamentsHub.playedLabel}:{' '}
                      <strong className="text-gray-900 dark:text-slate-100">
                        {formatNumber(campaign.record.played, lang)}
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.tournamentsHub.wonLabel}:{' '}
                      <strong className="text-[#006a4e] dark:text-emerald-400">
                        {formatNumber(campaign.record.won, lang)}
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.tournamentsHub.lostLabel}:{' '}
                      <strong className="text-gray-900 dark:text-slate-100">
                        {formatNumber(campaign.record.lost, lang)}
                      </strong>
                    </span>
                    {campaign.record.other ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {lang === 'bn'
                            ? campaign.record.otherLabelBn || 'অন্যান্য'
                            : campaign.record.otherLabelEn || 'NR'}
                          :{' '}
                          <strong className="text-gray-900 dark:text-slate-100">
                            {formatNumber(campaign.record.other, lang)}
                          </strong>
                        </span>
                      </>
                    ) : null}
                    {campaign.record.played > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {lang === 'bn' ? 'জয়ের হার' : 'Win %'}:{' '}
                          <strong className="text-[#006a4e] dark:text-emerald-400">
                            {formatNumber(
                              Math.round((campaign.record.won / campaign.record.played) * 100),
                              lang
                            )}
                            %
                          </strong>
                        </span>
                      </>
                    )}
                  </div>

                  {/* Editorial Summary */}
                  <p className="text-sm text-gray-700 dark:text-slate-300 leading-relaxed mb-5">{summary}</p>

                  {/* Signature Moments */}
                  <div className="mb-6">
                    <p className="text-xs font-bold text-gray-500 dark:text-slate-400 mb-2">
                      {t.tournamentsHub.keyMomentsLabel}
                    </p>
                    <ul className="space-y-1.5 text-sm text-gray-600 dark:text-slate-300">
                      {moments.map((moment, idx) => (
                        <li key={idx} className="flex items-start gap-2 leading-relaxed">
                          <span className="text-[#006a4e] dark:text-emerald-400 font-bold mt-0.5" aria-hidden="true">
                            •
                          </span>
                          <span>{moment}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Footer Links: Captain + Campaign Stars */}
                <div className="pt-4 border-t border-gray-100 dark:border-slate-800 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-gray-600 dark:text-slate-300">
                      <Crown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                      <span>{t.tournamentsHub.captainLabel}</span>
                      {captainValid ? (
                        <Link
                          to={`/players/${campaign.captainId}`}
                          className="font-bold text-gray-900 dark:text-slate-100 hover:text-[#006a4e] dark:hover:text-emerald-400 hover:underline"
                        >
                          {captainLabel}
                        </Link>
                      ) : (
                        <span className="font-bold text-gray-900 dark:text-slate-100">{captainLabel}</span>
                      )}
                    </div>

                    {compareIds.length >= 2 && (
                      <Link
                        to={`/compare?a=${encodeURIComponent(compareIds[0])}&b=${encodeURIComponent(compareIds[1])}`}
                        className="inline-flex items-center gap-1 font-bold text-[#006a4e] dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                      >
                        <span>{t.tournamentsHub.compareStarsLink}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-gray-500 dark:text-slate-400">
                    <span>{t.tournamentsHub.standoutStarsLabel}</span>
                    {campaign.standoutPlayerIds.map((pid, idx) => {
                      const label = getPlayerLabel(pid, pid);
                      const exists = playerLookup.has(pid);
                      return (
                        <React.Fragment key={pid}>
                          {idx > 0 && <span aria-hidden="true">·</span>}
                          {exists ? (
                            <Link
                              to={`/players/${pid}`}
                              className="font-semibold text-gray-800 dark:text-slate-200 hover:text-[#006a4e] dark:hover:text-emerald-400 hover:underline"
                            >
                              {label}
                            </Link>
                          ) : (
                            <span className="font-semibold text-gray-800 dark:text-slate-200">{label}</span>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
