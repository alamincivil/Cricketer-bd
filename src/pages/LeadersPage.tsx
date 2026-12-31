import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Award, TrendingUp, Filter, Star, Trophy, Flame, Target, Shield, BookMarked, ArrowRight, GitCompareArrows, Search, X, Bookmark, Check, Scale } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  getLeaderboardDiscipline,
  getLeaderboardQualification,
  getLeaders,
  LEADERBOARD_CATEGORIES,
  LeaderboardCategory,
  matchesRoleFilter,
  parseBestBowling,
  parseHighScore,
} from '../services/players';
import { LeaderStat, PlayerDivision } from '../types/player';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatDecimal,
  formatNumber,
  getLocalizedPlayerName,
  localizeStatFigure,
  translateDivisionShort,
  translateFormat,
  translateRole,
} from '../i18n/translations';
import LeadersTable from '../components/LeadersTable';
import PlayerAvatar from '../components/PlayerAvatar';
import QuickLeaderCompareBar from '../components/QuickLeaderCompareBar';
import SEOHead from '../components/SEOHead';
import { addToCompareTray, useCompareTray } from '../services/compareTray';
import { normalizeBnDigits, useSavedLeaderViews } from '../services/recordsBookmarks';
import {
  ChaseMetric,
  computeRecordOvertakes,
  formatEstimatedPaceLine,
  getChaseFormatLabel,
  getChaseMetricLabel,
  isActiveInternational,
} from '../utils/recordChase';

const FORMATS = ['All', 'Test', 'ODI', 'T20I'] as const;
type LeaderboardFormat = (typeof FORMATS)[number];
type LeaderboardDivision = 'all' | Extract<PlayerDivision, 'men' | 'women'>;
type LeaderboardEra = 'all' | 'active' | 'legends';
type LeaderboardRole = 'all' | 'Batsman' | 'Bowler' | 'All-rounder' | 'Wicketkeeper Batsman';
export type LeaderboardSortKey =
  | 'default'
  | 'matches'
  | 'runs'
  | 'wickets'
  | 'avg'
  | 'sr'
  | 'econ'
  | 'hundreds'
  | 'fiveWickets'
  | 'primary';

const VALID_CATEGORIES = new Set<string>(LEADERBOARD_CATEGORIES);
const VALID_FORMATS = new Set<string>(FORMATS);

const BATTING_CATEGORIES: readonly LeaderboardCategory[] = [
  'runs',
  'hundreds',
  'highScore',
  'battingAvg',
  'strikeRate',
];

const BOWLING_CATEGORIES: readonly LeaderboardCategory[] = [
  'wickets',
  'bestBowling',
  'fiveWickets',
  'economy',
];

const CAREER_CATEGORIES: readonly LeaderboardCategory[] = ['matches'];

function parseCategory(raw: string | null): LeaderboardCategory {
  if (raw && VALID_CATEGORIES.has(raw)) return raw as LeaderboardCategory;
  return 'runs';
}

function parseFormat(raw: string | null): LeaderboardFormat {
  if (raw && VALID_FORMATS.has(raw)) return raw as LeaderboardFormat;
  return 'All';
}

function parseDivision(raw: string | null): LeaderboardDivision {
  if (raw === 'men' || raw === 'women') return raw;
  return 'all';
}

function parseEra(raw: string | null): LeaderboardEra {
  if (raw === 'active' || raw === 'legends') return raw;
  return 'all';
}

function parseRole(raw: string | null): LeaderboardRole {
  if (
    raw === 'Batsman' ||
    raw === 'Bowler' ||
    raw === 'All-rounder' ||
    raw === 'Wicketkeeper Batsman'
  ) {
    return raw;
  }
  return 'all';
}

