import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Trophy, Users, Award, Star, Search, X, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatDecimal,
  formatNumber,
  translateCaptainName,
  translateCaptainTenure,
  translateDivisionShort,
  translateFormat,
} from '../i18n/translations';
import { getPlayerDivision } from '../services/players';
import { normalizeBnDigits } from '../services/recordsBookmarks';
import { PlayerDivision } from '../types/player';
import CaptainsTable, { CaptainSortKey } from '../components/CaptainsTable';
import CaptainQuickCompareCard from '../components/CaptainQuickCompareCard';
import FormatTabs from '../components/FormatTabs';
import PlayerAvatar from '../components/PlayerAvatar';
import SEOHead from '../components/SEOHead';

type CaptainDivisionFilter = 'all' | Extract<PlayerDivision, 'men' | 'women'>;
type QuickCaptainSort = 'matches' | 'won' | 'winPercentage';
type CaptainStatusFilter = 'all' | 'current' | 'former';
type CaptainEraFilter = 'all' | 'early' | 'golden' | 'modern';

function parseTenureRange(tenure: string, isCurrent: boolean): { start: number; end: number } | null {
  const years = tenure.match(/\b(19|20)\d{2}\b/g)?.map(Number) ?? [];
  if (years.length === 0) return null;
  const start = Math.min(...years);
  const end = isCurrent || /present/i.test(tenure) ? new Date().getUTCFullYear() : Math.max(...years);
  return { start, end };
}

function matchesCaptainEra(
  tenures: string[],
  isCurrent: boolean,
  era: CaptainEraFilter
): boolean {
  if (era === 'all') return true;
  const ranges = tenures
    .map((ten) => parseTenureRange(ten, isCurrent))
    .filter((r): r is { start: number; end: number } => r !== null);
  if (ranges.length === 0) return era === 'modern';
  return ranges.some(({ start, end }) => {
    if (era === 'early') return start <= 2009;
    if (era === 'golden') return start <= 2019 && end >= 2010;
    return end >= 2020;
  });
}

const VALID_FORMATS = new Set(['All', 'Test', 'ODI', 'T20I']);
const VALID_QUICK_SORTS = new Set<string>(['matches', 'won', 'winPercentage']);

function parseDivision(raw: string | null): CaptainDivisionFilter {
  if (raw === 'men' || raw === 'women') return raw;
  return 'all';
}

function parseFormat(raw: string | null): string {
  if (raw && VALID_FORMATS.has(raw)) return raw;
  return 'All';
}

function parseSort(raw: string | null): QuickCaptainSort {
  if (raw && VALID_QUICK_SORTS.has(raw)) return raw as QuickCaptainSort;
  return 'matches';
}

