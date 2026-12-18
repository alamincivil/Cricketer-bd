import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, History, Star, Award, TrendingUp, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import { getHistoryYearsSpan } from '../services/players';
import { TOURNAMENT_CAMPAIGNS } from '../data/tournaments';
import MilestoneCard from '../components/MilestoneCard';
import TournamentsHub from '../components/TournamentsHub';
import SEOHead from '../components/SEOHead';

type MilestonesView = 'timeline' | 'tournaments';

export default function MilestonesPage() {
  const { milestones: milestonesData, players } = useData();
  const { lang, t } = useLanguage();
  const [activeView, setActiveView] = useState<MilestonesView>('timeline');
  const [activeEra, setActiveEra] = useState<'all' | 'pioneers' | 'golden-era' | 'modern-stars'>('all');

  const sortedMilestones = useMemo(
    () => [...milestonesData].sort((a, b) => a.date.localeCompare(b.date)),
    [milestonesData]
  );

  const filteredMilestones = useMemo(() => {
    if (activeEra === 'all') return sortedMilestones;
    return sortedMilestones.filter((m) => m.era === activeEra);
  }, [activeEra, sortedMilestones]);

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
              onClick={() => setActiveView('timeline')}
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
              onClick={() => setActiveView('tournaments')}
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
          {/* Era Filter Tabs */}
          <div className="max-w-7xl mx-auto px-4 py-8">
            <div className="flex flex-wrap items-center justify-center gap-3">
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
                  onClick={() => setActiveEra(tab.key as typeof activeEra)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold transition-all cursor-pointer ${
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
          </div>

          {/* Timeline Section */}
          <div className="max-w-7xl mx-auto px-4 py-12 md:py-16 relative">
            <div className="hidden md:block absolute left-1/2 transform -translate-x-1/2 top-0 bottom-0 w-1 bg-gradient-to-b from-flag-500/20 via-flag-500/10 dark:from-emerald-400/30 dark:via-emerald-500/15 to-transparent" />
            <div className="md:hidden absolute left-6 transform -translate-x-1/2 top-0 bottom-0 w-1 bg-gradient-to-b from-flag-500/20 via-flag-500/10 dark:from-emerald-400/30 dark:via-emerald-500/15 to-transparent" />

            <AnimatePresence mode="wait">
              <motion.div
                key={activeEra}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="relative z-10"
              >
                {filteredMilestones.map((milestone, index) => (
                  <MilestoneCard key={milestone.id} milestone={milestone} index={index} />
                ))}
              </motion.div>
            </AnimatePresence>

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
