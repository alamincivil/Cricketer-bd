import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Trophy, History, Star, Award, TrendingUp, ArrowRight, Search, X, ArrowUpDown, Bookmark, Shuffle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber, getLocalizedMilestone } from '../i18n/translations';
import { getHistoryYearsSpan } from '../services/players';
import { normalizeBnDigits, useSavedMilestones } from '../services/recordsBookmarks';
import { TOURNAMENT_CAMPAIGNS } from '../data/tournaments';
import MilestoneCard from '../components/MilestoneCard';
import TournamentsHub from '../components/TournamentsHub';
import SEOHead from '../components/SEOHead';

type MilestonesView = 'timeline' | 'tournaments';
type EraFilter = 'all' | 'pioneers' | 'golden-era' | 'modern-stars';
type DecadeFilter = 'all' | '1980s' | '1990s' | '2000s' | '2010s' | '2020s';
type TimelineOrder = 'chrono' | 'newest';

const DECADE_LABELS: Record<DecadeFilter, { en: string; bn: string }> = {
  all: { en: 'All Decades', bn: 'সব দশক' },
  '1980s': { en: '1980s', bn: '১৯৮০' },
  '1990s': { en: '1990s', bn: '১৯৯০' },
  '2000s': { en: '2000s', bn: '২০০০' },
  '2010s': { en: '2010s', bn: '২০১০' },
  '2020s': { en: '2020s', bn: '২০২০' },
};

function getMilestoneDecade(dateStr: string): Exclude<DecadeFilter, 'all'> | null {
  const match = dateStr.match(/^(\d{4})/);
  if (!match) return null;
  const year = Number(match[1]);
  if (year < 1990) return '1980s';
  if (year < 2000) return '1990s';
  if (year < 2010) return '2000s';
  if (year < 2020) return '2010s';
  return '2020s';
}

const VALID_ERAS: EraFilter[] = ['all', 'pioneers', 'golden-era', 'modern-stars'];