export default function CaptainsPage() {
  const { captains: captainsData, players } = useData();
  const { lang, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const division = parseDivision(searchParams.get('division'));
  const rawFormat = parseFormat(searchParams.get('format'));
  const activeFormat = division === 'women' && rawFormat === 'Test' ? 'All' : rawFormat;
  const urlSort = parseSort(searchParams.get('sort'));

  const [sortKey, setSortKey] = useState<CaptainSortKey>(urlSort);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [searchQuery, setSearchQuery] = useState('');
  const [minFiveMatches, setMinFiveMatches] = useState(false);
  const [minFiftyWinPct, setMinFiftyWinPct] = useState(false);
  const [statusFilter, setStatusFilter] = useState<CaptainStatusFilter>('all');
  const [eraFilter, setEraFilter] = useState<CaptainEraFilter>('all');

  const updateParams = (patch: {
    division?: CaptainDivisionFilter;
    format?: string;
    sort?: QuickCaptainSort;
  }) => {
    const nextDiv = patch.division ?? division;
    let nextFmt = patch.format ?? activeFormat;
    const nextSort = patch.sort ?? (VALID_QUICK_SORTS.has(sortKey) ? (sortKey as QuickCaptainSort) : 'matches');
    if (nextDiv === 'women' && nextFmt === 'Test') {
      nextFmt = 'All';
    }
    const next = new URLSearchParams();
    if (nextDiv !== 'all') next.set('division', nextDiv);
    if (nextFmt !== 'All') next.set('format', nextFmt);
    if (nextSort !== 'matches') next.set('sort', nextSort);
    setSearchParams(next, { replace: true });
  };

  const handleTableSortChange = (nextKey: CaptainSortKey, nextOrder: 'asc' | 'desc') => {
    setSortKey(nextKey);
    setSortOrder(nextOrder);
    if (VALID_QUICK_SORTS.has(nextKey)) {
      updateParams({ sort: nextKey as QuickCaptainSort });
    }
  };

  const handleQuickSort = (nextKey: QuickCaptainSort) => {
    setSortKey(nextKey);
    setSortOrder('desc');
    updateParams({ sort: nextKey });
  };

  const playerMap = useMemo(() => {
    const map = new Map<string, (typeof players)[number]>();
    players.forEach((p) => map.set(p.id, p));
    return map;
  }, [players]);

  const availableFormats = useMemo(
    () => (division === 'women' ? ['All', 'ODI', 'T20I'] : ['All', 'Test', 'ODI', 'T20I']),
    [division]
  );

  const divisionCaptains = useMemo(() => {
    if (division === 'all') return captainsData;
    return captainsData.filter((c) => {
      const player = playerMap.get(c.id);
      const playerDiv = player ? getPlayerDivision(player) : 'men';
      return playerDiv === division;
    });
  }, [captainsData, division, playerMap]);

  const rawTenuresById = useMemo(() => {
    const map = new Map<string, string[]>();
    divisionCaptains.forEach((c) => {
      const existing = map.get(c.id) ?? [];
      existing.push(c.tenure);
      map.set(c.id, existing);
    });
    return map;
  }, [divisionCaptains]);

  const filteredCaptains = useMemo(() => {
    if (activeFormat !== 'All') {
      return divisionCaptains
        .filter((c) => c.format === activeFormat)
        .map((c) => ({
          ...c,
          isCurrent: c.tenure.includes('Present'),
        }));
    }

    const merged: Record<string, (typeof divisionCaptains)[number]> = {};
    divisionCaptains.forEach((c) => {
      if (!merged[c.id]) {
        merged[c.id] = { ...c, matches: 0, won: 0, lost: 0, drawn: 0 };
      }
      merged[c.id].matches += c.matches;
      merged[c.id].won += c.won;
      merged[c.id].lost += c.lost;
      merged[c.id].drawn += c.drawn || 0;
    });

    return Object.values(merged)
      .map((c) => ({
        ...c,
        winPercentage: c.matches > 0 ? (c.won / c.matches) * 100 : 0,
        isCurrent: divisionCaptains.some((x) => x.id === c.id && x.tenure.includes('Present')),
        tenure: divisionCaptains
          .filter((x) => x.id === c.id)
          .map((x) => translateFormat(x.format, lang))
          .join(' • '),
      }))
      .sort((a, b) => b.matches - a.matches);
  }, [activeFormat, divisionCaptains, lang]);

  const displayedCaptains = useMemo(() => {
    const q = normalizeBnDigits(searchQuery.trim()).toLowerCase();
    return filteredCaptains.filter((c) => {
      const isCurrent = Boolean(c.isCurrent);
      if (minFiveMatches && c.matches < 5) return false;
      if (minFiftyWinPct && c.winPercentage < 50) return false;
      if (statusFilter === 'current' && !isCurrent) return false;
      if (statusFilter === 'former' && isCurrent) return false;
      const tenures = activeFormat === 'All' ? (rawTenuresById.get(c.id) ?? [c.tenure]) : [c.tenure];
      if (!matchesCaptainEra(tenures, isCurrent, eraFilter)) return false;
      if (!q) return true;
      const playerBn = playerMap.get(c.id)?.nameBn;
      const localized = translateCaptainName(c.name, lang, c.id, playerBn).toLowerCase();
      const tenureHay = normalizeBnDigits(tenures.join(' ')).toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        localized.includes(q) ||
        (playerBn ?? '').toLowerCase().includes(q) ||
        tenureHay.includes(q)
      );
    });
  }, [
    filteredCaptains,
    searchQuery,
    minFiveMatches,
    minFiftyWinPct,
    statusFilter,
    eraFilter,
    activeFormat,
    rawTenuresById,
    lang,
    playerMap,
  ]);

  const filteredSummary = useMemo(() => {
    const matches = displayedCaptains.reduce((sum, c) => sum + c.matches, 0);
    const won = displayedCaptains.reduce((sum, c) => sum + c.won, 0);
    const winPct = matches > 0 ? (won / matches) * 100 : 0;
    return {
      count: displayedCaptains.length,
      matches,
      won,
      winPct,
    };
  }, [displayedCaptains]);

  const hasTableFilters =
    minFiveMatches ||
    minFiftyWinPct ||
    statusFilter !== 'all' ||
    eraFilter !== 'all' ||
    searchQuery.trim() !== '';

  const resetTableFilters = () => {
    setMinFiveMatches(false);
    setMinFiftyWinPct(false);
    setStatusFilter('all');
    setEraFilter('all');
    setSearchQuery('');
  };

  const captainHighlights = useMemo(() => {
    const odiTop = [...divisionCaptains]
      .filter((c) => c.format === 'ODI')
      .sort((a, b) => b.won - a.won)[0];
    const testTop = [...divisionCaptains]
      .filter((c) => c.format === 'Test')
      .sort((a, b) => b.won - a.won)[0];
    const t20iTop = [...divisionCaptains]
      .filter((c) => c.format === 'T20I')
      .sort((a, b) => b.won - a.won)[0];

    const byId: Record<string, { id: string; name: string; won: number; formats: number }> = {};
    divisionCaptains.forEach((c) => {
      if (!byId[c.id]) byId[c.id] = { id: c.id, name: c.name, won: 0, formats: 0 };
      byId[c.id].won += c.won;
      byId[c.id].formats += 1;
    });
    const allFormatTop = Object.values(byId).sort(
      (a, b) => b.formats - a.formats || b.won - a.won
    )[0];

    const cards = [];
    if (odiTop) {
      cards.push({
        id: odiTop.id,
        name: translateCaptainName(odiTop.name, lang, odiTop.id),
        rawName: odiTop.name,
        tenure: translateCaptainTenure(odiTop.tenure, lang),
        stat: `${formatNumber(odiTop.won, lang)} ${t.captainsPage.odiWinsSuffix}`,
      });
    }
    if (testTop) {
      cards.push({
        id: testTop.id,
        name: translateCaptainName(testTop.name, lang, testTop.id),
        rawName: testTop.name,
        tenure: translateCaptainTenure(testTop.tenure, lang),
        stat: `${formatNumber(testTop.won, lang)} ${t.captainsPage.testWinsSuffix}`,
      });
    } else if (t20iTop) {
      cards.push({
        id: t20iTop.id,
        name: translateCaptainName(t20iTop.name, lang, t20iTop.id),
        rawName: t20iTop.name,
        tenure: translateCaptainTenure(t20iTop.tenure, lang),
        stat: `${formatNumber(t20iTop.won, lang)} ${t.captainsPage.t20iWinsSuffix}`,
      });
    }
    if (allFormatTop) {
      cards.push({
        id: allFormatTop.id,
        name: translateCaptainName(allFormatTop.name, lang, allFormatTop.id),
        rawName: allFormatTop.name,
        tenure: `${formatNumber(allFormatTop.formats, lang)} ${t.captainsPage.formatsWord}`,
        stat: `${formatNumber(allFormatTop.won, lang)} ${t.captainsPage.totalWinsSuffix}`,
      });
    }

    return {
      cards,
      odiTop,
      testTop,
      t20iTop,
      uniqueCount: Object.keys(byId).length,
    };
  }, [divisionCaptains, lang, t]);

  return (
    <div className="bg-gray-50 dark:bg-slate-950 min-h-screen pb-20">
      <SEOHead title={t.captainsPage.seoTitle} description={t.captainsPage.seoDesc} />

      {/* Hero Section */}
      <div className="bg-flag-500 dark:bg-[#043628] py-14 md:py-20 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-64 h-64 bg-white rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-flag-gold-400 rounded-full translate-x-1/3 translate-y-1/3 blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto px-4 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center px-4 py-1.5 bg-white/10 rounded-full backdrop-blur-sm border border-white/20 mb-5"
          >
            <Trophy className="w-3.5 h-3.5 text-flag-gold-400 mr-2" />
            <span className="text-xs font-bold uppercase tracking-wider text-white/90">
              {t.captainsPage.badge}
            </span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-6xl font-extrabold mb-4 tracking-tight leading-tight"
          >
            {t.captainsPage.titlePrefix}{' '}
            <span className="text-flag-gold-400">{t.captainsPage.titleHighlight}</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-base md:text-lg text-white/80 max-w-2xl mx-auto font-medium"
          >
            {t.captainsPage.subtitle}
          </motion.p>
        </div>
      </div>

      {/* Content Section */}
      <div className="max-w-7xl mx-auto px-4 -mt-10 relative z-20">
        {/* Division Switcher + Format Tabs */}
        <div className="flex flex-col items-center gap-4 mb-8">
          <div className="bg-white dark:bg-slate-900 p-1.5 rounded-2xl shadow-xl flex space-x-1 border border-gray-100 dark:border-slate-800">
            {(
              [
                { key: 'all', label: translateDivisionShort('all', lang) },
                { key: 'men', label: translateDivisionShort('men', lang) },
                { key: 'women', label: translateDivisionShort('women', lang) },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => updateParams({ division: tab.key })}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  division === tab.key
                    ? 'bg-flag-500 text-white shadow-md shadow-flag-500/25'
                    : 'text-gray-500 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <FormatTabs
            activeFormat={activeFormat}
            onFormatChange={(fmt) => updateParams({ format: fmt })}
            formats={availableFormats}
          />
        </div>

        {/* Hall of Fame Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {captainHighlights.cards.map((captain, i) => {
            const matchedPlayer = playerMap.get(captain.id);
            return (
              <Link
                key={`${captain.id}-${i}`}
                to={`/players/${captain.id}`}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-5 flex items-center gap-4 hover:shadow-md hover:border-flag-200 dark:hover:border-emerald-700 transition-all group"
              >
                <PlayerAvatar
                  name={matchedPlayer?.fullName || captain.rawName}
                  imageUrl={matchedPlayer?.imageUrl}
                  division={matchedPlayer ? getPlayerDivision(matchedPlayer) : 'men'}
                  size="md"
                  className="!w-14 !h-14"
                />
                <div className="min-w-0">
                  <p className="font-extrabold text-gray-900 dark:text-slate-100 truncate group-hover:text-flag-500 dark:group-hover:text-emerald-400 transition-colors">
                    {captain.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-slate-400 font-medium">{captain.tenure}</p>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <span className="bg-flag-50 dark:bg-emerald-950/60 text-flag-600 dark:text-emerald-300 text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider tabular-nums">
                      {captain.stat}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Quick Head-to-Head Captain Compare */}
        <CaptainQuickCompareCard captains={filteredCaptains} activeFormat={activeFormat} />

        {/* Table Section */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${division}-${activeFormat}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
              <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-flag-50 dark:bg-emerald-950/60 rounded-xl flex items-center justify-center">
                    <Users className="w-5 h-5 text-flag-500 dark:text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-gray-900 dark:text-slate-100 tracking-tight">
                      {division !== 'all' ? `${translateDivisionShort(division, lang)} · ` : ''}
                      {translateFormat(activeFormat, lang)} {t.captainsPage.captainsWord}
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                      {t.captainsPage.historicalRecords}
                    </p>
                  </div>
                </div>

                <div className="hidden sm:flex items-center space-x-4">
                  <div className="flex items-center space-x-1.5">
                    <div className="w-3 h-3 bg-flag-gold-50 dark:bg-amber-950/70 border border-flag-gold-200 dark:border-amber-700 rounded" />
                    <span className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                      {t.captainsPage.currentCaptain}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <div className="w-3 h-3 bg-flag-red-50 dark:bg-rose-950/70 border border-flag-red-200 dark:border-rose-700 rounded" />
                    <span className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                      {t.captainsPage.mostWins}
                    </span>
                  </div>
                </div>
              </div>

              {/* Interactive Sort, Status, Era, Thresholds & Search Toolbar */}
              <div className="px-4 sm:px-6 py-4 bg-gray-50/70 dark:bg-slate-800/40 border-b border-gray-100 dark:border-slate-800 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-slate-400 mr-1">
                      {t.playersPage.sortBy}
                    </span>
                    {(
                      [
                        { key: 'matches', label: lang === 'bn' ? 'সর্বাধিক ম্যাচ' : 'Most Matches' },
                        { key: 'won', label: lang === 'bn' ? 'সর্বাধিক জয়' : 'Most Wins' },
                        { key: 'winPercentage', label: lang === 'bn' ? 'সেরা জয়ের হার' : 'Best Win %' },
                      ] as const
                    ).map((opt) => {
                      const active = sortKey === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => handleQuickSort(opt.key)}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer min-h-[36px] ${
                            active
                              ? 'bg-flag-500 text-white shadow-xs'
                              : 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 hover:border-gray-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => setMinFiveMatches((v) => !v)}
                      aria-pressed={minFiveMatches}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer border min-h-[36px] tabular-nums ${
                        minFiveMatches
                          ? 'bg-amber-500 border-amber-500 text-gray-950'
                          : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 hover:border-gray-300'
                      }`}
                    >
                      {lang === 'bn' ? 'ন্যূনতম ৫ ম্যাচ' : 'Min. 5 matches'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setMinFiftyWinPct((v) => !v)}
                      aria-pressed={minFiftyWinPct}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer border min-h-[36px] tabular-nums ${
                        minFiftyWinPct
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 hover:border-gray-300'
                      }`}
                    >
                      {lang === 'bn' ? '৫০%+ জয়' : '50%+ Win Rate'}
                    </button>
                  </div>

                  <div className="relative w-full lg:w-64">
                    <Search
                      className="w-4 h-4 text-gray-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={
                        lang === 'bn' ? 'অধিনায়ক বা সাল খুঁজুন...' : 'Search captain or year...'
                      }
                      aria-label={lang === 'bn' ? 'অধিনায়ক খুঁজুন' : 'Search captains'}
                      className="w-full pl-9 pr-9 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-gray-900 dark:text-slate-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-flag-500/20 min-h-[38px]"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label={lang === 'bn' ? 'অনুসন্ধান মুছুন' : 'Clear search'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Status, Era & Live Summary Row */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pt-2.5 border-t border-gray-200/70 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl p-0.5 gap-0.5">
                      {(
                        [
                          { id: 'all', en: 'All', bn: 'সকল' },
                          { id: 'current', en: 'Current', bn: 'বর্তমান' },
                          { id: 'former', en: 'Former', bn: 'সাবেক' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setStatusFilter(opt.id)}
                          aria-pressed={statusFilter === opt.id}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer min-h-[30px] whitespace-nowrap ${
                            statusFilter === opt.id
                              ? 'bg-gray-900 dark:bg-white text-white dark:text-slate-950'
                              : 'text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {lang === 'bn' ? opt.bn : opt.en}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                      {(
                        [
                          { id: 'all', en: 'All Eras', bn: 'সব যুগ' },
                          { id: 'early', en: '1997–2009', bn: '১৯৯৭–২০০৯' },
                          { id: 'golden', en: '2010–2019', bn: '২০১০–২০১৯' },
                          { id: 'modern', en: '2020+', bn: '২০২০+' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setEraFilter(opt.id)}
                          aria-pressed={eraFilter === opt.id}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer min-h-[30px] whitespace-nowrap shrink-0 tabular-nums ${
                            eraFilter === opt.id
                              ? 'bg-flag-600 dark:bg-emerald-600 text-white border-flag-600 dark:border-emerald-600'
                              : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-300'
                          }`}
                        >
                          {lang === 'bn' ? opt.bn : opt.en}
                        </button>
                      ))}
                    </div>

                    {hasTableFilters && (
                      <button
                        type="button"
                        onClick={resetTableFilters}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-extrabold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
                      </button>
                    )}
                  </div>

                  {/* Filtered Totals Summary */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold text-gray-600 dark:text-slate-300 tabular-nums">
                    <span>
                      {lang === 'bn'
                        ? `${formatNumber(filteredSummary.count, lang)} জন অধিনায়ক`
                        : `${formatNumber(filteredSummary.count, lang)} captains`}
                    </span>
                    <span className="text-gray-300 dark:text-slate-700" aria-hidden="true">·</span>
                    <span>
                      {formatNumber(filteredSummary.matches, lang)}{' '}
                      {lang === 'bn' ? 'ম্যাচ' : 'M'}
                    </span>
                    <span className="text-gray-300 dark:text-slate-700" aria-hidden="true">·</span>
                    <span className="text-flag-600 dark:text-emerald-400">
                      {formatNumber(filteredSummary.won, lang)}{' '}
                      {lang === 'bn' ? 'জয়' : 'W'}
                    </span>
                    <span className="text-gray-300 dark:text-slate-700" aria-hidden="true">·</span>
                    <span>
                      {formatDecimal(filteredSummary.winPct, lang, 1)}%
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-0">
                <CaptainsTable
                  captains={displayedCaptains}
                  showDivisionTag={division === 'all'}
                  sortKey={sortKey}
                  sortOrder={sortOrder}
                  onSortChange={handleTableSortChange}
                />
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Stats Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-10">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 flex items-center space-x-5 hover:shadow-md transition-shadow">
            <div className="w-14 h-14 bg-flag-50 dark:bg-emerald-950/60 rounded-xl flex items-center justify-center flex-shrink-0">
              <Star className="w-7 h-7 text-flag-500 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                {t.captainsPage.totalCaptains}
              </p>
              <p className="text-3xl font-extrabold text-gray-900 dark:text-slate-100 tabular-nums">
                {formatNumber(captainHighlights.uniqueCount, lang)}
              </p>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">{t.captainsPage.acrossFormats}</p>
            </div>
          </div>

          <div className="bg-flag-500 dark:bg-[#043628] p-6 rounded-2xl shadow-sm border border-transparent dark:border-emerald-800/60 flex items-center space-x-5 hover:shadow-md transition-shadow">
            <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
              <Award className="w-7 h-7 text-white" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-white/80 uppercase tracking-wider mb-1">
                {t.captainsPage.mostOdiWins}
              </p>
              <p className="text-3xl font-extrabold text-white tabular-nums">
                {formatNumber(captainHighlights.odiTop?.won ?? 0, lang)}
              </p>
              <p className="text-xs text-white/85 mt-1 font-bold uppercase tracking-wider">
                {captainHighlights.odiTop
                  ? translateCaptainName(
                      captainHighlights.odiTop.name,
                      lang,
                      captainHighlights.odiTop.id
                    )
                  : '—'}
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 flex items-center space-x-5 hover:shadow-md transition-shadow">
            <div className="w-14 h-14 bg-flag-gold-50 dark:bg-amber-950/60 rounded-xl flex items-center justify-center flex-shrink-0">
              <Trophy className="w-7 h-7 text-flag-gold-500 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                {captainHighlights.testTop
                  ? t.captainsPage.mostTestWins
                  : t.captainsPage.mostT20iWins}
              </p>
              <p className="text-3xl font-extrabold text-gray-900 dark:text-slate-100 tabular-nums">
                {formatNumber(
                  (captainHighlights.testTop ?? captainHighlights.t20iTop)?.won ?? 0,
                  lang
                )}
              </p>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 font-bold uppercase tracking-wider">
                {(() => {
                  const topCaptain = captainHighlights.testTop ?? captainHighlights.t20iTop;
                  return topCaptain
                    ? translateCaptainName(topCaptain.name, lang, topCaptain.id)
                    : '—';
                })()}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