export default function LeadersPage() {
  const { players, catalogVersion } = useData();
  const { lang, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const statType = parseCategory(searchParams.get('record'));
  const division = parseDivision(searchParams.get('division'));
  const era = parseEra(searchParams.get('era'));
  const roleFilter = parseRole(searchParams.get('role'));
  const rawFormat = parseFormat(searchParams.get('format'));
  const activeFormat: LeaderboardFormat =
    division === 'women' && rawFormat === 'Test' ? 'All' : rawFormat;

  const [tableSearch, setTableSearch] = useState('');
  const [rowLimit, setRowLimit] = useState<10 | 25 | 0>(0);
  const [sortKey, setSortKey] = useState<LeaderboardSortKey>('default');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [compareIds, setCompareIds] = useState<[string, string]>(['', '']);
  const [nextCompareSlot, setNextCompareSlot] = useState<0 | 1>(1);
  const compareRef = useRef<HTMLDivElement | null>(null);
  const { views: savedViews, saveView, removeView, hasSearch } = useSavedLeaderViews();
  const { isInTray } = useCompareTray();
  const [justSentTopPair, setJustSentTopPair] = useState(false);

  const updateParams = (patch: {
    record?: LeaderboardCategory;
    format?: LeaderboardFormat;
    division?: LeaderboardDivision;
    era?: LeaderboardEra;
    role?: LeaderboardRole;
  }) => {
    const nextRecord = patch.record ?? statType;
    const nextDivision = patch.division ?? division;
    const nextEra = patch.era ?? era;
    const nextRole = patch.role ?? roleFilter;
    let nextFormat = patch.format ?? activeFormat;
    if (nextDivision === 'women' && nextFormat === 'Test') {
      nextFormat = 'All';
    }
    if (patch.record && patch.record !== statType) {
      setSortKey('default');
      setSortDir('desc');
    }
    const next = new URLSearchParams();
    if (nextRecord !== 'runs') next.set('record', nextRecord);
    if (nextDivision !== 'all') next.set('division', nextDivision);
    if (nextFormat !== 'All') next.set('format', nextFormat);
    if (nextEra !== 'all') next.set('era', nextEra);
    if (nextRole !== 'all') next.set('role', nextRole);
    setSearchParams(next, { replace: true });
  };

  const visibleFormats = useMemo(
    () => (division === 'women' ? FORMATS.filter((f) => f !== 'Test') : FORMATS),
    [division]
  );

  const scopedFormat = activeFormat === 'All' ? undefined : activeFormat;
  const discipline = getLeaderboardDiscipline(statType);
  const isBowling = discipline === 'bowling';

  const baseLeaders = useMemo(() => {
    return getLeaders(statType, scopedFormat, division);
  }, [statType, scopedFormat, division, catalogVersion]);

  const leaders = useMemo(() => {
    return baseLeaders.filter((entry) => {
      if (era === 'active' && !isActiveInternational(entry.player)) return false;
      if (era === 'legends' && isActiveInternational(entry.player)) return false;
      if (roleFilter !== 'all' && !matchesRoleFilter(entry.player.role, [roleFilter])) return false;
      return true;
    });
  }, [baseLeaders, era, roleFilter]);

  const rankById = useMemo(() => {
    const map = new Map<string, number>();
    leaders.forEach((entry, idx) => map.set(entry.player.id, idx + 1));
    return map;
  }, [leaders]);

  const handleSortChange = (nextKey: LeaderboardSortKey) => {
    if (sortKey === nextKey) {
      if (sortDir === 'desc') setSortDir('asc');
      else {
        setSortKey('default');
        setSortDir('desc');
      }
    } else {
      setSortKey(nextKey);
      setSortDir(nextKey === 'econ' ? 'asc' : 'desc');
    }
  };

  const filteredLeaders = useMemo(() => {
    const q = normalizeBnDigits(tableSearch.trim()).toLowerCase();
    let list = !q
      ? leaders
      : leaders.filter((entry) => {
          const p = entry.player;
          return (
            p.fullName.toLowerCase().includes(q) ||
            p.knownAs.toLowerCase().includes(q) ||
            (p.nameBn ?? '').toLowerCase().includes(q) ||
            (p.fullNameBn ?? '').toLowerCase().includes(q) ||
            p.role.toLowerCase().includes(q) ||
            translateRole(p.role, 'bn').toLowerCase().includes(q)
          );
        });

    if (sortKey !== 'default') {
      const valueFor = (entry: LeaderStat): number => {
        switch (sortKey) {
          case 'matches':
            return entry.matches || 0;
          case 'runs':
            return entry.runs || 0;
          case 'wickets':
            return entry.wickets || 0;
          case 'avg':
            return entry.battingAvg ?? -1;
          case 'sr':
            return entry.strikeRate ?? -1;
          case 'econ':
            return entry.economy ?? 999;
          case 'hundreds':
            return entry.hundreds || 0;
          case 'fiveWickets':
            return entry.fiveWickets || 0;
          case 'primary':
            if (statType === 'highScore') return parseHighScore(entry.highScore)?.runs ?? 0;
            if (statType === 'bestBowling') return parseBestBowling(entry.bestBowling)?.wickets ?? 0;
            if (statType === 'economy') return entry.economy ?? 999;
            if (statType === 'battingAvg') return entry.battingAvg ?? -1;
            if (statType === 'strikeRate') return entry.strikeRate ?? -1;
            if (statType === 'wickets') return entry.wickets ?? 0;
            if (statType === 'hundreds') return entry.hundreds ?? 0;
            if (statType === 'fiveWickets') return entry.fiveWickets ?? 0;
            if (statType === 'matches') return entry.matches || 0;
            return entry.runs ?? 0;
          default:
            return 0;
        }
      };
      list = [...list].sort((a, b) => {
        const va = valueFor(a);
        const vb = valueFor(b);
        return sortDir === 'asc' ? va - vb : vb - va;
      });
    }

    return list;
  }, [leaders, tableSearch, sortKey, sortDir, statType]);

  const visibleLeaders = useMemo(
    () => (rowLimit > 0 ? filteredLeaders.slice(0, rowLimit) : filteredLeaders),
    [filteredLeaders, rowLimit]
  );

  useEffect(() => {
    if (leaders.length < 2) return;
    const validA = leaders.some((l) => l.player.id === compareIds[0]);
    const validB = leaders.some((l) => l.player.id === compareIds[1]);
    if (!validA || !validB || compareIds[0] === compareIds[1]) {
      setCompareIds([leaders[0].player.id, leaders[1].player.id]);
    }
  }, [leaders, compareIds]);

  const handleSelectCompare = (slot: 0 | 1, playerId: string) => {
    setCompareIds((prev) => {
      const next: [string, string] = [...prev] as [string, string];
      next[slot] = playerId;
      return next;
    });
  };

  const handleQuickCompareRow = (playerId: string) => {
    setCompareIds((prev) => {
      if (prev[0] === playerId || prev[1] === playerId) return prev;
      const next: [string, string] = [...prev] as [string, string];
      next[nextCompareSlot] = playerId;
      return next;
    });
    setNextCompareSlot((prev) => (prev === 0 ? 1 : 0));
    compareRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const qualification = useMemo(
    () => getLeaderboardQualification(statType, scopedFormat, division),
    [statType, scopedFormat, division]
  );

  const summaryRecords = useMemo(() => {
    const runsLeader = getLeaders('runs', undefined, division)[0];
    const wicketsLeader = getLeaders('wickets', undefined, division)[0];
    const hundredsLeader = getLeaders('hundreds', undefined, division)[0];
    const highScoreLeader = getLeaders('highScore', undefined, division)[0];
    const bestBowlingLeader = getLeaders('bestBowling', undefined, division)[0];
    return {
      runsLeader,
      wicketsLeader,
      hundredsLeader,
      highScoreLeader,
      bestBowlingLeader,
    };
  }, [division, catalogVersion]);

  const contextualChases = useMemo(() => {
    const chaseMetricMap: Partial<Record<LeaderboardCategory, ChaseMetric>> = {
      runs: 'runs',
      wickets: 'wickets',
      matches: 'matches',
      hundreds: 'hundreds',
      fiveWickets: 'fiveWickets',
    };
    const mappedMetric = chaseMetricMap[statType];
    if (!mappedMetric) return [];

    const expectedFormat = activeFormat === 'All' ? 'International' : activeFormat;
    return computeRecordOvertakes(players)
      .filter((item) => {
        if (division !== 'all' && item.division !== division) return false;
        if (item.format !== expectedFormat) return false;
        if (item.metric !== mappedMetric) return false;
        return true;
      })
      .slice(0, 3);
  }, [players, division, activeFormat, statType, catalogVersion]);

  const getCategoryTabLabel = (cat: LeaderboardCategory): string => {
    switch (cat) {
      case 'runs':
        return t.leadersPage.tabRuns;
      case 'hundreds':
        return t.leadersPage.tabHundreds;
      case 'highScore':
        return t.leadersPage.tabHighScore;
      case 'battingAvg':
        return t.leadersPage.tabBattingAvg;
      case 'strikeRate':
        return t.leadersPage.tabStrikeRate;
      case 'wickets':
        return t.leadersPage.tabWickets;
      case 'bestBowling':
        return t.leadersPage.tabBestBowling;
      case 'fiveWickets':
        return t.leadersPage.tabFiveWickets;
      case 'economy':
        return t.leadersPage.tabEconomy;
      case 'matches':
        return t.leadersPage.tabMatches;
    }
  };

  const getCategoryHeading = (cat: LeaderboardCategory): string => {
    switch (cat) {
      case 'runs':
        return t.leadersPage.topRunScorers;
      case 'hundreds':
        return t.leadersPage.mostCenturies;
      case 'highScore':
        return t.leadersPage.highestScores;
      case 'battingAvg':
        return t.leadersPage.bestBattingAvg;
      case 'strikeRate':
        return t.leadersPage.bestStrikeRate;
      case 'wickets':
        return t.leadersPage.topWicketTakers;
      case 'bestBowling':
        return t.leadersPage.bestBowlingFigures;
      case 'fiveWickets':
        return t.leadersPage.mostFiveWickets;
      case 'economy':
        return t.leadersPage.bestEconomy;
      case 'matches':
        return t.leadersPage.mostMatches;
    }
  };

  const getPodiumPrimary = (entry: LeaderStat): { value: string; unit: string; meta: string } => {
    switch (statType) {
      case 'runs':
        return {
          value: formatNumber(entry.runs || 0, lang),
          unit: t.common.runs,
          meta: `${t.common.avgShort} ${formatDecimal(entry.battingAvg, lang, 2)} · ${t.common.hsShort} ${localizeStatFigure(entry.highScore, lang)}`,
        };
      case 'hundreds':
        return {
          value: formatNumber(entry.hundreds || 0, lang),
          unit: t.common.hundreds,
          meta: `${formatNumber(entry.runs || 0, lang)} ${t.common.runs} · ${t.common.fifties} ${formatNumber(entry.fifties || 0, lang)}`,
        };
      case 'highScore':
        return {
          value: localizeStatFigure(entry.highScore, lang),
          unit:
            activeFormat === 'All' && entry.highScoreFormat
              ? `${t.common.highScore} · ${translateFormat(entry.highScoreFormat, lang)}`
              : t.common.highScore,
          meta: `${formatNumber(entry.runs || 0, lang)} ${t.common.runs} · ${t.common.avgShort} ${formatDecimal(entry.battingAvg, lang, 2)}`,
        };
      case 'battingAvg':
        return {
          value: formatDecimal(entry.battingAvg, lang, 2),
          unit: t.common.battingAvg,
          meta: `${formatNumber(entry.runs || 0, lang)} ${t.common.runs} · ${formatNumber(entry.matches, lang)} ${t.common.matches}`,
        };
      case 'strikeRate':
        return {
          value: formatDecimal(entry.strikeRate, lang, 2),
          unit: t.common.strikeRate,
          meta: `${formatNumber(entry.runs || 0, lang)} ${t.common.runs} · ${t.common.avgShort} ${formatDecimal(entry.battingAvg, lang, 2)}`,
        };
      case 'wickets':
        return {
          value: formatNumber(entry.wickets || 0, lang),
          unit: t.common.wickets,
          meta: `${t.common.econShort} ${formatDecimal(entry.economy, lang, 2)} · ${t.common.bbiShort} ${localizeStatFigure(entry.bestBowling, lang)}`,
        };
      case 'bestBowling':
        return {
          value: localizeStatFigure(entry.bestBowling, lang),
          unit:
            activeFormat === 'All' && entry.bestBowlingFormat
              ? `${t.common.bestBowling} · ${translateFormat(entry.bestBowlingFormat, lang)}`
              : t.common.bestBowling,
          meta: `${formatNumber(entry.wickets || 0, lang)} ${t.common.wickets} · ${t.common.econShort} ${formatDecimal(entry.economy, lang, 2)}`,
        };
      case 'fiveWickets':
        return {
          value: formatNumber(entry.fiveWickets || 0, lang),
          unit: t.common.fiveWickets,
          meta: `${formatNumber(entry.wickets || 0, lang)} ${t.common.wickets} · ${t.common.bbiShort} ${localizeStatFigure(entry.bestBowling, lang)}`,
        };
      case 'economy':
        return {
          value: formatDecimal(entry.economy, lang, 2),
          unit: t.common.economy,
          meta: `${formatNumber(entry.wickets || 0, lang)} ${t.common.wickets} · ${formatNumber(entry.matches, lang)} ${t.common.matches}`,
        };
      case 'matches':
        return {
          value: formatNumber(entry.matches, lang),
          unit: t.common.matches,
          meta: `${formatNumber(entry.runs || 0, lang)} ${t.common.runs} · ${formatNumber(entry.wickets || 0, lang)} ${t.common.wickets}`,
        };
    }
  };

  const qualificationBadgeText = useMemo(() => {
    if (!qualification) return null;
    const parts = [
      `${formatNumber(qualification.minMatches, lang)} ${t.leadersPage.qualMatchesUnit}`,
    ];
    if (qualification.minRuns) {
      parts.push(`${formatNumber(qualification.minRuns, lang)} ${t.leadersPage.qualRunsUnit}`);
    }
    if (qualification.minWickets) {
      parts.push(`${formatNumber(qualification.minWickets, lang)} ${t.leadersPage.qualWicketsUnit}`);
    }
    return `${t.leadersPage.qualMinMatches} ${parts.join(' · ')}`;
  }, [qualification, lang, t]);

  const podium2 = leaders[1] ? getPodiumPrimary(leaders[1]) : null;
  const podium1 = leaders[0] ? getPodiumPrimary(leaders[0]) : null;
  const podium3 = leaders[2] ? getPodiumPrimary(leaders[2]) : null;

  return (
    <div className="bg-gray-50 dark:bg-slate-950 min-h-screen pb-20">
      <SEOHead title={t.leadersPage.seoTitle} description={t.leadersPage.seoDesc} />

      {/* Hero Section */}
      <div className="bg-flag-500 dark:bg-[#043628] py-12 md:py-16 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-flag-600 via-flag-500 to-flag-500/80 dark:from-[#03251B] dark:via-[#043628] dark:to-slate-950/90" />
        <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-white/5" />
        <div className="absolute -left-8 -bottom-8 w-48 h-48 rounded-full bg-white/5" />
        <div className="max-w-7xl mx-auto px-4 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white/80 mb-4"
          >
            <TrendingUp className="w-3 h-3" aria-hidden="true" />
            {t.leadersPage.badge}
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-black uppercase tracking-tight text-white leading-none mb-4"
          >
            {t.leadersPage.titlePrefix}{' '}
            <span className="text-flag-gold-400">{t.leadersPage.titleHighlight}</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-white/75 font-medium max-w-2xl mx-auto"
          >
            {t.leadersPage.subtitle}
          </motion.p>
          <div className="mt-6 flex justify-center">
            <Link
              to="/records"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs sm:text-sm font-extrabold transition-colors whitespace-nowrap shrink-0"
            >
              <BookMarked className="w-4 h-4 text-flag-gold-400" aria-hidden="true" />
              <span>
                {lang === 'bn'
                  ? 'বাংলাদেশ রেকর্ড বুক: জুটি, প্রতিপক্ষ মুখোমুখি ও লাইভ মাইলফলক রাডার'
                  : 'Open Record Book: Partnerships, Opponent H2H & Live Milestone Radar'}
              </span>
              <ArrowRight className="w-4 h-4 text-flag-gold-400" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* Controls Section */}
      <div className="max-w-7xl mx-auto px-4 -mt-8 relative z-20">
        <div className="bg-white dark:bg-slate-900 p-4 md:p-6 rounded-3xl shadow-xl border border-gray-100 dark:border-slate-800 space-y-5">
          {/* Top Row: Division & Format Filters */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
            {/* Division Switcher */}
            <div className="flex bg-gray-50 dark:bg-slate-800 p-1.5 rounded-2xl w-full md:w-auto">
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
                  className={`flex-1 md:flex-none px-5 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    division === tab.key
                      ? 'bg-flag-500 text-white shadow-sm'
                      : 'text-gray-500 dark:text-slate-300 hover:text-gray-800 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Format Tabs (Desktop & Tablet) */}
            <div className="hidden sm:flex bg-gray-50 dark:bg-slate-800 p-1.5 rounded-2xl space-x-1">
              {visibleFormats.map((format) => (
                <button
                  key={format}
                  type="button"
                  onClick={() => updateParams({ format })}
                  className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    activeFormat === format
                      ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-white shadow-sm'
                      : 'text-gray-500 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {translateFormat(format, lang)}
                </button>
              ))}
            </div>

            {/* Format Selector (Small Mobile) */}
            <div className="sm:hidden flex items-center space-x-3 w-full">
              <div className="flex items-center text-gray-400 dark:text-slate-400 text-xs font-bold uppercase tracking-widest shrink-0">
                <Filter className="w-4 h-4 mr-1.5" aria-hidden="true" />
                {t.leadersPage.formatLabel}
              </div>
              <select
                value={activeFormat}
                onChange={(e) => updateParams({ format: e.target.value as LeaderboardFormat })}
                aria-label={t.leadersPage.formatLabel}
                className="flex-1 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-900 dark:text-slate-100 focus:ring-2 focus:ring-flag-500/20 cursor-pointer"
              >
                {visibleFormats.map((f) => (
                  <option key={f} value={f}>
                    {translateFormat(f, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Era & Role Filter Row */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-slate-400">
                {lang === 'bn' ? 'প্রজন্ম' : 'Era'}
              </span>
              <div className="flex bg-gray-50 dark:bg-slate-800 p-1 rounded-xl gap-1">
                {(
                  [
                    { key: 'all', label: lang === 'bn' ? 'সকল' : 'All Eras' },
                    { key: 'active', label: lang === 'bn' ? 'সক্রিয়' : 'Active' },
                    { key: 'legends', label: lang === 'bn' ? 'কিংবদন্তি' : 'Legends' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => updateParams({ era: tab.key })}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer min-h-[36px] ${
                      era === tab.key
                        ? 'bg-flag-500 text-white shadow-xs'
                        : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <span className="text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-slate-400 shrink-0">
                {lang === 'bn' ? 'ভূমিকা' : 'Role'}
              </span>
              <div className="flex bg-gray-50 dark:bg-slate-800 p-1 rounded-xl gap-1 shrink-0">
                {(
                  [
                    { key: 'all', en: 'All Roles', bn: 'সব' },
                    { key: 'Batsman', en: 'Batters', bn: 'ব্যাটার' },
                    { key: 'Bowler', en: 'Bowlers', bn: 'বোলার' },
                    { key: 'All-rounder', en: 'All-round', bn: 'অলরাউন্ডার' },
                    { key: 'Wicketkeeper Batsman', en: 'WK', bn: 'উইকেটরক্ষক' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => updateParams({ role: item.key })}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer min-h-[36px] shrink-0 ${
                      roleFilter === item.key
                        ? 'bg-gray-900 dark:bg-white text-white dark:text-slate-950 shadow-xs'
                        : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    {lang === 'bn' ? item.bn : item.en}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Mobile Record Category Select */}
          <div className="sm:hidden flex items-center space-x-3 w-full">
            <span className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-400 shrink-0">
              {t.leadersPage.categoryLabel}
            </span>
            <select
              value={statType}
              onChange={(e) => updateParams({ record: e.target.value as LeaderboardCategory })}
              aria-label={t.leadersPage.categoryLabel}
              className="flex-1 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-900 dark:text-slate-100 focus:ring-2 focus:ring-flag-500/20 cursor-pointer"
            >
              <optgroup label={t.leadersPage.battingGroup}>
                {BATTING_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {getCategoryTabLabel(cat)}
                  </option>
                ))}
              </optgroup>
              <optgroup label={t.leadersPage.bowlingGroup}>
                {BOWLING_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {getCategoryTabLabel(cat)}
                  </option>
                ))}
              </optgroup>
              <optgroup label={t.leadersPage.careerGroup}>
                {CAREER_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {getCategoryTabLabel(cat)}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Desktop & Tablet Grouped 10-Category Record Book Selector */}
          <div className="hidden sm:grid sm:grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Batting Group */}
            <div className="lg:col-span-6">
              <p className="text-[10px] font-black uppercase tracking-widest text-flag-600 dark:text-emerald-400 mb-2 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                {t.leadersPage.battingGroup}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {BATTING_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => updateParams({ record: cat })}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      statType === cat
                        ? 'bg-flag-500 text-white shadow-sm'
                        : 'bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {getCategoryTabLabel(cat)}
                  </button>
                ))}
              </div>
            </div>

            {/* Bowling Group */}
            <div className="lg:col-span-4 lg:border-l lg:border-gray-100 lg:dark:border-slate-800 lg:pl-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-flag-red-500 dark:text-rose-400 mb-2 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" aria-hidden="true" />
                {t.leadersPage.bowlingGroup}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {BOWLING_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => updateParams({ record: cat })}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      statType === cat
                        ? 'bg-flag-red-500 text-white shadow-sm'
                        : 'bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {getCategoryTabLabel(cat)}
                  </button>
                ))}
              </div>
            </div>

            {/* Career Group */}
            <div className="lg:col-span-2 lg:border-l lg:border-gray-100 lg:dark:border-slate-800 lg:pl-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-400 mb-2 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                {t.leadersPage.careerGroup}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {CAREER_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => updateParams({ record: cat })}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      statType === cat
                        ? 'bg-amber-500 text-gray-950 shadow-sm'
                        : 'bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {getCategoryTabLabel(cat)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Saved Leaderboard Views & Quick Compare Tray Strip */}
          {(() => {
            const currentSearch = searchParams.toString();
            const isCurrentSaved = hasSearch(currentSearch);
            const topPairInTray =
              leaders.length >= 2 &&
              isInTray(leaders[0].player.id) &&
              isInTray(leaders[1].player.id);

            const buildViewLabels = () => {
              const catEnMap: Record<LeaderboardCategory, string> = {
                runs: 'Runs',
                hundreds: '100s',
                highScore: 'High Score',
                battingAvg: 'Bat Avg',
                strikeRate: 'Strike Rate',
                wickets: 'Wickets',
                bestBowling: 'Best Bowling',
                fiveWickets: '5W Hauls',
                economy: 'Economy',
                matches: 'Matches',
              };
              const catBnMap: Record<LeaderboardCategory, string> = {
                runs: 'রান',
                hundreds: 'শতক',
                highScore: 'সর্বোচ্চ',
                battingAvg: 'গড়',
                strikeRate: 'স্ট্রাইক রেট',
                wickets: 'উইকেট',
                bestBowling: 'সেরা বোলিং',
                fiveWickets: '৫ উইকেট',
                economy: 'ইকোনমি',
                matches: 'ম্যাচ',
              };
              const partsEn = [catEnMap[statType], translateFormat(activeFormat, 'en')];
              const partsBn = [catBnMap[statType], translateFormat(activeFormat, 'bn')];
              if (division !== 'all') {
                partsEn.push(translateDivisionShort(division, 'en'));
                partsBn.push(translateDivisionShort(division, 'bn'));
              }
              if (era !== 'all') {
                partsEn.push(era === 'active' ? 'Active' : 'Legends');
                partsBn.push(era === 'active' ? 'সক্রিয়' : 'কিংবদন্তি');
              }
              if (roleFilter !== 'all') {
                partsEn.push(roleFilter === 'Wicketkeeper Batsman' ? 'WK' : roleFilter);
                partsBn.push(translateRole(roleFilter, 'bn'));
              }
              return { labelEn: partsEn.join(' · '), labelBn: partsBn.join(' · ') };
            };

            const handleSaveCurrentView = () => {
              if (isCurrentSaved) {
                const match = savedViews.find((v) => v.search === currentSearch);
                if (match) removeView(match.id);
                return;
              }
              const labels = buildViewLabels();
              saveView({ ...labels, search: currentSearch });
            };

            const handleSendTopPair = () => {
              if (leaders.length < 2) return;
              addToCompareTray(leaders[0].player.id);
              addToCompareTray(leaders[1].player.id);
              setJustSentTopPair(true);
              window.setTimeout(() => setJustSentTopPair(false), 1800);
            };

            return (
              <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  <button
                    type="button"
                    onClick={handleSaveCurrentView}
                    aria-pressed={isCurrentSaved}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[34px] ${
                      isCurrentSaved
                        ? 'bg-flag-gold-400 border-flag-gold-400 text-gray-950'
                        : 'bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-flag-500'
                    }`}
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${isCurrentSaved ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                    <span>
                      {isCurrentSaved
                        ? lang === 'bn'
                          ? 'ভিউ সংরক্ষিত'
                          : 'View Saved'
                        : lang === 'bn'
                          ? 'এই ভিউ সেভ করুন'
                          : 'Save View'}
                    </span>
                  </button>

                  {savedViews.map((view) => {
                    const isActive = view.search === currentSearch;
                    return (
                      <div
                        key={view.id}
                        className={`inline-flex items-center rounded-xl border text-[11px] font-bold whitespace-nowrap shrink-0 min-h-[34px] transition-colors ${
                          isActive
                            ? 'bg-flag-600 dark:bg-emerald-600 border-flag-600 dark:border-emerald-600 text-white'
                            : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSearchParams(new URLSearchParams(view.search), { replace: true })}
                          className="pl-2.5 pr-1.5 py-1.5 cursor-pointer"
                        >
                          {lang === 'bn' ? view.labelBn : view.labelEn}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeView(view.id)}
                          aria-label={lang === 'bn' ? 'সংরক্ষিত ভিউ মুছুন' : 'Remove saved view'}
                          className={`pr-2 pl-0.5 py-1.5 cursor-pointer opacity-70 hover:opacity-100`}
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {leaders.length >= 2 && (
                  <button
                    type="button"
                    onClick={handleSendTopPair}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[34px] ${
                      justSentTopPair || topPairInTray
                        ? 'bg-flag-600 border-flag-600 text-white'
                        : 'bg-flag-50 dark:bg-emerald-950/60 border-flag-200/80 dark:border-emerald-800 text-flag-700 dark:text-emerald-300 hover:bg-flag-100 dark:hover:bg-emerald-900/60'
                    }`}
                  >
                    {justSentTopPair || topPairInTray ? (
                      <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {justSentTopPair
                        ? lang === 'bn'
                          ? 'ট্রেতে যোগ হয়েছে!'
                          : 'Added to Tray!'
                        : topPairInTray
                          ? lang === 'bn'
                            ? 'শীর্ষ ২ ট্রেতে আছে'
                            : 'Top 2 in Tray'
                          : lang === 'bn'
                            ? 'শীর্ষ ২ তুলনা ট্রেতে যোগ করুন'
                            : 'Send Top 2 to Compare Tray'}
                    </span>
                  </button>
                )}
              </div>
            );
          })()}
        </div>
      </div>

      {/* Podium & Record Table Section */}
      <div className="max-w-7xl mx-auto px-4 mt-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${statType}-${activeFormat}-${division}-${era}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22 }}
          >
            {leaders.length >= 3 && podium1 && podium2 && podium3 && (
              <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-6">
                {/* #2 */}
                <Link
                  to={`/players/${leaders[1].player.id}`}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-4 sm:p-5 text-center hover:shadow-md dark:hover:border-slate-700 transition-all group mt-6 flex flex-col items-center"
                >
                  <div className="text-2xl font-black text-gray-300 dark:text-slate-600 mb-2 tabular-nums">
                    #{formatNumber(2, lang)}
                  </div>
                  <div className="mb-3 rounded-full ring-4 ring-gray-100 dark:ring-slate-800">
                    <PlayerAvatar
                      name={leaders[1].player.fullName}
                      imageUrl={leaders[1].player.imageUrl}
                      size="sm"
                    />
                  </div>
                  <p className="font-black text-gray-900 dark:text-slate-100 text-sm group-hover:text-flag-500 dark:group-hover:text-emerald-400 transition-colors">
                    {getLocalizedPlayerName(leaders[1].player, lang, 'short')}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-slate-400">
                    {translateRole(leaders[1].player.role, lang)}
                  </p>
                  <p
                    className={`text-xl font-black mt-2 tabular-nums ${
                      isBowling
                        ? 'text-flag-red-500 dark:text-rose-400'
                        : 'text-flag-500 dark:text-emerald-400'
                    }`}
                  >
                    {podium2.value}
                  </p>
                  <p className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase">
                    {podium2.unit}
                  </p>
                  <p className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 mt-1.5 tabular-nums">
                    {podium2.meta}
                  </p>
                </Link>

                {/* #1 — Center, elevated */}
                <Link
                  to={`/players/${leaders[0].player.id}`}
                  className="bg-flag-500 dark:bg-[#054A37] rounded-2xl shadow-lg shadow-flag-500/30 dark:shadow-emerald-950/60 border border-transparent dark:border-emerald-700/60 p-4 sm:p-5 text-center hover:shadow-xl transition-all group -mt-2 flex flex-col items-center"
                >
                  <div className="text-2xl font-black text-flag-gold-400 mb-2 tabular-nums">
                    #{formatNumber(1, lang)}
                  </div>
                  <div className="mb-3 rounded-full ring-4 ring-white/30">
                    <PlayerAvatar
                      name={leaders[0].player.fullName}
                      imageUrl={leaders[0].player.imageUrl}
                      size="md"
                    />
                  </div>
                  <p className="font-black text-white text-sm">
                    {getLocalizedPlayerName(leaders[0].player, lang, 'short')}
                  </p>
                  <p className="text-xs text-white/60">
                    {translateRole(leaders[0].player.role, lang)}
                  </p>
                  <p className="text-2xl font-black text-flag-gold-400 mt-2 tabular-nums">
                    {podium1.value}
                  </p>
                  <p className="text-[10px] font-bold text-white/70 uppercase">{podium1.unit}</p>
                  <p className="text-[11px] font-semibold text-white/80 mt-1.5 tabular-nums">
                    {podium1.meta}
                  </p>
                </Link>

                {/* #3 */}
                <Link
                  to={`/players/${leaders[2].player.id}`}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-4 sm:p-5 text-center hover:shadow-md dark:hover:border-slate-700 transition-all group mt-6 flex flex-col items-center"
                >
                  <div className="text-2xl font-black text-gray-300 dark:text-slate-600 mb-2 tabular-nums">
                    #{formatNumber(3, lang)}
                  </div>
                  <div className="mb-3 rounded-full ring-4 ring-gray-100 dark:ring-slate-800">
                    <PlayerAvatar
                      name={leaders[2].player.fullName}
                      imageUrl={leaders[2].player.imageUrl}
                      size="sm"
                    />
                  </div>
                  <p className="font-black text-gray-900 dark:text-slate-100 text-sm group-hover:text-flag-500 dark:group-hover:text-emerald-400 transition-colors">
                    {getLocalizedPlayerName(leaders[2].player, lang, 'short')}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-slate-400">
                    {translateRole(leaders[2].player.role, lang)}
                  </p>
                  <p
                    className={`text-xl font-black mt-2 tabular-nums ${
                      isBowling
                        ? 'text-flag-red-500 dark:text-rose-400'
                        : 'text-flag-500 dark:text-emerald-400'
                    }`}
                  >
                    {podium3.value}
                  </p>
                  <p className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase">
                    {podium3.unit}
                  </p>
                  <p className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 mt-1.5 tabular-nums">
                    {podium3.meta}
                  </p>
                </Link>
              </div>
            )}

            <QuickLeaderCompareBar
              leaders={leaders}
              rankById={rankById}
              statType={statType}
              activeFormat={activeFormat}
              selectedIds={compareIds}
              activeSlotTarget={nextCompareSlot}
              onChangeSlotTarget={setNextCompareSlot}
              onSelect={handleSelectCompare}
              onPreset={(idA, idB) => setCompareIds([idA, idB])}
              containerRef={compareRef}
            />

            <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
              <div className="p-6 sm:p-8 border-b border-gray-50 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center space-x-4">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                      isBowling
                        ? 'bg-flag-red-50 dark:bg-rose-950/60'
                        : 'bg-flag-50 dark:bg-emerald-950/60'
                    }`}
                  >
                    <Award
                      className={`w-6 h-6 ${
                        isBowling
                          ? 'text-flag-red-500 dark:text-rose-400'
                          : 'text-flag-500 dark:text-emerald-400'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-slate-100">
                      {getCategoryHeading(statType)}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5">
                      <p className="text-xs text-gray-400 dark:text-slate-400 font-bold uppercase tracking-widest tabular-nums">
                        {translateDivisionShort(division, lang)} •{' '}
                        {translateFormat(activeFormat, lang)} • {t.leadersPage.topWord}{' '}
                        {formatNumber(leaders.length, lang)}
                      </p>
                      {qualificationBadgeText && (
                        <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-slate-800 text-[10px] font-bold text-gray-600 dark:text-slate-300 tabular-nums">
                          {qualificationBadgeText}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="hidden sm:flex items-center space-x-4">
                  <div className="flex items-center space-x-1">
                    <div className="w-3 h-3 bg-flag-gold-50 dark:bg-amber-950/70 border border-flag-gold-200 dark:border-amber-700 rounded" />
                    <span className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase">
                      {t.leadersPage.rank1}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <div className="w-3 h-3 bg-flag-red-50 dark:bg-rose-950/70 border border-flag-red-200 dark:border-rose-700 rounded" />
                    <span className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase">
                      {t.leadersPage.top5}
                    </span>
                  </div>
                </div>
              </div>

              {/* Instant Search Filter Toolbar */}
              <div className="px-4 sm:px-6 py-3.5 bg-gray-50/70 dark:bg-slate-800/40 border-b border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search
                    className="w-4 h-4 text-gray-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    placeholder={
                      lang === 'bn'
                        ? 'খেলোয়াড় খুঁজুন (নাম বা ভূমিকা)...'
                        : 'Filter players by name or role...'
                    }
                    aria-label={lang === 'bn' ? 'তালিকায় খেলোয়াড় খুঁজুন' : 'Filter leaderboard players'}
                    className="w-full pl-9 pr-9 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-gray-900 dark:text-slate-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-flag-500/20 min-h-[40px]"
                  />
                  {tableSearch && (
                    <button
                      type="button"
                      onClick={() => setTableSearch('')}
                      aria-label={lang === 'bn' ? 'অনুসন্ধান মুছুন' : 'Clear search'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl p-0.5 gap-0.5">
                    {(
                      [
                        { value: 10 as const, label: lang === 'bn' ? 'শীর্ষ ১০' : 'Top 10' },
                        { value: 25 as const, label: lang === 'bn' ? 'শীর্ষ ২৫' : 'Top 25' },
                        { value: 0 as const, label: lang === 'bn' ? 'সব' : 'All' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setRowLimit(opt.value)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap min-h-[32px] ${
                          rowLimit === opt.value
                            ? 'bg-flag-500 text-white'
                            : 'text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] font-bold text-gray-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                    {lang === 'bn'
                      ? `${formatNumber(visibleLeaders.length, lang)} / ${formatNumber(leaders.length, lang)} জন`
                      : `${formatNumber(visibleLeaders.length, lang)} of ${formatNumber(leaders.length, lang)}`}
                  </p>
                  {(era !== 'all' || roleFilter !== 'all' || tableSearch.trim() !== '' || sortKey !== 'default') && (
                    <button
                      type="button"
                      onClick={() => {
                        setTableSearch('');
                        setSortKey('default');
                        setSortDir('desc');
                        updateParams({ era: 'all', role: 'all' });
                      }}
                      className="text-[11px] font-extrabold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      {lang === 'bn' ? 'রিসেট' : 'Reset'}
                    </button>
                  )}
                </div>
              </div>

              <div className="p-0">
                {visibleLeaders.length === 0 ? (
                  <div className="p-12 text-center text-gray-400 dark:text-slate-400 text-sm font-medium space-y-3">
                    <p>
                      {tableSearch.trim() || roleFilter !== 'all'
                        ? lang === 'bn'
                          ? 'এই ফিল্টারে কোনো খেলোয়াড় পাওয়া যায়নি।'
                          : 'No players matched your filters.'
                        : t.leadersPage.noRecords}
                    </p>
                    {(era !== 'all' || roleFilter !== 'all' || tableSearch.trim() !== '') && (
                      <button
                        type="button"
                        onClick={() => {
                          setTableSearch('');
                          updateParams({ era: 'all', role: 'all' });
                        }}
                        className="px-4 py-2 rounded-xl bg-flag-500 text-white text-xs font-bold cursor-pointer"
                      >
                        {lang === 'bn' ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}
                      </button>
                    )}
                  </div>
                ) : (
                  <LeadersTable
                    leaders={visibleLeaders}
                    statType={statType}
                    showFormatTag={activeFormat === 'All'}
                    rankById={rankById}
                    comparedIds={compareIds}
                    onQuickCompare={handleQuickCompareRow}
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSortChange={handleSortChange}
                  />
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Contextual Active Record Chases Strip */}
        {contextualChases.length > 0 && (
          <section
            aria-label={lang === 'bn' ? 'সক্রিয় রেকর্ড তাড়া' : 'Active record chases'}
            className="mt-10 rounded-3xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div>
                <h3 className="text-base sm:text-lg font-black text-gray-900 dark:text-white">
                  {lang === 'bn'
                    ? 'এই লিডারবোর্ডে যারা শীর্ষস্থানের দিকে এগোচ্ছেন'
                    : 'Active Chases to Watch on This Ladder'}
                </h3>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                  {lang === 'bn'
                    ? 'বর্তমান গড় অনুযায়ী পরবর্তী র‍্যাংকিং টপকানোর সম্ভাব্য ব্যবধান।'
                    : 'Active Tigers closing in on the next rank directly above them.'}
                </p>
              </div>
              <Link
                to="/records"
                className="inline-flex items-center gap-1 text-xs font-extrabold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
              >
                <span>{lang === 'bn' ? 'সব রেকর্ড চেজ দেখুন' : 'Full Chase Tracker'}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {contextualChases.map((item) => {
                const compareFmt = item.format === 'International' ? 'ODI' : item.format;
                const paceLine = formatEstimatedPaceLine(
                  item.metric,
                  item.format,
                  item.ratePerMatch,
                  item.estMatches,
                  lang
                );
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-gray-200/80 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-950/60 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/players/${item.chaser.id}`}
                        className="flex items-center gap-2.5 min-w-0 group"
                      >
                        <PlayerAvatar
                          name={item.chaser.knownAs}
                          imageUrl={item.chaser.imageUrl}
                          size="sm"
                          division={item.division}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-gray-900 dark:text-white group-hover:text-flag-600 dark:group-hover:text-emerald-400 truncate">
                            {getLocalizedPlayerName(item.chaser, lang, 'short')}
                          </p>
                          <p className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 truncate">
                            #{formatNumber(item.currentRank, lang)} → #{formatNumber(item.targetRank, lang)} ·{' '}
                            {getChaseFormatLabel(item.format, lang)}
                          </p>
                        </div>
                      </Link>
                      <div className="text-right shrink-0">
                        <div className="text-base font-black text-flag-600 dark:text-emerald-400 tabular-nums leading-none">
                          {formatNumber(item.gapToOvertake, lang)}
                        </div>
                        <div className="text-[10px] font-bold uppercase text-gray-500 dark:text-slate-400 mt-0.5">
                          {lang === 'bn' ? 'বাকি' : 'to pass'}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-gray-600 dark:text-slate-300 tabular-nums">
                        <span className="truncate">
                          {lang === 'bn' ? 'লক্ষ্য:' : 'vs'}{' '}
                          {getLocalizedPlayerName(item.targetPlayer, lang, 'short')}
                        </span>
                        <span className="shrink-0 ml-2">
                          {formatNumber(item.current, lang)} / {formatNumber(item.targetStat, lang)}{' '}
                          {getChaseMetricLabel(item.metric, lang)}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-gray-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            item.isChasingCrown
                              ? 'bg-amber-500'
                              : item.division === 'women'
                                ? 'bg-flag-red-500'
                                : 'bg-flag-500 dark:bg-emerald-500'
                          }`}
                          style={{ width: `${Math.max(8, Math.min(100, item.progressPct))}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[10px] font-medium text-gray-500 dark:text-slate-400 tabular-nums truncate">
                          {paceLine || `${formatNumber(item.progressPct, lang)}%`}
                        </span>
                        <Link
                          to={`/compare?a=${item.chaser.id}&b=${item.targetPlayer.id}&f=${compareFmt}`}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                        >
                          <GitCompareArrows className="w-3 h-3" aria-hidden="true" />
                          <span>{lang === 'bn' ? 'তুলনা' : 'Compare'}</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* All-Time Record Holders Summary Strip (Live Computed & Clickable) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-12">
          <button
            type="button"
            onClick={() => updateParams({ record: 'runs', format: 'All' })}
            className="text-left bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800 hover:border-flag-400 dark:hover:border-emerald-700 transition-all flex items-center space-x-4 cursor-pointer"
          >
            <div className="w-12 h-12 bg-flag-50 dark:bg-emerald-950/60 rounded-2xl flex items-center justify-center flex-shrink-0">
              <Star className="w-6 h-6 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-widest mb-1">
                {t.leadersPage.totalRunsLeader}
              </p>
              <p className="text-lg font-black text-gray-900 dark:text-slate-100 truncate">
                {summaryRecords.runsLeader
                  ? getLocalizedPlayerName(summaryRecords.runsLeader.player, lang, 'short')
                  : '—'}
              </p>
              <p className="text-xs font-bold text-flag-500 dark:text-emerald-400 mt-0.5 tabular-nums">
                {summaryRecords.runsLeader
                  ? `${formatNumber(summaryRecords.runsLeader.runs || 0, lang)} ${t.common.runs}`
                  : '—'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => updateParams({ record: 'wickets', format: 'All' })}
            className="text-left bg-flag-500 dark:bg-[#043628] p-6 rounded-3xl shadow-sm border border-transparent dark:border-emerald-800/60 hover:bg-flag-600 dark:hover:bg-[#054A37] transition-all flex items-center space-x-4 cursor-pointer"
          >
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center flex-shrink-0">
              <Trophy className="w-6 h-6 text-white" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-white/65 uppercase tracking-widest mb-1">
                {t.leadersPage.totalWicketsLeader}
              </p>
              <p className="text-lg font-black text-white truncate">
                {summaryRecords.wicketsLeader
                  ? getLocalizedPlayerName(summaryRecords.wicketsLeader.player, lang, 'short')
                  : '—'}
              </p>
              <p className="text-xs font-bold text-flag-gold-400 mt-0.5 tabular-nums">
                {summaryRecords.wicketsLeader
                  ? `${formatNumber(summaryRecords.wicketsLeader.wickets || 0, lang)} ${t.common.wickets}`
                  : '—'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => updateParams({ record: 'highScore', format: 'All' })}
            className="text-left bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-700 transition-all flex items-center space-x-4 cursor-pointer"
          >
            <div className="w-12 h-12 bg-flag-gold-50 dark:bg-amber-950/60 rounded-2xl flex items-center justify-center flex-shrink-0">
              <Award className="w-6 h-6 text-flag-gold-500 dark:text-amber-400" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-widest mb-1">
                {t.leadersPage.highestScoreLeader}
              </p>
              <p className="text-lg font-black text-gray-900 dark:text-slate-100 truncate">
                {summaryRecords.highScoreLeader
                  ? getLocalizedPlayerName(summaryRecords.highScoreLeader.player, lang, 'short')
                  : '—'}
              </p>
              <p className="text-xs font-bold text-amber-600 dark:text-amber-400 mt-0.5 tabular-nums">
                {summaryRecords.highScoreLeader
                  ? `${localizeStatFigure(summaryRecords.highScoreLeader.highScore, lang)}${
                      summaryRecords.highScoreLeader.highScoreFormat
                        ? ` (${translateFormat(summaryRecords.highScoreLeader.highScoreFormat, lang)})`
                        : ''
                    }`
                  : '—'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => updateParams({ record: 'bestBowling', format: 'All' })}
            className="text-left bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800 hover:border-flag-red-400 dark:hover:border-rose-700 transition-all flex items-center space-x-4 cursor-pointer"
          >
            <div className="w-12 h-12 bg-flag-red-50 dark:bg-rose-950/60 rounded-2xl flex items-center justify-center flex-shrink-0">
              <Target className="w-6 h-6 text-flag-red-500 dark:text-rose-400" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-widest mb-1">
                {t.leadersPage.bestBowlingLeader}
              </p>
              <p className="text-lg font-black text-gray-900 dark:text-slate-100 truncate">
                {summaryRecords.bestBowlingLeader
                  ? getLocalizedPlayerName(summaryRecords.bestBowlingLeader.player, lang, 'short')
                  : '—'}
              </p>
              <p className="text-xs font-bold text-flag-red-500 dark:text-rose-400 mt-0.5 tabular-nums">
                {summaryRecords.bestBowlingLeader
                  ? `${localizeStatFigure(summaryRecords.bestBowlingLeader.bestBowling, lang)}${
                      summaryRecords.bestBowlingLeader.bestBowlingFormat
                        ? ` (${translateFormat(summaryRecords.bestBowlingLeader.bestBowlingFormat, lang)})`
                        : ''
                    }`
                  : '—'}
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
