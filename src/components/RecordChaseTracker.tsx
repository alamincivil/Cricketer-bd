import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  Crown,
  GitCompareArrows,
  ImageDown,
  Radar,
  RotateCcw,
  Search,
  Trophy,
} from 'lucide-react';
import PlayerAvatar from './PlayerAvatar';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  getLocalizedPlayerName,
} from '../i18n/translations';
import { getPlayerDivision } from '../services/players';
import { Player } from '../types/player';
import {
  ChaseFormat,
  ChaseMetric,
  MilestoneChaseItem,
  RecordOvertakeItem,
  computeMilestoneChases,
  computeRecordOvertakes,
  formatEstimatedPaceLine,
  getChaseFormatLabel,
  getChaseMetricLabel,
  getUrgencyLabel,
} from '../utils/recordChase';
import { RecordBookCardPayload } from '../utils/statCardCanvas';

type TrackerMode = 'milestones' | 'overtakes';
type DivisionFilter = 'all' | 'men' | 'women';
type FormatFilter = 'all' | ChaseFormat;
type MetricFilter = 'all' | ChaseMetric;
type UrgencyFilter = 'all' | 'imminent' | 'closing';
type SortOption = 'closest' | 'fastest' | 'smallestGap';

interface RecordChaseTrackerProps {
  players: Player[];
  onShareCard: (payload: RecordBookCardPayload) => void;
}

const INITIAL_VISIBLE = 9;
const PAGE_STEP = 9;

const METRIC_OPTIONS: ChaseMetric[] = [
  'runs',
  'wickets',
  'matches',
  'hundreds',
  'fifties',
  'fiveWickets',
];

