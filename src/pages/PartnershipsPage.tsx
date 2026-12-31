import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  ArrowUpRight,
  Check,
  Clock,
  Flame,
  Handshake,
  ImageDown,
  LayoutGrid,
  Loader2,
  MapPin,
  ScrollText,
  Search,
  Trophy,
  Vote,
  X,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTrackEvent } from '../hooks/useTrackEvent';
import { formatNumber } from '../i18n/translations';
import { normalizeBnDigits } from '../services/recordsBookmarks';
import {
  PARTNERSHIP_VAULT,
  PartnershipCategory,
  PartnershipEntry,
  computePartnershipSplit,
} from '../data/partnerships';
import {
  castPartnershipVote,
  fetchAllPartnershipVotes,
  getSavedLocalPartnershipVote,
  saveLocalPartnershipVote,
} from '../services/partnershipVotes';
import { PartnershipCardPayload } from '../utils/statCardCanvas';
import PlayerAvatar from '../components/PlayerAvatar';
import SEOHead from '../components/SEOHead';
import StatCardModal from '../components/StatCardModal';

type CategoryFilter = 'all' | PartnershipCategory;
type FormatFilter = 'ALL' | 'Test' | 'ODI' | 'T20I';
type PartnershipSort = 'curated' | 'highest' | 'votes' | 'newest' | 'oldest';
type DecadeFilter = 'all' | '2000s' | '2010s' | '2020s';
type ViewMode = 'cards' | 'timeline';

function extractYear(label: string): number {
  const m = normalizeBnDigits(label).match(/\d{4}/);
  return m ? Number(m[0]) : 0;
}

const VALID_CATEGORIES: CategoryFilter[] = ['all', 'batting', 'bowling', 'tigresses'];
const VALID_FORMATS: FormatFilter[] = ['ALL', 'Test', 'ODI', 'T20I'];
const VALID_SORTS: PartnershipSort[] = ['curated', 'highest', 'votes', 'newest', 'oldest'];
const VALID_DECADES: DecadeFilter[] = ['all', '2000s', '2010s', '2020s'];
const VALID_VIEWS: ViewMode[] = ['cards', 'timeline'];

function matchesFormatFilter(entry: PartnershipEntry, fmt: FormatFilter): boolean {
  if (fmt === 'ALL') return true;
  if (fmt === 'Test') return entry.format === 'Test';
  if (fmt === 'ODI') return entry.format === 'ODI' || entry.format === 'W-ODI';
  return entry.format === 'T20I' || entry.format === 'W-T20I';
}

