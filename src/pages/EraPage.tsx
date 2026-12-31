import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { ArrowLeft, Users, Trophy, Star, History, ChevronDown, ChevronUp, Search, X, Calendar } from 'lucide-react';
import { motion } from 'motion/react';
import { getPlayersByEra, getEraStats, resolveEraTagSlug, resolveEraTagRoute } from '../services/players';
import { normalizeBnDigits } from '../services/recordsBookmarks';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  getLocalizedEra,
  getLocalizedMilestone,
  getLocalizedPlayerName,
  translateFormat,
  translateRole,
} from '../i18n/translations';
import PlayerCard from '../components/PlayerCard';
import SEOHead from '../components/SEOHead';
import EraStory from '../components/EraStory';
import { Player } from '../types/player';

type DivisionFilter = 'all' | 'men' | 'women';
type EraFormatFilter = 'all' | 'test' | 'odi' | 't20i';
type RoleFilter = 'all' | 'batter' | 'bowler' | 'allrounder' | 'keeper';
type EraSortMode = 'default' | 'runs' | 'wickets' | 'matches' | 'name';

function formatStat(p: Player, fmt: EraFormatFilter, key: 'runs' | 'wickets' | 'matches'): number {
  if (fmt === 'all') {
    return (
      (p.statsSummary?.test?.[key] || 0) +
      (p.statsSummary?.odi?.[key] || 0) +
      (p.statsSummary?.t20i?.[key] || 0)
    );
  }
  return p.statsSummary?.[fmt]?.[key] || 0;
}

function parseMilestoneSortKey(dateStr?: string): number {
  if (!dateStr) return 0;
  const parsed = Date.parse(dateStr);
  if (!Number.isNaN(parsed)) return parsed;
  const yearMatch = normalizeBnDigits(dateStr).match(/\d{4}/);
  return yearMatch ? Date.UTC(Number(yearMatch[0]), 0, 1) : 0;
}

function extractMilestoneYear(dateStr?: string): string {
  if (!dateStr) return '';
  const m = normalizeBnDigits(dateStr).match(/\d{4}/);
  return m ? m[0] : '';
}

function matchesRoleFilter(role: string, filter: RoleFilter): boolean {
  if (filter === 'all') return true;
  const r = role.toLowerCase();
  if (filter === 'keeper') return r.includes('wicket') || r.includes('keeper');
  if (filter === 'allrounder') return r.includes('all-round') || r.includes('allround');
  if (filter === 'bowler') return r.includes('bowler') && !r.includes('all-round');
  if (filter === 'batter') return (r.includes('bat') || r.includes('opener')) && !r.includes('all-round');
  return true;
}

