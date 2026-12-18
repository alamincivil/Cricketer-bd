import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { MapPin, Users, Filter, Search, Trophy, MessageSquarePlus, ArrowUpRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  computeCareerDeeperStats,
  getDistricts,
  getDistrictStats,
  getPlayerDivision,
  getPlayersByDistrict,
} from '../services/players';
import {
  BANGLADESH_DISTRICTS,
  BANGLADESH_DIVISIONS,
  findDistrictGeo,
} from '../data/bangladeshGeo';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber, translateCaptainName, translateDistrict } from '../i18n/translations';
import DistrictSelector from '../components/DistrictSelector';
import BangladeshCricketMap from '../components/BangladeshCricketMap';
import PlayerCard from '../components/PlayerCard';
import SEOHead from '../components/SEOHead';
import CorrectionModal from '../components/CorrectionModal';
import { useTrackEvent } from '../hooks/useTrackEvent';

function resolveCanonicalDistrict(raw: string | null | undefined, districts: string[]): string | null {
  if (!raw) return null;
  const decoded = decodeURIComponent(raw).trim();
  if (!decoded) return null;

  const geo = findDistrictGeo(decoded);
  if (geo) return geo.id;

  const exact = districts.find((d) => d === decoded);
  if (exact) return exact;
  const ci = districts.find((d) => d.toLowerCase() === decoded.toLowerCase());
  return ci || decoded;
}