export default function MilestonesPage() {
  const { milestones: milestonesData, players } = useData();
  const { lang, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawView = searchParams.get('view');
  const rawEra = searchParams.get('era') as EraFilter | null;
  const rawOrder = searchParams.get('order');

  const [activeView, setActiveView] = useState<MilestonesView>(
    rawView === 'tournaments' ? 'tournaments' : 'timeline'
  );
  const [activeEra, setActiveEra] = useState<EraFilter>(
    rawEra && VALID_ERAS.includes(rawEra) ? rawEra : 'all'
  );
  const [sortOrder, setSortOrder] = useState<TimelineOrder>(
    rawOrder === 'newest' ? 'newest' : 'chrono'
  );
  const [activeDecade, setActiveDecade] = useState<DecadeFilter>('all');
  const [savedOnly, setSavedOnly] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const { count: savedCount, isSaved, toggle: toggleSaved } = useSavedMilestones();

  const updateParams = (updates: {
    view?: MilestonesView;
    era?: EraFilter;
    order?: TimelineOrder;
  }) => {
    const next = new URLSearchParams(searchParams);
    if (updates.view !== undefined) {
      if (updates.view === 'timeline') next.delete('view');
      else next.set('view', updates.view);
    }
    if (updates.era !== undefined) {
      if (updates.era === 'all') next.delete('era');
      else next.set('era', updates.era);
    }
    if (updates.order !== undefined) {
      if (updates.order === 'chrono') next.delete('order');
      else next.set('order', updates.order);
    }
    setSearchParams(next, { replace: true });
  };

  const sortedMilestones = useMemo(() => {
    const copy = [...milestonesData];
    copy.sort((a, b) =>
      sortOrder === 'newest'
        ? b.date.localeCompare(a.date)
        : a.date.localeCompare(b.date)
    );
    return copy;
  }, [milestonesData, sortOrder]);

  const availableDecades = useMemo(() => {
    const counts = new Map<Exclude<DecadeFilter, 'all'>, number>();
    milestonesData.forEach((m) => {
      const dec = getMilestoneDecade(m.date);
      if (dec) counts.set(dec, (counts.get(dec) ?? 0) + 1);
    });
    const order: Exclude<DecadeFilter, 'all'>[] = ['1980s', '1990s', '2000s', '2010s', '2020s'];
    return order
      .filter((dec) => (counts.get(dec) ?? 0) > 0)
      .map((dec) => ({ key: dec, count: counts.get(dec) ?? 0 }));
  }, [milestonesData]);

  const filteredMilestones = useMemo(() => {
    const q = normalizeBnDigits(searchQuery.trim()).toLowerCase();
    return sortedMilestones.filter((m) => {
      if (savedOnly && !isSaved(m.id)) return false;
      if (activeEra !== 'all' && m.era !== activeEra) return false;
      if (activeDecade !== 'all' && getMilestoneDecade(m.date) !== activeDecade) return false;
      if (q) {
        const loc = getLocalizedMilestone(m, lang);
        const hay = normalizeBnDigits(
          `${m.date} ${m.title} ${m.description} ${loc.title} ${loc.description}`
        ).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeEra, activeDecade, savedOnly, isSaved, sortedMilestones, searchQuery, lang]);

  const hasTimelineFilters =
    activeEra !== 'all' ||
    activeDecade !== 'all' ||
    savedOnly ||
    sortOrder !== 'chrono' ||
    searchQuery.trim() !== '';

  const resetTimelineFilters = () => {
    setActiveEra('all');
    setActiveDecade('all');
    setSavedOnly(false);
    setSortOrder('chrono');
    setSearchQuery('');
    const next = new URLSearchParams(searchParams);
    next.delete('era');
    next.delete('order');
    setSearchParams(next, { replace: true });
  };

  const handleJumpRandom = () => {
    const pool = filteredMilestones.length > 0 ? filteredMilestones : sortedMilestones;
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setHighlightedId(pick.id);
    window.setTimeout(() => {
      const el = document.getElementById(`milestone-card-${pick.id}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
    window.setTimeout(() => {
      setHighlightedId((curr) => (curr === pick.id ? null : curr));
    }, 3200);
  };

  const yearsSpan = useMemo(() => getHistoryYearsSpan(milestonesData), [milestonesData]);

  return (
    <div className="bg-gray-50 dark:bg-slate-950 min-h-screen pb-20">
      <SEOHead
        title={t.milestonesPage.seoTitle}
        description={t.milestonesPage.seoDesc}
      />

      {/* Hero Section */}
      <div className="bg-flag-500 dark:bg-[#043628] py-14 md:py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-flag-600 via-flag-500 to-flag-500/80 dark:from-[#03251B] dark:via-[#043628] dark:to-slate-950/90" />
        <div className="absolute -right-16 -top-16 w-96 h-96 rounded-full bg-white/5" />
        <div className="absolute -left-8 -bottom-8 w-64 h-64 rounded-full bg-white/5" />

        <div className="max-w-7xl mx-auto px-4 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white/90 mb-5"
          >
            <Trophy className="w-3.5 h-3.5 text-flag-gold-400" />
            {t.milestonesPage.badge}
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-extrabold uppercase tracking-tight text-white leading-tight mb-4"
          >
            {t.milestonesPage.titlePrefix}{' '}
            <span className="text-flag-gold-400">{t.milestonesPage.titleHighlight}</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-white/80 font-medium max-w-2xl mx-auto text-base md:text-lg"
          >
            {t.milestonesPage.subtitle}
          </motion.p>

          {/* Quick stats in hero */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex items-center justify-center gap-8 mt-8"
          >
            <div className="text-center">
              <p className="text-3xl font-extrabold text-white tabular-nums">
                {formatNumber(milestonesData.length, lang)}
              </p>
              <p className="text-[11px] font-bold text-white/75 uppercase tracking-wider mt-0.5">
                {t.milestonesPage.milestonesLabel}
              </p>
            </div>
            <div className="w-px h-8 bg-white/20" />
            <div className="text-center">
              <p className="text-3xl font-extrabold text-white tabular-nums">
                {formatNumber(yearsSpan, lang)}+
              </p>
              <p className="text-[11px] font-bold text-white/75 uppercase tracking-wider mt-0.5">
                {t.milestonesPage.yearsLabel}
              </p>
            </div>
            <div className="w-px h-8 bg-white/20" />
            <div className="text-center">
              <p className="text-3xl font-extrabold text-white tabular-nums">
                {formatNumber(TOURNAMENT_CAMPAIGNS.length, lang)}
              </p>
              <p className="text-[11px] font-bold text-white/75 uppercase tracking-wider mt-0.5">
                {t.tournamentsHub.campaignsLabel}
              </p>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Top View Switcher: Timeline vs ICC Tournaments & Series Hub */}
      <div className="max-w-7xl mx-auto px-4 pt-8">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <div
            className="inline-flex items-center p-1 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl shadow-sm"
            role="tablist"
            aria-label={t.milestonesPage.badge}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'timeline'}
              onClick={() => {
                setActiveView('timeline');
                updateParams({ view: 'timeline' });
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeView === 'timeline'
                  ? 'bg-flag-500 text-white'
                  : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <History className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.milestonesPage.timelineTab}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'tournaments'}
              onClick={() => {
                setActiveView('tournaments');
                updateParams({ view: 'tournaments' });
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeView === 'tournaments'
                  ? 'bg-flag-500 text-white'
                  : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {t.milestonesPage.tournamentsTab} ({formatNumber(TOURNAMENT_CAMPAIGNS.length, lang)})
              </span>
            </button>
          </div>
        </div>
      </div>

      {activeView === 'tournaments' ? (
        <div className="max-w-7xl mx-auto px-4 py-8">
          <TournamentsHub />
        </div>
      ) : (
        <>
          {/* Era Filter Tabs + Search & Sort Toolbar */}
          <div className="max-w-7xl mx-auto px-4 py-8 space-y-5">
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              {[
                { key: 'all', label: t.milestonesPage.allEras, count: milestonesData.length },
                {
                  key: 'pioneers',
                  label: t.milestonesPage.pioneersTab,
                  count: milestonesData.filter((m) => m.era === 'pioneers').length,
                },
                {
                  key: 'golden-era',
                  label: t.milestonesPage.goldenEraTab,
                  count: milestonesData.filter((m) => m.era === 'golden-era').length,
                },
                {
                  key: 'modern-stars',
                  label: t.milestonesPage.modernStarsTab,
                  count: milestonesData.filter((m) => m.era === 'modern-stars').length,
                },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    const nextEra = tab.key as EraFilter;
                    setActiveEra(nextEra);
                    updateParams({ era: nextEra });
                  }}
                  className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                    activeEra === tab.key
                      ? 'bg-flag-500 text-white shadow-lg shadow-flag-500/30'
                      : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border border-gray-100 dark:border-slate-800 shadow-sm hover:border-flag-200 dark:hover:border-emerald-700 hover:text-flag-500 dark:hover:text-emerald-400'
                  }`}
                >
                  {tab.label}
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded-md font-bold tabular-nums ${
                      activeEra === tab.key ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300'
                    }`}
                  >
                    {formatNumber(tab.count, lang)}
                  </span>
                </button>
              ))}
            </div>

            <div className="max-w-4xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-3.5 space-y-3 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      lang === 'bn'
                        ? 'সাল (যেমন ২০০০), ঘটনা বা শিরোনাম খুঁজুন...'
                        : 'Search year (e.g. 2000), event, or milestone...'
                    }
                    className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-slate-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-flag-500 min-h-[38px]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label={lang === 'bn' ? 'সার্চ মুছুন' : 'Clear search'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center flex-wrap sm:justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSavedOnly((v) => !v)}
                    aria-pressed={savedOnly}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-xl text-xs font-bold border whitespace-nowrap cursor-pointer transition-colors tabular-nums ${
                      savedOnly
                        ? 'bg-flag-gold-400 border-flag-gold-400 text-gray-950'
                        : 'bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-flag-gold-400'
                    }`}
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${savedOnly ? 'fill-current' : ''}`} aria-hidden="true" />
                    <span>
                      {lang === 'bn' ? 'সংরক্ষিত' : 'Saved'} ({formatNumber(savedCount, lang)})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleJumpRandom}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-xl text-xs font-bold bg-flag-50 dark:bg-emerald-950/60 text-flag-700 dark:text-emerald-300 border border-flag-200/80 dark:border-emerald-800 hover:bg-flag-100 dark:hover:bg-emerald-900/60 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <Shuffle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'যেকোনো মুহূর্ত' : 'Random Moment'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const nextOrder: TimelineOrder = sortOrder === 'chrono' ? 'newest' : 'chrono';
                      setSortOrder(nextOrder);
                      updateParams({ order: nextOrder });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-xl text-xs font-bold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {sortOrder === 'chrono'
                        ? lang === 'bn'
                          ? 'পুরাতন → নতুন'
                          : 'Oldest First'
                        : lang === 'bn'
                          ? 'নতুন → পুরাতন'
                          : 'Latest First'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Decade Quick-Jump Chips + Result Count */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-gray-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setActiveDecade('all')}
                    aria-pressed={activeDecade === 'all'}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[30px] ${
                      activeDecade === 'all'
                        ? 'bg-gray-900 dark:bg-white text-white dark:text-slate-950 border-gray-900 dark:border-white'
                        : 'bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700'
                    }`}
                  >
                    {lang === 'bn' ? DECADE_LABELS.all.bn : DECADE_LABELS.all.en}
                  </button>
                  {availableDecades.map((dec) => (
                    <button
                      key={dec.key}
                      type="button"
                      onClick={() => setActiveDecade(dec.key)}
                      aria-pressed={activeDecade === dec.key}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[30px] tabular-nums ${
                        activeDecade === dec.key
                          ? 'bg-gray-900 dark:bg-white text-white dark:text-slate-950 border-gray-900 dark:border-white'
                          : 'bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-400'
                      }`}
                    >
                      {lang === 'bn' ? DECADE_LABELS[dec.key].bn : DECADE_LABELS[dec.key].en} (
                      {formatNumber(dec.count, lang)})
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-xs font-bold text-gray-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                    {formatNumber(filteredMilestones.length, lang)}/{formatNumber(milestonesData.length, lang)}
                  </span>

                  {hasTimelineFilters && (
                    <button
                      type="button"
                      onClick={resetTimelineFilters}
                      className="text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
                    >
                      {lang === 'bn' ? 'রিসেট' : 'Reset'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Timeline Section */}
          <div className="max-w-7xl mx-auto px-4 py-8 md:py-14 relative">
            {filteredMilestones.length === 0 ? (
              <div className="max-w-xl mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-gray-300 dark:border-slate-700 p-10 text-center">
                <History className="w-8 h-8 text-gray-400 dark:text-slate-500 mx-auto mb-3" aria-hidden="true" />
                <p className="text-sm font-bold text-gray-700 dark:text-slate-200">
                  {lang === 'bn'
                    ? 'এই ফিল্টার বা সার্চে কোনো মাইলফলক পাওয়া যায়নি।'
                    : 'No milestones match your current filter or search.'}
                </p>
                <button
                  type="button"
                  onClick={resetTimelineFilters}
                  className="mt-4 px-4 py-2 rounded-xl bg-flag-500 text-white text-xs font-bold hover:bg-flag-600 transition-colors cursor-pointer"
                >
                  {lang === 'bn' ? 'সব মাইলফলক দেখুন' : 'Reset Filters'}
                </button>
              </div>
            ) : (
              <>
                <div className="hidden md:block absolute left-1/2 transform -translate-x-1/2 top-0 bottom-0 w-1 bg-gradient-to-b from-flag-500/20 via-flag-500/10 dark:from-emerald-400/30 dark:via-emerald-500/15 to-transparent" />
                <div className="md:hidden absolute left-6 transform -translate-x-1/2 top-0 bottom-0 w-1 bg-gradient-to-b from-flag-500/20 via-flag-500/10 dark:from-emerald-400/30 dark:via-emerald-500/15 to-transparent" />

                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${activeEra}-${activeDecade}-${savedOnly}-${sortOrder}-${searchQuery}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.25 }}
                    className="relative z-10"
                  >
                    {filteredMilestones.map((milestone, index) => (
                      <MilestoneCard
                        key={milestone.id}
                        milestone={milestone}
                        index={index}
                        isSaved={isSaved(milestone.id)}
                        onToggleSave={toggleSaved}
                        isHighlighted={highlightedId === milestone.id}
                      />
                    ))}
                  </motion.div>
                </AnimatePresence>
              </>
            )}

            {/* Final Indicator */}
            <div className="flex flex-col items-center mt-14 mb-8">
              <motion.div
                initial={{ opacity: 0, scale: 0.5 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                className="bg-flag-500 p-5 rounded-full border-4 border-white dark:border-slate-900 shadow-xl shadow-flag-500/25"
              >
                <TrendingUp className="w-7 h-7 text-white" />
              </motion.div>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight mt-5">
                {t.milestonesPage.journeyContinues}
              </h3>
              <p className="text-gray-500 dark:text-slate-400 font-bold uppercase tracking-wider text-xs mt-2">
                {t.milestonesPage.moreToCome}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
                <Link
                  to="/tournaments"
                  className="inline-flex items-center gap-2 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-slate-100 px-6 py-3 rounded-full font-bold hover:border-flag-500 dark:hover:border-emerald-400 hover:text-flag-500 dark:hover:text-emerald-400 transition-colors"
                >
                  <Trophy className="w-4 h-4" />
                  <span>{t.milestonesPage.tournamentsTab}</span>
                </Link>
                <Link
                  to="/players"
                  className="inline-flex items-center gap-2 bg-flag-500 text-white px-8 py-3 rounded-full font-bold hover:bg-flag-600 transition-colors"
                >
                  {t.home.meetPlayers} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div className="max-w-7xl mx-auto px-4 py-12">
            <div className="bg-flag-500 dark:bg-[#043628] rounded-3xl p-8 sm:p-10 relative overflow-hidden border border-transparent dark:border-emerald-800/60">
              <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/10" />
              <div className="absolute -left-8 -bottom-8 w-48 h-48 rounded-full bg-white/10" />
              <div className="relative z-10">
                <h3 className="text-2xl font-extrabold text-white uppercase tracking-tight text-center mb-8">
                  {t.milestonesPage.numbersTitlePrefix}{' '}
                  <span className="text-flag-gold-400">{t.milestonesPage.numbersTitleHighlight}</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white/10 border border-white/20 rounded-2xl p-6 text-center">
                    <Star className="w-7 h-7 text-flag-gold-400 mx-auto mb-3" />
                    <p className="text-4xl font-extrabold text-white tabular-nums">
                      {formatNumber(milestonesData.length, lang)}
                    </p>
                    <p className="text-xs font-bold text-white/80 uppercase tracking-wider mt-2">
                      {t.milestonesPage.keyMilestones}
                    </p>
                  </div>
                  <div className="bg-white/10 border border-white/20 rounded-2xl p-6 text-center">
                    <Award className="w-7 h-7 text-flag-gold-400 mx-auto mb-3" />
                    <p className="text-4xl font-extrabold text-white tabular-nums">
                      {formatNumber(players.length, lang)}
                    </p>
                    <p className="text-xs font-bold text-white/80 uppercase tracking-wider mt-2">
                      {t.milestonesPage.legendsFeatured}
                    </p>
                  </div>
                  <div className="bg-white/10 border border-white/20 rounded-2xl p-6 text-center">
                    <History className="w-7 h-7 text-flag-gold-400 mx-auto mb-3" />
                    <p className="text-4xl font-extrabold text-white tabular-nums">
                      {formatNumber(yearsSpan, lang)}+
                    </p>
                    <p className="text-xs font-bold text-white/80 uppercase tracking-wider mt-2">
                      {t.milestonesPage.yearsOfHistory}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
