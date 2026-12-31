import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpDown,
  Award,
  BookOpen,
  Building2,
  Landmark,
  LayoutGrid,
  MapPin,
  Search,
  Table2,
  Trophy,
  X,
} from 'lucide-react';
import { normalizeBnDigits } from '../services/recordsBookmarks';
import SEOHead from '../components/SEOHead';
import PlayerAvatar from '../components/PlayerAvatar';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  getLocalizedPlayerName,
  localizeStatFigure,
  translateDistrict,
  translateRole,
} from '../i18n/translations';
import { getPlayerDivision, getPlayerRoleCategory } from '../services/players';
import {
  BPL_SEASONS,
  DOMESTIC_COMPETITIONS,
  DOMESTIC_LEGEND_SPOTLIGHTS,
  DOMESTIC_POWERHOUSES,
  DomesticCompetitionId,
  getBplFranchiseTally,
} from '../data/domesticHeritage';

type PillarFilter = 'all' | DomesticCompetitionId;
type BplEraFilter = 'all' | 'early' | 'mid' | 'modern';
type BplSortOrder = 'newest' | 'oldest';
type BplViewMode = 'cards' | 'table';
type DirectorySortKey = 'name' | 'district' | 'legend';
type DirectoryRoleFilter = 'all' | 'Batsman' | 'All-rounder' | 'Bowler' | 'Wicketkeeper Batsman';

function parseLeagueParam(raw: string | null): PillarFilter {
  if (!raw) return 'all';
  const v = raw.trim().toLowerCase();
  if (v === 'bpl' || v === 'dpl' || v === 'ncl' || v === 'bcl') return v;
  return 'all';
}