export default function PartnershipsPage() {
  const { lang } = useLanguage();
  const { players } = useData();
  const { track } = useTrackEvent();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawCat = searchParams.get('category') as CategoryFilter | null;
  const rawFmt = searchParams.get('format') as FormatFilter | null;
  const rawSort = searchParams.get('sort') as PartnershipSort | null;
  const rawDecade = searchParams.get('decade') as DecadeFilter | null;
  const rawView = searchParams.get('view') as ViewMode | null;

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>(
    rawCat && VALID_CATEGORIES.includes(rawCat) ? rawCat : 'all'
  );
  const [formatFilter, setFormatFilter] = useState<FormatFilter>(
    rawFmt && VALID_FORMATS.includes(rawFmt) ? rawFmt : 'ALL'
  );
  const [sortBy, setSortBy] = useState<PartnershipSort>(
    rawSort && VALID_SORTS.includes(rawSort) ? rawSort : 'curated'
  );
  const [decadeFilter, setDecadeFilter] = useState<DecadeFilter>(
    rawDecade && VALID_DECADES.includes(rawDecade) ? rawDecade : 'all'
  );
  const [viewMode, setViewMode] = useState<ViewMode>(
    rawView && VALID_VIEWS.includes(rawView) ? rawView : 'cards'
  );
  const [scorecardOnly, setScorecardOnly] = useState<boolean>(
    searchParams.get('scorecard') === '1'
  );
  const [searchQuery, setSearchQuery] = useState('');

  const updateFilterParams = (updates: {
    category?: CategoryFilter;
    format?: FormatFilter;
    sort?: PartnershipSort;
    decade?: DecadeFilter;
    view?: ViewMode;
    scorecard?: boolean;
  }) => {
    const next = new URLSearchParams(searchParams);
    if (updates.category !== undefined) {
      if (updates.category === 'all') next.delete('category');
      else next.set('category', updates.category);
    }
    if (updates.format !== undefined) {
      if (updates.format === 'ALL') next.delete('format');
      else next.set('format', updates.format);
    }
    if (updates.sort !== undefined) {
      if (updates.sort === 'curated') next.delete('sort');
      else next.set('sort', updates.sort);
    }
    if (updates.decade !== undefined) {
      if (updates.decade === 'all') next.delete('decade');
      else next.set('decade', updates.decade);
    }
    if (updates.view !== undefined) {
      if (updates.view === 'cards') next.delete('view');
      else next.set('view', updates.view);
    }
    if (updates.scorecard !== undefined) {
      if (!updates.scorecard) next.delete('scorecard');
      else next.set('scorecard', '1');
    }
    setSearchParams(next, { replace: true });
  };

  const [tallies, setTallies] = useState<Record<string, number>>({});
  const [loadingVotes, setLoadingVotes] = useState(true);
  const [votedId, setVotedId] = useState<string | null>(() => getSavedLocalPartnershipVote());
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [voteError, setVoteError] = useState<string | null>(null);
  const [sharePayload, setSharePayload] = useState<PartnershipCardPayload | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingVotes(true);
    fetchAllPartnershipVotes()
      .then((res) => {
        if (active) setTallies(res);
      })
      .finally(() => {
        if (active) setLoadingVotes(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const playerMap = useMemo(() => {
    const map = new Map<string, (typeof players)[number]>();
    players.forEach((p) => map.set(p.id, p));
    return map;
  }, [players]);

  const counts = useMemo(
    () => ({
      all: PARTNERSHIP_VAULT.length,
      batting: PARTNERSHIP_VAULT.filter((p) => p.category === 'batting').length,
      bowling: PARTNERSHIP_VAULT.filter((p) => p.category === 'bowling').length,
      tigresses: PARTNERSHIP_VAULT.filter((p) => p.category === 'tigresses').length,
      scorecards: PARTNERSHIP_VAULT.filter((p) => Boolean(p.matchId)).length,
    }),
    []
  );

  const totalVotes = useMemo(
    () => Object.values(tallies).reduce((acc, n) => acc + n, 0),
    [tallies]
  );

  const filteredEntries = useMemo(() => {
    const q = normalizeBnDigits(searchQuery.trim()).toLowerCase();
    const list = PARTNERSHIP_VAULT.filter((entry) => {
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;
      if (!matchesFormatFilter(entry, formatFilter)) return false;
      if (scorecardOnly && !entry.matchId) return false;
      const yr = extractYear(entry.yearLabelEn);
      if (decadeFilter === '2000s' && (yr < 2000 || yr > 2009)) return false;
      if (decadeFilter === '2010s' && (yr < 2010 || yr > 2019)) return false;
      if (decadeFilter === '2020s' && yr < 2020) return false;
      if (q) {
        const hay = normalizeBnDigits(
          [
            entry.titleEn,
            entry.titleBn,
            entry.playerA.labelEn,
            entry.playerA.labelBn,
            entry.playerB.labelEn,
            entry.playerB.labelBn,
            entry.opponentEn,
            entry.opponentBn,
            entry.venueEn,
            entry.venueBn,
            entry.yearLabelEn,
            entry.yearLabelBn,
            entry.format,
            entry.headlineStatEn,
            entry.headlineStatBn,
          ].join(' ')
        ).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'highest') return [...list].sort((a, b) => b.totalValue - a.totalValue);
    if (sortBy === 'votes') {
      return [...list].sort((a, b) => (tallies[b.id] || 0) - (tallies[a.id] || 0) || b.totalValue - a.totalValue);
    }
    if (sortBy === 'newest') {
      return [...list].sort((a, b) => extractYear(b.yearLabelEn) - extractYear(a.yearLabelEn));
    }
    if (sortBy === 'oldest') {
      return [...list].sort((a, b) => extractYear(a.yearLabelEn) - extractYear(b.yearLabelEn));
    }
    if (viewMode === 'timeline') {
      return [...list].sort((a, b) => extractYear(a.yearLabelEn) - extractYear(b.yearLabelEn));
    }
    return list;
  }, [categoryFilter, formatFilter, decadeFilter, scorecardOnly, searchQuery, sortBy, viewMode, tallies]);

  const timelineYears = useMemo(() => {
    const seen = new Set<number>();
    const list: Array<{ year: number; yearBn: string; anchorId: string }> = [];
    for (const entry of filteredEntries) {
      const yr = extractYear(entry.yearLabelEn);
      if (yr > 0 && !seen.has(yr)) {
        seen.add(yr);
        list.push({
          year: yr,
          yearBn: formatNumber(yr, 'bn'),
          anchorId: `pt-${entry.id}`,
        });
      }
    }
    return list;
  }, [filteredEntries]);

  const hasFilters =
    categoryFilter !== 'all' ||
    formatFilter !== 'ALL' ||
    decadeFilter !== 'all' ||
    scorecardOnly ||
    sortBy !== 'curated' ||
    searchQuery.trim() !== '';

  const resetFilters = () => {
    setCategoryFilter('all');
    setFormatFilter('ALL');
    setDecadeFilter('all');
    setScorecardOnly(false);
    setSortBy('curated');
    setSearchQuery('');
    const next = new URLSearchParams(searchParams);
    next.delete('category');
    next.delete('format');
    next.delete('decade');
    next.delete('sort');
    next.delete('scorecard');
    setSearchParams(next, { replace: true });
  };

  const leaderboard = useMemo(() => {
    const ranked = PARTNERSHIP_VAULT.map((entry) => ({
      entry,
      votes: tallies[entry.id] || 0,
    })).sort((a, b) => b.votes - a.votes);
    return ranked.slice(0, 5);
  }, [tallies]);

  const topVotes = Math.max(1, leaderboard[0]?.votes || 1);

  const handleCastVote = async (entry: PartnershipEntry) => {
    if (votedId || submittingId) return;
    setVoteError(null);
    setSubmittingId(entry.id);
    const updatedCount = await castPartnershipVote(entry.id);
    setSubmittingId(null);

    if (updatedCount === null) {
      setVoteError(
        lang === 'bn'
          ? 'এই মুহূর্তে ভোট সংরক্ষণ করা যায়নি। অনুগ্রহ করে একটু পরে আবার চেষ্টা করুন।'
          : 'Could not save your vote right now. Please try again shortly.'
      );
      return;
    }

    setVotedId(entry.id);
    saveLocalPartnershipVote(entry.id);
    setTallies((prev) => ({ ...prev, [entry.id]: updatedCount }));
    track('feature_use', { feature: 'partnership_vote', partnershipId: entry.id });
  };

  const openShareCard = (entry: PartnershipEntry) => {
    const { pctA, pctB } = computePartnershipSplit(entry);
    const pA = playerMap.get(entry.playerA.playerId);
    const pB = playerMap.get(entry.playerB.playerId);
    const isWickets = entry.metricType === 'career-wickets';

    setSharePayload({
      id: entry.id,
      category: entry.category,
      format: entry.format,
      headlineStatEn: entry.headlineStatEn,
      headlineStatBn: entry.headlineStatBn,
      titleEn: entry.titleEn,
      titleBn: entry.titleBn,
      wicketLabelEn: entry.wicketLabelEn,
      wicketLabelBn: entry.wicketLabelBn,
      opponentEn: entry.opponentEn,
      opponentBn: entry.opponentBn,
      venueEn: entry.venueEn,
      venueBn: entry.venueBn,
      yearLabelEn: entry.yearLabelEn,
      yearLabelBn: entry.yearLabelBn,
      splitNoteEn: entry.splitNoteEn,
      splitNoteBn: entry.splitNoteBn,
      playerANameEn: entry.playerA.labelEn,
      playerANameBn: entry.playerA.labelBn,
      playerAValue: entry.playerA.value,
      playerASuffix: entry.playerA.suffix,
      playerAImageUrl: pA?.imageUrl,
      playerAPct: pctA,
      playerBNameEn: entry.playerB.labelEn,
      playerBNameBn: entry.playerB.labelBn,
      playerBValue: entry.playerB.value,
      playerBSuffix: entry.playerB.suffix,
      playerBImageUrl: pB?.imageUrl,
      playerBPct: pctB,
      metricUnitEn: isWickets ? 'W' : 'R',
      metricUnitBn: isWickets ? 'উই.' : 'রান',
      votes: tallies[entry.id] || 0,
    });
  };

  const getCategoryLabel = (cat: PartnershipCategory): string => {
    if (cat === 'batting') return lang === 'bn' ? 'ব্যাটিং জুটি' : 'Batting Stand';
    if (cat === 'bowling') return lang === 'bn' ? 'বোলিং জুটি' : 'Bowling Duo';
    return lang === 'bn' ? 'টাইগ্রেস জুটি' : 'Tigresses Duo';
  };

  const getMetricUnit = (entry: PartnershipEntry): string => {
    if (entry.metricType === 'career-wickets') return lang === 'bn' ? 'উই.' : 'Wkts';
    return lang === 'bn' ? 'রান' : 'Runs';
  };

  const seoTitle =
    lang === 'bn'
      ? 'আইকনিক জুটি ও যুগলবন্দি আর্কাইভ | Cricketer.bd'
      : 'All-Time Partnerships & Iconic Stands Vault | Cricketer.bd';
  const seoDesc =
    lang === 'bn'
      ? 'বাংলাদেশ ক্রিকেটের সর্বকালের সেরা ব্যাটিং জুটি, কিংবদন্তি বোলিং যুগলবন্দি ও টাইগ্রেস জুটি—অবদান বিভাজন, ম্যাচ স্কোরকার্ড, লাইভ ফ্যান ভোট ও শেয়ারযোগ্য PNG কার্ড।'
      : 'Explore Bangladesh cricket’s greatest batting stands, iconic bowling duos, and Tigresses partnerships with contribution split bars, linked scorecards, live fan voting, and shareable PNG cards.';

  return (
    <div className="min-h-screen bg-[#f6f5f0] dark:bg-slate-950 text-gray-900 dark:text-slate-100 pb-20">
      <SEOHead title={seoTitle} description={seoDesc} />

      {/* Archival Bottle-Green Hero */}
      <section className="relative bg-flag-600 dark:bg-[#03261d] text-white border-b border-flag-700/60 dark:border-emerald-900/60 overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 25%, #facc15 0%, transparent 45%), radial-gradient(circle at 85% 75%, #f42a41 0%, transparent 40%)',
          }}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-10 relative">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.2em] text-flag-gold-400 mb-3">
                <Handshake className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {lang === 'bn'
                    ? 'বাংলাদেশ ক্রিকেট আর্কাইভ'
                    : 'Bangladesh Cricket Heritage Vault'}
                </span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.08]">
                {lang === 'bn' ? (
                  <>
                    আইকনিক <span className="text-flag-gold-400">জুটি ও যুগলবন্দি</span> ভল্ট
                  </>
                ) : (
                  <>
                    Partnerships &amp; <span className="text-flag-gold-400">Iconic Stands</span> Vault
                  </>
                )}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-white/80 leading-relaxed max-w-2xl">
                {lang === 'bn'
                  ? 'ওয়েলিংটনের ৩৫৯ থেকে রাওয়ালপিন্ডির ২৬/৬ প্রত্যাবর্তন, সোনালি যুগের বোলিং জুটি ও এশিয়া কাপজয়ী টাইগ্রেস যুগলবন্দি—প্রতিটি জুটির অবদান, স্কোরকার্ড ও লাইভ ফ্যান ভোট।'
                  : 'From Wellington’s 359 mountain to Rawalpindi’s 26/6 counter-attack, golden-era bowling tandems, and Asia Cup-winning Tigresses duos—complete with split bars, scorecards, and live fan voting.'}
              </p>
            </div>

            {/* Compact Archival KPI Strip */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
              <div className="bg-white/10 border border-white/15 rounded-2xl px-4 py-3 text-left min-w-[96px]">
                <div className="text-[10px] font-bold uppercase tracking-widest text-white/70">
                  {lang === 'bn' ? 'মোট জুটি' : 'Stands & Duos'}
                </div>
                <div className="mt-1 text-2xl sm:text-3xl font-black tabular-nums text-white">
                  {formatNumber(counts.all, lang)}
                </div>
              </div>
              <div className="bg-white/10 border border-white/15 rounded-2xl px-4 py-3 text-left min-w-[96px]">
                <div className="text-[10px] font-bold uppercase tracking-widest text-white/70">
                  {lang === 'bn' ? 'স্কোরকার্ড' : 'Scorecards'}
                </div>
                <div className="mt-1 text-2xl sm:text-3xl font-black tabular-nums text-flag-gold-400">
                  {formatNumber(counts.scorecards, lang)}
                </div>
              </div>
              <div className="bg-white/10 border border-white/15 rounded-2xl px-4 py-3 text-left min-w-[96px]">
                <div className="text-[10px] font-bold uppercase tracking-widest text-white/70">
                  {lang === 'bn' ? 'ফ্যান ভোট' : 'Fan Votes'}
                </div>
                <div className="mt-1 text-2xl sm:text-3xl font-black tabular-nums text-emerald-300">
                  {loadingVotes ? '—' : formatNumber(totalVotes, lang)}
                </div>
              </div>
            </div>
          </div>

          {/* Category Segmented Tabs & Format Filter */}
          <div className="mt-8 pt-6 border-t border-white/15 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label={lang === 'bn' ? 'জুটির ধরন' : 'Partnership categories'}
              className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0"
            >
              {(
                [
                  { id: 'all', labelEn: `All (${counts.all})`, labelBn: `সব (${formatNumber(counts.all, 'bn')})` },
                  { id: 'batting', labelEn: `Batting Stands (${counts.batting})`, labelBn: `ব্যাটিং জুটি (${formatNumber(counts.batting, 'bn')})` },
                  { id: 'bowling', labelEn: `Bowling Duos (${counts.bowling})`, labelBn: `বোলিং জুটি (${formatNumber(counts.bowling, 'bn')})` },
                  { id: 'tigresses', labelEn: `Tigresses (${counts.tigresses})`, labelBn: `টাইগ্রেস (${formatNumber(counts.tigresses, 'bn')})` },
                ] as const
              ).map((tab) => {
                const active = categoryFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setCategoryFilter(tab.id);
                      updateFilterParams({ category: tab.id });
                    }}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                      active
                        ? 'bg-flag-gold-400 text-gray-950 border-flag-gold-400'
                        : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                    }`}
                  >
                    {lang === 'bn' ? tab.labelBn : tab.labelEn}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto">
              <span className="text-[11px] font-bold uppercase tracking-widest text-white/65 mr-1 shrink-0">
                {lang === 'bn' ? 'ফরম্যাট:' : 'Format:'}
              </span>
              {(['ALL', 'Test', 'ODI', 'T20I'] as const).map((fmt) => {
                const active = formatFilter === fmt;
                const label =
                  fmt === 'ALL'
                    ? lang === 'bn'
                      ? 'সব'
                      : 'All'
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
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                      active
                        ? 'bg-white text-flag-700 border-white'
                        : 'bg-transparent text-white/85 border-white/25 hover:bg-white/10'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-10">
        {/* Live Community Leaderboard: Most Iconic Partnership */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200 dark:border-slate-800 shadow-xs p-6 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-stone-100 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.18em] text-flag-600 dark:text-emerald-400">
                <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {lang === 'bn'
                    ? 'লাইভ কমিউনিটি জরিপ'
                    : 'Live Community Poll'}
                </span>
              </div>
              <h2 className="mt-1 text-xl sm:text-2xl font-black tracking-tight text-gray-900 dark:text-white">
                {lang === 'bn'
                  ? 'বাংলাদেশের সবচেয়ে আইকনিক জুটি কোনটি?'
                  : 'Most Iconic Bangladesh Partnership'}
              </h2>
            </div>

            <div className="text-xs font-bold text-gray-600 dark:text-slate-300 tabular-nums shrink-0">
              {votedId ? (
                <span className="inline-flex items-center gap-1.5 text-flag-600 dark:text-emerald-400 font-extrabold">
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {lang === 'bn' ? 'আপনার ভোট নথিভুক্ত হয়েছে' : 'Your vote is recorded'}
                </span>
              ) : (
                <span>
                  {lang === 'bn'
                    ? 'নিচের যেকোনো জুটি কার্ডে আপনার পছন্দের ভোট দিন'
                    : 'Pick your all-time favorite below to vote live'}
                </span>
              )}
            </div>
          </div>

          {voteError && (
            <div className="mt-4 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-semibold text-red-700 dark:text-red-300">
              {voteError}
            </div>
          )}

          <div className="mt-5 space-y-3">
            {leaderboard.map(({ entry, votes }, idx) => {
              const sharePct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
              const barPct = totalVotes > 0 ? Math.max(4, Math.round((votes / topVotes) * 100)) : 0;
              const isUserPick = votedId === entry.id;
              const isSubmitting = submittingId === entry.id;

              return (
                <div
                  key={entry.id}
                  className={`flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-3.5 rounded-2xl border transition-colors ${
                    isUserPick
                      ? 'bg-flag-50/70 dark:bg-emerald-950/30 border-flag-500/40 dark:border-emerald-500/40'
                      : 'bg-stone-50/70 dark:bg-slate-800/40 border-stone-200/70 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 sm:w-[320px] shrink-0">
                    <span className="w-7 text-sm font-black tabular-nums text-gray-400 dark:text-slate-500 shrink-0">
                      #{formatNumber(idx + 1, lang)}
                    </span>
                    <div className="min-w-0">
                      <a
                        href={`#${entry.id}`}
                        className="text-sm font-black text-gray-900 dark:text-white hover:text-flag-600 dark:hover:text-emerald-400 transition-colors truncate block"
                      >
                        {lang === 'bn' ? entry.titleBn : entry.titleEn}
                      </a>
                      <div className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 truncate">
                        {lang === 'bn' ? entry.playerA.labelBn : entry.playerA.labelEn} &amp;{' '}
                        {lang === 'bn' ? entry.playerB.labelBn : entry.playerB.labelEn} ·{' '}
                        {lang === 'bn' ? entry.headlineStatBn : entry.headlineStatEn}
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 min-w-0 flex items-center gap-3">
                    <div className="flex-1 h-2.5 bg-stone-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          idx === 0
                            ? 'bg-flag-gold-400'
                            : 'bg-flag-500 dark:bg-emerald-500'
                        }`}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                    <div className="text-right shrink-0 w-24 tabular-nums">
                      <div className="text-xs font-black text-gray-900 dark:text-white">
                        {loadingVotes ? '—' : formatNumber(votes, lang)}{' '}
                        <span className="font-semibold text-gray-500 dark:text-slate-400">
                          ({formatNumber(sharePct, lang)}%)
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 flex sm:justify-end">
                    <button
                      type="button"
                      disabled={Boolean(votedId) || Boolean(submittingId)}
                      onClick={() => void handleCastVote(entry)}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer border disabled:cursor-default ${
                        isUserPick
                          ? 'bg-flag-500 text-white border-flag-500'
                          : votedId
                            ? 'bg-transparent text-gray-400 dark:text-slate-500 border-stone-200 dark:border-slate-800'
                            : 'bg-white dark:bg-slate-900 text-flag-600 dark:text-emerald-400 border-flag-500/35 dark:border-emerald-500/40 hover:bg-flag-500 hover:text-white dark:hover:bg-emerald-600'
                      }`}
                    >
                      {isSubmitting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : isUserPick ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {isUserPick
                          ? lang === 'bn'
                            ? 'ভোট দেওয়া হয়েছে'
                            : 'Voted'
                          : lang === 'bn'
                            ? 'ভোট দিন'
                            : 'Vote'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Partnerships Vault Grid */}
        <section>
          {/* Interactive Search, Decade, Scorecard, Sort & View Toolbar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-stone-200 dark:border-slate-800 p-4 mb-5 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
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
                      ? 'খেলোয়াড়, প্রতিপক্ষ, ভেন্যু বা সাল খুঁজুন...'
                      : 'Search partner, opponent, venue, or year...'
                  }
                  className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-gray-900 dark:text-slate-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-flag-500"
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

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={scorecardOnly}
                  onClick={() => {
                    const next = !scorecardOnly;
                    setScorecardOnly(next);
                    updateFilterParams({ scorecard: next });
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[34px] rounded-xl text-xs font-bold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    scorecardOnly
                      ? 'bg-flag-600 text-white border-flag-600'
                      : 'bg-stone-50 dark:bg-slate-800 text-gray-700 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:border-flag-500/60'
                  }`}
                >
                  <ScrollText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'স্কোরকার্ড সহ' : 'With Scorecard'}</span>
                </button>

                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-xl text-xs font-bold bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-gray-800 dark:text-slate-200">
                  <ArrowUpDown className="w-3.5 h-3.5 text-gray-400 shrink-0" aria-hidden="true" />
                  <select
                    aria-label={lang === 'bn' ? 'জুটি সাজান' : 'Sort partnerships'}
                    value={sortBy}
                    onChange={(e) => {
                      const val = e.target.value as PartnershipSort;
                      setSortBy(val);
                      updateFilterParams({ sort: val });
                    }}
                    className="bg-transparent focus:outline-none cursor-pointer font-bold"
                  >
                    <option value="curated" className="dark:bg-slate-900">{lang === 'bn' ? 'নির্বাচিত ক্রম' : 'Curated Order'}</option>
                    <option value="highest" className="dark:bg-slate-900">{lang === 'bn' ? 'সর্বোচ্চ রান / উইকেট' : 'Highest Value'}</option>
                    <option value="votes" className="dark:bg-slate-900">{lang === 'bn' ? 'সর্বাধিক ভোট' : 'Most Voted'}</option>
                    <option value="newest" className="dark:bg-slate-900">{lang === 'bn' ? 'নতুন → পুরাতন' : 'Newest First'}</option>
                    <option value="oldest" className="dark:bg-slate-900">{lang === 'bn' ? 'পুরাতন → নতুন' : 'Oldest First'}</option>
                  </select>
                </label>

                <div
                  className="inline-flex items-center p-0.5 rounded-xl bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-slate-700"
                  role="group"
                  aria-label={lang === 'bn' ? 'প্রদর্শনের ধরন' : 'Partnerships view mode'}
                >
                  <button
                    type="button"
                    aria-pressed={viewMode === 'cards'}
                    onClick={() => {
                      setViewMode('cards');
                      updateFilterParams({ view: 'cards' });
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[32px] ${
                      viewMode === 'cards'
                        ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900'
                        : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'কার্ড' : 'Cards'}</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={viewMode === 'timeline'}
                    onClick={() => {
                      setViewMode('timeline');
                      updateFilterParams({ view: 'timeline' });
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[32px] ${
                      viewMode === 'timeline'
                        ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900'
                        : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'টাইমলাইন' : 'Timeline'}</span>
                  </button>
                </div>

                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer px-1 min-h-[34px]"
                  >
                    {lang === 'bn' ? 'রিসেট' : 'Reset'}
                  </button>
                )}
              </div>
            </div>

            {/* Decade Filter Chips */}
            <div className="pt-3 border-t border-stone-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={lang === 'bn' ? 'দশক ফিল্টার' : 'Filter by decade'}>
                {(
                  [
                    { id: 'all', en: 'All Eras', bn: 'সকল সময়' },
                    { id: '2000s', en: '2000s', bn: '২০০০ দশক' },
                    { id: '2010s', en: '2010s', bn: '২০১০ দশক' },
                    { id: '2020s', en: '2020s', bn: '২০২০ দশক' },
                  ] as const
                ).map((dec) => (
                  <button
                    key={dec.id}
                    type="button"
                    aria-pressed={decadeFilter === dec.id}
                    onClick={() => {
                      setDecadeFilter(dec.id);
                      updateFilterParams({ decade: dec.id });
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[32px] border ${
                      decadeFilter === dec.id
                        ? 'bg-flag-gold-400 text-gray-950 border-flag-gold-400'
                        : 'bg-stone-50 dark:bg-slate-800 text-gray-700 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:border-amber-500/60'
                    }`}
                  >
                    {lang === 'bn' ? dec.bn : dec.en}
                  </button>
                ))}
              </div>

              {viewMode === 'timeline' && timelineYears.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-0.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 shrink-0">
                    {lang === 'bn' ? 'সাল:' : 'Jump:'}
                  </span>
                  {timelineYears.map((item) => (
                    <a
                      key={item.year}
                      href={`#${item.anchorId}`}
                      className="px-2 py-0.5 rounded-md text-[11px] font-black tabular-nums bg-stone-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-flag-600 hover:text-white transition-colors whitespace-nowrap shrink-0 min-h-[28px] inline-flex items-center"
                    >
                      {lang === 'bn' ? item.yearBn : item.year}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <h2 className="text-lg sm:text-xl font-black tracking-tight text-gray-900 dark:text-white">
              {lang === 'bn'
                ? `${formatNumber(filteredEntries.length, 'bn')}টি সংরক্ষিত জুটি ও যুগলবন্দি`
                : `${filteredEntries.length} Archived Stands & Duos`}
            </h2>
            <Link
              to="/records"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
            >
              <span>
                {lang === 'bn' ? 'পূর্ণাঙ্গ রেকর্ড বুক দেখুন' : 'View Full Record Book'}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {filteredEntries.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200 dark:border-slate-800 p-10 text-center">
              <p className="text-sm font-bold text-gray-600 dark:text-slate-300">
                {lang === 'bn'
                  ? 'এই ফিল্টারে কোনো জুটি পাওয়া যায়নি।'
                  : 'No partnerships match your current filters or search.'}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 px-4 py-2 rounded-xl bg-flag-500 text-white text-xs font-bold hover:bg-flag-600 transition-colors cursor-pointer"
              >
                {lang === 'bn' ? 'সব জুটি দেখান' : 'Reset Filters'}
              </button>
            </div>
          ) : viewMode === 'timeline' ? (
            <div className="relative pl-6 sm:pl-10 space-y-5 before:content-[''] before:absolute before:left-[11px] sm:before:left-[19px] before:top-3 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-flag-600 before:via-flag-gold-400 before:to-flag-red-500">
              {filteredEntries.map((entry) => {
                const { pctA, pctB } = computePartnershipSplit(entry);
                const votes = tallies[entry.id] || 0;
                const isUserPick = votedId === entry.id;
                const isSubmitting = submittingId === entry.id;
                const unit = getMetricUnit(entry);
                const dotColor =
                  entry.category === 'tigresses'
                    ? 'bg-rose-600 ring-rose-500/30'
                    : entry.category === 'bowling'
                      ? 'bg-slate-700 dark:bg-slate-300 ring-slate-500/30'
                      : 'bg-flag-600 dark:bg-emerald-400 ring-flag-500/30';

                return (
                  <article
                    key={entry.id}
                    id={`pt-${entry.id}`}
                    className={`relative scroll-mt-24 bg-white dark:bg-slate-900 rounded-2xl border p-5 sm:p-6 shadow-xs transition-colors ${
                      isUserPick
                        ? 'border-flag-500 dark:border-emerald-500'
                        : 'border-stone-200 dark:border-slate-800'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[22px] sm:-left-[30px] top-6 w-4 h-4 rounded-full border-2 border-white dark:border-slate-950 ring-2 ${dotColor}`}
                    />
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="text-lg sm:text-xl font-black tabular-nums text-gray-900 dark:text-white leading-none">
                            {lang === 'bn' ? entry.yearLabelBn : entry.yearLabelEn}
                          </span>
                          <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-flag-600 dark:text-emerald-400">
                            {getCategoryLabel(entry.category)} · {entry.format} ·{' '}
                            {lang === 'bn' ? entry.opponentBn : entry.opponentEn}
                          </span>
                        </div>
                        <h3 className="text-lg sm:text-xl font-black tracking-tight text-gray-900 dark:text-white leading-snug">
                          {lang === 'bn' ? entry.titleBn : entry.titleEn}
                        </h3>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-2xl sm:text-3xl font-black tabular-nums text-flag-600 dark:text-flag-gold-400 leading-none">
                          {lang === 'bn' ? entry.headlineStatBn : entry.headlineStatEn}
                        </div>
                        <div className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400">
                          {unit}
                        </div>
                      </div>
                    </div>

                    <p className="mt-2 text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
                      {lang === 'bn' ? entry.storyBn : entry.storyEn}
                    </p>

                    {/* Compact Contribution Split Bar */}
                    <div className="mt-3.5 max-w-xl">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold tabular-nums mb-1">
                        <Link
                          to={`/players/${entry.playerA.playerId}`}
                          className="text-flag-600 dark:text-emerald-400 hover:underline truncate"
                        >
                          {lang === 'bn' ? entry.playerA.labelBn : entry.playerA.labelEn} (
                          {formatNumber(entry.playerA.value, lang)}
                          {entry.playerA.suffix || ''}, {formatNumber(pctA, lang)}%)
                        </Link>
                        <Link
                          to={`/players/${entry.playerB.playerId}`}
                          className="text-amber-700 dark:text-flag-gold-400 hover:underline truncate text-right"
                        >
                          {lang === 'bn' ? entry.playerB.labelBn : entry.playerB.labelEn} (
                          {formatNumber(entry.playerB.value, lang)}
                          {entry.playerB.suffix || ''}, {formatNumber(pctB, lang)}%)
                        </Link>
                      </div>
                      <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-stone-200 dark:bg-slate-800">
                        <div className="h-full bg-flag-500 dark:bg-emerald-500" style={{ width: `${pctA}%` }} />
                        <div className="h-full bg-flag-gold-400 border-l-2 border-white dark:border-slate-900" style={{ width: `${pctB}%` }} />
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-stone-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={Boolean(votedId) || Boolean(submittingId)}
                          onClick={() => void handleCastVote(entry)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer border disabled:cursor-default min-h-[34px] ${
                            isUserPick
                              ? 'bg-flag-500 text-white border-flag-500'
                              : votedId
                                ? 'bg-stone-50 dark:bg-slate-800/50 text-gray-500 dark:text-slate-400 border-stone-200 dark:border-slate-700'
                                : 'bg-flag-50 dark:bg-emerald-950/40 text-flag-700 dark:text-emerald-300 border-flag-500/30 dark:border-emerald-500/40 hover:bg-flag-500 hover:text-white'
                          }`}
                        >
                          {isSubmitting ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          ) : isUserPick ? (
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Vote className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {isUserPick
                              ? lang === 'bn'
                                ? 'ভোটকৃত'
                                : 'Voted'
                              : lang === 'bn'
                                ? 'ভোট দিন'
                                : 'Vote'}
                          </span>
                          <span className="tabular-nums opacity-80">
                            ({loadingVotes ? '—' : formatNumber(votes, lang)})
                          </span>
                        </button>

                        {entry.matchId && (
                          <Link
                            to={`/matches/${entry.matchId}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-200 hover:border-flag-500/50 min-h-[34px]"
                          >
                            <ScrollText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{lang === 'bn' ? 'স্কোরকার্ড' : 'Scorecard'}</span>
                          </Link>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => openShareCard(entry)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-black dark:hover:bg-white transition-colors cursor-pointer min-h-[34px]"
                      >
                        <ImageDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'PNG কার্ড' : 'PNG Card'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredEntries.map((entry) => {
                const { pctA, pctB } = computePartnershipSplit(entry);
                const playerAObj = playerMap.get(entry.playerA.playerId);
                const playerBObj = playerMap.get(entry.playerB.playerId);
                const division: 'men' | 'women' =
                  entry.category === 'tigresses' ? 'women' : 'men';
                const votes = tallies[entry.id] || 0;
                const isUserPick = votedId === entry.id;
                const isSubmitting = submittingId === entry.id;
                const unit = getMetricUnit(entry);

                const kickerParts = [
                  getCategoryLabel(entry.category),
                  entry.format,
                  lang === 'bn' ? entry.opponentBn : entry.opponentEn,
                  lang === 'bn' ? entry.yearLabelBn : entry.yearLabelEn,
                ];
                if (entry.wicketLabelEn || entry.wicketLabelBn) {
                  kickerParts.push(
                    lang === 'bn'
                      ? entry.wicketLabelBn || ''
                      : entry.wicketLabelEn || ''
                  );
                }

                return (
                  <article
                    key={entry.id}
                    id={entry.id}
                    className={`bg-white dark:bg-slate-900 rounded-3xl border shadow-xs flex flex-col overflow-hidden transition-colors ${
                      isUserPick
                        ? 'border-flag-500 dark:border-emerald-500'
                        : 'border-stone-200 dark:border-slate-800 hover:border-stone-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {/* Top Accent Strip */}
                    <div
                      className={`h-1 w-full ${
                        entry.category === 'tigresses'
                          ? 'bg-gradient-to-r from-[#be123c] via-flag-gold-400 to-flag-500'
                          : entry.category === 'bowling'
                            ? 'bg-gradient-to-r from-flag-600 via-emerald-500 to-slate-800'
                            : 'bg-gradient-to-r from-flag-500 via-flag-gold-400 to-flag-red-500'
                      }`}
                    />

                    <div className="p-6 flex flex-col flex-1">
                      {/* Header: Unboxed Editorial Kicker + Headline Stat */}
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-flag-600 dark:text-emerald-400">
                            {kickerParts.join(' · ')}
                          </div>
                          <h3 className="mt-1.5 text-xl font-black tracking-tight text-gray-900 dark:text-white leading-snug">
                            {lang === 'bn' ? entry.titleBn : entry.titleEn}
                          </h3>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-2xl sm:text-3xl font-black tracking-tight tabular-nums text-flag-600 dark:text-flag-gold-400 leading-none">
                            {lang === 'bn' ? entry.headlineStatBn : entry.headlineStatEn}
                          </div>
                          <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400">
                            {entry.metricType === 'stand-runs'
                              ? entry.unbroken
                                ? lang === 'bn'
                                  ? 'অবিচ্ছিন্ন জুটি'
                                  : 'Unbroken Stand'
                                : lang === 'bn'
                                  ? 'ইনিংস জুটি'
                                  : 'Partnership Stand'
                              : lang === 'bn'
                                ? 'সম্মিলিত ক্যারিয়ার'
                                : 'Combined Career'}
                          </div>
                        </div>
                      </div>

                      {/* Venue context */}
                      <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-slate-400">
                        <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{lang === 'bn' ? entry.venueBn : entry.venueEn}</span>
                      </div>

                      {/* Story */}
                      <p className="mt-3 text-sm text-gray-700 dark:text-slate-300 leading-relaxed">
                        {lang === 'bn' ? entry.storyBn : entry.storyEn}
                      </p>

                      {/* Players Row */}
                      <div className="mt-5 grid grid-cols-2 gap-3">
                        <Link
                          to={`/players/${entry.playerA.playerId}`}
                          className="group flex items-center gap-3 p-3 rounded-2xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200/70 dark:border-slate-800 hover:border-flag-500/50 dark:hover:border-emerald-500/50 transition-colors min-w-0"
                        >
                          <PlayerAvatar
                            name={entry.playerA.labelEn}
                            imageUrl={playerAObj?.imageUrl}
                            division={division}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-black text-gray-900 dark:text-white group-hover:text-flag-600 dark:group-hover:text-emerald-400 truncate">
                              {lang === 'bn' ? entry.playerA.labelBn : entry.playerA.labelEn}
                            </div>
                            <div className="text-xs font-bold tabular-nums text-flag-600 dark:text-emerald-400">
                              {formatNumber(entry.playerA.value, lang)}
                              {entry.playerA.suffix || ''} {unit}
                            </div>
                          </div>
                        </Link>

                        <Link
                          to={`/players/${entry.playerB.playerId}`}
                          className="group flex items-center gap-3 p-3 rounded-2xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200/70 dark:border-slate-800 hover:border-amber-500/50 dark:hover:border-flag-gold-400/50 transition-colors min-w-0"
                        >
                          <PlayerAvatar
                            name={entry.playerB.labelEn}
                            imageUrl={playerBObj?.imageUrl}
                            division={division}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-black text-gray-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-flag-gold-400 truncate">
                              {lang === 'bn' ? entry.playerB.labelBn : entry.playerB.labelEn}
                            </div>
                            <div className="text-xs font-bold tabular-nums text-amber-700 dark:text-flag-gold-400">
                              {formatNumber(entry.playerB.value, lang)}
                              {entry.playerB.suffix || ''} {unit}
                            </div>
                          </div>
                        </Link>
                      </div>

                      {/* Contribution Split Bar */}
                      <div className="mt-4">
                        <div className="flex items-center justify-between text-[11px] font-extrabold tabular-nums mb-1.5">
                          <span className="text-flag-600 dark:text-emerald-400">
                            {lang === 'bn' ? entry.playerA.labelBn : entry.playerA.labelEn} ·{' '}
                            {formatNumber(pctA, lang)}%
                          </span>
                          <span className="text-amber-700 dark:text-flag-gold-400">
                            {formatNumber(pctB, lang)}% ·{' '}
                            {lang === 'bn' ? entry.playerB.labelBn : entry.playerB.labelEn}
                          </span>
                        </div>
                        <div className="h-3 w-full rounded-full overflow-hidden flex bg-stone-200 dark:bg-slate-800">
                          <div
                            className="h-full bg-flag-500 dark:bg-emerald-500 transition-all duration-500"
                            style={{ width: `${pctA}%` }}
                          />
                          <div
                            className="h-full bg-flag-gold-400 transition-all duration-500 border-l-2 border-white dark:border-slate-900"
                            style={{ width: `${pctB}%` }}
                          />
                        </div>
                        <div className="mt-1.5 text-[11px] text-gray-500 dark:text-slate-400 font-medium">
                          {lang === 'bn' ? entry.splitNoteBn : entry.splitNoteEn}
                        </div>
                      </div>

                      {/* Footer Actions */}
                      <div className="mt-5 pt-4 border-t border-stone-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5 mt-auto">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={Boolean(votedId) || Boolean(submittingId)}
                            onClick={() => void handleCastVote(entry)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer border disabled:cursor-default ${
                              isUserPick
                                ? 'bg-flag-500 text-white border-flag-500'
                                : votedId
                                  ? 'bg-stone-50 dark:bg-slate-800/50 text-gray-500 dark:text-slate-400 border-stone-200 dark:border-slate-700'
                                  : 'bg-flag-50 dark:bg-emerald-950/40 text-flag-700 dark:text-emerald-300 border-flag-500/30 dark:border-emerald-500/40 hover:bg-flag-500 hover:text-white dark:hover:bg-emerald-600'
                            }`}
                          >
                            {isSubmitting ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            ) : isUserPick ? (
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <Vote className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>
                              {isUserPick
                                ? lang === 'bn'
                                  ? 'আইকনিক ভোট'
                                  : 'Voted Iconic'
                                : lang === 'bn'
                                  ? 'আইকনিক ভোট দিন'
                                  : 'Vote Iconic'}
                            </span>
                            <span className="tabular-nums opacity-80">
                              ({loadingVotes ? '—' : formatNumber(votes, lang)})
                            </span>
                          </button>

                          {entry.matchId && (
                            <Link
                              to={`/matches/${entry.matchId}`}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-200 hover:border-flag-500/50 dark:hover:border-emerald-500/50 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors"
                            >
                              <ScrollText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>
                                {lang === 'bn' ? 'পূর্ণাঙ্গ স্কোরকার্ড' : 'View Full Scorecard'}
                              </span>
                            </Link>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => openShareCard(entry)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-black dark:hover:bg-white transition-colors cursor-pointer"
                        >
                          <ImageDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{lang === 'bn' ? 'জুটি কার্ড (PNG)' : 'Partnership Card'}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Shareable Bilingual PNG Partnership Card Modal */}
      {sharePayload && (
        <StatCardModal
          isOpen={true}
          onClose={() => setSharePayload(null)}
          mode="partnership"
          partnership={sharePayload}
        />
      )}
    </div>
  );
}
