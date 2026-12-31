import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Landmark,
  MapPin,
  Moon,
  Search,
  Sun,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  getLocalizedPlayerName,
  translateCaptainName,
  translateDistrict,
  translateRole,
} from '../i18n/translations';
import {
  BANGLADESH_VENUES,
  VenuePitchArchetype,
  VenueRecord,
  VenueTier,
} from '../data/venues';
import { Player } from '../types/player';
import SEOHead from '../components/SEOHead';
import PlayerAvatar from '../components/PlayerAvatar';
import VenueBlueprintVisual from '../components/VenueBlueprintVisual';
import VenueCompareExplorer from '../components/VenueCompareExplorer';

type TierFilter = 'all' | VenueTier;
type PitchFilter = 'all' | VenuePitchArchetype;
type FormatFilter = 'all' | 'Test' | 'ODI' | 'T20I';
type MatrixSort = 'default' | 'capacity' | 'spin' | 'pace' | 'batting' | 'name';

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
function normalizeDigits(str: string): string {
  return str.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

const VALID_TIERS: TierFilter[] = ['all', 'test-hub', 'regional-international', 'academy-coastal'];
const VALID_PITCHES: PitchFilter[] = ['all', 'spin', 'batting', 'pace', 'balanced', 'coastal', 'academy'];
const VALID_FORMATS: FormatFilter[] = ['all', 'Test', 'ODI', 'T20I'];

function getPlayerCareerMatches(player: Player): number {
  return (
    (player.statsSummary?.test?.matches || 0) +
    (player.statsSummary?.odi?.matches || 0) +
    (player.statsSummary?.t20i?.matches || 0)
  );
}

function getPlayerCareerRuns(player: Player): number {
  return (
    (player.statsSummary?.test?.runs || 0) +
    (player.statsSummary?.odi?.runs || 0) +
    (player.statsSummary?.t20i?.runs || 0)
  );
}

export default function VenuesPage() {
  const { players } = useData();
  const { lang, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const inspectorRef = useRef<HTMLDivElement | null>(null);

  const vp = t.venuesPage;

  const initialVenueParam = searchParams.get('venue');
  const initialVenueId = BANGLADESH_VENUES.some((v) => v.id === initialVenueParam)
    ? (initialVenueParam as string)
    : BANGLADESH_VENUES[0].id;

  const rawTier = searchParams.get('tier') as TierFilter | null;
  const rawPitch = searchParams.get('pitch') as PitchFilter | null;
  const rawFormat = searchParams.get('format') as FormatFilter | null;
  const rawLights = searchParams.get('lights');

  const [selectedVenueId, setSelectedVenueId] = useState<string>(initialVenueId);
  const [tierFilter, setTierFilter] = useState<TierFilter>(
    rawTier && VALID_TIERS.includes(rawTier) ? rawTier : 'all'
  );
  const [pitchFilter, setPitchFilter] = useState<PitchFilter>(
    rawPitch && VALID_PITCHES.includes(rawPitch) ? rawPitch : 'all'
  );
  const [formatFilter, setFormatFilter] = useState<FormatFilter>(
    rawFormat && VALID_FORMATS.includes(rawFormat) ? rawFormat : 'all'
  );
  const [lightsOnly, setLightsOnly] = useState<boolean>(rawLights === '1');
  const [matrixSort, setMatrixSort] = useState<MatrixSort>('default');
  const [matrixFilteredOnly, setMatrixFilteredOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [showAllPlayers, setShowAllPlayers] = useState<boolean>(false);

  const updateFilterParams = (updates: {
    tier?: TierFilter;
    pitch?: PitchFilter;
    format?: FormatFilter;
    lights?: boolean;
  }) => {
    const next = new URLSearchParams(searchParams);
    if (updates.tier !== undefined) {
      if (updates.tier === 'all') next.delete('tier');
      else next.set('tier', updates.tier);
    }
    if (updates.pitch !== undefined) {
      if (updates.pitch === 'all') next.delete('pitch');
      else next.set('pitch', updates.pitch);
    }
    if (updates.format !== undefined) {
      if (updates.format === 'all') next.delete('format');
      else next.set('format', updates.format);
    }
    if (updates.lights !== undefined) {
      if (!updates.lights) next.delete('lights');
      else next.set('lights', '1');
    }
    setSearchParams(next, { replace: true });
  };

  // Sync venue selection if URL param changes externally
  useEffect(() => {
    const paramId = searchParams.get('venue');
    if (paramId && BANGLADESH_VENUES.some((v) => v.id === paramId) && paramId !== selectedVenueId) {
      setSelectedVenueId(paramId);
      setShowAllPlayers(false);
    }
  }, [searchParams, selectedVenueId]);

  const playerMap = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);

  const getPitchArchetypeLabel = (archetype: VenuePitchArchetype) => {
    switch (archetype) {
      case 'spin':
        return vp.pitchSpin;
      case 'batting':
        return vp.pitchBatting;
      case 'pace':
        return vp.pitchPace;
      case 'balanced':
        return vp.pitchBalanced;
      case 'coastal':
        return vp.pitchCoastal;
      case 'academy':
        return vp.pitchAcademy;
    }
  };

  const getVenueLinkedPlayers = useMemo(() => {
    return (venue: VenueRecord): Player[] => {
      const seen = new Set<string>();
      const ordered: Player[] = [];

      // First add featured local / alumni players in curated priority order
      for (const id of venue.featuredPlayerIds) {
        const match = playerMap.get(id);
        if (match && !seen.has(match.id)) {
          seen.add(match.id);
          ordered.push(match);
        }
      }

      // Then append remaining players from matching district(s) sorted by international matches
      if (venue.matchDistricts.length > 0) {
        const districtSet = new Set(venue.matchDistricts.map((d) => d.toLowerCase()));
        const districtMatches = players
          .filter(
            (p) =>
              !seen.has(p.id) &&
              p.district &&
              districtSet.has(p.district.trim().toLowerCase())
          )
          .sort(
            (a, b) =>
              getPlayerCareerMatches(b) - getPlayerCareerMatches(a) ||
              getPlayerCareerRuns(b) - getPlayerCareerRuns(a)
          );

        for (const p of districtMatches) {
          seen.add(p.id);
          ordered.push(p);
        }
      }

      return ordered;
    };
  }, [players, playerMap]);

  const filteredVenues = useMemo(() => {
    const q = normalizeDigits(searchQuery.trim()).toLowerCase();
    return BANGLADESH_VENUES.filter((v) => {
      if (tierFilter !== 'all' && v.tier !== tierFilter) return false;
      if (pitchFilter !== 'all' && v.pitchArchetype !== pitchFilter) return false;
      if (formatFilter !== 'all' && !v.formatsHosted.includes(formatFilter)) return false;
      if (lightsOnly && !v.floodlights) return false;
      if (!q) return true;

      const haystack = normalizeDigits(
        [
          v.shortNameEn,
          v.shortNameBn,
          v.officialNameEn,
          v.officialNameBn,
          v.nicknameEn,
          v.nicknameBn,
          v.cityEn,
          v.cityBn,
          v.divisionEn,
          v.divisionBn,
          String(v.capacity),
          String(v.established),
          v.pitchHeadlineEn,
          v.pitchHeadlineBn,
          v.pitchDescriptionEn,
          v.pitchDescriptionBn,
          ...v.formatsHosted,
          ...v.historicMatches.flatMap((m) => [m.titleEn, m.titleBn, m.summaryEn, m.year]),
        ].join(' ')
      ).toLowerCase();

      return haystack.includes(q);
    });
  }, [tierFilter, pitchFilter, formatFilter, lightsOnly, searchQuery]);

  const sortedMatrixVenues = useMemo(() => {
    const base = matrixFilteredOnly ? filteredVenues : BANGLADESH_VENUES;
    const copy = [...base];
    switch (matrixSort) {
      case 'capacity':
        return copy.sort((a, b) => b.capacity - a.capacity);
      case 'spin':
        return copy.sort((a, b) => b.pitchRatings.spin - a.pitchRatings.spin || b.capacity - a.capacity);
      case 'pace':
        return copy.sort((a, b) => b.pitchRatings.pace - a.pitchRatings.pace || b.capacity - a.capacity);
      case 'batting':
        return copy.sort((a, b) => b.pitchRatings.batting - a.pitchRatings.batting || b.capacity - a.capacity);
      case 'name':
        return copy.sort((a, b) =>
          (lang === 'bn' ? a.shortNameBn : a.shortNameEn).localeCompare(
            lang === 'bn' ? b.shortNameBn : b.shortNameEn
          )
        );
      default:
        return copy;
    }
  }, [matrixFilteredOnly, filteredVenues, matrixSort, lang]);

  // Keep active venue synced if current selection gets filtered out
  const activeVenue = useMemo(() => {
    const inFiltered = filteredVenues.find((v) => v.id === selectedVenueId);
    if (inFiltered) return inFiltered;
    return filteredVenues[0] ?? BANGLADESH_VENUES[0];
  }, [filteredVenues, selectedVenueId]);

  const activeVenuePlayers = useMemo(
    () => getVenueLinkedPlayers(activeVenue),
    [getVenueLinkedPlayers, activeVenue]
  );

  const summaryStats = useMemo(() => {
    const totalCapacity = BANGLADESH_VENUES.reduce((sum, v) => sum + v.capacity, 0);
    const testVenues = BANGLADESH_VENUES.filter((v) => v.formatsHosted.includes('Test')).length;
    const totalClassics = BANGLADESH_VENUES.reduce((sum, v) => sum + v.historicMatches.length, 0);
    return {
      totalVenues: BANGLADESH_VENUES.length,
      totalCapacity,
      testVenues,
      totalClassics,
    };
  }, []);

  const handleSelectVenue = (venueId: string, scrollToInspector = false) => {
    setSelectedVenueId(venueId);
    setShowAllPlayers(false);
    const next = new URLSearchParams(searchParams);
    next.set('venue', venueId);
    setSearchParams(next, { replace: true });

    if (scrollToInspector && inspectorRef.current) {
      inspectorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleResetFilters = () => {
    setTierFilter('all');
    setPitchFilter('all');
    setFormatFilter('all');
    setLightsOnly(false);
    setMatrixFilteredOnly(false);
    setSearchQuery('');
    const next = new URLSearchParams(searchParams);
    next.delete('tier');
    next.delete('pitch');
    next.delete('format');
    next.delete('lights');
    setSearchParams(next, { replace: true });
  };

  const renderPitchGauge = (label: string, score: number) => {
    const clamped = Math.max(1, Math.min(5, score));
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-gray-700 dark:text-slate-300">{label}</span>
          <span className="font-bold text-gray-900 dark:text-slate-100 tabular-nums">
            {formatNumber(clamped, lang)} / {formatNumber(5, lang)}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((step) => (
            <span
              key={step}
              className={`h-2 rounded-sm transition-colors ${
                step <= clamped
                  ? 'bg-flag-500 dark:bg-emerald-500'
                  : 'bg-gray-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>
      </div>
    );
  };

  const hasActiveFilters =
    tierFilter !== 'all' ||
    pitchFilter !== 'all' ||
    formatFilter !== 'all' ||
    lightsOnly ||
    searchQuery.trim().length > 0;
  const visibleLocalPlayers = showAllPlayers ? activeVenuePlayers : activeVenuePlayers.slice(0, 8);
  const activeVenueHasImage = Boolean(activeVenue.imageUrl && !failedImages[activeVenue.id]);

  return (
    <div className="bg-gray-50 dark:bg-slate-950 min-h-screen pb-20">
      <SEOHead title={vp.seoTitle} description={vp.seoDesc} />

      {/* Institutional Hero Header */}
      <section className="bg-flag-500 dark:bg-[#043628] text-white py-14 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-widest text-flag-gold-400 mb-3 flex items-center gap-2">
              <Landmark className="w-4 h-4" aria-hidden="true" />
              <span>{vp.kicker}</span>
            </p>
            <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-tight mb-4 text-balance">
              {vp.titlePrefix}{' '}
              <span className="text-flag-gold-400">{vp.titleHighlight}</span>
            </h1>
            <p className="text-white/85 text-base md:text-lg leading-relaxed max-w-2xl">
              {vp.subtitle}
            </p>
          </div>

          {/* 4-Column Institutional Summary Strip (Full-Width Row Below Hero Intro) */}
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-6 mt-10 pt-8 border-t border-white/15">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-white/70">
                {vp.statVenues}
              </dt>
              <dd className="text-2xl sm:text-3xl font-extrabold text-white mt-1 tabular-nums">
                {formatNumber(summaryStats.totalVenues, lang)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-white/70">
                {vp.statSeats}
              </dt>
              <dd className="text-2xl sm:text-3xl font-extrabold text-white mt-1 tabular-nums">
                {formatNumber(summaryStats.totalCapacity, lang)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-white/70">
                {vp.statTestVenues}
              </dt>
              <dd className="text-2xl sm:text-3xl font-extrabold text-white mt-1 tabular-nums">
                {formatNumber(summaryStats.testVenues, lang)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-white/70">
                {vp.statClassicMatches}
              </dt>
              <dd className="text-2xl sm:text-3xl font-extrabold text-white mt-1 tabular-nums">
                {formatNumber(summaryStats.totalClassics, lang)}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {/* Filter & Search Toolbar */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Tier Tabs */}
            <div
              role="group"
              aria-label={vp.filterAll}
              className="flex items-center gap-1 p-1 bg-gray-100 dark:bg-slate-950 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto"
            >
              {(
                [
                  { id: 'all', label: vp.filterAll },
                  { id: 'test-hub', label: vp.filterTestHub },
                  { id: 'regional-international', label: vp.filterRegional },
                  { id: 'academy-coastal', label: vp.filterAcademyCoastal },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={tierFilter === tab.id}
                  onClick={() => {
                    setTierFilter(tab.id);
                    updateFilterParams({ tier: tab.id });
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-flag-500 ${
                    tierFilter === tab.id
                      ? 'bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 shadow-sm'
                      : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-80 shrink-0">
              <Search
                className="w-4 h-4 text-gray-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={vp.searchPlaceholder}
                aria-label={vp.searchPlaceholder}
                className="w-full pl-10 pr-9 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-950 text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-flag-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={vp.clearFilters}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Pitch Archetype + Format + Floodlights Filter Row */}
          <div className="space-y-3 pt-3 border-t border-gray-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: vp.pitchFilterAll },
                    { id: 'spin', label: vp.pitchSpin },
                    { id: 'batting', label: vp.pitchBatting },
                    { id: 'pace', label: vp.pitchPace },
                    { id: 'balanced', label: vp.pitchBalanced },
                    { id: 'coastal', label: vp.pitchCoastal },
                    { id: 'academy', label: vp.pitchAcademy },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={pitchFilter === option.id}
                    onClick={() => {
                      setPitchFilter(option.id);
                      updateFilterParams({ pitch: option.id });
                    }}
                    className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-flag-500 ${
                      pitchFilter === option.id
                        ? 'bg-flag-600 dark:bg-emerald-600 text-white'
                        : 'bg-gray-100 dark:bg-slate-800/80 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {vp.clearFilters}
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label={lang === 'bn' ? 'ফরম্যাট ফিল্টার' : 'Format filter'}
                  className="inline-flex items-center p-1 rounded-lg bg-gray-100 dark:bg-slate-950 border border-gray-200 dark:border-slate-800"
                >
                  {(['all', 'Test', 'ODI', 'T20I'] as const).map((fmt) => {
                    const active = formatFilter === fmt;
                    const label =
                      fmt === 'all'
                        ? lang === 'bn'
                          ? 'সব ফরম্যাট'
                          : 'All Formats'
                        : fmt === 'Test'
                          ? lang === 'bn'
                            ? 'টেস্ট'
                            : 'Test'
                          : fmt === 'ODI'
                            ? lang === 'bn'
                              ? 'ওয়ানডে'
                              : 'ODI'
                            : lang === 'bn'
                              ? 'টি-টোয়েন্টি'
                              : 'T20I';
                    return (
                      <button
                        key={fmt}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setFormatFilter(fmt);
                          updateFilterParams({ format: fmt });
                        }}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          active
                            ? 'bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 shadow-sm'
                            : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  aria-pressed={lightsOnly}
                  onClick={() => {
                    const next = !lightsOnly;
                    setLightsOnly(next);
                    updateFilterParams({ lights: next });
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-bold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    lightsOnly
                      ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                      : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600'
                  }`}
                >
                  {lightsOnly ? (
                    <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{lang === 'bn' ? 'ফ্লাডলাইট সহ' : 'Under Lights'}</span>
                </button>
              </div>

              <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 tabular-nums">
                {lang === 'bn'
                  ? `${formatNumber(filteredVenues.length, lang)}টি ভেন্যু পাওয়া গেছে`
                  : `${formatNumber(filteredVenues.length, lang)} of ${formatNumber(BANGLADESH_VENUES.length, lang)} venues`}
              </p>
            </div>
          </div>
        </div>

        {/* Venue Selector Cards Grid */}
        {filteredVenues.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 px-6 py-14 text-center">
            <h2 className="text-lg font-extrabold text-gray-900 dark:text-slate-100">
              {vp.noResultsTitle}
            </h2>
            <p className="text-sm text-gray-500 dark:text-slate-400 mt-1 mb-5">
              {vp.noResultsDesc}
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-5 py-2.5 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              {vp.clearFilters}
            </button>
          </div>
        ) : (
          <>
            <section aria-label={vp.titleHighlight} className="space-y-4">
              <p className="text-xs font-semibold text-gray-500 dark:text-slate-400">
                {vp.selectVenueHint}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {filteredVenues.map((venue) => {
                  const isSelected = venue.id === activeVenue.id;
                  const shortName = lang === 'bn' ? venue.shortNameBn : venue.shortNameEn;
                  const city = lang === 'bn' ? venue.cityBn : venue.cityEn;
                  const hasPhoto = Boolean(venue.imageUrl && !failedImages[venue.id]);
                  const linkedCount = getVenueLinkedPlayers(venue).length;

                  return (
                    <button
                      key={venue.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleSelectVenue(venue.id, true)}
                      className={`group text-left bg-white dark:bg-slate-900 rounded-2xl border overflow-hidden transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-flag-500 flex flex-col ${
                        isSelected
                          ? 'border-flag-500 dark:border-emerald-500 ring-2 ring-flag-500/20 dark:ring-emerald-500/25 shadow-md'
                          : 'border-gray-200/80 dark:border-slate-800 hover:border-flag-300 dark:hover:border-emerald-700 hover:shadow-sm'
                      }`}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
                        {hasPhoto ? (
                          <img
                            src={venue.imageUrl}
                            alt={lang === 'bn' ? venue.imageAltBn : venue.imageAltEn}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [venue.id]: true }))
                            }
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <VenueBlueprintVisual venue={venue} lang={lang} compact />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                        <div className="absolute inset-x-0 bottom-0 p-3.5 text-white">
                          <p className="text-[11px] font-semibold text-white/80 truncate">
                            {city}
                          </p>
                          <h2 className="text-base font-extrabold leading-snug truncate">
                            {shortName}
                          </h2>
                        </div>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <p className="text-xs font-semibold text-flag-600 dark:text-emerald-400">
                          {getPitchArchetypeLabel(venue.pitchArchetype)}
                        </p>
                        <div className="text-xs text-gray-500 dark:text-slate-400 font-medium tabular-nums">
                          <span>
                            {formatNumber(venue.capacity, lang)} {vp.seatsSuffix}
                          </span>
                          <span aria-hidden="true"> &middot; </span>
                          <span>
                            {formatNumber(venue.historicMatches.length, lang)}{' '}
                            {vp.matchesHostedUnit}
                          </span>
                          <span aria-hidden="true"> &middot; </span>
                          <span>
                            {formatNumber(linkedCount, lang)} {vp.linkedPlayersUnit}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Featured Stadium Monograph Inspector */}
            <section
              ref={inspectorRef}
              aria-label={lang === 'bn' ? activeVenue.officialNameBn : activeVenue.officialNameEn}
              className="scroll-mt-24 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 overflow-hidden shadow-sm"
            >
              {/* Top 2-Column Split: Hero Media + Accession Metadata */}
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch border-b border-gray-100 dark:border-slate-800">
                {/* Media Frame */}
                <div className="lg:col-span-7 relative min-h-[280px] sm:min-h-[360px] lg:min-h-[430px] bg-slate-950 overflow-hidden">
                  {activeVenueHasImage ? (
                    <>
                      <img
                        src={activeVenue.imageUrl}
                        alt={lang === 'bn' ? activeVenue.imageAltBn : activeVenue.imageAltEn}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [activeVenue.id]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 text-white">
                        <p className="text-xs font-bold uppercase tracking-widest text-flag-gold-400">
                          {lang === 'bn' ? activeVenue.nicknameBn : activeVenue.nicknameEn}
                        </p>
                        <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-1 text-balance">
                          {lang === 'bn'
                            ? activeVenue.officialNameBn
                            : activeVenue.officialNameEn}
                        </h2>
                        <p className="text-xs sm:text-sm text-white/80 font-medium mt-1.5 flex items-center gap-2 flex-wrap tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                            {lang === 'bn' ? activeVenue.cityBn : activeVenue.cityEn}
                          </span>
                          <span aria-hidden="true">&middot;</span>
                          <span className="inline-flex items-center gap-1 font-mono text-xs">
                            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                            {activeVenue.coordinates}
                          </span>
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col">
                      <VenueBlueprintVisual
                        venue={activeVenue}
                        lang={lang}
                        caption={vp.blueprintCaption}
                        className="flex-1 min-h-[280px] sm:min-h-[360px] lg:min-h-[430px]"
                      />
                    </div>
                  )}
                </div>

                {/* Accession Metadata Definition List */}
                <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between bg-white dark:bg-slate-900">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-flag-600 dark:text-emerald-400">
                      {lang === 'bn' ? activeVenue.cityBn : activeVenue.cityEn} &middot;{' '}
                      {lang === 'bn' ? activeVenue.divisionBn : activeVenue.divisionEn}
                    </p>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-slate-100 mt-1 leading-snug">
                      {lang === 'bn' ? activeVenue.officialNameBn : activeVenue.officialNameEn}
                    </h3>
                    <p className="text-sm font-medium text-gray-500 dark:text-slate-400 mt-1">
                      {lang === 'bn' ? activeVenue.nicknameBn : activeVenue.nicknameEn}
                    </p>

                    <dl className="mt-6 divide-y divide-gray-100 dark:divide-slate-800 text-sm">
                      <div className="py-3 flex items-center justify-between gap-4">
                        <dt className="text-gray-500 dark:text-slate-400 font-medium">
                          {vp.capacityLabel}
                        </dt>
                        <dd className="font-extrabold text-gray-900 dark:text-slate-100 tabular-nums">
                          {formatNumber(activeVenue.capacity, lang)} {vp.seatsSuffix}
                        </dd>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4">
                        <dt className="text-gray-500 dark:text-slate-400 font-medium">
                          {vp.establishedLabel} / {vp.firstIntlLabel}
                        </dt>
                        <dd className="font-bold text-gray-900 dark:text-slate-100 tabular-nums">
                          {formatNumber(activeVenue.established, lang)} &middot;{' '}
                          {formatNumber(activeVenue.firstIntlYear, lang)}
                        </dd>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4">
                        <dt className="text-gray-500 dark:text-slate-400 font-medium">
                          {vp.formatsLabel}
                        </dt>
                        <dd className="font-bold text-gray-900 dark:text-slate-100 text-right">
                          {activeVenue.formatsHosted.join(' · ')}
                        </dd>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4">
                        <dt className="text-gray-500 dark:text-slate-400 font-medium">
                          {vp.floodlightsLabel}
                        </dt>
                        <dd className="font-bold text-gray-900 dark:text-slate-100 inline-flex items-center gap-1.5">
                          {activeVenue.floodlights ? (
                            <>
                              <Moon
                                className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400"
                                aria-hidden="true"
                              />
                              <span>{vp.floodlightsYes}</span>
                            </>
                          ) : (
                            <>
                              <Sun
                                className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400"
                                aria-hidden="true"
                              />
                              <span>{vp.floodlightsNo}</span>
                            </>
                          )}
                        </dd>
                      </div>
                      <div className="py-3 flex items-start justify-between gap-4">
                        <dt className="text-gray-500 dark:text-slate-400 font-medium shrink-0">
                          {vp.endsLabel}
                        </dt>
                        <dd className="font-semibold text-gray-900 dark:text-slate-100 text-right">
                          {lang === 'bn' ? activeVenue.endsBn : activeVenue.endsEn}
                        </dd>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4">
                        <dt className="text-gray-500 dark:text-slate-400 font-medium">
                          {vp.dimensionsLabel}
                        </dt>
                        <dd className="font-semibold text-gray-900 dark:text-slate-100 tabular-nums text-right">
                          {lang === 'bn' ? activeVenue.dimensionsBn : activeVenue.dimensionsEn}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </div>

              {/* Middle Split: Editorial Overview + Pitch & Surface Profile */}
              <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-gray-100 dark:border-slate-800">
                {/* Editorial Narrative & Par Scores */}
                <div className="lg:col-span-7 p-6 sm:p-8 border-b lg:border-b-0 lg:border-r border-gray-100 dark:border-slate-800 flex flex-col justify-between gap-8">
                  <div className="space-y-4">
                    <p className="text-base text-gray-700 dark:text-slate-300 leading-relaxed max-w-prose">
                      {lang === 'bn' ? activeVenue.overviewBn : activeVenue.overviewEn}
                    </p>
                  </div>

                  {/* Par Scores */}
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400 mb-3">
                      {vp.parScoresTitle}
                    </p>
                    <div className="grid grid-cols-3 gap-4 pt-3 border-t border-gray-100 dark:border-slate-800">
                      <div>
                        <p className="text-xs font-semibold text-gray-500 dark:text-slate-400">
                          {vp.parTest}
                        </p>
                        <p className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-slate-100 tabular-nums mt-0.5">
                          {activeVenue.parScores.testFirstInnings
                            ? formatNumber(activeVenue.parScores.testFirstInnings, lang)
                            : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-500 dark:text-slate-400">
                          {vp.parOdi}
                        </p>
                        <p className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-slate-100 tabular-nums mt-0.5">
                          {activeVenue.parScores.odiFirstInnings
                            ? formatNumber(activeVenue.parScores.odiFirstInnings, lang)
                            : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-500 dark:text-slate-400">
                          {vp.parT20}
                        </p>
                        <p className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-slate-100 tabular-nums mt-0.5">
                          {activeVenue.parScores.t20FirstInnings
                            ? formatNumber(activeVenue.parScores.t20FirstInnings, lang)
                            : '—'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Pitch & Surface Profile */}
                <div className="lg:col-span-5 p-6 sm:p-8 bg-gray-50/60 dark:bg-slate-950/40 space-y-5">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-flag-600 dark:text-emerald-400">
                      {vp.pitchProfileTitle}
                    </p>
                    <h4 className="text-lg font-extrabold text-gray-900 dark:text-slate-100 mt-1">
                      {lang === 'bn' ? activeVenue.pitchHeadlineBn : activeVenue.pitchHeadlineEn}
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed mt-2">
                      {lang === 'bn'
                        ? activeVenue.pitchDescriptionBn
                        : activeVenue.pitchDescriptionEn}
                    </p>
                  </div>

                  <div className="space-y-3.5 pt-2">
                    {renderPitchGauge(vp.pitchSpinMetric, activeVenue.pitchRatings.spin)}
                    {renderPitchGauge(vp.pitchPaceMetric, activeVenue.pitchRatings.pace)}
                    {renderPitchGauge(vp.pitchBattingMetric, activeVenue.pitchRatings.batting)}
                    {renderPitchGauge(vp.pitchDewMetric, activeVenue.pitchRatings.dew)}
                  </div>
                </div>
              </div>

              {/* Historic Matches Hosted */}
              <div className="p-6 sm:p-8 border-b border-gray-100 dark:border-slate-800">
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div className="flex items-center gap-2.5">
                    <Trophy
                      className="w-5 h-5 text-flag-red-600 dark:text-rose-400 shrink-0"
                      aria-hidden="true"
                    />
                    <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-slate-100 tracking-tight">
                      {vp.historicMatchesTitle}
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-gray-500 dark:text-slate-400 tabular-nums">
                    {formatNumber(activeVenue.historicMatches.length, lang)} {vp.matchesHostedUnit}
                  </span>
                </div>

                <div className="divide-y divide-gray-100 dark:divide-slate-800">
                  {activeVenue.historicMatches.map((match) => (
                    <article
                      key={match.id}
                      className="py-5 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5 max-w-3xl">
                        <p className="text-xs font-bold uppercase tracking-wider text-flag-red-600 dark:text-rose-400 tabular-nums">
                          {lang === 'bn' ? match.dateBn : match.dateEn}
                          <span className="text-gray-400 dark:text-slate-500 font-semibold">
                            {' '}
                            &middot; {match.format}
                          </span>
                        </p>
                        <h4 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-slate-100 leading-snug">
                          {lang === 'bn' ? match.titleBn : match.titleEn}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
                          {lang === 'bn' ? match.summaryBn : match.summaryEn}
                        </p>

                        {match.keyPlayerIds.length > 0 && (
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1.5 text-xs">
                            {match.keyPlayerIds.map((playerId) => {
                              const matched = playerMap.get(playerId);
                              const fallbackEn = playerId.replace(/-/g, ' ');
                              const displayName = matched
                                ? getLocalizedPlayerName(matched, lang, 'short')
                                : translateCaptainName(fallbackEn, lang, playerId);

                              if (!matched) {
                                return (
                                  <span
                                    key={playerId}
                                    className="font-semibold text-gray-500 dark:text-slate-400 capitalize"
                                  >
                                    {displayName}
                                  </span>
                                );
                              }

                              return (
                                <Link
                                  key={playerId}
                                  to={`/players/${matched.id}`}
                                  className="inline-flex items-center gap-1 font-bold text-flag-600 dark:text-emerald-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-flag-500 rounded"
                                >
                                  <span>{displayName}</span>
                                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {match.milestoneId && (
                        <Link
                          to="/milestones"
                          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 self-start lg:mt-1"
                        >
                          <span>{vp.viewMilestoneLink}</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                      )}
                    </article>
                  ))}
                </div>
              </div>

              {/* Linked Local Players / BKSP Alumni */}
              <div className="p-6 sm:p-8 bg-gray-50/40 dark:bg-slate-950/30">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                  <div className="flex items-center gap-2.5">
                    <Users
                      className="w-5 h-5 text-flag-600 dark:text-emerald-400 shrink-0"
                      aria-hidden="true"
                    />
                    <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-slate-100 tracking-tight">
                      {activeVenue.playerSectionMode === 'alumni'
                        ? vp.alumniPlayersTitle
                        : `${vp.localPlayersTitle} ${translateDistrict(activeVenue.districtLink, lang)}`}
                    </h3>
                  </div>

                  {activeVenue.playerSectionMode === 'local' && (
                    <Link
                      to={`/districts/${encodeURIComponent(activeVenue.districtLink)}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      <span>{vp.exploreDistrictLink}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {visibleLocalPlayers.map((player) => {
                    const displayName = getLocalizedPlayerName(player, lang, 'short');
                    const matches = getPlayerCareerMatches(player);
                    const runs = getPlayerCareerRuns(player);

                    return (
                      <Link
                        key={player.id}
                        to={`/players/${player.id}`}
                        className="group flex items-center gap-3 p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800 hover:border-flag-400 dark:hover:border-emerald-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-flag-500"
                      >
                        <PlayerAvatar
                          name={player.fullName}
                          imageUrl={player.imageUrl}
                          division={player.division}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-gray-900 dark:text-slate-100 group-hover:text-flag-600 dark:group-hover:text-emerald-400 transition-colors truncate">
                            {displayName}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-slate-400 truncate tabular-nums">
                            {translateRole(player.role, lang)}
                            {matches > 0 && (
                              <>
                                {' '}
                                &middot; {formatNumber(matches, lang)} {t.common.matches}
                              </>
                            )}
                            {matches === 0 && runs > 0 && (
                              <>
                                {' '}
                                &middot; {formatNumber(runs, lang)} {t.common.runs}
                              </>
                            )}
                          </p>
                        </div>
                        <ArrowRight
                          className="w-3.5 h-3.5 text-gray-300 dark:text-slate-600 group-hover:text-flag-500 dark:group-hover:text-emerald-400 shrink-0"
                          aria-hidden="true"
                        />
                      </Link>
                    );
                  })}
                </div>

                {activeVenuePlayers.length > 8 && (
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => setShowAllPlayers((prev) => !prev)}
                      className="text-xs font-bold uppercase tracking-wider text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      {showAllPlayers
                        ? vp.showLessPlayers
                        : `${vp.showAllLocalPlayers} (${formatNumber(activeVenuePlayers.length, lang)})`}
                    </button>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {/* Zero-Firestore Side-by-Side Stadium Comparison Explorer */}
        <VenueCompareExplorer
          lang={lang}
          activeVenueId={activeVenue.id}
          onSelectVenue={(venueId) => handleSelectVenue(venueId, true)}
          getPlayerCount={(venue) => getVenueLinkedPlayers(venue).length}
        />

        {/* Ground-by-Ground Comparison Matrix */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="px-6 py-5 border-b border-gray-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-slate-100 tracking-tight">
                {vp.compareGroundsTitle}
              </h2>
              <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
                {vp.compareGroundsSubtitle}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-gray-100 dark:bg-slate-950 border border-gray-200 dark:border-slate-800">
                {(
                  [
                    { id: 'default', en: 'Curated', bn: 'নির্বাচিত' },
                    { id: 'capacity', en: 'Capacity', bn: 'ধারণক্ষমতা' },
                    { id: 'spin', en: 'Spin', bn: 'স্পিন' },
                    { id: 'pace', en: 'Pace', bn: 'পেস' },
                    { id: 'batting', en: 'Batting', bn: 'ব্যাটিং' },
                    { id: 'name', en: 'Name', bn: 'নাম' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={matrixSort === opt.id}
                    onClick={() => setMatrixSort(opt.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      matrixSort === opt.id
                        ? 'bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 shadow-sm'
                        : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {lang === 'bn' ? opt.bn : opt.en}
                  </button>
                ))}
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  aria-pressed={matrixFilteredOnly}
                  onClick={() => setMatrixFilteredOnly((prev) => !prev)}
                  className={`px-3 py-2 rounded-lg text-[11px] font-bold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    matrixFilteredOnly
                      ? 'bg-flag-600 dark:bg-emerald-600 text-white border-flag-600 dark:border-emerald-600'
                      : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-300'
                  }`}
                >
                  {lang === 'bn'
                    ? `ফিল্টারকৃত (${formatNumber(filteredVenues.length, lang)})`
                    : `Filtered (${formatNumber(filteredVenues.length, lang)})`}
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/80 dark:bg-slate-950/60 border-b border-gray-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                  <th className="py-3.5 px-6 whitespace-nowrap">{vp.colVenue}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap text-right">{vp.colCapacity}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{vp.colPitchDna}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap text-center">{vp.colSpinPace}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{vp.colFormats}</th>
                  <th className="py-3.5 px-6 whitespace-nowrap">{vp.colLighting}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-sm">
                {sortedMatrixVenues.map((venue) => {
                  const isCurrent = venue.id === activeVenue.id;
                  return (
                    <tr
                      key={venue.id}
                      onClick={() => handleSelectVenue(venue.id, true)}
                      className={`cursor-pointer transition-colors ${
                        isCurrent
                          ? 'bg-flag-50/70 dark:bg-emerald-950/30'
                          : 'hover:bg-gray-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-3.5 px-6">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectVenue(venue.id, true);
                          }}
                          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-flag-500 rounded cursor-pointer"
                        >
                          <p
                            className={`font-bold ${
                              isCurrent
                                ? 'text-flag-700 dark:text-emerald-300'
                                : 'text-gray-900 dark:text-slate-100'
                            }`}
                          >
                            {lang === 'bn' ? venue.shortNameBn : venue.shortNameEn}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-slate-400">
                            {lang === 'bn' ? venue.cityBn : venue.cityEn}
                          </p>
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-gray-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                        {formatNumber(venue.capacity, lang)}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-gray-700 dark:text-slate-300 whitespace-nowrap">
                        {getPitchArchetypeLabel(venue.pitchArchetype)}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono text-xs font-bold text-gray-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {formatNumber(venue.pitchRatings.spin, lang)}/
                        {formatNumber(5, lang)} &middot;{' '}
                        {formatNumber(venue.pitchRatings.pace, lang)}/
                        {formatNumber(5, lang)}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-gray-600 dark:text-slate-400 whitespace-nowrap">
                        {venue.formatsHosted.join(' · ')}
                      </td>
                      <td className="py-3.5 px-6 text-xs font-semibold text-gray-700 dark:text-slate-300 whitespace-nowrap">
                        {venue.floodlights ? vp.floodlightsYes : vp.floodlightsNo}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