export default function DomesticPage() {
  const { players } = useData();
  const { lang, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const activePillar: PillarFilter = parseLeagueParam(searchParams.get('league'));
  const urlDistrict = searchParams.get('district') || 'all';
  const [selectedFranchise, setSelectedFranchise] = useState<string>('all');
  const [bplEra, setBplEra] = useState<BplEraFilter>('all');
  const [bplSort, setBplSort] = useState<BplSortOrder>('newest');
  const [bplView, setBplView] = useState<BplViewMode>('cards');
  const [bplQuery, setBplQuery] = useState('');
  const [compareFranchiseA, setCompareFranchiseA] = useState<string>('Comilla Victorians');
  const [compareFranchiseB, setCompareFranchiseB] = useState<string>('Dhaka');
  const [directoryRole, setDirectoryRole] = useState<DirectoryRoleFilter>('all');
  const [directorySort, setDirectorySort] = useState<DirectorySortKey>('name');
  const [directoryQuery, setDirectoryQuery] = useState('');

  const handleSelectPillar = (pillar: PillarFilter) => {
    const next = new URLSearchParams(searchParams);
    if (pillar === 'all') {
      next.delete('league');
    } else {
      next.set('league', pillar);
    }
    setSearchParams(next, { replace: true });
    if (pillar !== 'bpl') {
      setSelectedFranchise('all');
    }
  };

  const handleSelectDistrict = (dist: string) => {
    const next = new URLSearchParams(searchParams);
    if (dist === 'all') {
      next.delete('district');
    } else {
      next.set('district', dist);
    }
    setSearchParams(next, { replace: true });
  };

  const playerLookup = useMemo(() => {
    const map = new Map<string, (typeof players)[number]>();
    players.forEach((p) => map.set(p.id, p));
    return map;
  }, [players]);

  const domesticPlayers = useMemo(() => {
    return players
      .filter((p) => getPlayerDivision(p) === 'domestic')
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [players]);

  const domesticDistricts = useMemo(() => {
    const set = new Set<string>();
    domesticPlayers.forEach((p) => {
      if (p.district && p.district.trim()) set.add(p.district.trim());
    });
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [domesticPlayers]);

  const bplTally = useMemo(() => getBplFranchiseTally(), []);

  const visibleCompetitions = useMemo(() => {
    if (activePillar === 'all') return DOMESTIC_COMPETITIONS;
    return DOMESTIC_COMPETITIONS.filter((c) => c.id === activePillar);
  }, [activePillar]);

  const visibleBplSeasons = useMemo(() => {
    const q = normalizeBnDigits(bplQuery.trim()).toLowerCase();
    const filtered = BPL_SEASONS.filter((s) => {
      if (selectedFranchise !== 'all' && s.franchiseGroup !== selectedFranchise) return false;
      if (bplEra === 'early' && s.year > 2016) return false;
      if (bplEra === 'mid' && (s.year < 2017 || s.year > 2020)) return false;
      if (bplEra === 'modern' && s.year < 2021) return false;
      if (!q) return true;
      return (
        s.championEn.toLowerCase().includes(q) ||
        s.championBn.toLowerCase().includes(q) ||
        s.runnerUpEn.toLowerCase().includes(q) ||
        s.runnerUpBn.toLowerCase().includes(q) ||
        s.captainEn.toLowerCase().includes(q) ||
        s.captainBn.toLowerCase().includes(q) ||
        s.pottEn.toLowerCase().includes(q) ||
        s.pottBn.toLowerCase().includes(q) ||
        normalizeBnDigits(s.seasonLabel).toLowerCase().includes(q) ||
        String(s.year).includes(q)
      );
    });
    return [...filtered].sort((a, b) =>
      bplSort === 'oldest' ? a.edition - b.edition : b.edition - a.edition
    );
  }, [selectedFranchise, bplEra, bplSort, bplQuery]);

  const bplFranchiseCompare = useMemo(() => {
    const getGroupKey = (franchiseEn: string) =>
      franchiseEn.startsWith('Dhaka')
        ? 'Dhaka'
        : franchiseEn.startsWith('Rajshahi')
          ? 'Rajshahi'
          : franchiseEn;
    const cityTokenFor = (name: string): string[] => {
      const lower = name.toLowerCase();
      if (lower.includes('comilla') || lower.includes('cumilla')) return ['comilla', 'cumilla'];
      if (lower.includes('barishal') || lower.includes('barisal')) return ['barishal', 'barisal'];
      if (lower.includes('dhaka')) return ['dhaka'];
      if (lower.includes('rangpur')) return ['rangpur'];
      if (lower.includes('rajshahi')) return ['rajshahi'];
      if (lower.includes('chattogram') || lower.includes('chittagong')) return ['chattogram', 'chittagong'];
      if (lower.includes('sylhet')) return ['sylhet'];
      return [lower.split(' ')[0]];
    };
    const summarize = (groupKey: string) => {
      const entry = bplTally.find((item) => getGroupKey(item.franchiseEn) === groupKey);
      const titlesList = BPL_SEASONS.filter((s) => s.franchiseGroup === groupKey);
      const tokens = cityTokenFor(groupKey);
      const runnerUps = BPL_SEASONS.filter((s) => {
        const lower = s.runnerUpEn.toLowerCase();
        return tokens.some((tok) => lower.includes(tok));
      }).length;
      return {
        key: groupKey,
        nameEn: entry?.franchiseEn || groupKey,
        nameBn: entry?.franchiseBn || groupKey,
        titles: titlesList.length,
        runnerUps,
        finals: titlesList.length + runnerUps,
        years: titlesList
          .map((s) => s.year)
          .sort((a, b) => a - b),
      };
    };
    const options = bplTally.map((item) => ({
      key: getGroupKey(item.franchiseEn),
      labelEn: item.franchiseEn,
      labelBn: item.franchiseBn,
      titles: item.titles,
    }));
    const validA = options.some((o) => o.key === compareFranchiseA)
      ? compareFranchiseA
      : options[0]?.key || '';
    const validB = options.some((o) => o.key === compareFranchiseB)
      ? compareFranchiseB
      : options[1]?.key || options[0]?.key || '';
    return {
      options,
      a: summarize(validA),
      b: summarize(validB),
    };
  }, [bplTally, compareFranchiseA, compareFranchiseB]);

  const visiblePowerhouses = useMemo(() => {
    if (activePillar === 'bpl') return [];
    if (activePillar === 'all') return DOMESTIC_POWERHOUSES;
    return DOMESTIC_POWERHOUSES.filter((p) => p.competition === activePillar);
  }, [activePillar]);

  const visibleLegends = useMemo(() => {
    if (activePillar === 'all') return DOMESTIC_LEGEND_SPOTLIGHTS;
    return DOMESTIC_LEGEND_SPOTLIGHTS.filter((item) => item.competitions.includes(activePillar));
  }, [activePillar]);

  const legendIdSet = useMemo(
    () => new Set(DOMESTIC_LEGEND_SPOTLIGHTS.map((item) => item.playerId)),
    []
  );

  const filteredDomesticDirectory = useMemo(() => {
    const q = normalizeBnDigits(directoryQuery.trim()).toLowerCase();
    const list = domesticPlayers.filter((p) => {
      if (directoryRole !== 'all' && getPlayerRoleCategory(p.role) !== directoryRole) {
        return false;
      }
      if (urlDistrict !== 'all' && (p.district || '').trim() !== urlDistrict) {
        return false;
      }
      if (!q) return true;
      const localizedName = getLocalizedPlayerName(p, 'bn', 'full').toLowerCase();
      const localizedDist = p.district ? translateDistrict(p.district, 'bn').toLowerCase() : '';
      const localizedRole = translateRole(p.role, 'bn').toLowerCase();
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.knownAs.toLowerCase().includes(q) ||
        localizedName.includes(q) ||
        (p.district || '').toLowerCase().includes(q) ||
        localizedDist.includes(q) ||
        p.role.toLowerCase().includes(q) ||
        localizedRole.includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (directorySort === 'legend') {
        const la = legendIdSet.has(a.id) ? 1 : 0;
        const lb = legendIdSet.has(b.id) ? 1 : 0;
        if (lb !== la) return lb - la;
      }
      if (directorySort === 'district') {
        const cmp = (a.district || 'ZZZ').localeCompare(b.district || 'ZZZ');
        if (cmp !== 0) return cmp;
      }
      return a.fullName.localeCompare(b.fullName);
    });
  }, [domesticPlayers, directoryRole, urlDistrict, directoryQuery, directorySort, legendIdSet]);

  const pillarTabs: { key: PillarFilter; label: string }[] = [
    { key: 'all', label: t.domesticHub.tabAll },
    { key: 'bpl', label: t.domesticHub.tabBpl },
    { key: 'dpl', label: t.domesticHub.tabDpl },
    { key: 'ncl', label: t.domesticHub.tabNcl },
    { key: 'bcl', label: t.domesticHub.tabBcl },
  ];

  const roleTabs: { key: DirectoryRoleFilter; label: string }[] = [
    { key: 'all', label: t.domesticHub.allRoles },
    { key: 'Batsman', label: translateRole('Batsman', lang) },
    { key: 'All-rounder', label: translateRole('All-rounder', lang) },
    { key: 'Bowler', label: translateRole('Bowler', lang) },
    { key: 'Wicketkeeper Batsman', label: translateRole('Wicketkeeper', lang) },
  ];

  const formatYear = (year: number) =>
    lang === 'bn' ? year.toLocaleString('bn-BD', { useGrouping: false }) : String(year);

  const getCompShortLabel = (id: DomesticCompetitionId): string => {
    if (lang === 'en') return id.toUpperCase();
    if (id === 'bpl') return 'বিপিএল';
    if (id === 'dpl') return 'ডিপিএল';
    if (id === 'ncl') return 'এনসিএল';
    return 'বিসিএল';
  };

  return (
    <div className="bg-gray-50 dark:bg-slate-950 min-h-screen pb-20">
      <SEOHead title={t.domesticHub.seoTitle} description={t.domesticHub.seoDesc} />

      {/* Institutional Hero Header */}
      <section className="bg-flag-500 dark:bg-[#043628] text-white py-14 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-widest text-flag-gold-400 mb-3 flex items-center gap-2">
              <Landmark className="w-4 h-4" aria-hidden="true" />
              <span>{t.domesticHub.badge}</span>
            </p>
            <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-tight mb-4 text-balance">
              {t.domesticHub.titlePrefix}{' '}
              <span className="text-flag-gold-400">{t.domesticHub.titleHighlight}</span>
            </h1>
            <p className="text-white/85 text-base md:text-lg leading-relaxed mb-7 max-w-2xl">
              {t.domesticHub.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/tournaments"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-sm font-bold text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Trophy className="w-4 h-4" aria-hidden="true" />
                <span>{t.domesticHub.viewTournamentsBtn}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/venues"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-sm font-bold text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Building2 className="w-4 h-4" aria-hidden="true" />
                <span>{t.domesticHub.viewVenuesBtn}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {/* Operational Summary Strip */}
        <dl className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-gray-200 dark:divide-slate-800 tabular-nums">
          <div className="p-5 text-center">
            <dd className="text-3xl font-black text-amber-600 dark:text-amber-400">
              {formatNumber(BPL_SEASONS.length, lang)}
            </dd>
            <dt className="text-xs font-semibold text-gray-500 dark:text-slate-400 mt-1">
              {t.domesticHub.statBplEditions}
            </dt>
          </div>
          <div className="p-5 text-center">
            <dd className="text-3xl font-black text-gray-900 dark:text-slate-100">
              {formatYear(1974)}
            </dd>
            <dt className="text-xs font-semibold text-gray-500 dark:text-slate-400 mt-1">
              {t.domesticHub.statDplOrigin}
            </dt>
          </div>
          <div className="p-5 text-center">
            <dd className="text-3xl font-black text-flag-600 dark:text-emerald-400">
              {formatNumber(8, lang)}
            </dd>
            <dt className="text-xs font-semibold text-gray-500 dark:text-slate-400 mt-1">
              {t.domesticHub.statNclDivisions}
            </dt>
          </div>
          <div className="p-5 text-center">
            <dd className="text-3xl font-black text-gray-900 dark:text-slate-100">
              {formatNumber(domesticPlayers.length, lang)}
            </dd>
            <dt className="text-xs font-semibold text-gray-500 dark:text-slate-400 mt-1">
              {t.domesticHub.statDomesticCatalog}
            </dt>
          </div>
        </dl>

        {/* Interactive Competition Filter Bar + Quick Section Jump */}
        <div className="space-y-3">
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-2 flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label={t.domesticHub.pillarsHeading}
          >
            {pillarTabs.map((tab) => {
              const active = activePillar === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleSelectPillar(tab.key)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
                    active
                      ? 'bg-flag-500 text-white shadow-xs'
                      : 'text-gray-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <nav
            aria-label={lang === 'bn' ? 'দ্রুত নেভিগেশন' : 'Quick jump links'}
            className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold"
          >
            {(activePillar === 'all' || activePillar === 'bpl') && (
              <a
                href="#bpl-champions"
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-700 dark:text-slate-300 hover:border-flag-500 dark:hover:border-emerald-500 whitespace-nowrap shrink-0 transition-colors"
              >
                {lang === 'bn' ? 'বিপিএল চ্যাম্পিয়নস' : 'BPL Honour Roll'}
              </a>
            )}
            <a
              href="#domestic-legends"
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-700 dark:text-slate-300 hover:border-flag-500 dark:hover:border-emerald-500 whitespace-nowrap shrink-0 transition-colors"
            >
              {lang === 'bn' ? 'ঘরোয়া কিংবদন্তি' : 'Legends'}
            </a>
            <a
              href="#domestic-archive"
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-700 dark:text-slate-300 hover:border-flag-500 dark:hover:border-emerald-500 whitespace-nowrap shrink-0 transition-colors"
            >
              {lang === 'bn' ? 'খেলোয়াড় আর্কাইভ' : 'Player Archive'}
            </a>
          </nav>
        </div>

        {/* Section 1: Four Pillars of Bangladesh Domestic Cricket */}
        <section className="space-y-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-slate-100 tracking-tight">
              {t.domesticHub.pillarsHeading}
            </h2>
            <p className="text-sm sm:text-base text-gray-600 dark:text-slate-300 mt-1 max-w-3xl leading-relaxed">
              {t.domesticHub.pillarsSubtitle}
            </p>
          </div>

          <div
            className={`grid grid-cols-1 ${
              visibleCompetitions.length > 1 ? 'lg:grid-cols-2' : ''
            } gap-6`}
          >
            {visibleCompetitions.map((comp) => (
              <article
                key={comp.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 sm:p-7 flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-bold text-flag-600 dark:text-emerald-400 tabular-nums">
                      {getCompShortLabel(comp.id)} · {t.domesticHub.foundedLabel}{' '}
                      {formatYear(comp.foundedYear)} · {lang === 'bn' ? comp.formatBn : comp.formatEn}
                    </p>
                    <h3 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-slate-100 tracking-tight mt-1">
                      {lang === 'bn' ? comp.nameBn : comp.nameEn}
                    </h3>
                    <p className="text-xs sm:text-sm font-semibold text-gray-500 dark:text-slate-400 mt-1">
                      {lang === 'bn' ? comp.taglineBn : comp.taglineEn}
                    </p>
                  </div>

                  <p className="text-sm text-gray-700 dark:text-slate-300 leading-relaxed">
                    {lang === 'bn' ? comp.overviewBn : comp.overviewEn}
                  </p>

                  {/* Accession-style Metadata Grid */}
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 pt-4 border-t border-gray-100 dark:border-slate-800 text-xs">
                    <div>
                      <dt className="font-semibold text-gray-500 dark:text-slate-400">
                        {t.domesticHub.teamsLabel}
                      </dt>
                      <dd className="font-bold text-gray-900 dark:text-slate-100 mt-0.5">
                        {lang === 'bn' ? comp.teamsCountBn : comp.teamsCountEn}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-gray-500 dark:text-slate-400">
                        {t.domesticHub.mostSuccessfulLabel}
                      </dt>
                      <dd className="font-bold text-amber-700 dark:text-amber-400 mt-0.5">
                        {lang === 'bn' ? comp.mostSuccessfulBn : comp.mostSuccessfulEn}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="font-semibold text-gray-500 dark:text-slate-400">
                        {t.domesticHub.pathwayLabel}
                      </dt>
                      <dd className="text-gray-700 dark:text-slate-300 mt-0.5 leading-relaxed">
                        {lang === 'bn' ? comp.pathwayRoleBn : comp.pathwayRoleEn}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="font-semibold text-gray-500 dark:text-slate-400">
                        {t.domesticHub.rivalryLabel}
                      </dt>
                      <dd className="font-semibold text-gray-800 dark:text-slate-200 mt-0.5">
                        {lang === 'bn' ? comp.iconicRivalryBn : comp.iconicRivalryEn}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Linked Notable Performers */}
                <div className="pt-4 border-t border-gray-100 dark:border-slate-800">
                  <p className="text-xs font-bold text-gray-500 dark:text-slate-400 mb-2">
                    {t.domesticHub.featuredTigersLabel}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-bold">
                    {comp.featuredPlayerIds.map((pid, idx) => {
                      const p = playerLookup.get(pid);
                      if (!p) return null;
                      return (
                        <React.Fragment key={pid}>
                          {idx > 0 && (
                            <span className="text-gray-300 dark:text-slate-700" aria-hidden="true">
                              ·
                            </span>
                          )}
                          <Link
                            to={`/players/${p.id}`}
                            className="text-flag-600 dark:text-emerald-400 hover:underline"
                          >
                            {getLocalizedPlayerName(p, lang, 'short')}
                          </Link>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Section 2: BPL Champions Honour Roll (2012–2025) */}
        {(activePillar === 'all' || activePillar === 'bpl') && (
          <section id="bpl-champions" className="scroll-mt-24 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-slate-100 tracking-tight flex items-center gap-2.5">
                  <Trophy className="w-6 h-6 text-amber-500 shrink-0" aria-hidden="true" />
                  <span>{t.domesticHub.bplRollHeading}</span>
                </h2>
                <p className="text-sm sm:text-base text-gray-600 dark:text-slate-300 mt-1 max-w-3xl leading-relaxed">
                  {t.domesticHub.bplRollSubtitle}
                </p>
              </div>
            </div>

            {/* Franchise Trophy Tally Interactive Filter Bar */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                  {t.domesticHub.bplTallyTitle}
                </h3>
                {selectedFranchise !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedFranchise('all')}
                    className="text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    {t.domesticHub.clearFilter}
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t.domesticHub.bplTallyTitle}>
                <button
                  type="button"
                  onClick={() => setSelectedFranchise('all')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                    selectedFranchise === 'all'
                      ? 'bg-gray-900 dark:bg-emerald-500 text-white dark:text-slate-950'
                      : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {t.domesticHub.filterAllFranchises} ({formatNumber(BPL_SEASONS.length, lang)})
                </button>
                {bplTally.map((item) => {
                  const groupKey =
                    item.franchiseEn.startsWith('Dhaka')
                      ? 'Dhaka'
                      : item.franchiseEn.startsWith('Rajshahi')
                        ? 'Rajshahi'
                        : item.franchiseEn;
                  const active = selectedFranchise === groupKey;
                  const unit =
                    item.titles === 1 ? t.domesticHub.titleUnitSingle : t.domesticHub.titlesUnit;
                  return (
                    <button
                      key={item.franchiseEn}
                      type="button"
                      onClick={() => setSelectedFranchise(active ? 'all' : groupKey)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                        active
                          ? 'bg-flag-500 text-white'
                          : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {lang === 'bn' ? item.franchiseBn : item.franchiseEn} ·{' '}
                      {formatNumber(item.titles, lang)} {unit}
                    </button>
                  );
                })}
              </div>
              {/* Era Filter, Season Search, Sort & View Mode */}
              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  role="group"
                  aria-label={lang === 'bn' ? 'বিপিএল সময়কাল ফিল্টার' : 'Filter BPL by era'}
                >
                  {(
                    [
                      { id: 'all', en: 'All Seasons', bn: 'সব আসর' },
                      { id: 'early', en: '2012–2016', bn: '২০১২–২০১৬' },
                      { id: 'mid', en: '2017–2020', bn: '২০১৭–২০২০' },
                      { id: 'modern', en: '2021–2025', bn: '২০২১–২০২৫' },
                    ] as const
                  ).map((era) => (
                    <button
                      key={era.id}
                      type="button"
                      aria-pressed={bplEra === era.id}
                      onClick={() => setBplEra(era.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] ${
                        bplEra === era.id
                          ? 'bg-flag-500 text-white'
                          : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {lang === 'bn' ? era.bn : era.en}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 sm:w-60 sm:flex-initial">
                    <Search
                      className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={bplQuery}
                      onChange={(e) => setBplQuery(e.target.value)}
                      placeholder={
                        lang === 'bn'
                          ? 'দল, অধিনায়ক বা সেরা খেলোয়াড়...'
                          : 'Search team, captain, or POTT...'
                      }
                      aria-label={lang === 'bn' ? 'বিপিএল আসর খুঁজুন' : 'Search BPL seasons'}
                      className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-slate-100 placeholder-gray-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-flag-500/25 min-h-[36px]"
                    />
                    {bplQuery && (
                      <button
                        type="button"
                        onClick={() => setBplQuery('')}
                        aria-label={t.domesticHub.clearFilter}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setBplSort((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-800 dark:text-slate-200 hover:border-flag-500/60 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>
                      {bplSort === 'newest'
                        ? lang === 'bn'
                          ? 'নতুন → পুরাতন'
                          : 'Newest First'
                        : lang === 'bn'
                          ? 'পুরাতন → নতুন'
                          : 'Oldest First'}
                    </span>
                  </button>

                  <div
                    className="inline-flex items-center p-0.5 rounded-xl bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                    role="group"
                    aria-label={lang === 'bn' ? 'প্রদর্শনের ধরন' : 'BPL view mode'}
                  >
                    <button
                      type="button"
                      aria-pressed={bplView === 'cards'}
                      onClick={() => setBplView('cards')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer min-h-[30px] ${
                        bplView === 'cards'
                          ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900'
                          : 'text-gray-600 dark:text-slate-300'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'কার্ড' : 'Cards'}</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={bplView === 'table'}
                      onClick={() => setBplView('table')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer min-h-[30px] ${
                        bplView === 'table'
                          ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900'
                          : 'text-gray-600 dark:text-slate-300'
                      }`}
                    >
                      <Table2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'টেবিল' : 'Table'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Franchise Head-to-Head Comparison Card */}
            {bplFranchiseCompare.options.length >= 2 && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-flag-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {lang === 'bn'
                        ? 'বিপিএল ফ্র্যাঞ্চাইজি বনাম ফ্র্যাঞ্চাইজি তুলনা'
                        : 'BPL FRANCHISE HEAD-TO-HEAD'}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const prevA = bplFranchiseCompare.a.key;
                      const prevB = bplFranchiseCompare.b.key;
                      setCompareFranchiseA(prevB);
                      setCompareFranchiseB(prevA);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-slate-800 text-xs font-bold text-gray-700 dark:text-slate-200 cursor-pointer min-h-[30px]"
                  >
                    <ArrowLeftRight className="w-3 h-3" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'অদলবদল' : 'Swap'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={bplFranchiseCompare.a.key}
                    onChange={(e) => setCompareFranchiseA(e.target.value)}
                    aria-label={lang === 'bn' ? 'প্রথম ফ্র্যাঞ্চাইজি' : 'First franchise'}
                    className="w-full min-h-[38px] px-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-flag-500/35 dark:border-emerald-500/40 text-xs sm:text-sm font-black text-gray-900 dark:text-white cursor-pointer"
                  >
                    {bplFranchiseCompare.options.map((opt) => (
                      <option key={opt.key} value={opt.key} className="dark:bg-slate-900">
                        {lang === 'bn' ? opt.labelBn : opt.labelEn} ({formatNumber(opt.titles, lang)})
                      </option>
                    ))}
                  </select>
                  <select
                    value={bplFranchiseCompare.b.key}
                    onChange={(e) => setCompareFranchiseB(e.target.value)}
                    aria-label={lang === 'bn' ? 'দ্বিতীয় ফ্র্যাঞ্চাইজি' : 'Second franchise'}
                    className="w-full min-h-[38px] px-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-500/35 dark:border-amber-500/40 text-xs sm:text-sm font-black text-gray-900 dark:text-white cursor-pointer"
                  >
                    {bplFranchiseCompare.options.map((opt) => (
                      <option key={opt.key} value={opt.key} className="dark:bg-slate-900">
                        {lang === 'bn' ? opt.labelBn : opt.labelEn} ({formatNumber(opt.titles, lang)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center tabular-nums">
                  {[
                    {
                      en: 'Titles',
                      bn: 'শিরোপা',
                      a: bplFranchiseCompare.a.titles,
                      b: bplFranchiseCompare.b.titles,
                    },
                    {
                      en: 'Runners-Up',
                      bn: 'রানার্স-আপ',
                      a: bplFranchiseCompare.a.runnerUps,
                      b: bplFranchiseCompare.b.runnerUps,
                    },
                    {
                      en: 'Total Finals',
                      bn: 'মোট ফাইনাল',
                      a: bplFranchiseCompare.a.finals,
                      b: bplFranchiseCompare.b.finals,
                    },
                  ].map((stat) => (
                    <div
                      key={stat.en}
                      className="rounded-xl bg-gray-50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-800 p-3"
                    >
                      <div className="text-[11px] font-bold text-gray-500 dark:text-slate-400 mb-1">
                        {lang === 'bn' ? stat.bn : stat.en}
                      </div>
                      <div className="flex items-center justify-center gap-2 text-lg font-black">
                        <span className="text-flag-600 dark:text-emerald-400">
                          {formatNumber(stat.a, lang)}
                        </span>
                        <span className="text-xs font-bold text-gray-300 dark:text-slate-600">
                          vs
                        </span>
                        <span className="text-amber-700 dark:text-amber-400">
                          {formatNumber(stat.b, lang)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Season-by-Season Honour Roll (Cards or Compact Table) */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 divide-y divide-gray-100 dark:divide-slate-800 overflow-hidden">
              {visibleBplSeasons.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <p className="text-sm font-medium text-gray-500 dark:text-slate-400">
                    {lang === 'bn'
                      ? 'এই ফিল্টারে কোনো বিপিএল আসর পাওয়া যায়নি।'
                      : 'No BPL seasons matched your filters.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFranchise('all');
                      setBplEra('all');
                      setBplQuery('');
                    }}
                    className="text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    {t.domesticHub.clearFilter}
                  </button>
                </div>
              ) : bplView === 'table' ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[680px]">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/50 text-[11px] font-black uppercase tracking-wider text-gray-500 dark:text-slate-400">
                        <th className="py-3 pl-5 pr-3">{lang === 'bn' ? 'আসর' : 'Season'}</th>
                        <th className="py-3 px-3">{lang === 'bn' ? 'চ্যাম্পিয়ন' : 'Champion'}</th>
                        <th className="py-3 px-3">{lang === 'bn' ? 'রানার্স-আপ' : 'Runner-Up'}</th>
                        <th className="py-3 px-3">{t.domesticHub.colCaptain}</th>
                        <th className="py-3 px-3">{t.domesticHub.colPott}</th>
                        <th className="py-3 pl-3 pr-5">{lang === 'bn' ? 'ব্যবধান' : 'Margin'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-xs sm:text-sm">
                      {visibleBplSeasons.map((season) => (
                        <tr key={season.edition} className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="py-3 pl-5 pr-3 font-black text-flag-600 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                            {lang === 'bn'
                              ? localizeStatFigure(season.seasonLabel, lang)
                              : season.seasonLabel}
                          </td>
                          <td className="py-3 px-3 font-extrabold text-gray-900 dark:text-white whitespace-nowrap">
                            {lang === 'bn' ? season.championBn : season.championEn}
                          </td>
                          <td className="py-3 px-3 text-gray-600 dark:text-slate-300 whitespace-nowrap">
                            {lang === 'bn' ? season.runnerUpBn : season.runnerUpEn}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            {season.captainId && playerLookup.has(season.captainId) ? (
                              <Link
                                to={`/players/${season.captainId}`}
                                className="font-bold text-flag-600 dark:text-emerald-400 hover:underline"
                              >
                                {lang === 'bn' ? season.captainBn : season.captainEn}
                              </Link>
                            ) : (
                              <span>{lang === 'bn' ? season.captainBn : season.captainEn}</span>
                            )}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            {season.pottId && playerLookup.has(season.pottId) ? (
                              <Link
                                to={`/players/${season.pottId}`}
                                className="font-bold text-amber-700 dark:text-amber-400 hover:underline"
                              >
                                {lang === 'bn' ? season.pottBn : season.pottEn}
                              </Link>
                            ) : (
                              <span>{lang === 'bn' ? season.pottBn : season.pottEn}</span>
                            )}
                          </td>
                          <td className="py-3 pl-3 pr-5 text-xs text-gray-500 dark:text-slate-400 whitespace-nowrap">
                            {lang === 'bn' ? season.marginBn : season.marginEn}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
              visibleBplSeasons.map((season) => (
                <div
                  key={season.edition}
                  className="p-5 sm:p-6 hover:bg-gray-50/60 dark:hover:bg-slate-800/35 transition-colors"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-xs text-gray-500 dark:text-slate-400 tabular-nums">
                        <span className="font-black text-flag-600 dark:text-emerald-400">
                          {lang === 'bn'
                            ? `বিপিএল ${localizeStatFigure(season.seasonLabel, lang)}`
                            : `BPL ${season.seasonLabel}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {lang === 'bn'
                            ? `${formatNumber(season.edition, lang)}ম আসর`
                            : `Edition #${season.edition}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{lang === 'bn' ? season.marginBn : season.marginEn}</span>
                      </div>

                      <h3 className="text-lg sm:text-xl font-black text-gray-900 dark:text-slate-100 tracking-tight">
                        {lang === 'bn' ? season.championBn : season.championEn}{' '}
                        <span className="font-semibold text-gray-400 dark:text-slate-500 text-sm">
                          {lang === 'bn' ? 'বনাম' : 'def.'}{' '}
                          {lang === 'bn' ? season.runnerUpBn : season.runnerUpEn}
                        </span>
                      </h3>

                      <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                        {lang === 'bn' ? season.highlightBn : season.highlightEn}
                      </p>
                    </div>

                    {/* Captain & Player of Tournament Metadata */}
                    <dl className="grid grid-cols-2 lg:grid-cols-1 gap-3 lg:w-64 shrink-0 text-xs pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-l border-gray-100 dark:border-slate-800 lg:pl-6">
                      <div>
                        <dt className="font-semibold text-gray-500 dark:text-slate-400">
                          {t.domesticHub.colCaptain}
                        </dt>
                        <dd className="font-bold text-gray-900 dark:text-slate-100 mt-0.5">
                          {season.captainId && playerLookup.has(season.captainId) ? (
                            <Link
                              to={`/players/${season.captainId}`}
                              className="text-flag-600 dark:text-emerald-400 hover:underline"
                            >
                              {lang === 'bn' ? season.captainBn : season.captainEn}
                            </Link>
                          ) : (
                            <span>{lang === 'bn' ? season.captainBn : season.captainEn}</span>
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-gray-500 dark:text-slate-400">
                          {t.domesticHub.colPott}
                        </dt>
                        <dd className="font-bold text-gray-900 dark:text-slate-100 mt-0.5">
                          {season.pottId && playerLookup.has(season.pottId) ? (
                            <Link
                              to={`/players/${season.pottId}`}
                              className="text-flag-600 dark:text-emerald-400 hover:underline"
                            >
                              {lang === 'bn' ? season.pottBn : season.pottEn}
                            </Link>
                          ) : (
                            <span>{lang === 'bn' ? season.pottBn : season.pottEn}</span>
                          )}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* Key Local Stars */}
                  {season.keyPlayerIds.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-100 dark:border-slate-800/80 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                      <span className="font-semibold text-gray-500 dark:text-slate-400">
                        {t.domesticHub.keyStarsLabel}:
                      </span>
                      {season.keyPlayerIds.map((pid, idx) => {
                        const p = playerLookup.get(pid);
                        if (!p) return null;
                        return (
                          <React.Fragment key={pid}>
                            {idx > 0 && (
                              <span className="text-gray-300 dark:text-slate-700" aria-hidden="true">
                                ·
                              </span>
                            )}
                            <Link
                              to={`/players/${p.id}`}
                              className="font-bold text-gray-800 dark:text-slate-200 hover:text-flag-600 dark:hover:text-emerald-400 hover:underline"
                            >
                              {getLocalizedPlayerName(p, lang, 'short')}
                            </Link>
                          </React.Fragment>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))
              )}
            </div>
          </section>
        )}

        {/* Section 3: DPL, NCL & BCL Dynasties */}
        {visiblePowerhouses.length > 0 && (
          <section className="space-y-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-slate-100 tracking-tight">
                {t.domesticHub.traditionalHeading}
              </h2>
              <p className="text-sm sm:text-base text-gray-600 dark:text-slate-300 mt-1 max-w-3xl leading-relaxed">
                {t.domesticHub.traditionalSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {visiblePowerhouses.map((club) => (
                <article
                  key={club.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold text-flag-600 dark:text-emerald-400 tabular-nums">
                      {getCompShortLabel(club.competition)} ·{' '}
                      {lang === 'bn' ? club.eraNoteBn : club.eraNoteEn}
                    </p>
                    <h3 className="text-lg sm:text-xl font-black text-gray-900 dark:text-slate-100 tracking-tight">
                      {lang === 'bn' ? club.nameBn : club.nameEn}
                    </h3>
                    <p className="text-xs font-bold text-amber-700 dark:text-amber-400">
                      {lang === 'bn' ? club.titlesBn : club.titlesEn}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
                      {lang === 'bn' ? club.legacyBn : club.legacyEn}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                    <span className="font-semibold text-gray-500 dark:text-slate-400">
                      {t.domesticHub.featuredTigersLabel}:
                    </span>
                    {club.notablePlayerIds.map((pid, idx) => {
                      const p = playerLookup.get(pid);
                      if (!p) return null;
                      return (
                        <React.Fragment key={pid}>
                          {idx > 0 && (
                            <span className="text-gray-300 dark:text-slate-700" aria-hidden="true">
                              ·
                            </span>
                          )}
                          <Link
                            to={`/players/${p.id}`}
                            className="font-bold text-flag-600 dark:text-emerald-400 hover:underline"
                          >
                            {getLocalizedPlayerName(p, lang, 'short')}
                          </Link>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Section 4: Domestic Legends Spotlight */}
        <section id="domestic-legends" className="scroll-mt-24 space-y-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-slate-100 tracking-tight flex items-center gap-2.5">
              <Award className="w-6 h-6 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{t.domesticHub.legendsHeading}</span>
            </h2>
            <p className="text-sm sm:text-base text-gray-600 dark:text-slate-300 mt-1 max-w-3xl leading-relaxed">
              {t.domesticHub.legendsSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleLegends.map((legend) => {
              const p = playerLookup.get(legend.playerId);
              if (!p) return null;
              const name = getLocalizedPlayerName(p, lang, 'full');
              return (
                <article
                  key={legend.playerId}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-4 hover:border-flag-300 dark:hover:border-emerald-700 transition-colors"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-start gap-4">
                      <Link to={`/players/${p.id}`} className="shrink-0">
                        <PlayerAvatar
                          name={p.fullName}
                          imageUrl={p.imageUrl}
                          division={getPlayerDivision(p)}
                          size="md"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-flag-600 dark:text-emerald-400">
                          {legend.competitions.map((c) => getCompShortLabel(c)).join(' · ')}
                        </p>
                        <Link
                          to={`/players/${p.id}`}
                          className="text-lg font-black text-gray-900 dark:text-slate-100 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors block truncate mt-0.5"
                        >
                          {name}
                        </Link>
                        <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                          {translateRole(p.role, lang)}
                          {p.district ? ` · ${translateDistrict(p.district, lang)}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-gray-100 dark:border-slate-800 space-y-1">
                      <p className="text-sm font-black text-amber-700 dark:text-amber-400 tabular-nums">
                        {lang === 'bn' ? legend.headlineStatBn : legend.headlineStatEn}
                      </p>
                      <p className="text-xs font-bold text-gray-800 dark:text-slate-200">
                        {lang === 'bn' ? legend.titleBn : legend.titleEn}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-slate-400">
                        {lang === 'bn' ? legend.teamsBn : legend.teamsEn}
                      </p>
                    </div>

                    <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
                      {lang === 'bn' ? legend.storyBn : legend.storyEn}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end">
                    <Link
                      to={`/players/${p.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      <span>{t.common.viewFullProfile}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Section 5: Domestic Circuit Player Archive (All 42 Domestic Profiles in Catalog) */}
        <section id="domestic-archive" className="scroll-mt-24 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-slate-100 tracking-tight flex items-center gap-2.5">
                <BookOpen className="w-6 h-6 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span>{t.domesticHub.directoryHeading}</span>
              </h2>
              <p className="text-sm sm:text-base text-gray-600 dark:text-slate-300 mt-1 max-w-3xl leading-relaxed">
                {t.domesticHub.directorySubtitle}
              </p>
            </div>
            <p className="text-xs font-bold text-gray-500 dark:text-slate-400 tabular-nums shrink-0">
              {formatNumber(filteredDomesticDirectory.length, lang)} /{' '}
              {formatNumber(domesticPlayers.length, lang)} {t.common.players}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t.domesticHub.allRoles}>
                {roleTabs.map((tab) => {
                  const active = directoryRole === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setDirectoryRole(tab.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-gray-900 dark:bg-emerald-500 text-white dark:text-slate-950'
                          : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full md:w-72 shrink-0">
                <Search
                  className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={directoryQuery}
                  onChange={(e) => setDirectoryQuery(e.target.value)}
                  placeholder={t.domesticHub.searchPlaceholder}
                  className="w-full pl-9 pr-8 py-2 text-sm bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-flag-500/25 dark:focus:ring-emerald-400/25 focus:border-flag-500 dark:focus:border-emerald-400"
                />
                {directoryQuery && (
                  <button
                    type="button"
                    onClick={() => setDirectoryQuery('')}
                    aria-label={t.domesticHub.clearFilter}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Secondary Filter Row: District & Sort */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-700 dark:text-slate-200 min-h-[38px]">
                  <MapPin className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                  <select
                    value={urlDistrict}
                    onChange={(e) => handleSelectDistrict(e.target.value)}
                    aria-label={lang === 'bn' ? 'জেলা অনুযায়ী বাছাই' : 'Filter by district'}
                    className="bg-transparent focus:outline-none cursor-pointer pr-1 font-bold"
                  >
                    <option value="all" className="dark:bg-slate-900">
                      {lang === 'bn' ? 'সকল জেলা' : 'All Districts'}
                    </option>
                    {domesticDistricts.map((dist) => (
                      <option key={dist} value={dist} className="dark:bg-slate-900">
                        {translateDistrict(dist, lang)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-700 dark:text-slate-200 min-h-[38px]">
                  <ArrowUpDown className="w-3.5 h-3.5 text-gray-400 shrink-0" aria-hidden="true" />
                  <select
                    value={directorySort}
                    onChange={(e) => setDirectorySort(e.target.value as DirectorySortKey)}
                    aria-label={lang === 'bn' ? 'সাজানোর ক্রম' : 'Sort directory'}
                    className="bg-transparent focus:outline-none cursor-pointer pr-1 font-bold"
                  >
                    <option value="name" className="dark:bg-slate-900">
                      {lang === 'bn' ? 'নাম (A–Z)' : 'Name (A–Z)'}
                    </option>
                    <option value="district" className="dark:bg-slate-900">
                      {lang === 'bn' ? 'জেলা অনুযায়ী' : 'By District'}
                    </option>
                    <option value="legend" className="dark:bg-slate-900">
                      {lang === 'bn' ? 'কিংবদন্তি আগে' : 'Legends First'}
                    </option>
                  </select>
                </label>
              </div>

              {(directoryRole !== 'all' || urlDistrict !== 'all' || directoryQuery.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    setDirectoryRole('all');
                    handleSelectDistrict('all');
                    setDirectoryQuery('');
                  }}
                  className="text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  {t.domesticHub.clearFilter}
                </button>
              )}
            </div>

            {filteredDomesticDirectory.length === 0 ? (
              <div className="py-10 text-center space-y-2 border-t border-gray-100 dark:border-slate-800">
                <p className="text-sm font-medium text-gray-500 dark:text-slate-400">
                  {t.domesticHub.noMatch}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setDirectoryRole('all');
                    handleSelectDistrict('all');
                    setDirectoryQuery('');
                  }}
                  className="text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  {t.domesticHub.clearFilter}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-gray-100 dark:border-slate-800">
                {filteredDomesticDirectory.map((player) => {
                  const hasSpotlight = DOMESTIC_LEGEND_SPOTLIGHTS.some(
                    (s) => s.playerId === player.id
                  );
                  return (
                    <Link
                      key={player.id}
                      to={`/players/${player.id}`}
                      className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 dark:border-slate-800 hover:border-flag-300 dark:hover:border-emerald-700 hover:bg-gray-50/70 dark:hover:bg-slate-800/50 transition-colors group"
                    >
                      <PlayerAvatar
                        name={player.fullName}
                        imageUrl={player.imageUrl}
                        division="domestic"
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-gray-900 dark:text-slate-100 group-hover:text-flag-600 dark:group-hover:text-emerald-400 truncate">
                          {getLocalizedPlayerName(player, lang, 'full')}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-slate-400 truncate mt-0.5">
                          {translateRole(player.role, lang)}
                          {player.district ? ` · ${translateDistrict(player.district, lang)}` : ''}
                          {hasSpotlight ? (lang === 'bn' ? ' · কিংবদন্তি' : ' · Legend') : ''}
                        </p>
                      </div>
                      <ArrowRight
                        className="w-4 h-4 text-gray-300 dark:text-slate-600 group-hover:text-flag-600 dark:group-hover:text-emerald-400 shrink-0 transition-colors"
                        aria-hidden="true"
                      />
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
