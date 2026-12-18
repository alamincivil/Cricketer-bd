import React, { useMemo, useState } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { ArrowLeft, Users, Trophy, Star, History, ChevronDown, ChevronUp } from 'lucide-react';
import { motion } from 'motion/react';
import { getPlayersByEra, getEraStats, resolveEraTagSlug, resolveEraTagRoute } from '../services/players';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  getLocalizedEra,
  getLocalizedMilestone,
  getLocalizedPlayerName,
  translateRole,
} from '../i18n/translations';
import PlayerCard from '../components/PlayerCard';
import SEOHead from '../components/SEOHead';
import EraStory from '../components/EraStory';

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
  const INITIAL_PLAYER_COUNT = 8;
  const displayedPlayers = showAllPlayers ? players : players.slice(0, INITIAL_PLAYER_COUNT);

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

      <div className="max-w-7xl mx-auto px-4 py-12 relative z-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Main Content - Story */}
          <div className="lg:col-span-8 space-y-10">
            <EraStory story={localizedEra.story} title={localizedEra.title} />
            
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3.5">
                  <div className={`w-11 h-11 ${eraBg} rounded-xl flex items-center justify-center shrink-0`}>
                    <Users className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight">
                      {t.eraPage.eraPrefix} <span className="text-flag-500 dark:text-emerald-400">{t.eraPage.legendsHighlight}</span>
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-slate-400 font-bold uppercase tracking-wider tabular-nums">
                      {formatNumber(players.length, lang)} {t.eraPage.playersFromDecade} {localizedEra.decade}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {displayedPlayers.map((player) => (
                  <PlayerCard key={player.id} player={player} />
                ))}
              </div>

              {players.length > INITIAL_PLAYER_COUNT && (
                <div className="text-center mt-6">
                  <button
                    onClick={() => setShowAllPlayers(!showAllPlayers)}
                    className="inline-flex items-center gap-2 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 px-8 py-3 rounded-full font-bold hover:border-flag-500 dark:hover:border-emerald-400 hover:text-flag-500 dark:hover:text-emerald-400 transition-all shadow-sm cursor-pointer"
                  >
                    {showAllPlayers ? (
                      <>{t.eraPage.showLess} <ChevronUp className="w-4 h-4" /></>
                    ) : (
                      <>{t.eraPage.showAllPrefix} {formatNumber(players.length, lang)} {t.eraPage.legendsHighlight} <ChevronDown className="w-4 h-4" /></>
                    )}
                  </button>
                </div>
              )}
            </div>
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
                  <div className="p-5 bg-gray-50 dark:bg-slate-800/70 rounded-xl border border-gray-100 dark:border-slate-800">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-3 tabular-nums">
                      {t.eraPage.keyMilestone} • {formatNumber(eraMilestones.length, lang)} {t.eraPage.loggedSuffix}
                    </p>
                    <div className="flex items-start space-x-3">
                      <div className="w-10 h-10 bg-white dark:bg-slate-900 rounded-xl shadow-sm flex items-center justify-center flex-shrink-0">
                        <Trophy className="w-5 h-5 text-flag-gold-500" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-800 dark:text-slate-100">{localizedHighlightMilestone.title}</p>
                        <Link
                          to="/milestones"
                          className="text-xs font-bold text-flag-500 dark:text-emerald-400 hover:underline mt-1 inline-block"
                        >
                          {t.eraPage.viewTimeline}
                        </Link>
                      </div>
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
