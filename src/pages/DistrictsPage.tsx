import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { MapPin, Users, Filter, Search, Trophy, MessageSquarePlus, ArrowUpRight, ArrowUpDown, LayoutGrid, Table2, Scale, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  computeCareerDeeperStats,
  getDistricts,
  getDistrictStats,
  getPlayerDivision,
  getPlayerRoleCategory,
  getPlayersByDistrict,
} from '../services/players';
import {
  BANGLADESH_DISTRICTS,
  BANGLADESH_DIVISIONS,
  findDistrictGeo,
} from '../data/bangladeshGeo';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  getLocalizedPlayerName,
  translateDistrict,
  translateDivisionShort,
  translateRole,
} from '../i18n/translations';
import DistrictSelector from '../components/DistrictSelector';
import BangladeshCricketMap from '../components/BangladeshCricketMap';
import DistrictHometownXi from '../components/DistrictHometownXi';
import DistrictLeaderboard from '../components/DistrictLeaderboard';
import PlayerCard from '../components/PlayerCard';
import SEOHead from '../components/SEOHead';
import CorrectionModal from '../components/CorrectionModal';
import { useTrackEvent } from '../hooks/useTrackEvent';
import { normalizeBnDigits } from '../services/recordsBookmarks';
import PlayerAvatar from '../components/PlayerAvatar';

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
  const [rosterDivision, setRosterDivision] = useState<'all' | 'men' | 'women' | 'domestic'>('all');
  const [rosterRole, setRosterRole] = useState<'all' | 'Batsman' | 'All-rounder' | 'Bowler' | 'Wicketkeeper Batsman'>('all');
  const [rosterSort, setRosterSort] = useState<'impact' | 'runs' | 'wickets' | 'name'>('impact');
  const [rosterQuery, setRosterQuery] = useState('');
  const [rosterView, setRosterView] = useState<'cards' | 'table'>('cards');

  const players = useMemo(() => getPlayersByDistrict(selectedDistrict), [selectedDistrict, catalogVersion]);

  useEffect(() => {
    setRosterDivision('all');
    setRosterRole('all');
    setRosterSort('impact');
    setRosterQuery('');
  }, [selectedDistrict]);

  const filteredRoster = useMemo(() => {
    const q = normalizeBnDigits(rosterQuery.trim()).toLowerCase();
    const list = players.filter((p) => {
      if (rosterDivision !== 'all' && getPlayerDivision(p) !== rosterDivision) return false;
      if (rosterRole !== 'all' && getPlayerRoleCategory(p.role) !== rosterRole) return false;
      if (q) {
        const hay = `${p.fullName} ${p.knownAs} ${p.fullNameBn || ''} ${p.nameBn || ''} ${p.role} ${translateRole(p.role, 'bn')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (rosterSort === 'name') {
        return getLocalizedPlayerName(a, lang, 'short').localeCompare(
          getLocalizedPlayerName(b, lang, 'short'),
          lang === 'bn' ? 'bn' : 'en'
        );
      }
      const sa = computeCareerDeeperStats(a.statsSummary);
      const sb = computeCareerDeeperStats(b.statsSummary);
      if (rosterSort === 'runs') return sb.runs - sa.runs;
      if (rosterSort === 'wickets') return sb.wickets - sa.wickets;
      return sb.runs + sb.wickets * 20 - (sa.runs + sa.wickets * 20);
    });
  }, [players, rosterDivision, rosterRole, rosterSort, rosterQuery, lang]);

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
                    <div className="pt-4 space-y-3">
                      <div>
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
                              <span>{getLocalizedPlayerName(star, lang, 'short')}</span>
                              <ArrowUpRight className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
                            </Link>
                          ))}
                        </div>
                      </div>
                      <a
                        href="#district-compare"
                        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-flag-600 dark:text-emerald-400 hover:underline"
                      >
                        <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {lang === 'bn'
                            ? `${localizedDistrict}-এর সাথে অন্য জেলার তুলনা করুন`
                            : `Compare ${localizedDistrict} vs another district`}
                        </span>
                      </a>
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

        {/* Hometown XI Pitch Generator + Interactive District & Division Leaderboard */}
        <div className="mt-12 space-y-10">
          <DistrictHometownXi
            allPlayers={allPlayers}
            selectedDistrict={selectedDistrict}
          />
          <DistrictLeaderboard
            allPlayers={allPlayers}
            selectedDistrict={selectedDistrict}
            onSelectDistrict={handleMapDistrictClick}
          />
        </div>

        {/* Full District Roster Grid */}
        <div className="mt-14 pt-10 border-t border-gray-200/80 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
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
                  {formatNumber(filteredRoster.length, lang)} / {formatNumber(players.length, lang)}{' '}
                  {t.districtsPage.playersFound}
                </p>
              </div>
            </div>
          </div>

          {players.length > 0 && (
            <div className="mb-7 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-3.5 sm:p-4 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={lang === 'bn' ? 'বিভাগ ফিল্টার' : 'Filter roster by division'}>
                  {(
                    [
                      { key: 'all', label: translateDivisionShort('all', lang) },
                      { key: 'men', label: translateDivisionShort('men', lang) },
                      { key: 'women', label: translateDivisionShort('women', lang) },
                      { key: 'domestic', label: lang === 'bn' ? 'ঘরোয়া' : 'Domestic' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      aria-pressed={rosterDivision === tab.key}
                      onClick={() => setRosterDivision(tab.key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] ${
                        rosterDivision === tab.key
                          ? 'bg-flag-500 text-white shadow-xs'
                          : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full lg:w-64 shrink-0">
                  <Search
                    className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={rosterQuery}
                    onChange={(e) => setRosterQuery(e.target.value)}
                    placeholder={lang === 'bn' ? 'খেলোয়াড় খুঁজুন...' : 'Search district roster...'}
                    aria-label={lang === 'bn' ? 'জেলার খেলোয়াড় খুঁজুন' : 'Search district roster'}
                    className="w-full min-h-[36px] pl-8 pr-8 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-flag-500/30"
                  />
                  {rosterQuery && (
                    <button
                      type="button"
                      onClick={() => setRosterQuery('')}
                      aria-label={lang === 'bn' ? 'মুছুন' : 'Clear search'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={rosterRole}
                    onChange={(e) => setRosterRole(e.target.value as typeof rosterRole)}
                    aria-label={lang === 'bn' ? 'ভূমিকা অনুযায়ী বাছাই' : 'Filter roster by role'}
                    className="bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-gray-800 dark:text-slate-100 cursor-pointer min-h-[36px]"
                  >
                    <option value="all">{lang === 'bn' ? 'সকল ভূমিকা' : 'All Roles'}</option>
                    <option value="Batsman">{translateRole('Batsman', lang)}</option>
                    <option value="All-rounder">{translateRole('All-rounder', lang)}</option>
                    <option value="Bowler">{translateRole('Bowler', lang)}</option>
                    <option value="Wicketkeeper Batsman">{translateRole('Wicketkeeper', lang)}</option>
                  </select>

                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-800 dark:text-slate-100 min-h-[36px]">
                    <ArrowUpDown className="w-3.5 h-3.5 text-gray-400 shrink-0" aria-hidden="true" />
                    <select
                      value={rosterSort}
                      onChange={(e) => setRosterSort(e.target.value as typeof rosterSort)}
                      aria-label={lang === 'bn' ? 'সাজানোর ক্রম' : 'Sort roster'}
                      className="bg-transparent focus:outline-none cursor-pointer font-bold"
                    >
                      <option value="impact" className="dark:bg-slate-900">
                        {lang === 'bn' ? 'সেরা তারকা' : 'Top Stars'}
                      </option>
                      <option value="runs" className="dark:bg-slate-900">
                        {lang === 'bn' ? 'সর্বাধিক রান' : 'Most Runs'}
                      </option>
                      <option value="wickets" className="dark:bg-slate-900">
                        {lang === 'bn' ? 'সর্বাধিক উইকেট' : 'Most Wickets'}
                      </option>
                      <option value="name" className="dark:bg-slate-900">
                        {lang === 'bn' ? 'নাম (A–Z)' : 'Name (A–Z)'}
                      </option>
                    </select>
                  </label>

                  {(rosterDivision !== 'all' || rosterRole !== 'all' || rosterSort !== 'impact' || rosterQuery.trim()) && (
                    <button
                      type="button"
                      onClick={() => {
                        setRosterDivision('all');
                        setRosterRole('all');
                        setRosterSort('impact');
                        setRosterQuery('');
                      }}
                      className="text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer px-1"
                    >
                      {lang === 'bn' ? 'রিসেট' : 'Reset'}
                    </button>
                  )}
                </div>

                <div
                  className="inline-flex items-center p-0.5 rounded-xl bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                  role="group"
                  aria-label={lang === 'bn' ? 'প্রদর্শনের ধরন' : 'Roster view mode'}
                >
                  <button
                    type="button"
                    aria-pressed={rosterView === 'cards'}
                    onClick={() => setRosterView('cards')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[30px] ${
                      rosterView === 'cards'
                        ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900'
                        : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'কার্ড' : 'Cards'}</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={rosterView === 'table'}
                    onClick={() => setRosterView('table')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[30px] ${
                      rosterView === 'table'
                        ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900'
                        : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    <Table2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'টেবিল' : 'Table'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={`${selectedDistrict}-${rosterDivision}-${rosterRole}-${rosterSort}-${rosterView}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.2 }}
            >
              {filteredRoster.length > 0 ? (
                rosterView === 'table' ? (
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[600px]">
                        <thead>
                          <tr className="border-b border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/50 text-[11px] font-black uppercase tracking-wider text-gray-500 dark:text-slate-400">
                            <th className="py-3 pl-4 pr-3">
                              <button
                                type="button"
                                onClick={() => setRosterSort('name')}
                                className={`inline-flex items-center gap-1 cursor-pointer ${rosterSort === 'name' ? 'text-flag-600 dark:text-emerald-400' : ''}`}
                              >
                                <span>{lang === 'bn' ? 'খেলোয়াড়' : 'Player'}</span>
                                <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </th>
                            <th className="py-3 px-3">{lang === 'bn' ? 'বিভাগ' : 'Division'}</th>
                            <th className="py-3 px-3">{lang === 'bn' ? 'ভূমিকা' : 'Role'}</th>
                            <th className="py-3 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => setRosterSort('runs')}
                                className={`inline-flex items-center gap-1 cursor-pointer ${rosterSort === 'runs' ? 'text-flag-600 dark:text-emerald-400' : ''}`}
                              >
                                <span>{lang === 'bn' ? 'রান' : 'Runs'}</span>
                                <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </th>
                            <th className="py-3 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => setRosterSort('wickets')}
                                className={`inline-flex items-center gap-1 cursor-pointer ${rosterSort === 'wickets' ? 'text-flag-600 dark:text-emerald-400' : ''}`}
                              >
                                <span>{lang === 'bn' ? 'উইকেট' : 'Wkts'}</span>
                                <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </th>
                            <th className="py-3 pl-3 pr-4 text-right">{lang === 'bn' ? 'তুলনা' : 'Compare'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-sm">
                          {filteredRoster.map((player) => {
                            const s = computeCareerDeeperStats(player.statsSummary);
                            const div = getPlayerDivision(player);
                            return (
                              <tr key={player.id} className="hover:bg-gray-50/90 dark:hover:bg-slate-800/40 transition-colors">
                                <td className="py-3 pl-4 pr-3">
                                  <div className="flex items-center gap-3 min-w-0">
                                    <PlayerAvatar name={player.knownAs} imageUrl={player.imageUrl} division={div} size="sm" />
                                    <Link
                                      to={`/players/${player.id}`}
                                      className="font-bold text-gray-900 dark:text-white hover:text-flag-600 dark:hover:text-emerald-400 truncate"
                                    >
                                      {getLocalizedPlayerName(player, lang, 'full')}
                                    </Link>
                                  </div>
                                </td>
                                <td className="py-3 px-3 text-xs font-bold text-gray-600 dark:text-slate-300 whitespace-nowrap">
                                  {div === 'domestic'
                                    ? lang === 'bn'
                                      ? 'ঘরোয়া'
                                      : 'Domestic'
                                    : translateDivisionShort(div, lang)}
                                </td>
                                <td className="py-3 px-3 text-xs text-gray-600 dark:text-slate-300 whitespace-nowrap">
                                  {translateRole(player.role, lang)}
                                </td>
                                <td className="py-3 px-3 text-right font-black tabular-nums text-flag-600 dark:text-emerald-400">
                                  {formatNumber(s.runs, lang)}
                                </td>
                                <td className="py-3 px-3 text-right font-black tabular-nums text-flag-red-600 dark:text-rose-400">
                                  {formatNumber(s.wickets, lang)}
                                </td>
                                <td className="py-3 pl-3 pr-4 text-right">
                                  <Link
                                    to={`/compare?a=${player.id}`}
                                    aria-label={lang === 'bn' ? `${getLocalizedPlayerName(player, lang, 'short')}-কে তুলনা করুন` : `Compare ${player.fullName}`}
                                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-400 text-gray-600 dark:text-slate-300"
                                  >
                                    <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                                  </Link>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                    {filteredRoster.map((player) => (
                      <PlayerCard key={player.id} player={player} />
                    ))}
                  </div>
                )
              ) : players.length > 0 ? (
                <div className="bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-gray-200 dark:border-slate-700 p-12 text-center space-y-3">
                  <p className="text-sm font-semibold text-gray-600 dark:text-slate-300">
                    {lang === 'bn'
                      ? 'এই ফিল্টারে কোনো খেলোয়াড় পাওয়া যায়নি।'
                      : 'No players from this district match those filters.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setRosterDivision('all');
                      setRosterRole('all');
                      setRosterSort('impact');
                      setRosterQuery('');
                    }}
                    className="px-5 py-2.5 bg-flag-500 text-white rounded-xl font-bold text-xs cursor-pointer"
                  >
                    {lang === 'bn' ? 'সব খেলোয়াড় দেখুন' : 'Show all district players'}
                  </button>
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