export default function EraPage() {
  const { eraSlug } = useParams();
  const { eras: erasData, milestones, players: allPlayers, catalogVersion } = useData();
  const { lang, t } = useLanguage();
  
  const eraInfo = useMemo(
    () => erasData.find((e) => e.slug === eraSlug),
    [eraSlug, erasData]
  );

  const aliasRedirect = useMemo(() => {
    if (eraInfo || !eraSlug) return null;
    const decoded = decodeURIComponent(eraSlug);
    const canonicalSlug = resolveEraTagSlug(decoded, erasData);
    if (canonicalSlug && canonicalSlug !== eraSlug) {
      return `/era/${canonicalSlug}`;
    }
    const hasTagPlayers = allPlayers.some((p) =>
      p.eraTags.some((tag) => tag.trim().toLowerCase() === decoded.trim().toLowerCase())
    );
    if (hasTagPlayers) {
      return resolveEraTagRoute(decoded, erasData);
    }
    return null;
  }, [eraInfo, eraSlug, erasData, allPlayers]);

  const players = useMemo(() => 
    eraInfo ? getPlayersByEra(eraInfo.eraTags) : [],
    [eraInfo, catalogVersion]
  );

  const stats = useMemo(() => 
    eraInfo ? getEraStats(eraInfo.eraTags) : { mostMatches: 0, mostRuns: 0, mostWickets: 0 },
    [eraInfo, catalogVersion]
  );

  const [showAllPlayers, setShowAllPlayers] = useState(false);
  const [divisionFilter, setDivisionFilter] = useState<DivisionFilter>('all');
  const [formatFilter, setFormatFilter] = useState<EraFormatFilter>('all');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [sortMode, setSortMode] = useState<EraSortMode>('default');
  const [playerQuery, setPlayerQuery] = useState('');
  const [showMoreMilestones, setShowMoreMilestones] = useState(false);
  const [expandTimeline, setExpandTimeline] = useState(false);
  const [timelineOrder, setTimelineOrder] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    setShowAllPlayers(false);
    setDivisionFilter('all');
    setFormatFilter('all');
    setRoleFilter('all');
    setSortMode('default');
    setPlayerQuery('');
    setShowMoreMilestones(false);
    setExpandTimeline(false);
  }, [eraSlug]);

  const filteredPlayers = useMemo(() => {
    const q = normalizeBnDigits(playerQuery.trim()).toLowerCase();
    const list = players.filter((p) => {
      if (divisionFilter !== 'all' && (p.division || 'men') !== divisionFilter) return false;
      if (formatFilter !== 'all' && (p.statsSummary?.[formatFilter]?.matches || 0) <= 0) return false;
      if (!matchesRoleFilter(p.role, roleFilter)) return false;
      if (q) {
        const hay = normalizeBnDigits(
          `${p.fullName} ${p.knownAs} ${p.nameBn || ''} ${p.district || ''} ${p.role} ${(p.eraTags || []).join(' ')}`
        ).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (sortMode === 'runs') {
      return [...list].sort((a, b) => formatStat(b, formatFilter, 'runs') - formatStat(a, formatFilter, 'runs'));
    }
    if (sortMode === 'wickets') {
      return [...list].sort((a, b) => formatStat(b, formatFilter, 'wickets') - formatStat(a, formatFilter, 'wickets'));
    }
    if (sortMode === 'matches') {
      return [...list].sort((a, b) => formatStat(b, formatFilter, 'matches') - formatStat(a, formatFilter, 'matches'));
    }
    if (sortMode === 'name') {
      return [...list].sort((a, b) =>
        getLocalizedPlayerName(a, lang, 'short').localeCompare(getLocalizedPlayerName(b, lang, 'short'))
      );
    }
    return list;
  }, [players, divisionFilter, formatFilter, roleFilter, sortMode, playerQuery, lang]);

  const hasEraFilters =
    divisionFilter !== 'all' ||
    formatFilter !== 'all' ||
    roleFilter !== 'all' ||
    sortMode !== 'default' ||
    playerQuery.trim() !== '';

  const resetEraFilters = () => {
    setDivisionFilter('all');
    setFormatFilter('all');
    setRoleFilter('all');
    setSortMode('default');
    setPlayerQuery('');
  };

  const INITIAL_PLAYER_COUNT = 8;
  const displayedPlayers =
    showAllPlayers || hasEraFilters
      ? filteredPlayers
      : filteredPlayers.slice(0, INITIAL_PLAYER_COUNT);

  const eraColor = eraInfo?.slug === 'pioneers' 
    ? 'from-flag-red-600 via-flag-red-500 to-flag-red-500/80'
    : eraInfo?.slug === 'golden-era'
    ? 'from-amber-600 via-amber-500 to-amber-500/80'
    : 'from-flag-600 via-flag-500 to-flag-500/80';

  const eraBg = eraInfo?.slug === 'pioneers'
    ? 'bg-flag-red-500'
    : eraInfo?.slug === 'golden-era'
    ? 'bg-amber-500'
    : 'bg-flag-500';

  const eraMilestones = useMemo(
    () => milestones.filter((m) => m.era === eraInfo?.slug),
    [milestones, eraInfo]
  );

  const sortedEraMilestones = useMemo(() => {
    const list = [...eraMilestones];
    list.sort((a, b) => {
      const diff = parseMilestoneSortKey(a.date) - parseMilestoneSortKey(b.date);
      return timelineOrder === 'asc' ? diff : -diff;
    });
    return list;
  }, [eraMilestones, timelineOrder]);

  const highlightLegend = useMemo(
    () => allPlayers.find((p) => p.id === eraInfo?.highlightPlayer),
    [allPlayers, eraInfo]
  );

  const highlightMilestone = eraMilestones[0];

  if (!eraInfo) {
    if (aliasRedirect) {
      return <Navigate to={aliasRedirect} replace />;
    }
    return <Navigate to="/404" replace />;
  }

  const localizedEra = getLocalizedEra(eraInfo, lang);
  const localizedHighlightMilestone = highlightMilestone
    ? getLocalizedMilestone(highlightMilestone, lang)
    : null;
  const separator = lang === 'bn' ? '।' : '. ';

  return (
    <div className="bg-gray-50 dark:bg-slate-950 min-h-screen pb-20">
      <SEOHead 
        title={`${localizedEra.title} | ${t.eraPage.seoTitleSuffix}`} 
        description={localizedEra.story.slice(0, 155)}
      />

      {/* Hero Section */}
      <div className={`${eraBg} py-14 md:py-20 relative overflow-hidden`}>
        <div className={`absolute inset-0 bg-gradient-to-br ${eraColor} dark:opacity-80`} />
        <div className="absolute -right-16 -top-16 w-96 h-96 rounded-full bg-white/5" />
        <div className="absolute -left-8 -bottom-8 w-64 h-64 rounded-full bg-white/5" />
        
        <div className="max-w-7xl mx-auto px-4 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div>
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="inline-flex items-center gap-2 bg-white/15 border border-white/20 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white/90 mb-4"
              >
                <History className="w-3.5 h-3.5" />
                {localizedEra.decade}
              </motion.div>
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-4xl md:text-6xl font-extrabold text-white mb-4 tracking-tight uppercase leading-tight"
              >
                {localizedEra.title}
              </motion.h1>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="flex items-center gap-3"
              >
                <span className="bg-white/20 text-white text-xs font-bold px-3.5 py-1 rounded-full uppercase tracking-wider tabular-nums">
                  {formatNumber(players.length, lang)} {t.eraPage.legendsBadge}
                </span>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="flex items-center gap-6 sm:gap-8 bg-white/10 border border-white/20 backdrop-blur-sm p-5 sm:p-6 rounded-2xl"
            >
              <div className="text-center">
                <p className="text-2xl font-extrabold text-white tabular-nums">{formatNumber(stats.mostRuns, lang)}</p>
                <p className="text-[11px] font-bold text-white/75 uppercase tracking-wider mt-0.5">{t.eraPage.mostRuns}</p>
              </div>
              <div className="w-px h-8 bg-white/20" />
              <div className="text-center">
                <p className="text-2xl font-extrabold text-white tabular-nums">{formatNumber(stats.mostWickets, lang)}</p>
                <p className="text-[11px] font-bold text-white/75 uppercase tracking-wider mt-0.5">{t.eraPage.mostWickets}</p>
              </div>
              <div className="w-px h-8 bg-white/20" />
              <div className="text-center">
                <p className="text-2xl font-extrabold text-white tabular-nums">{formatNumber(stats.mostMatches, lang)}</p>
                <p className="text-[11px] font-bold text-white/75 uppercase tracking-wider mt-0.5">{t.eraPage.mostMatches}</p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Quick Era Switcher Strip */}
      <div className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-2 overflow-x-auto">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 whitespace-nowrap shrink-0 mr-1">
            {lang === 'bn' ? 'যুগসমূহ:' : 'Eras:'}
          </span>
          {erasData.map((e) => {
            const loc = getLocalizedEra(e, lang);
            const active = e.slug === eraInfo.slug;
            return (
              <Link
                key={e.slug}
                to={`/era/${e.slug}`}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-flag-600 dark:bg-emerald-600 text-white shadow-sm'
                    : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                }`}
              >
                {loc.title} · {loc.decade}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-10 md:py-12 relative z-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Main Content - Story */}
          <div className="lg:col-span-8 space-y-10">
            <EraStory story={localizedEra.story} title={localizedEra.title} />
            
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center space-x-3.5">
                  <div className={`w-11 h-11 ${eraBg} rounded-xl flex items-center justify-center shrink-0`}>
                    <Users className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight">
                      {t.eraPage.eraPrefix} <span className="text-flag-500 dark:text-emerald-400">{t.eraPage.legendsHighlight}</span>
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-slate-400 font-bold uppercase tracking-wider tabular-nums">
                      {formatNumber(filteredPlayers.length, lang)} / {formatNumber(players.length, lang)} {t.eraPage.playersFromDecade} {localizedEra.decade}
                    </p>
                  </div>
                </div>
              </div>

              {/* Interactive Era Legends Filter & Sort Toolbar */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                    <input
                      type="text"
                      value={playerQuery}
                      onChange={(e) => setPlayerQuery(e.target.value)}
                      placeholder={lang === 'bn' ? 'নাম, জেলা বা ভূমিকা লিখুন...' : 'Search name, district, or role...'}
                      className="w-full pl-9 pr-8 py-2 text-sm bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-slate-100 placeholder-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500 dark:focus:ring-emerald-400"
                    />
                    {playerQuery && (
                      <button
                        type="button"
                        onClick={() => setPlayerQuery('')}
                        aria-label={lang === 'bn' ? 'সার্চ মুছুন' : 'Clear search'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="inline-flex items-center p-1 bg-gray-100 dark:bg-slate-800 rounded-lg shrink-0">
                    {(
                      [
                        { id: 'all', en: 'All', bn: 'সবাই' },
                        { id: 'men', en: 'Men', bn: 'পুরুষ' },
                        { id: 'women', en: 'Women', bn: 'নারী' },
                      ] as const
                    ).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        aria-pressed={divisionFilter === d.id}
                        onClick={() => setDivisionFilter(d.id)}
                        className={`px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                          divisionFilter === d.id
                            ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-white shadow-sm'
                            : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                        }`}
                      >
                        {lang === 'bn' ? d.bn : d.en}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: lang === 'bn' ? 'সব ফরম্যাট' : 'All Formats' },
                        { id: 'test', label: translateFormat('Test', lang) },
                        { id: 'odi', label: translateFormat('ODI', lang) },
                        { id: 't20i', label: translateFormat('T20I', lang) },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        aria-pressed={formatFilter === f.id}
                        onClick={() => setFormatFilter(f.id)}
                        className={`px-2.5 py-1.5 min-h-[32px] rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                          formatFilter === f.id
                            ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900'
                            : 'bg-gray-100 dark:bg-slate-800/80 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', en: 'All Roles', bn: 'সব ভূমিকা' },
                        { id: 'batter', en: 'Batters', bn: 'ব্যাটার' },
                        { id: 'bowler', en: 'Bowlers', bn: 'বোলার' },
                        { id: 'allrounder', en: 'All-Rounders', bn: 'অলরাউন্ডার' },
                        { id: 'keeper', en: 'Keepers', bn: 'কিপার' },
                      ] as const
                    ).map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        aria-pressed={roleFilter === r.id}
                        onClick={() => setRoleFilter(r.id)}
                        className={`px-2.5 py-1.5 min-h-[32px] rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                          roleFilter === r.id
                            ? 'bg-flag-600 dark:bg-emerald-600 text-white'
                            : 'bg-gray-100 dark:bg-slate-800/80 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {lang === 'bn' ? r.bn : r.en}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label={lang === 'bn' ? 'সাজানোর ধরন' : 'Sort players'}
                      value={sortMode}
                      onChange={(e) => setSortMode(e.target.value as EraSortMode)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-flag-500"
                    >
                      <option value="default">{lang === 'bn' ? 'নির্বাচিত ক্রম' : 'Curated Order'}</option>
                      <option value="runs">{lang === 'bn' ? 'সর্বাধিক রান' : 'Most Runs'}</option>
                      <option value="wickets">{lang === 'bn' ? 'সর্বাধিক উইকেট' : 'Most Wickets'}</option>
                      <option value="matches">{lang === 'bn' ? 'সর্বাধিক ম্যাচ' : 'Most Matches'}</option>
                      <option value="name">{lang === 'bn' ? 'নাম (ক–হ / A–Z)' : 'Name (A–Z)'}</option>
                    </select>

                    {hasEraFilters && (
                      <button
                        type="button"
                        onClick={resetEraFilters}
                        className="text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
                      >
                        {lang === 'bn' ? 'রিসেট' : 'Reset'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {displayedPlayers.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-gray-300 dark:border-slate-700 p-10 text-center">
                  <p className="text-sm font-semibold text-gray-600 dark:text-slate-400">
                    {lang === 'bn'
                      ? 'এই ফিল্টারে কোনো ক্রিকেটার পাওয়া যায়নি।'
                      : 'No players from this era match your current filter.'}
                  </p>
                  <button
                    type="button"
                    onClick={resetEraFilters}
                    className="mt-3 text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    {lang === 'bn' ? 'সব ফিল্টার রিসেট করুন' : 'Reset all filters'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {displayedPlayers.map((player) => (
                    <PlayerCard key={player.id} player={player} />
                  ))}
                </div>
              )}

              {!hasEraFilters && filteredPlayers.length > INITIAL_PLAYER_COUNT && (
                <div className="text-center mt-6">
                  <button
                    onClick={() => setShowAllPlayers(!showAllPlayers)}
                    className="inline-flex items-center gap-2 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 px-8 py-3 rounded-full font-bold hover:border-flag-500 dark:hover:border-emerald-400 hover:text-flag-500 dark:hover:text-emerald-400 transition-all shadow-sm cursor-pointer"
                  >
                    {showAllPlayers ? (
                      <>{t.eraPage.showLess} <ChevronUp className="w-4 h-4" /></>
                    ) : (
                      <>{t.eraPage.showAllPrefix} {formatNumber(filteredPlayers.length, lang)} {t.eraPage.legendsHighlight} <ChevronDown className="w-4 h-4" /></>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Chronological Era Milestones Timeline */}
            {sortedEraMilestones.length > 0 && (
              <section
                aria-labelledby="era-timeline-heading"
                className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 sm:p-7 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 ${eraBg} rounded-xl flex items-center justify-center shrink-0`}>
                      <Calendar className="w-5 h-5 text-white" aria-hidden="true" />
                    </div>
                    <div>
                      <h2
                        id="era-timeline-heading"
                        className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-slate-100 tracking-tight"
                      >
                        {lang === 'bn' ? 'এই যুগের টাইমলাইন' : 'Era Milestones Timeline'}
                      </h2>
                      <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 tabular-nums">
                        {lang === 'bn'
                          ? `${formatNumber(sortedEraMilestones.length, lang)}টি ঐতিহাসিক ঘটনা`
                          : `${formatNumber(sortedEraMilestones.length, lang)} documented moments`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setTimelineOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
                      className="px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-bold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap transition-colors"
                    >
                      {timelineOrder === 'asc'
                        ? lang === 'bn'
                          ? 'পুরাতন → নতুন'
                          : 'Oldest → Newest'
                        : lang === 'bn'
                          ? 'নতুন → পুরাতন'
                          : 'Newest → Oldest'}
                    </button>
                  </div>
                </div>

                <div className="relative pl-6 sm:pl-8 space-y-5 before:content-[''] before:absolute before:left-[9px] sm:before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-200 dark:before:bg-slate-700">
                  {(expandTimeline ? sortedEraMilestones : sortedEraMilestones.slice(0, 6)).map((m) => {
                    const mLoc = getLocalizedMilestone(m, lang);
                    const yr = extractMilestoneYear(m.date);
                    return (
                      <div key={m.id} className="relative">
                        <span
                          className={`absolute -left-6 sm:-left-8 top-1.5 w-5 h-5 rounded-full ${eraBg} ring-4 ring-white dark:ring-slate-900 flex items-center justify-center`}
                          aria-hidden="true"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-white" />
                        </span>
                        <div className="rounded-xl border border-gray-100 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-800/40 p-4">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            {yr && (
                              <span className="text-[11px] font-black uppercase tracking-wider text-flag-600 dark:text-emerald-400 tabular-nums">
                                {lang === 'bn' ? formatNumber(Number(yr), lang) : yr}
                              </span>
                            )}
                            {m.date && (
                              <span className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 tabular-nums">
                                {m.date}
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm sm:text-base font-extrabold text-gray-900 dark:text-slate-100 leading-snug">
                            {mLoc.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300 mt-1 leading-relaxed">
                            {mLoc.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {sortedEraMilestones.length > 6 && (
                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => setExpandTimeline((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-700 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-400 cursor-pointer transition-colors"
                    >
                      {expandTimeline ? (
                        <>
                          {t.eraPage.showLess} <ChevronUp className="w-3.5 h-3.5" />
                        </>
                      ) : (
                        <>
                          {lang === 'bn'
                            ? `সব ${formatNumber(sortedEraMilestones.length, lang)}টি ঘটনা দেখুন`
                            : `Show all ${sortedEraMilestones.length} timeline events`}
                          <ChevronDown className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800">
              <h3 className="text-lg font-extrabold text-gray-900 dark:text-slate-100 mb-5 uppercase tracking-tight flex items-center">
                <Star className="w-5 h-5 mr-2.5 text-flag-gold-500" />
                {t.eraPage.eraHighlight}
              </h3>
              <div className="space-y-5">
                <p className="text-gray-600 dark:text-slate-300 font-medium text-sm leading-relaxed">
                  {localizedHighlightMilestone?.description ||
                    `${localizedEra.story.split(separator)[0]}${lang === 'bn' ? '।' : '.'}`}
                </p>

                {highlightLegend && (
                  <Link
                    to={`/players/${highlightLegend.id}`}
                    className="block p-4 bg-flag-50 dark:bg-emerald-950/60 rounded-xl border border-flag-100 dark:border-emerald-900/60 hover:border-flag-500 dark:hover:border-emerald-400 transition-colors"
                  >
                    <p className="text-[11px] font-bold text-flag-600 dark:text-emerald-400 uppercase tracking-wider mb-1">
                      {t.eraPage.spotlightTiger}
                    </p>
                    <p className="text-sm font-extrabold text-gray-900 dark:text-slate-100">
                      {getLocalizedPlayerName(highlightLegend, lang, 'full')}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-slate-400">{translateRole(highlightLegend.role, lang)}</p>
                  </Link>
                )}

                {localizedHighlightMilestone && (
                  <div className="p-5 bg-gray-50 dark:bg-slate-800/70 rounded-xl border border-gray-100 dark:border-slate-800 space-y-3">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider tabular-nums">
                      {t.eraPage.keyMilestone} • {formatNumber(eraMilestones.length, lang)} {t.eraPage.loggedSuffix}
                    </p>
                    {(showMoreMilestones ? eraMilestones.slice(0, 3) : eraMilestones.slice(0, 1)).map((m) => {
                      const mLoc = getLocalizedMilestone(m, lang);
                      return (
                        <div key={m.id} className="flex items-start space-x-3">
                          <div className="w-9 h-9 bg-white dark:bg-slate-900 rounded-xl shadow-sm flex items-center justify-center flex-shrink-0">
                            <Trophy className="w-4 h-4 text-flag-gold-500" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-gray-800 dark:text-slate-100 leading-snug">{mLoc.title}</p>
                            {m.date && (
                              <p className="text-[11px] text-gray-500 dark:text-slate-400 mt-0.5 tabular-nums">{m.date}</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <Link
                        to="/milestones"
                        className="text-xs font-bold text-flag-500 dark:text-emerald-400 hover:underline"
                      >
                        {t.eraPage.viewTimeline}
                      </Link>
                      {eraMilestones.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setShowMoreMilestones((prev) => !prev)}
                          className="text-[11px] font-bold text-gray-600 dark:text-slate-300 hover:text-flag-600 dark:hover:text-emerald-400 cursor-pointer"
                        >
                          {showMoreMilestones
                            ? lang === 'bn'
                              ? 'কম দেখান'
                              : 'Show less'
                            : lang === 'bn'
                              ? `+ আরও ${formatNumber(Math.min(2, eraMilestones.length - 1), lang)}টি দেখুন`
                              : `+ Show ${Math.min(2, eraMilestones.length - 1)} more`}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-flag-500 dark:bg-[#043628] p-6 sm:p-8 rounded-2xl text-white shadow-sm dark:border dark:border-emerald-900/50">
              <h3 className="text-lg font-extrabold mb-4 uppercase tracking-tight">{t.eraPage.exploreOtherEras}</h3>
              <div className="space-y-3">
                {erasData.filter(e => e.slug !== eraSlug).map(e => {
                  const otherLoc = getLocalizedEra(e, lang);
                  return (
                    <Link 
                      key={e.slug}
                      to={`/era/${e.slug}`}
                      className="flex items-center justify-between p-4 bg-white/10 rounded-xl border border-white/20 hover:bg-white/20 transition-all group"
                    >
                      <span className="font-bold uppercase tracking-wider text-xs">{otherLoc.title}</span>
                      <ArrowLeft className="w-4 h-4 transform rotate-180 group-hover:translate-x-1 transition-transform" />
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
