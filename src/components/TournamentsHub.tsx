import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Crown,
  Filter,
  Flag,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import {
  TOURNAMENT_CAMPAIGNS,
  TournamentCampaign,
  TournamentCategory,
  TournamentFormat,
} from '../data/tournaments';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  translateCaptainName,
  translateFormat,
} from '../i18n/translations';

type CategoryFilter = 'all' | TournamentCategory;
type FormatFilter = 'all' | TournamentFormat;

export default function TournamentsHub() {
  const { players } = useData();
  const { lang, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [highlightsOnly, setHighlightsOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const highlightedId = searchParams.get('campaign') || '';

  const playerLookup = useMemo(() => {
    const map = new Map<string, (typeof players)[number]>();
    players.forEach((p) => map.set(p.id, p));
    return map;
  }, [players]);

  useEffect(() => {
    if (!highlightedId) return;
    const el = document.getElementById(`campaign-${highlightedId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightedId]);

  const summaryStats = useMemo(() => {
    const totalCampaigns = TOURNAMENT_CAMPAIGNS.length;
    const titlesCount = TOURNAMENT_CAMPAIGNS.filter((c) => c.tier === 'champion').length;
    const knockoutsCount = TOURNAMENT_CAMPAIGNS.filter((c) => c.tier === 'knockout').length;
    const totalWins = TOURNAMENT_CAMPAIGNS.reduce((sum, c) => sum + c.record.won, 0);
    return { totalCampaigns, titlesCount, knockoutsCount, totalWins };
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: TOURNAMENT_CAMPAIGNS.length,
      'odi-wc': 0,
      'icc-other': 0,
      'womens-youth': 0,
      series: 0,
    };
    TOURNAMENT_CAMPAIGNS.forEach((c) => {
      counts[c.category] += 1;
    });
    return counts;
  }, []);

  const filteredCampaigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TOURNAMENT_CAMPAIGNS.filter((c) => {
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (formatFilter !== 'all' && c.format !== formatFilter) return false;
      if (highlightsOnly && c.tier === 'landmark') return false;
      if (q) {
        const haystack = [
          String(c.year),
          c.titleEn,
          c.titleBn,
          c.hostEn,
          c.hostBn,
          c.finishEn,
          c.finishBn,
          c.captainNameEn,
          c.captainNameBn,
          c.summaryEn,
          c.summaryBn,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => b.year - a.year || a.id.localeCompare(b.id));
  }, [categoryFilter, formatFilter, highlightsOnly, searchQuery]);

  const hasActiveFilters =
    categoryFilter !== 'all' ||
    formatFilter !== 'all' ||
    highlightsOnly ||
    searchQuery.trim() !== '';

  const resetFilters = () => {
    setCategoryFilter('all');
    setFormatFilter('all');
    setHighlightsOnly(false);
    setSearchQuery('');
    if (highlightedId) {
      const next = new URLSearchParams(searchParams);
      next.delete('campaign');
      setSearchParams(next, { replace: true });
    }
  };

  const getPlayerLabel = (id: string, fallback: string) => {
    const p = playerLookup.get(id);
    if (!p) return lang === 'bn' ? translateCaptainName(fallback, 'bn', id) : fallback;
    return lang === 'bn' ? translateCaptainName(p.knownAs, 'bn', p.id) : p.knownAs;
  };

  const getTierMeta = (campaign: TournamentCampaign) => {
    if (campaign.tier === 'champion') {
      return {
        icon: Trophy,
        label: lang === 'bn' ? campaign.finishBn : campaign.finishEn,
        className: 'text-amber-700 dark:text-amber-400',
      };
    }
    if (campaign.tier === 'knockout') {
      return {
        icon: Award,
        label: lang === 'bn' ? campaign.finishBn : campaign.finishEn,
        className: 'text-[#006a4e] dark:text-emerald-400',
      };
    }
    return {
      icon: Flag,
      label: lang === 'bn' ? campaign.finishBn : campaign.finishEn,
      className: 'text-gray-600 dark:text-slate-400',
    };
  };

  const categories: { key: CategoryFilter; label: string }[] = [
    { key: 'all', label: t.tournamentsHub.catAll },
    { key: 'odi-wc', label: t.tournamentsHub.catOdiWc },
    { key: 'icc-other', label: t.tournamentsHub.catIccOther },
    { key: 'womens-youth', label: t.tournamentsHub.catWomensYouth },
    { key: 'series', label: t.tournamentsHub.catSeries },
  ];

  const formats: FormatFilter[] = ['all', 'ODI', 'T20I', 'Test'];

  return (
    <div className="space-y-8">
      {/* Operational Summary Strip */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-gray-200 dark:divide-slate-800">
        <div className="p-5 text-center">
          <p className="text-3xl font-black text-gray-900 dark:text-slate-100 tabular-nums">
            {formatNumber(summaryStats.totalCampaigns, lang)}
          </p>
          <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 mt-1">
            {t.tournamentsHub.campaignsLabel}
          </p>
        </div>
        <div className="p-5 text-center">
          <p className="text-3xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
            {formatNumber(summaryStats.titlesCount, lang)}
          </p>
          <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 mt-1">
            {t.tournamentsHub.titlesWonLabel}
          </p>
        </div>
        <div className="p-5 text-center">
          <p className="text-3xl font-black text-[#006a4e] dark:text-emerald-400 tabular-nums">
            {formatNumber(summaryStats.knockoutsCount, lang)}
          </p>
          <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 mt-1">
            {t.tournamentsHub.knockoutRunsLabel}
          </p>
        </div>
        <div className="p-5 text-center">
          <p className="text-3xl font-black text-gray-900 dark:text-slate-100 tabular-nums">
            {formatNumber(summaryStats.totalWins, lang)}
          </p>
          <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 mt-1">
            {t.tournamentsHub.totalWinsLabel}
          </p>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Category Segmented Controls */}
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label={t.tournamentsHub.catAll}
          >
            {categories.map((cat) => {
              const active = categoryFilter === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setCategoryFilter(cat.key)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                    active
                      ? 'bg-[#006a4e] text-white'
                      : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {cat.label} ({formatNumber(categoryCounts[cat.key], lang)})
                </button>
              );
            })}
          </div>

          {/* Search Box */}
          <div className="relative w-full lg:w-72 shrink-0">
            <Search
              className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.tournamentsHub.searchPlaceholder}
              className="w-full pl-9 pr-8 py-2 text-sm bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#006a4e] dark:focus:ring-emerald-400 focus:bg-white dark:focus:bg-slate-900"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={t.tournamentsHub.clearFilters}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Format & Outcome Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center p-1 bg-gray-100 dark:bg-slate-800 rounded-lg"
              role="group"
              aria-label={t.tournamentsHub.formatAll}
            >
              {formats.map((fmt) => {
                const active = formatFilter === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormatFilter(fmt)}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-white shadow-sm'
                        : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    {fmt === 'all' ? t.tournamentsHub.formatAll : translateFormat(fmt, lang)}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setHighlightsOnly((prev) => !prev)}
              aria-pressed={highlightsOnly}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                highlightsOnly
                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                  : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600'
              }`}
            >
              <Filter className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.tournamentsHub.championsKnockoutsOnly}</span>
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-slate-400 tabular-nums">
            <span>
              {t.tournamentsHub.showingPrefix}{' '}
              <strong className="text-gray-900 dark:text-slate-100">
                {formatNumber(filteredCampaigns.length, lang)}
              </strong>{' '}
              {t.tournamentsHub.campaignsSuffix}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[#006a4e] dark:text-emerald-400 font-bold hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                {t.tournamentsHub.clearFilters}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Campaign Archive Cards */}
      {filteredCampaigns.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-12 text-center">
          <Trophy className="w-10 h-10 text-gray-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100">{t.tournamentsHub.noResultsTitle}</h3>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1 mb-5">{t.tournamentsHub.noResultsDesc}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 bg-[#006a4e] text-white text-xs font-bold rounded-lg hover:bg-[#005a42] transition-colors cursor-pointer"
          >
            {t.tournamentsHub.clearFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredCampaigns.map((campaign) => {
            const tierMeta = getTierMeta(campaign);
            const TierIcon = tierMeta.icon;
            const title = lang === 'bn' ? campaign.titleBn : campaign.titleEn;
            const dateLabel = lang === 'bn' ? campaign.dateLabelBn : campaign.dateLabelEn;
            const host = lang === 'bn' ? campaign.hostBn : campaign.hostEn;
            const summary = lang === 'bn' ? campaign.summaryBn : campaign.summaryEn;
            const moments =
              lang === 'bn' ? campaign.signatureMomentsBn : campaign.signatureMomentsEn;
            const isHighlighted = highlightedId === campaign.id;

            const captainValid = playerLookup.has(campaign.captainId);
            const captainLabel =
              lang === 'bn'
                ? translateCaptainName(campaign.captainNameBn, 'bn', campaign.captainId)
                : campaign.captainNameEn;

            const compareIds = campaign.standoutPlayerIds.filter((pid) => playerLookup.has(pid));

            return (
              <article
                key={campaign.id}
                id={`campaign-${campaign.id}`}
                className={`bg-white dark:bg-slate-900 rounded-2xl border p-6 md:p-7 flex flex-col justify-between transition-colors ${
                  isHighlighted ? 'border-[#006a4e] dark:border-emerald-400 ring-2 ring-[#006a4e]/20 dark:ring-emerald-400/20' : 'border-gray-200 dark:border-slate-800'
                }`}
              >
                <div>
                  {/* Quiet Unboxed Metadata Line */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-slate-400 pb-3 border-b border-gray-100 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-2 tabular-nums">
                      <span className="font-bold text-gray-900 dark:text-slate-100">{dateLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{translateFormat(campaign.format, lang)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{host}</span>
                    </div>
                    <div className={`inline-flex items-center gap-1.5 font-bold ${tierMeta.className}`}>
                      <TierIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{tierMeta.label}</span>
                    </div>
                  </div>

                  {/* Campaign Headline */}
                  <h3 className="text-2xl font-black text-gray-900 dark:text-slate-100 tracking-tight mt-4 mb-2">
                    {title}
                  </h3>

                  {/* Quantitative Match Record Strip (inline text, zero-pill) */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600 dark:text-slate-300 mb-4 tabular-nums">
                    <span>
                      {t.tournamentsHub.playedLabel}:{' '}
                      <strong className="text-gray-900 dark:text-slate-100">
                        {formatNumber(campaign.record.played, lang)}
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.tournamentsHub.wonLabel}:{' '}
                      <strong className="text-[#006a4e] dark:text-emerald-400">
                        {formatNumber(campaign.record.won, lang)}
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.tournamentsHub.lostLabel}:{' '}
                      <strong className="text-gray-900 dark:text-slate-100">
                        {formatNumber(campaign.record.lost, lang)}
                      </strong>
                    </span>
                    {campaign.record.other ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {lang === 'bn'
                            ? campaign.record.otherLabelBn || 'অন্যান্য'
                            : campaign.record.otherLabelEn || 'NR'}
                          :{' '}
                          <strong className="text-gray-900 dark:text-slate-100">
                            {formatNumber(campaign.record.other, lang)}
                          </strong>
                        </span>
                      </>
                    ) : null}
                  </div>

                  {/* Editorial Summary */}
                  <p className="text-sm text-gray-700 dark:text-slate-300 leading-relaxed mb-5">{summary}</p>

                  {/* Signature Moments */}
                  <div className="mb-6">
                    <p className="text-xs font-bold text-gray-500 dark:text-slate-400 mb-2">
                      {t.tournamentsHub.keyMomentsLabel}
                    </p>
                    <ul className="space-y-1.5 text-sm text-gray-600 dark:text-slate-300">
                      {moments.map((moment, idx) => (
                        <li key={idx} className="flex items-start gap-2 leading-relaxed">
                          <span className="text-[#006a4e] dark:text-emerald-400 font-bold mt-0.5" aria-hidden="true">
                            •
                          </span>
                          <span>{moment}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Footer Links: Captain + Campaign Stars */}
                <div className="pt-4 border-t border-gray-100 dark:border-slate-800 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-gray-600 dark:text-slate-300">
                      <Crown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                      <span>{t.tournamentsHub.captainLabel}</span>
                      {captainValid ? (
                        <Link
                          to={`/players/${campaign.captainId}`}
                          className="font-bold text-gray-900 dark:text-slate-100 hover:text-[#006a4e] dark:hover:text-emerald-400 hover:underline"
                        >
                          {captainLabel}
                        </Link>
                      ) : (
                        <span className="font-bold text-gray-900 dark:text-slate-100">{captainLabel}</span>
                      )}
                    </div>

                    {compareIds.length >= 2 && (
                      <Link
                        to={`/compare?a=${encodeURIComponent(compareIds[0])}&b=${encodeURIComponent(compareIds[1])}`}
                        className="inline-flex items-center gap-1 font-bold text-[#006a4e] dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                      >
                        <span>{t.tournamentsHub.compareStarsLink}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-gray-500 dark:text-slate-400">
                    <span>{t.tournamentsHub.standoutStarsLabel}</span>
                    {campaign.standoutPlayerIds.map((pid, idx) => {
                      const label = getPlayerLabel(pid, pid);
                      const exists = playerLookup.has(pid);
                      return (
                        <React.Fragment key={pid}>
                          {idx > 0 && <span aria-hidden="true">·</span>}
                          {exists ? (
                            <Link
                              to={`/players/${pid}`}
                              className="font-semibold text-gray-800 dark:text-slate-200 hover:text-[#006a4e] dark:hover:text-emerald-400 hover:underline"
                            >
                              {label}
                            </Link>
                          ) : (
                            <span className="font-semibold text-gray-800 dark:text-slate-200">{label}</span>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