export default function RecordChaseTracker({
  players,
  onShareCard,
}: RecordChaseTrackerProps) {
  const { lang } = useLanguage();

  const [mode, setMode] = useState<TrackerMode>('milestones');
  const [division, setDivision] = useState<DivisionFilter>('all');
  const [format, setFormat] = useState<FormatFilter>('all');
  const [metric, setMetric] = useState<MetricFilter>('all');
  const [urgency, setUrgency] = useState<UrgencyFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('closest');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);

  const allMilestones = useMemo(() => computeMilestoneChases(players), [players]);
  const allOvertakes = useMemo(() => computeRecordOvertakes(players), [players]);

  const summary = useMemo(() => {
    const imminentMilestones = allMilestones.filter((m) => m.urgency === 'imminent').length;
    const crownChases = allOvertakes.filter((o) => o.isChasingCrown).length;
    const uniqueStars = new Set<string>();
    allMilestones.forEach((m) => uniqueStars.add(m.player.id));
    allOvertakes.forEach((o) => uniqueStars.add(o.chaser.id));

    return {
      totalMilestones: allMilestones.length,
      totalOvertakes: allOvertakes.length,
      imminentMilestones,
      crownChases,
      uniqueStars: uniqueStars.size,
    };
  }, [allMilestones, allOvertakes]);

  const visibleFormats: FormatFilter[] = useMemo(
    () =>
      division === 'women'
        ? ['all', 'ODI', 'T20I', 'International']
        : ['all', 'Test', 'ODI', 'T20I', 'International'],
    [division]
  );

  const effectiveFormat: FormatFilter =
    division === 'women' && format === 'Test' ? 'all' : format;

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredMilestones = useMemo(() => {
    const list = allMilestones.filter((item) => {
      if (division !== 'all' && item.division !== division) return false;
      if (effectiveFormat !== 'all' && item.format !== effectiveFormat) return false;
      if (metric !== 'all' && item.metric !== metric) return false;
      if (urgency === 'imminent' && item.urgency !== 'imminent') return false;
      if (urgency === 'closing' && item.urgency === 'building') return false;
      if (normalizedQuery) {
        const en = getLocalizedPlayerName(item.player, 'en', 'full').toLowerCase();
        const bn = getLocalizedPlayerName(item.player, 'bn', 'full').toLowerCase();
        const shortEn = item.player.knownAs.toLowerCase();
        if (!en.includes(normalizedQuery) && !bn.includes(normalizedQuery) && !shortEn.includes(normalizedQuery)) {
          return false;
        }
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'fastest') {
        return (a.estMatches ?? 999) - (b.estMatches ?? 999) || b.progressPct - a.progressPct;
      }
      if (sortBy === 'smallestGap') {
        return a.remaining - b.remaining || b.progressPct - a.progressPct;
      }
      return b.progressPct - a.progressPct || (a.estMatches ?? 999) - (b.estMatches ?? 999);
    });
  }, [allMilestones, division, effectiveFormat, metric, urgency, normalizedQuery, sortBy]);

  const filteredOvertakes = useMemo(() => {
    const list = allOvertakes.filter((item) => {
      if (division !== 'all' && item.division !== division) return false;
      if (effectiveFormat !== 'all' && item.format !== effectiveFormat) return false;
      if (metric !== 'all' && item.metric !== metric) return false;
      if (urgency === 'imminent' && item.urgency !== 'imminent') return false;
      if (urgency === 'closing' && item.urgency === 'building') return false;
      if (normalizedQuery) {
        const chaserEn = getLocalizedPlayerName(item.chaser, 'en', 'full').toLowerCase();
        const chaserBn = getLocalizedPlayerName(item.chaser, 'bn', 'full').toLowerCase();
        const targetEn = getLocalizedPlayerName(item.targetPlayer, 'en', 'full').toLowerCase();
        const targetBn = getLocalizedPlayerName(item.targetPlayer, 'bn', 'full').toLowerCase();
        if (
          !chaserEn.includes(normalizedQuery) &&
          !chaserBn.includes(normalizedQuery) &&
          !targetEn.includes(normalizedQuery) &&
          !targetBn.includes(normalizedQuery)
        ) {
          return false;
        }
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'fastest') {
        return (a.estMatches ?? 999) - (b.estMatches ?? 999) || b.progressPct - a.progressPct;
      }
      if (sortBy === 'smallestGap') {
        return a.gapToOvertake - b.gapToOvertake || b.progressPct - a.progressPct;
      }
      return b.progressPct - a.progressPct || (a.estMatches ?? 999) - (b.estMatches ?? 999);
    });
  }, [allOvertakes, division, effectiveFormat, metric, urgency, normalizedQuery, sortBy]);

  const activeListLength = mode === 'milestones' ? filteredMilestones.length : filteredOvertakes.length;
  const hasFilters =
    division !== 'all' ||
    effectiveFormat !== 'all' ||
    metric !== 'all' ||
    urgency !== 'all' ||
    normalizedQuery.length > 0;

  const resetFilters = () => {
    setDivision('all');
    setFormat('all');
    setMetric('all');
    setUrgency('all');
    setSortBy('closest');
    setSearchQuery('');
    setVisibleCount(INITIAL_VISIBLE);
  };

  const handleModeChange = (next: TrackerMode) => {
    setMode(next);
    setVisibleCount(INITIAL_VISIBLE);
  };

  const shareMilestoneCard = (item: MilestoneChaseItem) => {
    const nameEn = getLocalizedPlayerName(item.player, 'en');
    const nameBn = getLocalizedPlayerName(item.player, 'bn');
    const metricEn = getChaseMetricLabel(item.metric, 'en');
    const metricBn = getChaseMetricLabel(item.metric, 'bn');
    const fmtEn = getChaseFormatLabel(item.format, 'en');
    const fmtBn = getChaseFormatLabel(item.format, 'bn');
    const paceEn = formatEstimatedPaceLine(item.metric, item.format, item.ratePerMatch, item.estMatches, 'en');
    const paceBn = formatEstimatedPaceLine(item.metric, item.format, item.ratePerMatch, item.estMatches, 'bn');

    onShareCard({
      id: `milestone-${item.id}`,
      categoryLabelEn: 'Record Chase Tracker',
      categoryLabelBn: 'রেকর্ড চেজ ট্র্যাকার',
      formatLabelEn: fmtEn,
      formatLabelBn: fmtBn,
      figure: `${item.remaining}`,
      figureLabelEn: `${metricEn} To Reach ${item.target.toLocaleString()}`,
      figureLabelBn: `${formatNumber(item.target, 'bn')} ${metricBn}-এ বাকি`,
      titleEn: `${nameEn} Chasing ${item.target.toLocaleString()} ${fmtEn} ${metricEn}`,
      titleBn: `${formatNumber(item.target, 'bn')} ${fmtBn} ${metricBn}-এর দোরগোড়ায় ${nameBn}`,
      holderEn: `${item.current.toLocaleString()} / ${item.target.toLocaleString()} ${metricEn}`,
      holderBn: `${formatNumber(item.current, 'bn')} / ${formatNumber(item.target, 'bn')} ${metricBn}`,
      metaLineEn: paceEn || `${item.progressPct}% Complete`,
      metaLineBn: paceBn || `${formatNumber(item.progressPct, 'bn')}% সম্পন্ন`,
      contextEn: `Only ${item.remaining.toLocaleString()} more ${metricEn.toLowerCase()} needed in ${fmtEn} cricket to unlock this career landmark.`,
      contextBn: `${fmtBn} ক্রিকেটে এই ক্যারিয়ার মাইলফলক ছুঁতে আর মাত্র ${formatNumber(item.remaining, 'bn')} ${metricBn} প্রয়োজন।`,
      accentTone: item.division === 'women' ? 'crimson' : item.urgency === 'imminent' ? 'gold' : 'emerald',
      progressPct: item.progressPct,
      progressLabelEn: `${item.progressPct}% towards ${item.target.toLocaleString()} ${metricEn}`,
      progressLabelBn: `${formatNumber(item.target, 'bn')} ${metricBn}-এর পথে ${formatNumber(item.progressPct, 'bn')}% সম্পন্ন`,
    });
  };

  const shareOvertakeCard = (item: RecordOvertakeItem) => {
    const chaserEn = getLocalizedPlayerName(item.chaser, 'en');
    const chaserBn = getLocalizedPlayerName(item.chaser, 'bn');
    const targetEn = getLocalizedPlayerName(item.targetPlayer, 'en');
    const targetBn = getLocalizedPlayerName(item.targetPlayer, 'bn');
    const metricEn = getChaseMetricLabel(item.metric, 'en');
    const metricBn = getChaseMetricLabel(item.metric, 'bn');
    const fmtEn = getChaseFormatLabel(item.format, 'en');
    const fmtBn = getChaseFormatLabel(item.format, 'bn');
    const paceEn = formatEstimatedPaceLine(item.metric, item.format, item.ratePerMatch, item.estMatches, 'en');
    const paceBn = formatEstimatedPaceLine(item.metric, item.format, item.ratePerMatch, item.estMatches, 'bn');

    onShareCard({
      id: item.id,
      categoryLabelEn: item.isChasingCrown ? 'All-Time #1 Chase' : 'National Ladder Climb',
      categoryLabelBn: item.isChasingCrown ? 'সর্বকালের #১ তাড়া' : 'জাতীয় র‍্যাংকিং উত্থান',
      formatLabelEn: fmtEn,
      formatLabelBn: fmtBn,
      figure: `${item.gapToOvertake}`,
      figureLabelEn: `${metricEn} To Pass #${item.targetRank}`,
      figureLabelBn: `#${formatNumber(item.targetRank, 'bn')} টপকাতে ${metricBn} বাকি`,
      titleEn: `${chaserEn} Chasing ${targetEn} for #${item.targetRank}`,
      titleBn: `#${formatNumber(item.targetRank, 'bn')} স্থানে উঠতে ${targetBn}-কে তাড়া করছেন ${chaserBn}`,
      holderEn: `${item.current.toLocaleString()} vs ${item.targetStat.toLocaleString()} ${metricEn}`,
      holderBn: `${formatNumber(item.current, 'bn')} বনাম ${formatNumber(item.targetStat, 'bn')} ${metricBn}`,
      metaLineEn: paceEn || `Currently #${item.currentRank} · ${item.progressPct}% of target`,
      metaLineBn: paceBn || `বর্তমান অবস্থান #${formatNumber(item.currentRank, 'bn')} · ${formatNumber(item.progressPct, 'bn')}%`,
      contextEn: `${chaserEn} needs ${item.gapToTie.toLocaleString()} to tie and ${item.gapToOvertake.toLocaleString()} to surpass ${targetEn} in ${fmtEn} ${metricEn.toLowerCase()}.`,
      contextBn: `${fmtBn} ${metricBn}-এ ${targetBn}-কে স্পর্শ করতে ${formatNumber(item.gapToTie, 'bn')} ও টপকে যেতে ${formatNumber(item.gapToOvertake, 'bn')} প্রয়োজন।`,
      accentTone: item.isChasingCrown ? 'gold' : item.division === 'women' ? 'crimson' : 'emerald',
      progressPct: item.progressPct,
      progressLabelEn: `${item.progressPct}% of ${targetEn}'s ${item.targetStat.toLocaleString()}`,
      progressLabelBn: `${targetBn}-এর ${formatNumber(item.targetStat, 'bn')}-এর ${formatNumber(item.progressPct, 'bn')}%`,
    });
  };

  return (
    <section aria-labelledby="section-record-chase" className="space-y-6">
      {/* Header + Dual Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-5 border-b border-gray-200 dark:border-slate-800">
        <div className="max-w-2xl">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-flag-600 dark:text-emerald-400 flex items-center gap-1.5 mb-1.5">
            <Radar className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {lang === 'bn'
                ? 'লাইভ রোস্টার থেকে স্বয়ংক্রিয় গণনা · ০ ফায়ারস্টোর লোড'
                : 'LIVE ROSTER COMPUTATION · ZERO WAIT'}
            </span>
          </p>
          <h2
            id="section-record-chase"
            className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white"
          >
            {lang === 'bn' ? 'রেকর্ড চেজ ও মাইলফলক ট্র্যাকার' : 'Record Chase & Milestone Tracker'}
          </h2>
          <p className="text-sm text-gray-600 dark:text-slate-400 mt-1">
            {lang === 'bn'
              ? 'কোন বর্তমান টাইগার ও টাইগ্রেস ক্যারিয়ার মাইলফলক বা সর্বকালের #১ রেকর্ড ভাঙার সবচেয়ে কাছাকাছি—বর্তমান গড় অনুযায়ী আনুমানিক ম্যাচসহ দেখুন।'
              : 'Track every active Tiger and Tigress nearing major career landmarks or overtaking Bangladesh legends on the all-time ladder, with career-pace match projections.'}
          </p>
        </div>

        {/* Mode Switcher */}
        <div
          className="inline-flex items-center p-1 rounded-xl bg-gray-100 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shrink-0 self-start lg:self-auto"
          role="tablist"
          aria-label={lang === 'bn' ? 'রেকর্ড চেজ মোড' : 'Record chase mode'}
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'milestones'}
            onClick={() => handleModeChange('milestones')}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'milestones'
                ? 'bg-flag-500 text-white shadow-xs'
                : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Radar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{lang === 'bn' ? 'মাইলফলক রাডার' : 'Milestones'}</span>
            <span className="tabular-nums opacity-80">
              ({formatNumber(summary.totalMilestones, lang)})
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'overtakes'}
            onClick={() => handleModeChange('overtakes')}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'overtakes'
                ? 'bg-flag-500 text-white shadow-xs'
                : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Crown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{lang === 'bn' ? 'র‍্যাংকিং ও #১ তাড়া' : 'Rank Overtakes'}</span>
            <span className="tabular-nums opacity-80">
              ({formatNumber(summary.totalOvertakes, lang)})
            </span>
          </button>
        </div>
      </div>

      {/* Compact Unboxed Hairline Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pb-5 border-b border-gray-200/80 dark:border-slate-800/80">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
            {lang === 'bn' ? 'খুবই কাছাকাছি (≥৯২%)' : 'Imminent (≥92%)'}
          </p>
          <p className="text-2xl font-black text-amber-600 dark:text-amber-400 tabular-nums mt-0.5">
            {formatNumber(summary.imminentMilestones, lang)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
            {lang === 'bn' ? '#১ রেকর্ডের লড়াই' : '#1 Crown Chases'}
          </p>
          <p className="text-2xl font-black text-flag-600 dark:text-emerald-400 tabular-nums mt-0.5">
            {formatNumber(summary.crownChases, lang)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
            {lang === 'bn' ? 'মোট সক্রিয় চেজ' : 'Tracked Chases'}
          </p>
          <p className="text-2xl font-black text-gray-900 dark:text-white tabular-nums mt-0.5">
            {formatNumber(summary.totalMilestones + summary.totalOvertakes, lang)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
            {lang === 'bn' ? 'সক্রিয় তারকা' : 'Active Stars'}
          </p>
          <p className="text-2xl font-black text-gray-900 dark:text-white tabular-nums mt-0.5">
            {formatNumber(summary.uniqueStars, lang)}
          </p>
        </div>
      </div>

      {/* Interactive Filter Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 text-gray-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(INITIAL_VISIBLE);
              }}
              placeholder={
                lang === 'bn'
                  ? 'খেলোয়াড়ের নাম খুঁজুন (বাংলা বা ইংরেজি)...'
                  : 'Search player name (English or Bengali)...'
              }
              aria-label={lang === 'bn' ? 'খেলোয়াড় খুঁজুন' : 'Search players'}
              className="w-full min-h-[42px] pl-9 pr-3 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-sm text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-flag-500/30 focus:border-flag-500"
            />
          </div>

          {/* Dropdown Filters Row */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            <select
              value={metric}
              onChange={(e) => {
                setMetric(e.target.value as MetricFilter);
                setVisibleCount(INITIAL_VISIBLE);
              }}
              aria-label={lang === 'bn' ? 'পরিসংখ্যান বাছাই করুন' : 'Filter by metric'}
              className="flex-1 sm:flex-none min-h-[42px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-xs sm:text-sm font-bold text-gray-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-flag-500/30 cursor-pointer"
            >
              <option value="all">{lang === 'bn' ? 'সব পরিসংখ্যান' : 'All Metrics'}</option>
              {METRIC_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {getChaseMetricLabel(m, lang)}
                </option>
              ))}
            </select>

            <select
              value={urgency}
              onChange={(e) => {
                setUrgency(e.target.value as UrgencyFilter);
                setVisibleCount(INITIAL_VISIBLE);
              }}
              aria-label={lang === 'bn' ? 'দূরত্ব অনুযায়ী বাছাই' : 'Filter by proximity'}
              className="flex-1 sm:flex-none min-h-[42px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-xs sm:text-sm font-bold text-gray-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-flag-500/30 cursor-pointer"
            >
              <option value="all">{lang === 'bn' ? 'সব দূরত্ব' : 'Any Distance'}</option>
              <option value="imminent">{lang === 'bn' ? 'খুবই কাছে (≥৯২%)' : 'Imminent (≥92%)'}</option>
              <option value="closing">{lang === 'bn' ? 'কাছাকাছি (≥৮২%)' : 'Closing In (≥82%)'}</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label={lang === 'bn' ? 'সাজানোর ক্রম' : 'Sort chases'}
              className="flex-1 sm:flex-none min-h-[42px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-xs sm:text-sm font-bold text-gray-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-flag-500/30 cursor-pointer"
            >
              <option value="closest">{lang === 'bn' ? 'সর্বোচ্চ অগ্রগতি' : 'Closest %'}</option>
              <option value="fastest">{lang === 'bn' ? 'কম ম্যাচ বাকি' : 'Fewest Matches'}</option>
              <option value="smallestGap">{lang === 'bn' ? 'ন্যূনতম ব্যবধান' : 'Smallest Gap'}</option>
            </select>
          </div>
        </div>

        {/* Division + Format Chips (Horizontal Scroll Safe on Mobile) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(
              [
                { id: 'all', en: 'All Squads', bn: 'সব দল' },
                { id: 'men', en: "Men's", bn: 'পুরুষ' },
                { id: 'women', en: "Women's", bn: 'নারী' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setDivision(opt.id);
                  setVisibleCount(INITIAL_VISIBLE);
                }}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${
                  division === opt.id
                    ? 'bg-gray-900 dark:bg-white text-white dark:text-slate-950 border-gray-900 dark:border-white'
                    : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-800 hover:border-gray-400'
                }`}
              >
                {lang === 'bn' ? opt.bn : opt.en}
              </button>
            ))}

            <span className="h-4 w-px bg-gray-200 dark:bg-slate-800 mx-1 shrink-0" aria-hidden="true" />

            {visibleFormats.map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => {
                  setFormat(fmt);
                  setVisibleCount(INITIAL_VISIBLE);
                }}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${
                  effectiveFormat === fmt
                    ? 'bg-flag-500 text-white border-flag-500'
                    : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-800 hover:border-flag-500/60'
                }`}
              >
                {fmt === 'all' ? (lang === 'bn' ? 'সব ধরন' : 'All') : getChaseFormatLabel(fmt, lang)}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-gray-500 dark:text-slate-400 shrink-0">
            <span className="tabular-nums font-semibold">
              {lang === 'bn'
                ? `${formatNumber(activeListLength, 'bn')}টি ফলাফল`
                : `${activeListLength} ${activeListLength === 1 ? 'result' : 'results'}`}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-bold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {activeListLength === 0 ? (
        <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-gray-700 dark:text-slate-200">
            {lang === 'bn'
              ? 'নির্বাচিত ফিল্টারে কোনো আসন্ন রেকর্ড বা মাইলফলক পাওয়া যায়নি।'
              : 'No active milestones or record chases match your selected filters.'}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'bn' ? 'সব ফিল্টার মুছুন' : 'Reset All Filters'}</span>
            </button>
          )}
        </div>
      ) : mode === 'milestones' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredMilestones.slice(0, visibleCount).map((item) => {
            const div = getPlayerDivision(item.player);
            const playerName = getLocalizedPlayerName(item.player, lang);
            const fmtLabel = getChaseFormatLabel(item.format, lang);
            const metricLabel = getChaseMetricLabel(item.metric, lang);
            const paceLine = formatEstimatedPaceLine(
              item.metric,
              item.format,
              item.ratePerMatch,
              item.estMatches,
              lang
            );
            const barColor =
              item.division === 'women'
                ? 'bg-flag-red-500'
                : item.urgency === 'imminent'
                  ? 'bg-amber-500'
                  : 'bg-flag-500 dark:bg-emerald-500';

            return (
              <article
                key={item.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4 hover:border-flag-500/60 dark:hover:border-emerald-500/60 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      to={`/players/${item.player.id}`}
                      className="flex items-center gap-3 min-w-0 group"
                    >
                      <PlayerAvatar
                        name={item.player.knownAs}
                        imageUrl={item.player.imageUrl}
                        size="md"
                        division={div}
                      />
                      <div className="min-w-0">
                        <h3 className="text-base font-extrabold text-gray-900 dark:text-white group-hover:text-flag-600 dark:group-hover:text-emerald-400 transition-colors truncate">
                          {playerName}
                        </h3>
                        <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 truncate">
                          {fmtLabel} · {metricLabel}
                          {item.division === 'women'
                            ? ` · ${lang === 'bn' ? 'নারী দল' : "Women's"}`
                            : ''}
                        </p>
                      </div>
                    </Link>

                    <div className="text-right shrink-0">
                      <div
                        className={`text-xl font-black tabular-nums leading-none ${
                          item.urgency === 'imminent'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-flag-600 dark:text-emerald-400'
                        }`}
                      >
                        {formatNumber(item.remaining, lang)}
                      </div>
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400 mt-1">
                        {lang === 'bn' ? 'বাকি' : 'TO GO'}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-baseline justify-between text-xs gap-2">
                      <span className="font-bold text-gray-800 dark:text-slate-100 tabular-nums">
                        {formatNumber(item.current, lang)} / {formatNumber(item.target, lang)}{' '}
                        {metricLabel}
                      </span>
                      <span className="font-extrabold text-gray-500 dark:text-slate-400 tabular-nums shrink-0">
                        {formatNumber(item.progressPct, lang)}% · {getUrgencyLabel(item.urgency, lang)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${Math.max(8, Math.min(100, item.progressPct))}%` }}
                      />
                    </div>
                    {paceLine && (
                      <p className="text-[11px] font-medium text-gray-500 dark:text-slate-400 tabular-nums">
                        {paceLine}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <Link
                    to={`/players/${item.player.id}`}
                    className="text-xs font-bold text-gray-600 dark:text-slate-300 hover:text-flag-600 dark:hover:text-emerald-400 inline-flex items-center gap-1 min-h-[36px]"
                  >
                    <span>{lang === 'bn' ? 'প্রোফাইল দেখুন' : 'View Profile'}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => shareMilestoneCard(item)}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-lg text-xs font-bold text-flag-600 dark:text-emerald-400 hover:bg-flag-50 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ImageDown className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'কার্ড শেয়ার' : 'Share Card'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredOvertakes.slice(0, visibleCount).map((item) => {
            const chaserName = getLocalizedPlayerName(item.chaser, lang);
            const targetName = getLocalizedPlayerName(item.targetPlayer, lang, 'short');
            const fmtLabel = getChaseFormatLabel(item.format, lang);
            const metricLabel = getChaseMetricLabel(item.metric, lang);
            const compareFormat = item.format === 'International' ? 'ODI' : item.format;
            const paceLine = formatEstimatedPaceLine(
              item.metric,
              item.format,
              item.ratePerMatch,
              item.estMatches,
              lang
            );
            const barColor = item.isChasingCrown
              ? 'bg-amber-500'
              : item.division === 'women'
                ? 'bg-flag-red-500'
                : 'bg-flag-500 dark:bg-emerald-500';

            return (
              <article
                key={item.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4 hover:border-flag-500/60 dark:hover:border-emerald-500/60 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      to={`/players/${item.chaser.id}`}
                      className="flex items-center gap-3 min-w-0 group"
                    >
                      <PlayerAvatar
                        name={item.chaser.knownAs}
                        imageUrl={item.chaser.imageUrl}
                        size="md"
                        division={item.division}
                      />
                      <div className="min-w-0">
                        <h3 className="text-base font-extrabold text-gray-900 dark:text-white group-hover:text-flag-600 dark:group-hover:text-emerald-400 transition-colors truncate">
                          {chaserName}
                        </h3>
                        <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 truncate">
                          #{formatNumber(item.currentRank, lang)} → #{formatNumber(item.targetRank, lang)} ·{' '}
                          {fmtLabel} · {metricLabel}
                        </p>
                      </div>
                    </Link>

                    <div className="text-right shrink-0">
                      <div
                        className={`text-xl font-black tabular-nums leading-none ${
                          item.isChasingCrown
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-flag-600 dark:text-emerald-400'
                        }`}
                      >
                        {formatNumber(item.gapToOvertake, lang)}
                      </div>
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400 mt-1">
                        {lang === 'bn' ? 'টপকাতে' : 'TO PASS'}
                      </div>
                    </div>
                  </div>

                  {/* Chasing Target Row */}
                  <div className="mt-3.5 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0 text-gray-600 dark:text-slate-300">
                      {item.isChasingCrown ? (
                        <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
                      ) : (
                        <ArrowRight className="w-3.5 h-3.5 text-gray-400 shrink-0" aria-hidden="true" />
                      )}
                      <span className="truncate">
                        {lang === 'bn' ? 'লক্ষ্য:' : 'Chasing'}{' '}
                        <Link
                          to={`/players/${item.targetPlayer.id}`}
                          className="font-bold text-gray-900 dark:text-white hover:text-flag-600 dark:hover:text-emerald-400 underline decoration-gray-300 dark:decoration-slate-700 underline-offset-2"
                        >
                          {targetName}
                        </Link>
                      </span>
                    </div>
                    <span className="font-bold text-gray-700 dark:text-slate-200 tabular-nums shrink-0">
                      {formatNumber(item.targetStat, lang)}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2">
                    <div className="flex items-baseline justify-between text-xs gap-2">
                      <span className="font-bold text-gray-800 dark:text-slate-100 tabular-nums">
                        {formatNumber(item.current, lang)} / {formatNumber(item.targetStat, lang)}{' '}
                        {metricLabel}
                      </span>
                      <span className="font-extrabold text-gray-500 dark:text-slate-400 tabular-nums shrink-0">
                        {formatNumber(item.progressPct, lang)}%
                        {item.isChasingCrown
                          ? ` · ${lang === 'bn' ? '#১ লড়াই' : '#1 Record'}`
                          : ''}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${Math.max(8, Math.min(100, item.progressPct))}%` }}
                      />
                    </div>
                    {paceLine && (
                      <p className="text-[11px] font-medium text-gray-500 dark:text-slate-400 tabular-nums">
                        {paceLine}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <Link
                    to={`/compare?a=${item.chaser.id}&b=${item.targetPlayer.id}&f=${compareFormat}`}
                    className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-bold text-gray-600 dark:text-slate-300 hover:text-flag-600 dark:hover:text-emerald-400 whitespace-nowrap"
                  >
                    <GitCompareArrows className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'তুলনা করুন' : 'Compare'}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => shareOvertakeCard(item)}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-lg text-xs font-bold text-flag-600 dark:text-emerald-400 hover:bg-flag-50 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ImageDown className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'কার্ড শেয়ার' : 'Share Card'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Load More / Collapse */}
      {activeListLength > INITIAL_VISIBLE && (
        <div className="flex items-center justify-center pt-2">
          {visibleCount < activeListLength ? (
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + PAGE_STEP)}
              className="inline-flex items-center gap-2 min-h-[42px] px-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 hover:border-flag-500/60 dark:hover:border-emerald-500/60 text-xs sm:text-sm font-bold text-gray-800 dark:text-slate-100 transition-colors cursor-pointer"
            >
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
              <span>
                {lang === 'bn'
                  ? `আরও দেখুন (${formatNumber(activeListLength - visibleCount, 'bn')} বাকি)`
                  : `Show More (${activeListLength - visibleCount} remaining)`}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setVisibleCount(INITIAL_VISIBLE)}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl text-xs font-bold text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              {lang === 'bn' ? 'সংক্ষিপ্ত করুন' : 'Show Fewer'}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
