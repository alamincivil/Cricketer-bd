import React, { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Award, TrendingUp, Filter, Star, Trophy, Flame, Target, Shield, BookMarked, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  getLeaderboardDiscipline,
  getLeaderboardQualification,
  getLeaders,
  LEADERBOARD_CATEGORIES,
  LeaderboardCategory,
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
import SEOHead from '../components/SEOHead';

const FORMATS = ['All', 'Test', 'ODI', 'T20I'] as const;
type LeaderboardFormat = (typeof FORMATS)[number];
type LeaderboardDivision = 'all' | Extract<PlayerDivision, 'men' | 'women'>;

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

export default function LeadersPage() {
  const { catalogVersion } = useData();
  const { lang, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const statType = parseCategory(searchParams.get('record'));
  const division = parseDivision(searchParams.get('division'));
  const rawFormat = parseFormat(searchParams.get('format'));
  const activeFormat: LeaderboardFormat =
    division === 'women' && rawFormat === 'Test' ? 'All' : rawFormat;

  const updateParams = (patch: {
    record?: LeaderboardCategory;
    format?: LeaderboardFormat;
    division?: LeaderboardDivision;
  }) => {
    const nextRecord = patch.record ?? statType;
    const nextDivision = patch.division ?? division;
    let nextFormat = patch.format ?? activeFormat;
    if (nextDivision === 'women' && nextFormat === 'Test') {
      nextFormat = 'All';
    }
    const next = new URLSearchParams();
    if (nextRecord !== 'runs') next.set('record', nextRecord);
    if (nextDivision !== 'all') next.set('division', nextDivision);
    if (nextFormat !== 'All') next.set('format', nextFormat);
    setSearchParams(next, { replace: true });
  };

  const visibleFormats = useMemo(
    () => (division === 'women' ? FORMATS.filter((f) => f !== 'Test') : FORMATS),
    [division]
  );

  const scopedFormat = activeFormat === 'All' ? undefined : activeFormat;
  const discipline = getLeaderboardDiscipline(statType);
  const isBowling = discipline === 'bowling';

  const leaders = useMemo(() => {
    return getLeaders(statType, scopedFormat, division);
  }, [statType, scopedFormat, division, catalogVersion]);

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
        </div>
      </div>

      {/* Podium & Record Table Section */}
      <div className="max-w-7xl mx-auto px-4 mt-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${statType}-${activeFormat}-${division}`}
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

              <div className="p-0">
                {leaders.length === 0 ? (
                  <div className="p-12 text-center text-gray-400 dark:text-slate-400 text-sm font-medium">
                    {t.leadersPage.noRecords}
                  </div>
                ) : (
                  <LeadersTable
                    leaders={leaders}
                    statType={statType}
                    showFormatTag={activeFormat === 'All'}
                  />
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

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