export default function DistrictsPage() {
  const { players: allPlayers, catalogVersion } = useData();
  const { lang, t } = useLanguage();
  const { district: routeDistrict } = useParams<{ district?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { track } = useTrackEvent();
  const [suggestModalOpen, setSuggestModalOpen] = useState(false);

  const activeCatalogDistricts = useMemo(() => getDistricts(), [catalogVersion]);
  const rawStats = useMemo(() => getDistrictStats(), [catalogVersion]);
  const stats = useMemo(() => {
    const counts = new Map<string, number>();
    rawStats.forEach((item) => {
      const geo = findDistrictGeo(item.district);
      const canonical = geo ? geo.id : item.district;
      counts.set(canonical, (counts.get(canonical) || 0) + item.count);
    });
    return Array.from(counts.entries())
      .map(([district, count]) => ({ district, count }))
      .sort((a, b) => b.count - a.count);
  }, [rawStats]);

  const allSearchableDistricts = useMemo(() => {
    const merged = new Set<string>(BANGLADESH_DISTRICTS.map((d) => d.id));
    activeCatalogDistricts.forEach((d) => {
      const geo = findDistrictGeo(d);
      merged.add(geo ? geo.id : d);
    });
    return Array.from(merged).sort((a, b) => a.localeCompare(b));
  }, [activeCatalogDistricts]);

  const requestedDistrict =
    resolveCanonicalDistrict(routeDistrict, allSearchableDistricts) ||
    resolveCanonicalDistrict(searchParams.get('district'), allSearchableDistricts) ||
    'Dhaka';
  const [selectedDistrict, setSelectedDistrict] = useState(requestedDistrict);

  const players = useMemo(() => getPlayersByDistrict(selectedDistrict), [selectedDistrict, catalogVersion]);

  useEffect(() => {
    const queryDistrict = resolveCanonicalDistrict(
      searchParams.get('district'),
      allSearchableDistricts
    );
    if (!routeDistrict && queryDistrict) {
      navigate(`/districts/${encodeURIComponent(queryDistrict)}`, { replace: true });
      return;
    }

    const resolved =
      resolveCanonicalDistrict(routeDistrict, allSearchableDistricts) || queryDistrict;
    if (resolved && resolved !== selectedDistrict) {
      setSelectedDistrict(resolved);
    } else if (!routeDistrict && !queryDistrict && selectedDistrict !== 'Dhaka') {
      setSelectedDistrict('Dhaka');
    }
  }, [routeDistrict, searchParams, allSearchableDistricts, selectedDistrict, navigate]);

  const handleDistrictSelect = (district: string) => {
    const canonical = resolveCanonicalDistrict(district, allSearchableDistricts) || district;
    setSelectedDistrict(canonical);
    navigate(`/districts/${encodeURIComponent(canonical)}`, { replace: true });
  };

  const handleMapDistrictClick = (district: string) => {
    const canonical = resolveCanonicalDistrict(district, allSearchableDistricts) || district;
    track('map_district_click', { district: canonical });
    handleDistrictSelect(canonical);
  };

  const selectedGeo = useMemo(() => findDistrictGeo(selectedDistrict), [selectedDistrict]);
  const selectedDivision = useMemo(
    () =>
      selectedGeo
        ? BANGLADESH_DIVISIONS.find((d) => d.id === selectedGeo.division) || null
        : null,
    [selectedGeo]
  );

  const hometownSummary = useMemo(() => {
    let totalRuns = 0;
    let totalWickets = 0;
    let men = 0;
    let women = 0;
    let domestic = 0;

    players.forEach((p) => {
      const agg = computeCareerDeeperStats(p.statsSummary);
      totalRuns += agg.runs;
      totalWickets += agg.wickets;
      const div = getPlayerDivision(p);
      if (div === 'women') women += 1;
      else if (div === 'domestic') domestic += 1;
      else men += 1;
    });

    const topStars = [...players]
      .sort((a, b) => {
        const scoreA = computeCareerDeeperStats(a.statsSummary).runs + computeCareerDeeperStats(a.statsSummary).wickets * 20;
        const scoreB = computeCareerDeeperStats(b.statsSummary).runs + computeCareerDeeperStats(b.statsSummary).wickets * 20;
        return scoreB - scoreA;
      })
      .slice(0, 3);

    return { totalRuns, totalWickets, men, women, domestic, topStars };
  }, [players]);

  const siblingActiveDistricts = useMemo(() => {
    if (!selectedGeo) return [];
    const countMap = new Map<string, number>();
    stats.forEach((s) => {
      const geo = findDistrictGeo(s.district);
      const key = geo ? geo.id : s.district;
      countMap.set(key, (countMap.get(key) || 0) + s.count);
    });
    return BANGLADESH_DISTRICTS.filter(
      (d) => d.division === selectedGeo.division && d.id !== selectedGeo.id && (countMap.get(d.id) || 0) > 0
    )
      .map((d) => ({ id: d.id, count: countMap.get(d.id) || 0 }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }, [selectedGeo, stats]);

  const localizedDistrict = translateDistrict(selectedDistrict, lang);
  const topDistrictStat = stats[0];

  return (
    <div className="bg-gray-50 dark:bg-slate-950 min-h-screen pb-20">
      <SEOHead
        title={`${localizedDistrict} ${t.districtsPage.seoTitleSuffix}`}
        description={t.districtsPage.subtitle}
      />

      {/* Compact Editorial Hero */}
      <div className="bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 py-10 md:py-14 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-10 opacity-5 dark:opacity-10 pointer-events-none">
          <MapPin className="w-56 h-56 text-flag-500 dark:text-emerald-400" />
        </div>

        <div className="max-w-7xl mx-auto px-4 text-center relative z-10">
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-black text-gray-900 dark:text-slate-100 mb-4 tracking-tight"
          >
            {t.districtsPage.titlePrefix}{' '}
            <span className="text-flag-500 dark:text-emerald-400">{t.districtsPage.titleHighlight}</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="text-base md:text-lg text-gray-500 dark:text-slate-400 max-w-2xl mx-auto font-medium"
          >
            {t.districtsPage.subtitle}
          </motion.p>
        </div>
      </div>

      {/* Main Interactive Map & Hometown Explorer */}
      <div className="max-w-7xl mx-auto px-4 mt-8 relative z-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Interactive Map Canvas */}
          <div className="lg:col-span-7">
            <BangladeshCricketMap
              selectedDistrict={selectedDistrict}
              onSelectDistrict={handleMapDistrictClick}
              allPlayers={allPlayers}
            />
          </div>

          {/* Right Rail: Hometown Spotlight & District Search */}
          <div className="lg:col-span-5 space-y-6">
            {/* Selected District Hometown Spotlight */}
            <div className="bg-white dark:bg-slate-900 p-6 sm:p-7 rounded-3xl shadow-xl border border-gray-100 dark:border-slate-800">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-slate-400">
                    {t.districtsPage.hometownSpotlight}
                    {selectedDivision
                      ? ` · ${lang === 'bn' ? selectedDivision.nameBn : selectedDivision.nameEn}`
                      : ''}
                  </p>
                  <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100 tracking-tight mt-0.5">
                    {localizedDistrict}
                  </h2>
                </div>
                <span className="px-3 py-1 rounded-xl bg-flag-50 dark:bg-emerald-950/60 text-flag-600 dark:text-emerald-400 text-sm font-black tabular-nums">
                  {formatNumber(players.length, lang)} {t.common.players}
                </span>
              </div>

              {(selectedGeo?.cricketNoteEn || selectedGeo?.cricketNoteBn) && (
                <p className="text-xs text-flag-600 dark:text-emerald-400 font-semibold mb-4 leading-relaxed">
                  {lang === 'bn' ? selectedGeo.cricketNoteBn : selectedGeo.cricketNoteEn}
                </p>
              )}

              {players.length > 0 ? (
                <>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="bg-gray-50 dark:bg-slate-800/70 rounded-2xl p-3.5 border border-gray-100 dark:border-slate-800">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-400">
                        {t.districtsPage.combinedRuns}
                      </p>
                      <p className="text-xl font-black text-gray-900 dark:text-slate-100 tabular-nums mt-0.5">
                        {formatNumber(hometownSummary.totalRuns, lang)}
                      </p>
                    </div>
                    <div className="bg-gray-50 dark:bg-slate-800/70 rounded-2xl p-3.5 border border-gray-100 dark:border-slate-800">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-400">
                        {t.districtsPage.combinedWickets}
                      </p>
                      <p className="text-xl font-black text-gray-900 dark:text-slate-100 tabular-nums mt-0.5">
                        {formatNumber(hometownSummary.totalWickets, lang)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-gray-500 dark:text-slate-400 pb-4 border-b border-gray-100 dark:border-slate-800 tabular-nums">
                    <span>
                      {t.districtsPage.mensCount}: {formatNumber(hometownSummary.men, lang)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.districtsPage.womensCount}: {formatNumber(hometownSummary.women, lang)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.districtsPage.domesticCount}: {formatNumber(hometownSummary.domestic, lang)}
                    </span>
                  </div>

                  {hometownSummary.topStars.length > 0 && (
                    <div className="pt-4">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-slate-400 mb-2">
                        {t.districtsPage.topStarsLabel}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {hometownSummary.topStars.map((star) => (
                          <Link
                            key={star.id}
                            to={`/players/${star.id}`}
                            className="inline-flex items-center gap-1 text-xs font-bold text-gray-800 dark:text-slate-200 hover:text-flag-500 dark:hover:text-emerald-400 bg-gray-50 dark:bg-slate-800 hover:bg-flag-50 dark:hover:bg-emerald-950/60 px-3 py-1.5 rounded-xl border border-gray-100 dark:border-slate-700 transition-colors"
                          >
                            <span>
                              {lang === 'bn'
                                ? translateCaptainName(star.knownAs, 'bn', star.id)
                                : star.knownAs}
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed space-y-3">
                  <p>{t.districtsPage.noPlayersDistrictHint}</p>
                  {siblingActiveDistricts.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {siblingActiveDistricts.map((hub) => (
                        <button
                          key={hub.id}
                          type="button"
                          onClick={() => handleDistrictSelect(hub.id)}
                          className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-slate-800 hover:bg-flag-50 dark:hover:bg-emerald-950/60 text-gray-700 dark:text-slate-200 hover:text-flag-600 dark:hover:text-emerald-400 text-xs font-bold transition-colors cursor-pointer tabular-nums"
                        >
                          {translateDistrict(hub.id, lang)} ({formatNumber(hub.count, lang)})
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* District Search & Quick Selector */}
            <div className="bg-white dark:bg-slate-900 p-6 sm:p-7 rounded-3xl shadow-xl border border-gray-100 dark:border-slate-800">
              <h2 className="text-lg font-black text-gray-900 dark:text-slate-100 mb-5 uppercase tracking-tight flex items-center">
                <Filter className="w-5 h-5 mr-2.5 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
                {t.districtsPage.findDistrict}
              </h2>
              <DistrictSelector
                districts={allSearchableDistricts}
                selectedDistrict={selectedDistrict}
                onSelect={handleDistrictSelect}
                stats={stats}
              />
            </div>

            {/* Quick Top Producer Card */}
            <div className="bg-flag-500 dark:bg-[#043628] p-6 sm:p-7 rounded-3xl text-white shadow-xl shadow-flag-500/20 dark:shadow-none dark:border dark:border-emerald-900/50 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:scale-110 transition-transform">
                <Trophy className="w-28 h-28" />
              </div>
              <div className="relative z-10">
                <h3 className="text-lg font-black mb-1.5 uppercase tracking-tight">
                  {t.districtsPage.topProducer}
                </h3>
                <p className="text-white/80 text-xs sm:text-sm font-medium mb-4">
                  {t.districtsPage.topProducerDesc}
                </p>
                <div className="flex items-center space-x-2">
                  <span className="text-3xl font-black tabular-nums">
                    {formatNumber(topDistrictStat?.count || 0, lang)}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-widest opacity-75">
                    {topDistrictStat ? `${translateDistrict(topDistrictStat.district, lang)} · ` : ''}
                    {t.common.players}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full District Roster Grid */}
        <div className="mt-14 pt-10 border-t border-gray-200/80 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 flex items-center justify-center">
                <Users className="w-6 h-6 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight">
                  {localizedDistrict}{' '}
                  <span className="text-flag-500 dark:text-emerald-400">{t.districtsPage.tigersSuffix}</span>
                </h2>
                <p className="text-xs text-gray-400 dark:text-slate-400 font-bold uppercase tracking-widest tabular-nums">
                  {formatNumber(players.length, lang)} {t.districtsPage.playersFound}
                </p>
              </div>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={selectedDistrict}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.25 }}
            >
              {players.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                  {players.map((player) => (
                    <PlayerCard key={player.id} player={player} />
                  ))}
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-gray-200 dark:border-slate-700 p-14 sm:p-20 text-center">
                  <div className="w-16 h-16 bg-gray-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-5">
                    <Search className="w-8 h-8 text-gray-300 dark:text-slate-600" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-black text-gray-900 dark:text-slate-100 mb-2 uppercase tracking-tight">
                    {t.districtsPage.noPlayersFound}
                  </h3>
                  <p className="text-gray-500 dark:text-slate-400 font-medium max-w-md mx-auto text-sm">
                    {t.districtsPage.noPlayersFrom}
                  </p>
                  <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleDistrictSelect('Dhaka')}
                      className="px-6 py-3 bg-flag-500 text-white rounded-xl font-bold text-sm shadow-sm hover:bg-flag-600 transition-colors cursor-pointer"
                    >
                      {t.districtsPage.browseDhaka}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSuggestModalOpen(true)}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-400 hover:text-flag-600 dark:hover:text-emerald-400 rounded-xl font-bold text-sm transition-colors cursor-pointer"
                    >
                      <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
                      <span>{t.districtsPage.suggestMissingPlayer}</span>
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <CorrectionModal
        isOpen={suggestModalOpen}
        onClose={() => setSuggestModalOpen(false)}
        initialCategory="missing_player"
      />
    </div>
  );
}
