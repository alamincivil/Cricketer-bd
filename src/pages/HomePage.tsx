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
} from 'lucide-react';
import { getDistrictStats, getLeaders } from '../services/players';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import PlayerCard from '../components/PlayerCard';
import StatsHighlight from '../components/StatsHighlight';
import LiveScores from '../components/LiveScores';
import DailyChallengeBanner from '../components/DailyChallengeBanner';
import OnThisDaySection from '../components/OnThisDaySection';
import EraHighlight from '../components/EraHighlight';
import DistrictCard from '../components/DistrictCard';
import SEOHead from '../components/SEOHead';
import heroStadiumImg from '../assets/images/bangladesh_cricket_stadium_1797055759001.jpg';

export default function HomePage() {
  const { players, captains, catalogVersion } = useData();
  const { lang, t } = useLanguage();
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const featuredPlayers = useMemo(() => {
    const flagged = players.filter((p) => p.featured);
    if (flagged.length >= 6) return flagged.slice(0, 6);
    const flaggedIds = new Set(flagged.map((p) => p.id));
    const filler = players.filter((p) => !flaggedIds.has(p.id));
    return [...flagged, ...filler].slice(0, 6);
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
      {/* Hero Section */}
      <section className="relative h-[700px] flex items-center overflow-hidden bg-gradient-to-br from-flag-600 via-flag-500 to-gray-950">
        <div className="absolute inset-0 z-0">
          {!heroImgFailed && (
            <img
              src={heroStadiumImg}
              alt="Packed Bangladesh cricket stadium under floodlights at twilight"
              className="w-full h-full object-cover brightness-55"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-flag-500/80 dark:from-slate-950/85 to-transparent"></div>
          <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-gray-50 dark:from-slate-950 to-transparent z-10" />
        </div>
        
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-white">
          <div className="max-w-3xl">
            <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold uppercase tracking-tight leading-tight mb-6">
              {t.home.heroTitlePrefix} <span className="text-flag-gold-400">{t.home.heroTitleHighlight}</span>
            </h1>
            <p className="text-lg md:text-xl text-gray-100 mb-8 leading-relaxed max-w-xl">
              {t.home.heroDesc}
            </p>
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
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <StatsHighlight />
      </section>

      <LiveScores />

      {/* Daily Mystery Tiger Challenge Entry Banner */}
      <section
        aria-label={lang === 'bn' ? 'দৈনিক টাইগার চ্যালেঞ্জ' : 'Daily Mystery Tiger Challenge'}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 md:pt-12"
      >
        <DailyChallengeBanner />
      </section>

      {/* On This Day & Tiger Birthdays Spotlight */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <OnThisDaySection />
      </section>

      {/* Explore Every Corner — Visual Hub Discovery Strip */}
      <section
        aria-labelledby="home-hub-discovery-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14"
      >
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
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
          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
            <Link
              to="/caps"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 hover:border-flag-500 dark:hover:border-emerald-400 text-xs sm:text-sm font-bold text-gray-900 dark:text-slate-100 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              <Award className="w-4 h-4 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'bn' ? 'অফিশিয়াল বাংলাদেশ ক্যাপ ওয়াল' : 'Official Bangladesh Cap Wall'}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              to="/debates"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 hover:border-flag-500 dark:hover:border-emerald-400 text-xs sm:text-sm font-bold text-gray-900 dark:text-slate-100 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              <Scale className="w-4 h-4 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'bn' ? 'সর্বকালের বিতর্ক মঞ্চ' : 'All-Time Debate Arena'}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              to="/passport"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 hover:border-flag-500 dark:hover:border-emerald-400 text-xs sm:text-sm font-bold text-gray-900 dark:text-slate-100 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              <BadgeCheck className="w-4 h-4 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'bn' ? 'টাইগার্স ফ্যান পাসপোর্ট' : 'Tigers Fan Passport'}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              to="/rivalries"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 hover:border-flag-500 dark:hover:border-emerald-400 text-xs sm:text-sm font-bold text-gray-900 dark:text-slate-100 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              <Swords className="w-4 h-4 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'bn' ? 'প্রতিদ্বন্দ্বিতা ও প্রতিপক্ষ ডসিয়ার' : 'Rivalry Dossiers'}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              to: '/matches',
              title: t.home.hubMatchesTitle,
              desc: t.home.hubMatchesDesc,
              icon: ScrollText,
              featured: true,
            },
            {
              to: '/tournaments',
              title: t.home.hubTournamentsTitle,
              desc: t.home.hubTournamentsDesc,
              icon: Medal,
              featured: false,
            },
            {
              to: '/domestic',
              title: t.home.hubDomesticTitle,
              desc: t.home.hubDomesticDesc,
              icon: Landmark,
              featured: false,
            },
            {
              to: '/venues',
              title: t.home.hubVenuesTitle,
              desc: t.home.hubVenuesDesc,
              icon: Building2,
              featured: false,
            },
            {
              to: '/games',
              title: t.home.hubGamesTitle,
              desc: t.home.hubGamesDesc,
              icon: Gamepad2,
              featured: false,
            },
            {
              to: '/records',
              title: lang === 'bn' ? 'বাংলাদেশ রেকর্ড বুক' : 'Bangladesh Record Book',
              desc:
                lang === 'bn'
                  ? 'সর্বোচ্চ জুটি, দ্রুততম সেঞ্চুরি, ১০ প্রতিপক্ষের মুখোমুখি রেকর্ড, লাইভ মাইলফলক রাডার ও ফ্যান ভোট।'
                  : 'Highest partnerships, fastest hundreds, 10-opponent head-to-head ledger, live Milestone Radar & fan vote.',
              icon: BookMarked,
              featured: false,
            },
          ].map((hub) => {
            const Icon = hub.icon;
            return (
              <Link
                key={hub.to}
                to={hub.to}
                className={`group rounded-2xl p-6 border transition-all flex flex-col justify-between gap-4 ${
                  hub.featured
                    ? 'bg-flag-500 dark:bg-[#043628] text-white border-flag-600/40 dark:border-emerald-800/70 hover:shadow-xl hover:shadow-flag-500/20'
                    : 'bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 border-gray-200/80 dark:border-slate-800 hover:border-flag-500/50 dark:hover:border-emerald-500/50 hover:shadow-lg'
                }`}
              >
                <div>
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${
                      hub.featured
                        ? 'bg-white/15 text-flag-gold-300'
                        : 'bg-flag-50 dark:bg-emerald-950/60 text-flag-600 dark:text-emerald-400'
                    }`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3
                    className={`text-lg font-black tracking-tight ${
                      hub.featured
                        ? 'text-white'
                        : 'text-gray-900 dark:text-white group-hover:text-flag-600 dark:group-hover:text-emerald-400 transition-colors'
                    }`}
                  >
                    {hub.title}
                  </h3>
                  <p
                    className={`mt-1.5 text-sm leading-relaxed ${
                      hub.featured ? 'text-white/85' : 'text-gray-600 dark:text-slate-400'
                    }`}
                  >
                    {hub.desc}
                  </p>
                </div>

                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider ${
                    hub.featured
                      ? 'text-flag-gold-300'
                      : 'text-flag-600 dark:text-emerald-400'
                  }`}
                >
                  <span>{t.home.openHub}</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          })}
        </div>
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
    </div>
  );
}
