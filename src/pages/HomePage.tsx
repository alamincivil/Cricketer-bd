import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Trophy,
  ArrowRight,
  ScrollText,
  Medal,
  Building2,
  Gamepad2,
  BookMarked,
  Landmark,
  Award,
  Scale,
  BadgeCheck,
  Swords,
  Handshake,
  Sparkles,
  Crown,
  Zap,
  Shirt,
  Search,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';
import { getDistrictStats, getLeaders } from '../services/players';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import PlayerCard from '../components/PlayerCard';
import StatsHighlight from '../components/StatsHighlight';
import HomeFeatureSpotlight from '../components/HomeFeatureSpotlight';
import HomeLiveScoreTicker from '../components/HomeLiveScoreTicker';
import LiveScores from '../components/LiveScores';
import MatchdayQuickHub from '../components/MatchdayQuickHub';
import MatchdayRunRateTool from '../components/MatchdayRunRateTool';
import DailyChallengeBanner from '../components/DailyChallengeBanner';
import OnThisDaySection from '../components/OnThisDaySection';
import EraHighlight from '../components/EraHighlight';
import DistrictCard from '../components/DistrictCard';
import SEOHead from '../components/SEOHead';
import JerseySvg from '../components/JerseySvg';
import TrophySvg from '../components/TrophySvg';
import { JERSEY_BY_ID } from '../data/jerseys';
import { TROPHY_BY_ID } from '../data/trophyCabinet';
import heroStadiumWebp from '../assets/images/hero_stadium_1600.webp';
import heroStadiumMobileWebp from '../assets/images/hero_stadium_800.webp';

type HubFilterGroup = 'all' | 'heritage' | 'records' | 'play';

export default function HomePage() {
  const { players, captains, catalogVersion } = useData();
  const { lang, t } = useLanguage();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [hubTab, setHubTab] = useState<HubFilterGroup>('all');
  const [hubQuery, setHubQuery] = useState('');
  const [showAllHubsMobile, setShowAllHubsMobile] = useState(false);

  const jersey1999 = useMemo(() => JERSEY_BY_ID.get('1999-wc-northampton'), []);
  const jersey2019 = useMemo(() => JERSEY_BY_ID.get('2019-wc-england'), []);
  const jersey2018Women = useMemo(() => JERSEY_BY_ID.get('2018-tigresses-asia-cup'), []);
  const trophy1997 = useMemo(() => TROPHY_BY_ID.get('1997-icc-trophy'), []);
  const trophy2020 = useMemo(() => TROPHY_BY_ID.get('2020-u19-world-cup'), []);

  const featuredPlayers = useMemo(() => {
    const flagged = players.filter((p) => p.featured);
    if (flagged.length >= 6) return flagged.slice(0, 6);
    const flaggedIds = new Set(flagged.map((p) => p.id));
    const getCareerMatches = (p: (typeof players)[number]) =>
      Object.values(p.statsSummary).reduce((sum, s) => sum + (s?.matches || 0), 0);
    const hasPhoto = (p: (typeof players)[number]) =>
      typeof p.imageUrl === 'string' && p.imageUrl.trim().length > 0;
    const compareFiller = (a: (typeof players)[number], b: (typeof players)[number]) =>
      getCareerMatches(b) - getCareerMatches(a) || a.id.localeCompare(b.id);
    const remaining = players.filter((p) => !flaggedIds.has(p.id));
    const withPhoto = remaining.filter(hasPhoto).sort(compareFiller);
    const withoutPhoto = remaining.filter((p) => !hasPhoto(p)).sort(compareFiller);
    return [...flagged, ...withPhoto, ...withoutPhoto].slice(0, 6);
  }, [players]);
  const districtStats = useMemo(() => getDistrictStats().slice(0, 6), [catalogVersion, players]);

  const uniqueCaptainsCount = useMemo(
    () => new Set(captains.map((c) => c.id)).size,
    [captains]
  );

  const leaderHighlights = useMemo(() => {
    const topRuns = getLeaders('runs')[0]?.runs || 0;
    const topWickets = getLeaders('wickets')[0]?.wickets || 0;
    const topMatches = players.reduce((max, p) => {
      const m = Object.values(p.statsSummary).reduce((sum, s) => sum + (s?.matches || 0), 0);
      return Math.max(max, m);
    }, 0);
    return { topRuns, topWickets, topMatches };
  }, [players, catalogVersion]);

  return (
    <div className="pb-16">
      <SEOHead description={t.home.seoDesc} />
      {/* Real-Time Live Score Ticker Banner */}
      <HomeLiveScoreTicker />
      {/* Hero Section */}
      <section className="relative min-h-[520px] sm:min-h-[560px] lg:h-[600px] py-16 sm:py-20 flex items-center overflow-hidden bg-gradient-to-br from-flag-600 via-flag-500 to-gray-950">
        <div className="absolute inset-0 z-0">
          {!heroImgFailed && (
            <picture className="block w-full h-full">
              <source
                type="image/webp"
                srcSet={`${heroStadiumMobileWebp} 800w, ${heroStadiumWebp} 1376w`}
                sizes="100vw"
              />
              <img
                src={heroStadiumWebp}
                alt="Packed Bangladesh cricket stadium under floodlights at twilight"
                className="w-full h-full object-cover brightness-55"
                referrerPolicy="no-referrer"
                fetchPriority="high"
                decoding="async"
                onError={() => setHeroImgFailed(true)}
              />
            </picture>
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-flag-500/80 dark:from-slate-950/85 to-transparent"></div>
          <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-gray-50 dark:from-slate-950 to-transparent z-10" />
        </div>
        
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-white w-full">
          <div className="max-w-3xl">
            <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold uppercase tracking-tight leading-tight mb-5">
              {t.home.heroTitlePrefix} <span className="text-flag-gold-400">{t.home.heroTitleHighlight}</span>
            </h1>
            <p className="text-lg md:text-xl text-gray-100 mb-6 leading-relaxed max-w-xl">
              {t.home.heroDesc}
            </p>
            <div className="max-w-xl mb-6">
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(new CustomEvent('cricketerbd:open-command-palette'))
                }
                aria-label={t.home.heroSearchAria}
                aria-haspopup="dialog"
                className="w-full flex items-center gap-3 bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 text-white px-6 py-4 text-base font-medium rounded-full transition-all text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 cursor-pointer"
              >
                <Search className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="text-white/80 truncate">{t.home.heroSearchPlaceholder}</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-4">
              <Link
                to="/players"
                className="bg-flag-red-500 hover:bg-flag-red-600 text-white px-9 py-4 text-base font-bold rounded-full flex items-center transition-all transform hover:scale-105"
              >
                {t.home.meetPlayers} <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
              <Link
                to="/about"
                className="bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 text-white px-9 py-4 text-base font-bold rounded-full transition-all"
              >
                {t.home.learnMore}
              </Link>
            </div>
            {/* Quick-Jump Discovery Chips */}
            <div
              aria-label={lang === 'bn' ? 'দ্রুত নেভিগেশন' : 'Quick jump links'}
              className="mt-6 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar max-w-2xl"
            >
              {[
                { to: '/fixtures', label: lang === 'bn' ? 'লাইভ ও সূচি' : 'Live & Fixtures' },
                { to: '/records', label: lang === 'bn' ? 'রেকর্ড বুক' : 'Record Book' },
                { to: '/compare', label: lang === 'bn' ? 'খেলোয়াড় তুলনা' : 'Compare Players' },
                { to: '/tigresses', label: lang === 'bn' ? 'টাইগ্রেস হাব' : 'Tigresses' },
                { to: '/daily', label: lang === 'bn' ? 'ডেইলি চ্যালেঞ্জ' : 'Daily Challenge' },
              ].map((chip) => (
                <Link
                  key={chip.to}
                  to={chip.to}
                  className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white/95 whitespace-nowrap shrink-0 transition-colors"
                >
                  {chip.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <StatsHighlight />
      </section>

      {/* Returning Fan Quick Hub: Pinned Shortcuts, Radio & Recently Visited */}
      <MatchdayQuickHub />

      {/* Interactive Explore Spotlight: Dream XI, Record Chase, Districts Map */}
      <HomeFeatureSpotlight players={players} />

      {/* Featured Players */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4 mb-10">
          <div>
            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight">
              {t.home.featuredPrefix} <span className="text-flag-500 dark:text-emerald-400">{t.home.featuredHighlight}</span>
            </h2>
            <p className="text-gray-600 dark:text-slate-400 font-medium mt-1">{t.home.featuredDesc}</p>
          </div>
          <Link to="/players" className="text-flag-500 dark:text-emerald-400 font-bold hover:underline flex items-center uppercase tracking-wider text-xs shrink-0">
            {t.home.viewAll} <ArrowRight className="ml-2 w-4 h-4" />
          </Link>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredPlayers.map((player) => (
            <PlayerCard key={player.id} player={player} />
          ))}
        </div>
      </section>

      <div id="live-scores" className="scroll-mt-20">
        <LiveScores />
      </div>

      {/* Zero-Firestore Matchday Utility: Run Rate & Chase Calculator */}
      <MatchdayRunRateTool />

      {/* Daily Mystery Tiger Challenge Entry Banner */}
      <section
        aria-label={t.home.dailyBannerAria}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 md:pt-12"
      >
        <DailyChallengeBanner />
      </section>

      {/* On This Day & Tiger Birthdays Spotlight */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <OnThisDaySection />
      </section>

      {/* Explore Every Corner — Curated Cross-Vault Gallery */}
      <section
        aria-labelledby="home-hub-discovery-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-8"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <h2
              id="home-hub-discovery-heading"
              className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight"
            >
              {t.home.discoverTitlePrefix}{' '}
              <span className="text-flag-500 dark:text-emerald-400">
                {t.home.discoverTitleHighlight}
              </span>
            </h2>
            <p className="text-gray-600 dark:text-slate-400 font-medium mt-1.5 max-w-2xl">
              {t.home.discoverSubtitle}
            </p>
          </div>

          {/* Unified Quick Search Bar Trigger */}
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(new CustomEvent('cricketerbd:open-command-palette'))
            }
            className="group w-full lg:w-96 flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-400 shadow-xs transition-all cursor-pointer text-left shrink-0"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Search
                className="w-4 h-4 text-flag-600 dark:text-emerald-400 shrink-0"
                aria-hidden="true"
              />
              <span className="text-xs sm:text-sm font-semibold text-gray-500 dark:text-slate-400 truncate group-hover:text-gray-800 dark:group-hover:text-slate-200 transition-colors">
                {t.home.quickSearchPlaceholder}
              </span>
            </span>
            <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono text-[10px] font-bold text-gray-500 dark:text-slate-400 shrink-0">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Signature Visual Vault Showcase (Balanced 2x2 Crown Jewels) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* 1. Trophy Cabinet & Series Vault */}
          <Link
            to="/cabinet"
            className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#041A13] via-[#072A1E] to-[#24140A] text-white p-6 sm:p-7 border border-amber-500/35 hover:border-amber-400/80 shadow-md hover:shadow-xl transition-all flex flex-col justify-between min-h-[248px]"
          >
            <div className="relative z-10 sm:max-w-[60%]">
              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-amber-300 inline-flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.home.showcaseCabinetMeta}</span>
              </p>
              <h3 className="text-xl sm:text-2xl font-black tracking-tight mt-2 leading-tight">
                {t.home.showcaseCabinetTitle}
              </h3>
              <p className="text-xs sm:text-sm text-emerald-50/80 mt-2 leading-relaxed">
                {t.home.showcaseCabinetDesc}
              </p>
            </div>
            <div className="relative z-10 mt-5 pb-12 sm:pb-0 max-w-[56%] sm:max-w-none inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
              <span>{t.home.showcaseCabinetCta}</span>
              <ArrowRight
                className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
            {trophy1997 && trophy2020 && (
              <div
                className="absolute right-2 sm:right-3 bottom-0 flex flex-col items-center pointer-events-none select-none"
                aria-hidden="true"
              >
                <div className="flex items-end -space-x-4">
                  <div className="w-16 sm:w-24 opacity-95 transition-transform duration-300 group-hover:-translate-y-1">
                    <TrophySvg trophy={trophy1997} className="w-full h-auto drop-shadow-xl" />
                  </div>
                  <div className="w-20 sm:w-28 transition-transform duration-300 group-hover:-translate-y-2">
                    <TrophySvg trophy={trophy2020} className="w-full h-auto drop-shadow-2xl" />
                  </div>
                </div>
                <div className="w-32 sm:w-44 h-2.5 rounded-xs bg-gradient-to-r from-[#1A0E07] via-[#6B3D1F] to-[#1A0E07] border-t border-amber-400/80 -mt-1" />
              </div>
            )}
          </Link>

          {/* 2. Iconic Jerseys & Kit Evolution */}
          <Link
            to="/jerseys"
            className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#041A13] via-[#073123] to-[#0B4631] text-white p-6 sm:p-7 border border-emerald-800/60 hover:border-flag-gold-400/70 shadow-md hover:shadow-xl transition-all flex flex-col justify-between min-h-[248px]"
          >
            <div className="relative z-10 sm:max-w-[60%]">
              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-flag-gold-400 inline-flex items-center gap-1.5">
                <Shirt className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.home.showcaseJerseysMeta}</span>
              </p>
              <h3 className="text-xl sm:text-2xl font-black tracking-tight mt-2 leading-tight">
                {t.home.showcaseJerseysTitle}
              </h3>
              <p className="text-xs text-emerald-100/80 mt-2 leading-relaxed">
                {t.home.showcaseJerseysDesc}
              </p>
            </div>
            <div className="relative z-10 mt-5 pb-12 sm:pb-0 max-w-[56%] sm:max-w-none inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-flag-gold-300">
              <span>{t.home.showcaseJerseysCta}</span>
              <ArrowRight
                className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
            {jersey1999 && jersey2019 && (
              <div
                className="absolute right-0 sm:-right-2 bottom-2 flex items-end pointer-events-none select-none"
                aria-hidden="true"
              >
                <div className="w-16 sm:w-24 -rotate-6 opacity-90 translate-x-4 sm:translate-x-5 transition-transform duration-300 group-hover:-translate-y-1">
                  <JerseySvg jersey={jersey1999} side="front" className="w-full h-auto drop-shadow-xl" />
                </div>
                <div className="w-20 sm:w-28 rotate-3 transition-transform duration-300 group-hover:-translate-y-2">
                  <JerseySvg jersey={jersey2019} side="front" className="w-full h-auto drop-shadow-2xl" />
                </div>
              </div>
            )}
          </Link>

          {/* 2. Hat-Tricks & Last-Over Thrillers */}
          <Link
            to="/thrillers"
            className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1C0B0E] via-[#2B0F15] to-[#0A291F] text-white p-6 border border-rose-900/50 hover:border-amber-400/70 shadow-md hover:shadow-xl transition-all flex flex-col justify-between min-h-[248px]"
          >
            <div className="relative z-10">
              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-amber-400 inline-flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.home.showcaseThrillersMeta}</span>
              </p>
              <h3 className="text-xl sm:text-2xl font-black tracking-tight mt-2 leading-tight">
                {t.home.showcaseThrillersTitle}
              </h3>
              <p className="text-xs text-rose-100/80 mt-2 leading-relaxed max-w-sm">
                {t.home.showcaseThrillersDesc}
              </p>
            </div>

            {/* Miniature Ball-by-Ball Strip Preview */}
            <div className="relative z-10 my-4 rounded-xl bg-white/8 border border-white/15 px-3 py-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/60 mb-1.5">
                {t.home.showcaseThrillersStrip}
              </p>
              <div className="flex items-center gap-1.5">
                {[
                  { label: '0', cls: 'bg-white/15 text-white' },
                  { label: '0', cls: 'bg-white/15 text-white' },
                  { label: '4', cls: 'bg-emerald-600 text-white' },
                  { label: '1', cls: 'bg-white/15 text-white' },
                  { label: 'W', cls: 'bg-red-600 text-white' },
                  { label: '6', cls: 'bg-amber-400 text-slate-950' },
                ].map((tok, idx) => (
                  <span
                    key={idx}
                    className={`w-7 h-7 rounded-md inline-flex items-center justify-center text-xs font-black tabular-nums ${tok.cls}`}
                  >
                    {tok.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="relative z-10 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
              <span>{t.home.showcaseThrillersCta}</span>
              <ArrowRight
                className="w-4 h-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
          </Link>

          {/* 3. Tigresses Women's Cricket Hub */}
          <Link
            to="/tigresses"
            className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#06241B] via-[#0B3527] to-[#3B0D18] text-white p-6 border border-rose-800/40 hover:border-rose-400/70 shadow-md hover:shadow-xl transition-all flex flex-col justify-between min-h-[248px]"
          >
            <div className="relative z-10 sm:max-w-[62%]">
              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-rose-300 inline-flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.home.showcaseTigressesMeta}</span>
              </p>
              <h3 className="text-xl sm:text-2xl font-black tracking-tight mt-2 leading-tight">
                {t.home.showcaseTigressesTitle}
              </h3>
              <p className="text-xs text-rose-50/80 mt-2 leading-relaxed">
                {t.home.showcaseTigressesDesc}
              </p>
            </div>
            <div className="relative z-10 mt-5 pb-12 sm:pb-0 max-w-[60%] sm:max-w-none inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-rose-200">
              <span>{t.home.showcaseTigressesCta}</span>
              <ArrowRight
                className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
            {jersey2018Women && (
              <div
                className="absolute right-2 bottom-1 w-20 sm:w-28 rotate-3 pointer-events-none select-none transition-transform duration-300 group-hover:-translate-y-2"
                aria-hidden="true"
              >
                <JerseySvg
                  jersey={jersey2018Women}
                  side="front"
                  className="w-full h-auto drop-shadow-2xl"
                />
              </div>
            )}
          </Link>
        </div>

        {/* Filterable Vault Directory */}
        {(() => {
          const allHubs: Array<{
            to: string;
            group: Exclude<HubFilterGroup, 'all'>;
            title: string;
            desc: string;
            icon: React.ComponentType<{ className?: string; 'aria-hidden'?: React.AriaAttributes['aria-hidden'] }>;
          }> = [
            {
              to: '/honors',
              group: 'heritage',
              title: t.home.hubHonorsTitle,
              desc: t.home.hubHonorsDesc,
              icon: Sparkles,
            },
            {
              to: '/partnerships',
              group: 'heritage',
              title: t.home.hubPartnershipsTitle,
              desc: t.home.hubPartnershipsDesc,
              icon: Handshake,
            },
            {
              to: '/rivalries',
              group: 'heritage',
              title: t.home.hubRivalriesTitle,
              desc: t.home.hubRivalriesDesc,
              icon: Swords,
            },
            {
              to: '/caps',
              group: 'heritage',
              title: t.home.hubCapsTitle,
              desc: t.home.hubCapsDesc,
              icon: Award,
            },
            {
              to: '/matches',
              group: 'records',
              title: t.home.hubMatchesTitle,
              desc: t.home.hubMatchesDesc,
              icon: ScrollText,
            },
            {
              to: '/tournaments',
              group: 'records',
              title: t.home.hubTournamentsTitle,
              desc: t.home.hubTournamentsDesc,
              icon: Medal,
            },
            {
              to: '/records',
              group: 'records',
              title: t.home.hubRecordsTitle,
              desc: t.home.hubRecordsDesc,
              icon: BookMarked,
            },
            {
              to: '/domestic',
              group: 'records',
              title: t.home.hubDomesticTitle,
              desc: t.home.hubDomesticDesc,
              icon: Landmark,
            },
            {
              to: '/venues',
              group: 'records',
              title: t.home.hubVenuesTitle,
              desc: t.home.hubVenuesDesc,
              icon: Building2,
            },
            {
              to: '/games',
              group: 'play',
              title: t.home.hubGamesTitle,
              desc: t.home.hubGamesDesc,
              icon: Gamepad2,
            },
            {
              to: '/debates',
              group: 'play',
              title: t.home.hubDebatesTitle,
              desc: t.home.hubDebatesDesc,
              icon: Scale,
            },
            {
              to: '/passport',
              group: 'play',
              title: t.home.hubPassportTitle,
              desc: t.home.hubPassportDesc,
              icon: BadgeCheck,
            },
          ];

          const tabDefs: Array<{ id: HubFilterGroup; label: string; count: number }> = [
            { id: 'all', label: t.home.tabAllHubs, count: allHubs.length },
            {
              id: 'heritage',
              label: t.home.tabHeritage,
              count: allHubs.filter((h) => h.group === 'heritage').length,
            },
            {
              id: 'records',
              label: t.home.tabRecords,
              count: allHubs.filter((h) => h.group === 'records').length,
            },
            {
              id: 'play',
              label: t.home.tabPlay,
              count: allHubs.filter((h) => h.group === 'play').length,
            },
          ];

          const normalizedQuery = hubQuery.trim().toLowerCase();
          const byTab = hubTab === 'all' ? allHubs : allHubs.filter((h) => h.group === hubTab);
          const visible = normalizedQuery
            ? byTab.filter(
                (h) =>
                  h.title.toLowerCase().includes(normalizedQuery) ||
                  h.desc.toLowerCase().includes(normalizedQuery) ||
                  h.to.toLowerCase().includes(normalizedQuery)
              )
            : byTab;

          return (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 dark:border-slate-800 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  {tabDefs.map((tab) => {
                    const active = hubTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setHubTab(tab.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-flag-700 dark:bg-emerald-600 text-white shadow-xs'
                            : 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-700 dark:text-slate-300 hover:border-flag-500 dark:hover:border-emerald-500'
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`text-[11px] tabular-nums ${
                            active ? 'text-emerald-100' : 'text-gray-400 dark:text-slate-500'
                          }`}
                        >
                          {formatNumber(tab.count, lang)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Live Hub Filter Input */}
                <div className="relative w-full sm:w-64 shrink-0">
                  <Search
                    className="w-4 h-4 text-gray-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={hubQuery}
                    onChange={(e) => setHubQuery(e.target.value)}
                    placeholder={
                      lang === 'bn' ? 'ভল্ট বা বিভাগ খুঁজুন...' : 'Filter hubs...'
                    }
                    aria-label={lang === 'bn' ? 'ভল্ট বা বিভাগ খুঁজুন' : 'Filter hubs'}
                    className="w-full min-h-[40px] pl-9 pr-9 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-xs sm:text-sm font-medium text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-flag-500/40 focus:border-flag-500 transition-colors"
                  />
                  {hubQuery && (
                    <button
                      type="button"
                      onClick={() => setHubQuery('')}
                      aria-label={lang === 'bn' ? 'খোঁজ মুছুন' : 'Clear filter'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {visible.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
                  <p className="text-sm font-bold text-gray-800 dark:text-slate-200">
                    {lang === 'bn'
                      ? 'এই নামে কোনো ভল্ট পাওয়া যায়নি'
                      : 'No hubs match your filter'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setHubTab('all');
                      setHubQuery('');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    {lang === 'bn' ? 'সব ভল্ট দেখুন' : 'Show all hubs'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {visible.map((hub, idx) => {
                    const Icon = hub.icon;
                    const hideOnMobile = !showAllHubsMobile && !normalizedQuery && idx >= 4;
                    return (
                      <Link
                        key={hub.to}
                        to={hub.to}
                        className={`group rounded-2xl p-5 border bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 border-gray-200/80 dark:border-slate-800 hover:border-flag-500/60 dark:hover:border-emerald-500/60 hover:shadow-lg transition-all flex-col justify-between gap-4 ${
                          hideOnMobile ? 'hidden sm:flex' : 'flex'
                        }`}
                      >
                        <div>
                          <div className="w-10 h-10 rounded-xl bg-flag-50 dark:bg-emerald-950/60 text-flag-600 dark:text-emerald-400 flex items-center justify-center mb-3.5">
                            <Icon className="w-5 h-5" aria-hidden="true" />
                          </div>
                          <h3 className="text-base font-black tracking-tight text-gray-900 dark:text-white group-hover:text-flag-600 dark:group-hover:text-emerald-400 transition-colors">
                            {hub.title}
                          </h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-gray-600 dark:text-slate-400">
                            {hub.desc}
                          </p>
                        </div>

                        <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-flag-600 dark:text-emerald-400">
                          <span>{t.home.openHub}</span>
                          <ArrowRight
                            className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1"
                            aria-hidden="true"
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}

              {visible.length > 4 && !normalizedQuery && (
                <button
                  type="button"
                  onClick={() => setShowAllHubsMobile((prev) => !prev)}
                  className="sm:hidden w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-extrabold uppercase tracking-wider text-flag-700 dark:text-emerald-400 hover:border-flag-500 transition-colors cursor-pointer"
                >
                  {showAllHubsMobile ? (
                    <>
                      <span>{t.home.showFewerVaults}</span>
                      <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      <span>
                        {t.home.showAllVaultsPrefix}{' '}
                        {formatNumber(visible.length, lang)}
                        {lang === 'bn' ? '' : ' '}
                        {t.home.showAllVaultsSuffix}
                      </span>
                      <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </>
                  )}
                </button>
              )}
            </div>
          );
        })()}
      </section>

      {/* Era Highlight */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <EraHighlight />
      </section>

      {/* Quick Access Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link 
            to="/captains"
            className="group bg-flag-500 dark:bg-[#043628] rounded-3xl p-8 sm:p-10 text-white relative overflow-hidden transition-all hover:shadow-2xl hover:shadow-flag-500/25 border border-transparent dark:border-emerald-800/60 flex flex-col justify-center min-h-[300px]"
          >
            <div className="absolute top-0 right-0 p-8 opacity-20 group-hover:scale-110 transition-transform">
              <Trophy className="w-32 h-32" />
            </div>
            <div className="relative z-10">
              <h3 className="text-3xl sm:text-4xl font-extrabold mb-2 uppercase tracking-tight">{t.home.captainsTitle}</h3>
              <p className="text-white/85 font-medium mb-2 max-w-xs">{t.home.captainsDesc}</p>
              <p className="text-xs font-bold text-white/75 uppercase tracking-wider mb-6 tabular-nums">
                {formatNumber(uniqueCaptainsCount, lang)} {t.home.captainsCountSuffix}
              </p>
              <div className="inline-flex items-center text-xs font-bold uppercase tracking-wider bg-white/15 px-4 py-2 rounded-full border border-white/25">
                {t.home.viewCaptains} <ArrowRight className="ml-2 w-4 h-4" />
              </div>
            </div>
          </Link>

          <Link 
            to="/leaders"
            className="group bg-white dark:bg-slate-900 rounded-3xl p-8 sm:p-10 text-gray-900 dark:text-slate-100 border border-gray-100 dark:border-slate-800 shadow-sm relative overflow-hidden transition-all hover:shadow-xl hover:border-flag-200 dark:hover:border-emerald-800 flex flex-col justify-center min-h-[300px]"
          >
            <div className="relative z-10">
              <div className="flex flex-wrap gap-2 mb-4">
                <span className="bg-gray-100 dark:bg-slate-800 rounded-lg px-3 py-1.5 text-xs font-bold text-gray-700 dark:text-slate-200 tabular-nums">
                  {formatNumber(leaderHighlights.topRuns, lang)} {t.home.runsShort}
                </span>
                <span className="bg-gray-100 dark:bg-slate-800 rounded-lg px-3 py-1.5 text-xs font-bold text-gray-700 dark:text-slate-200 tabular-nums">
                  {formatNumber(leaderHighlights.topWickets, lang)} {t.home.wktsShort}
                </span>
                <span className="bg-gray-100 dark:bg-slate-800 rounded-lg px-3 py-1.5 text-xs font-bold text-gray-700 dark:text-slate-200 tabular-nums">
                  {formatNumber(leaderHighlights.topMatches, lang)} {t.common.matches}
                </span>
              </div>
              <h3 className="text-3xl sm:text-4xl font-extrabold mb-2 uppercase tracking-tight text-gray-900 dark:text-slate-100">{t.home.leadersTitle}</h3>
              <p className="text-gray-600 dark:text-slate-400 font-medium mb-6 max-w-xs">{t.home.leadersDesc}</p>
              <div className="inline-flex items-center text-xs font-bold uppercase tracking-wider bg-flag-50 dark:bg-emerald-950/60 text-flag-600 dark:text-emerald-400 px-4 py-2 rounded-full border border-flag-100 dark:border-emerald-900/60">
                {t.home.viewLeaderboards} <ArrowRight className="ml-2 w-4 h-4" />
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* District Pride Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4 mb-10">
          <div>
            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight">
              {t.home.districtPridePrefix} <span className="text-flag-500 dark:text-emerald-400">{t.home.districtPrideHighlight}</span>
            </h2>
            <p className="text-gray-600 dark:text-slate-400 font-medium mt-1">{t.home.districtPrideDesc}</p>
          </div>
          <Link to="/districts" className="text-flag-500 dark:text-emerald-400 font-bold hover:underline flex items-center uppercase tracking-wider text-xs shrink-0">
            {t.home.allDistricts} <ArrowRight className="ml-2 w-4 h-4" />
          </Link>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {districtStats.map((stat, index) => (
            <DistrictCard
              key={stat.district}
              district={stat.district}
              count={stat.count}
              index={index}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
