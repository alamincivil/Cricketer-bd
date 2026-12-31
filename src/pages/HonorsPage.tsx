import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Check,
  Clock,
  Flame,
  ImageDown,
  LayoutGrid,
  MapPin,
  ScrollText,
  Search,
  Sparkles,
  ThumbsUp,
  Trophy,
  Vote,
  X,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  HONOR_VAULT,
  HonorCategory,
  HonorEntry,
  HonorPollGroup,
  getCareerHonorCounts,
} from '../data/honors';
import {
  castHonorVote,
  fetchAllHonorVotes,
  getSavedLocalHonorVote,
  saveLocalHonorVote,
} from '../services/honorVotes';
import { formatNumber, getLocalizedPlayerName } from '../i18n/translations';
import PlayerAvatar from '../components/PlayerAvatar';
import SEOHead from '../components/SEOHead';
import StatCardModal from '../components/StatCardModal';
import { HonorCardPayload } from '../utils/statCardCanvas';

type CategoryFilter = 'all' | HonorCategory;
type FormatFilter = 'All' | 'Test' | 'ODI' | 'T20I' | 'Women';
type DecadeFilter = 'all' | 'early' | '2010s' | '2020s';
type HonorSort = 'curated' | 'votes' | 'newest' | 'oldest';
type HonorView = 'cards' | 'timeline';

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
function normalizeDigits(str: string): string {
  return str.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

function extractYear(label: string): number {
  const m = normalizeDigits(label).match(/\d{4}/);
  return m ? Number(m[0]) : 0;
}

const VALID_CATS: CategoryFilter[] = ['all', 'double-tons', 'centuries', 'five-fers', 'tigresses'];
const VALID_FMTS: FormatFilter[] = ['All', 'Test', 'ODI', 'T20I', 'Women'];
const VALID_DECADES: DecadeFilter[] = ['all', 'early', '2010s', '2020s'];
const VALID_SORTS: HonorSort[] = ['curated', 'votes', 'newest', 'oldest'];
const VALID_VIEWS: HonorView[] = ['cards', 'timeline'];

const CATEGORY_TABS: Array<{ id: CategoryFilter; en: string; bn: string }> = [
  { id: 'all', en: 'All Honors', bn: 'সব কীর্তি' },
  { id: 'double-tons', en: 'Double Tons', bn: 'ডাবল সেঞ্চুরি' },
  { id: 'centuries', en: 'Centuries', bn: 'সেঞ্চুরি' },
  { id: 'five-fers', en: 'Five-Fers', bn: '৫ উইকেট স্পেল' },
  { id: 'tigresses', en: 'Tigresses', bn: 'বাঘিনীরা' },
];

const FORMAT_FILTERS: Array<{ id: FormatFilter; en: string; bn: string }> = [
  { id: 'All', en: 'All Formats', bn: 'সব ফরম্যাট' },
  { id: 'Test', en: 'Test', bn: 'টেস্ট' },
  { id: 'ODI', en: 'ODI', bn: 'ওয়ানডে' },
  { id: 'T20I', en: 'T20I', bn: 'টি-টোয়েন্টি' },
  { id: 'Women', en: 'Women', bn: 'নারী ক্রিকেট' },
];

function getCategoryLabel(category: HonorCategory, lang: 'en' | 'bn'): string {
  switch (category) {
    case 'double-tons':
      return lang === 'bn' ? 'টেস্ট ডাবল সেঞ্চুরি' : 'Double Century';
    case 'five-fers':
      return lang === 'bn' ? '৫+ উইকেট স্পেল' : 'Five-Wicket Haul';
    case 'tigresses':
      return lang === 'bn' ? 'বাঘিনীদের মাইলফলক' : 'Tigresses Milestone';
    default:
      return lang === 'bn' ? 'আইকনিক সেঞ্চুরি' : 'Iconic Century';
  }
}

export default function HonorsPage() {
  const { players } = useData();
  const { lang } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawCat = searchParams.get('category') as CategoryFilter | null;
  const rawFmt = searchParams.get('format') as FormatFilter | null;
  const rawDecade = searchParams.get('decade') as DecadeFilter | null;
  const rawSort = searchParams.get('sort') as HonorSort | null;
  const rawView = searchParams.get('view') as HonorView | null;

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>(
    rawCat && VALID_CATS.includes(rawCat) ? rawCat : 'all'
  );
  const [formatFilter, setFormatFilter] = useState<FormatFilter>(
    rawFmt && VALID_FMTS.includes(rawFmt) ? rawFmt : 'All'
  );
  const [decadeFilter, setDecadeFilter] = useState<DecadeFilter>(
    rawDecade && VALID_DECADES.includes(rawDecade) ? rawDecade : 'all'
  );
  const [sortBy, setSortBy] = useState<HonorSort>(
    rawSort && VALID_SORTS.includes(rawSort) ? rawSort : 'curated'
  );
  const [viewMode, setViewMode] = useState<HonorView>(
    rawView && VALID_VIEWS.includes(rawView) ? rawView : 'cards'
  );
  const [scorecardOnly, setScorecardOnly] = useState<boolean>(
    searchParams.get('scorecard') === '1'
  );
  const [searchQuery, setSearchQuery] = useState('');

  const updateFilterParams = (updates: {
    category?: CategoryFilter;
    format?: FormatFilter;
    decade?: DecadeFilter;
    sort?: HonorSort;
    view?: HonorView;
    scorecard?: boolean;
  }) => {
    const next = new URLSearchParams(searchParams);
    if (updates.category !== undefined) {
      if (updates.category === 'all') next.delete('category');
      else next.set('category', updates.category);
    }
    if (updates.format !== undefined) {
      if (updates.format === 'All') next.delete('format');
      else next.set('format', updates.format);
    }
    if (updates.decade !== undefined) {
      if (updates.decade === 'all') next.delete('decade');
      else next.set('decade', updates.decade);
    }
    if (updates.sort !== undefined) {
      if (updates.sort === 'curated') next.delete('sort');
      else next.set('sort', updates.sort);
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

  const [votesById, setVotesById] = useState<Record<string, number>>({});
  const [loadingVotes, setLoadingVotes] = useState(true);
  const [votingId, setVotingId] = useState<string | null>(null);
  const [votedBattingId, setVotedBattingId] = useState<string | null>(() =>
    getSavedLocalHonorVote('batting')
  );
  const [votedBowlingId, setVotedBowlingId] = useState<string | null>(() =>
    getSavedLocalHonorVote('bowling')
  );

  const [cardPayload, setCardPayload] = useState<HonorCardPayload | null>(null);

  useEffect(() => {
    let active = true;
    fetchAllHonorVotes()
      .then((tallies) => {
        if (active) setVotesById(tallies);
      })
      .finally(() => {
        if (active) setLoadingVotes(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const playersById = useMemo(() => {
    const map = new Map<string, (typeof players)[number]>();
    for (const p of players) map.set(p.id, p);
    return map;
  }, [players]);

  const careerClubs = useMemo(() => {
    const enriched = players.map((p) => ({
      player: p,
      counts: getCareerHonorCounts(p),
    }));

    const topCenturies = [...enriched]
      .filter((item) => item.counts.totalCenturies > 0)
      .sort((a, b) => b.counts.totalCenturies - a.counts.totalCenturies)
      .slice(0, 5);

    const topFiveFers = [...enriched]
      .filter((item) => item.counts.totalFiveFers > 0)
      .sort((a, b) => b.counts.totalFiveFers - a.counts.totalFiveFers)
      .slice(0, 5);

    return { topCenturies, topFiveFers };
  }, [players]);

  const battingPollEntries = useMemo(
    () => HONOR_VAULT.filter((e) => e.pollGroup === 'batting'),
    []
  );
  const bowlingPollEntries = useMemo(
    () => HONOR_VAULT.filter((e) => e.pollGroup === 'bowling'),
    []
  );

  const battingTotalVotes = useMemo(
    () => battingPollEntries.reduce((sum, e) => sum + (votesById[e.id] ?? 0), 0),
    [battingPollEntries, votesById]
  );
  const bowlingTotalVotes = useMemo(
    () => bowlingPollEntries.reduce((sum, e) => sum + (votesById[e.id] ?? 0), 0),
    [bowlingPollEntries, votesById]
  );
  const totalLiveVotes = battingTotalVotes + bowlingTotalVotes;

  const topBattingLeaderboard = useMemo(
    () =>
      [...battingPollEntries]
        .sort((a, b) => (votesById[b.id] ?? 0) - (votesById[a.id] ?? 0))
        .slice(0, 5),
    [battingPollEntries, votesById]
  );
  const topBowlingLeaderboard = useMemo(
    () =>
      [...bowlingPollEntries]
        .sort((a, b) => (votesById[b.id] ?? 0) - (votesById[a.id] ?? 0))
        .slice(0, 5),
    [bowlingPollEntries, votesById]
  );

  const filteredEntries = useMemo(() => {
    const q = normalizeDigits(searchQuery.trim()).toLowerCase();
    const list = HONOR_VAULT.filter((entry) => {
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;
      if (formatFilter === 'Women') {
        if (entry.format !== 'W-ODI' && entry.format !== 'W-T20I') return false;
      } else if (formatFilter !== 'All' && entry.format !== formatFilter) {
        return false;
      }
      const yr = extractYear(entry.yearLabelEn);
      if (decadeFilter === 'early' && yr >= 2010) return false;
      if (decadeFilter === '2010s' && (yr < 2010 || yr >= 2020)) return false;
      if (decadeFilter === '2020s' && yr < 2020) return false;
      if (scorecardOnly && !entry.matchId) return false;
      if (q) {
        const hay = normalizeDigits(
          [
            entry.playerNameEn,
            entry.playerNameBn,
            entry.headlineEn,
            entry.headlineBn,
            entry.opponentEn,
            entry.opponentBn,
            entry.venueEn,
            entry.venueBn,
            entry.figureEn,
            entry.figureBn,
            entry.yearLabelEn,
            entry.yearLabelBn,
            entry.format,
          ].join(' ')
        ).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'votes') {
      return [...list].sort((a, b) => (votesById[b.id] ?? 0) - (votesById[a.id] ?? 0));
    }
    if (sortBy === 'newest') {
      return [...list].sort((a, b) => extractYear(b.yearLabelEn) - extractYear(a.yearLabelEn));
    }
    if (sortBy === 'oldest') {
      return [...list].sort((a, b) => extractYear(a.yearLabelEn) - extractYear(b.yearLabelEn));
    }
    return list;
  }, [categoryFilter, formatFilter, decadeFilter, scorecardOnly, searchQuery, sortBy, votesById]);

  const timelineEntries = useMemo(() => {
    return [...filteredEntries].sort((a, b) => {
      const diff = extractYear(a.yearLabelEn) - extractYear(b.yearLabelEn);
      return sortBy === 'newest' ? -diff : diff;
    });
  }, [filteredEntries, sortBy]);

  const hasHonorFilters =
    categoryFilter !== 'all' ||
    formatFilter !== 'All' ||
    decadeFilter !== 'all' ||
    scorecardOnly ||
    sortBy !== 'curated' ||
    searchQuery.trim() !== '';

  const resetHonorFilters = () => {
    setCategoryFilter('all');
    setFormatFilter('All');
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

  const handleVote = async (entry: HonorEntry) => {
    const isBatting = entry.pollGroup === 'batting';
    if (votingId) return;
    if (isBatting && votedBattingId) return;
    if (!isBatting && votedBowlingId) return;

    setVotingId(entry.id);
    const updatedVotes = await castHonorVote(entry.id);
    setVotingId(null);

    if (updatedVotes !== null) {
      setVotesById((prev) => ({ ...prev, [entry.id]: updatedVotes }));
      saveLocalHonorVote(entry.pollGroup, entry.id);
      if (isBatting) {
        setVotedBattingId(entry.id);
      } else {
        setVotedBowlingId(entry.id);
      }
    }
  };

  const openShareCard = (entry: HonorEntry) => {
    setCardPayload({
      id: entry.id,
      category: entry.category,
      pollGroup: entry.pollGroup,
      playerNameEn: entry.playerNameEn,
      playerNameBn: entry.playerNameBn,
      format: entry.format,
      figureEn: entry.figureEn,
      figureBn: entry.figureBn,
      metricLabelEn: entry.metricLabelEn,
      metricLabelBn: entry.metricLabelBn,
      headlineEn: entry.headlineEn,
      headlineBn: entry.headlineBn,
      opponentEn: entry.opponentEn,
      opponentBn: entry.opponentBn,
      venueEn: entry.venueEn,
      venueBn: entry.venueBn,
      yearLabelEn: entry.yearLabelEn,
      yearLabelBn: entry.yearLabelBn,
      storyEn: entry.storyEn,
      storyBn: entry.storyBn,
      votes: votesById[entry.id] ?? 0,
    });
  };

  const doubleTonsCount = HONOR_VAULT.filter((e) => e.category === 'double-tons').length;
  const fiveFersCount = HONOR_VAULT.filter((e) => e.pollGroup === 'bowling').length;

  const renderPollPanel = (
    pollGroup: HonorPollGroup,
    items: HonorEntry[],
    totalVotes: number,
    lockedId: string | null
  ) => {
    const isBatting = pollGroup === 'batting';
    return (
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200/80 dark:border-slate-800 p-6 sm:p-7 shadow-xs">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-flag-600 dark:text-emerald-400 mb-1 flex items-center gap-1.5">
              <Vote className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {isBatting
                  ? lang === 'bn'
                    ? 'লাইভ ব্যাটিং পোল'
                    : 'LIVE BATTING POLL'
                  : lang === 'bn'
                    ? 'লাইভ বোলিং পোল'
                    : 'LIVE BOWLING POLL'}
              </span>
            </p>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-gray-900 dark:text-white">
              {isBatting
                ? lang === 'bn'
                  ? 'সেরা ঐতিহাসিক সেঞ্চুরি'
                  : 'Greatest Century Poll'
                : lang === 'bn'
                  ? 'সেরা বোলিং স্পেল'
                  : 'Greatest Bowling Spell Poll'}
            </h2>
          </div>
          <div className="text-right shrink-0">
            <div className="text-2xl font-black tabular-nums text-gray-900 dark:text-white leading-none">
              {loadingVotes ? '—' : formatNumber(totalVotes, lang)}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400 mt-1">
              {lang === 'bn' ? 'মোট ভোট' : 'votes'}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => {
            const count = votesById[item.id] ?? 0;
            const share = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
            const isVoted = lockedId === item.id;
            const isDisabled = Boolean(lockedId) || votingId === item.id;

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-stone-200/70 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-800/40 p-3.5"
              >
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-black tabular-nums text-gray-400 dark:text-slate-500 w-5 shrink-0">
                      #{formatNumber(idx + 1, lang)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-gray-900 dark:text-white truncate">
                        {lang === 'bn' ? item.playerNameBn : item.playerNameEn}{' '}
                        <span
                          className={`tabular-nums ${
                            isBatting
                              ? 'text-flag-600 dark:text-emerald-400'
                              : 'text-flag-red-600 dark:text-rose-400'
                          }`}
                        >
                          {lang === 'bn' ? item.figureBn : item.figureEn}
                        </span>
                      </p>
                      <p className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 truncate">
                        {item.format} · {lang === 'bn' ? item.opponentBn : item.opponentEn} ·{' '}
                        {lang === 'bn' ? item.yearLabelBn : item.yearLabelEn}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-black tabular-nums text-gray-700 dark:text-slate-200">
                      {formatNumber(share, lang)}%
                    </span>
                    <button
                      type="button"
                      disabled={isDisabled}
                      onClick={() => void handleVote(item)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default ${
                        isVoted
                          ? 'bg-flag-600 text-white'
                          : lockedId
                            ? 'bg-stone-200 dark:bg-slate-800 text-stone-500 dark:text-slate-500'
                            : isBatting
                              ? 'bg-flag-600 hover:bg-flag-700 text-white'
                              : 'bg-flag-red-600 hover:bg-flag-red-700 text-white'
                      }`}
                    >
                      {isVoted ? (
                        <>
                          <Check className="w-3 h-3" aria-hidden="true" />
                          <span>{lang === 'bn' ? 'ভোটকৃত' : 'Voted'}</span>
                        </>
                      ) : (
                        <>
                          <ThumbsUp className="w-3 h-3" aria-hidden="true" />
                          <span>{lang === 'bn' ? 'ভোট' : 'Vote'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <div className="w-full h-1.5 rounded-full bg-stone-200/80 dark:bg-slate-700/70 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isBatting ? 'bg-flag-500 dark:bg-emerald-400' : 'bg-flag-red-500 dark:bg-rose-400'
                    }`}
                    style={{ width: `${Math.max(share, count > 0 ? 4 : 0)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-4 text-xs text-gray-500 dark:text-slate-400">
          {lockedId
            ? lang === 'bn'
              ? 'এই পোলে আপনার ভোট গ্রহণ করা হয়েছে। অন্য পোলটিতেও ভোট দিতে পারেন!'
              : 'Your vote is recorded for this poll. You can vote separately in the other poll too.'
            : lang === 'bn'
              ? 'নিচের যেকোনো কার্ড থেকেও সরাসরি আপনার পছন্দের পারফরম্যান্সে ভোট দিন।'
              : 'Pick your favourite above or vote directly from any entry card below.'}
        </p>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 text-gray-900 dark:text-slate-100">
      <SEOHead
        title={
          lang === 'bn'
            ? 'সেঞ্চুরি ও ৫ উইকেট আর্কাইভ | Cricketer.bd'
            : 'Centuries & Five-Wicket Hauls Registry | Cricketer.bd'
        }
        description={
          lang === 'bn'
            ? 'বাংলাদেশ ক্রিকেটের স্মরণীয় ডাবল সেঞ্চুরি, ঐতিহাসিক শতক, পাঁচ উইকেট স্পেল ও বাঘিনীদের কীর্তি—লাইভ ফ্যান পোল ও শেয়ারযোগ্য PNG কার্ডসহ।'
            : 'Explore Bangladesh cricket’s greatest double centuries, iconic hundreds, five-wicket hauls, and Tigresses milestones with dual live fan polls and shareable PNG cards.'
        }
      />

      {/* Archival Bottle-Green Hero */}
      <section className="relative bg-flag-600 dark:bg-[#03261d] text-white overflow-hidden">
        <div
          className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-flag-red-500 via-flag-gold-400 to-emerald-400"
          aria-hidden="true"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <p className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.22em] text-flag-gold-400 mb-4">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'bn'
                ? 'বাংলাদেশ ক্রিকেট অনার্স রেজিস্ট্রি'
                : 'BANGLADESH CRICKET HONORS REGISTRY'}
            </span>
          </p>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.04]">
                {lang === 'bn'
                  ? 'সেঞ্চুরি ও ৫ উইকেট হল অব ফেম'
                  : 'Centuries & Five-Wicket Hauls'}
              </h1>
              <p className="mt-4 text-base sm:text-lg text-white/85 leading-relaxed max-w-2xl">
                {lang === 'bn'
                  ? 'টেস্টের ডাবল সেঞ্চুরি থেকে কার্ডিফের রূপকথা, মিরপুরের ৮/৩৯ কিংবা বাঘিনীদের ঐতিহাসিক কীর্তি—বাংলাদেশ ক্রিকেটের সেরা ব্যক্তিগত পারফরম্যান্সগুলোর স্থায়ী সংগ্রহশালা।'
                  : 'From monumental Test double tons and Cardiff classics to Mirpur’s 8/39 and pioneering Tigresses feats—the definitive archive of Bangladesh’s finest individual match performances.'}
              </p>
            </div>

            {/* Hero KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 shrink-0">
              {[
                {
                  val: formatNumber(HONOR_VAULT.length, lang),
                  label: lang === 'bn' ? 'মাইলফলক' : 'Entries',
                },
                {
                  val: formatNumber(doubleTonsCount, lang),
                  label: lang === 'bn' ? 'ডাবল টন' : 'Double Tons',
                },
                {
                  val: formatNumber(fiveFersCount, lang),
                  label: lang === 'bn' ? 'সেরা স্পেল' : '5-Fer Spells',
                },
                {
                  val: loadingVotes ? '—' : formatNumber(totalLiveVotes, lang),
                  label: lang === 'bn' ? 'লাইভ ভোট' : 'Live Votes',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-white/10 border border-white/15 px-4 py-3.5 text-center backdrop-blur-xs"
                >
                  <div className="text-2xl sm:text-3xl font-black tabular-nums text-flag-gold-400 leading-none">
                    {stat.val}
                  </div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-white/80 mt-1.5 whitespace-nowrap">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10">
        {/* Dual Live Community Polls */}
        <section aria-label={lang === 'bn' ? 'লাইভ ফ্যান পোলসমূহ' : 'Live Community Polls'}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {renderPollPanel('batting', topBattingLeaderboard, battingTotalVotes, votedBattingId)}
            {renderPollPanel('bowling', topBowlingLeaderboard, bowlingTotalVotes, votedBowlingId)}
          </div>
        </section>

        {/* Career Club Leaderboards Strip */}
        <section
          aria-labelledby="career-clubs-heading"
          className="grid grid-cols-1 lg:grid-cols-2 gap-6"
        >
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200/80 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-amber-700 dark:text-flag-gold-400">
                  {lang === 'bn' ? 'সর্বকালের ব্যাটিং ক্লাব' : 'ALL-TIME CENTURY CLUB'}
                </p>
                <h2
                  id="career-clubs-heading"
                  className="text-xl font-black text-gray-900 dark:text-white mt-0.5"
                >
                  {lang === 'bn' ? 'সর্বাধিক আন্তর্জাতিক সেঞ্চুরি' : 'Most International Hundreds'}
                </h2>
              </div>
              <Trophy className="w-6 h-6 text-amber-600 dark:text-flag-gold-400 shrink-0" aria-hidden="true" />
            </div>
            <div className="divide-y divide-stone-100 dark:divide-slate-800">
              {careerClubs.topCenturies.map(({ player, counts }, idx) => (
                <Link
                  key={player.id}
                  to={`/players/${player.id}`}
                  className="flex items-center justify-between gap-3 py-2.5 hover:bg-stone-50 dark:hover:bg-slate-800/50 rounded-xl px-2 -mx-2 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-black tabular-nums text-gray-400 dark:text-slate-500 w-5 shrink-0">
                      #{formatNumber(idx + 1, lang)}
                    </span>
                    <PlayerAvatar
                      name={player.knownAs}
                      imageUrl={player.imageUrl}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-900 dark:text-white truncate">
                        {getLocalizedPlayerName(player, lang, 'short')}
                      </p>
                      <p className="text-[11px] text-gray-500 dark:text-slate-400 tabular-nums">
                        {lang === 'bn'
                          ? `টেস্ট ${formatNumber(counts.testCenturies, lang)} · ওয়ানডে ${formatNumber(counts.odiCenturies, lang)}`
                          : `Test ${counts.testCenturies} · ODI ${counts.odiCenturies}`}
                      </p>
                    </div>
                  </div>
                  <span className="text-lg font-black tabular-nums text-flag-600 dark:text-emerald-400 shrink-0">
                    {formatNumber(counts.totalCenturies, lang)}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200/80 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-flag-red-600 dark:text-rose-400">
                  {lang === 'bn' ? 'সর্বকালের বোলিং ক্লাব' : 'ALL-TIME FIVE-FOR CLUB'}
                </p>
                <h2 className="text-xl font-black text-gray-900 dark:text-white mt-0.5">
                  {lang === 'bn'
                    ? 'সর্বাধিক ৫ উইকেট শিকার'
                    : 'Most International Five-Wicket Hauls'}
                </h2>
              </div>
              <Award className="w-6 h-6 text-flag-red-600 dark:text-rose-400 shrink-0" aria-hidden="true" />
            </div>
            <div className="divide-y divide-stone-100 dark:divide-slate-800">
              {careerClubs.topFiveFers.map(({ player, counts }, idx) => (
                <Link
                  key={player.id}
                  to={`/players/${player.id}`}
                  className="flex items-center justify-between gap-3 py-2.5 hover:bg-stone-50 dark:hover:bg-slate-800/50 rounded-xl px-2 -mx-2 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-black tabular-nums text-gray-400 dark:text-slate-500 w-5 shrink-0">
                      #{formatNumber(idx + 1, lang)}
                    </span>
                    <PlayerAvatar
                      name={player.knownAs}
                      imageUrl={player.imageUrl}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-900 dark:text-white truncate">
                        {getLocalizedPlayerName(player, lang, 'short')}
                      </p>
                      <p className="text-[11px] text-gray-500 dark:text-slate-400 tabular-nums">
                        {lang === 'bn'
                          ? `টেস্ট ${formatNumber(counts.testFiveFers, lang)} · ওয়ানডে ${formatNumber(counts.odiFiveFers, lang)}`
                          : `Test ${counts.testFiveFers} · ODI ${counts.odiFiveFers}`}
                      </p>
                    </div>
                  </div>
                  <span className="text-lg font-black tabular-nums text-flag-red-600 dark:text-rose-400 shrink-0">
                    {formatNumber(counts.totalFiveFers, lang)}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Filter Bar */}
        <section className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-stone-200 dark:border-slate-800 p-4 space-y-3.5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {CATEGORY_TABS.map((tab) => {
                  const active = categoryFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(tab.id);
                        updateFilterParams({ category: tab.id });
                      }}
                      aria-pressed={active}
                      className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
                        active
                          ? 'bg-flag-600 text-white border-flag-600 shadow-xs'
                          : 'bg-stone-50 dark:bg-slate-800 text-gray-700 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:border-flag-500/60 dark:hover:border-emerald-500/60'
                      }`}
                    >
                      {lang === 'bn' ? tab.bn : tab.en}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full lg:w-72 shrink-0">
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
                      ? 'খেলোয়াড়, প্রতিপক্ষ, ভেন্যু বা সাল...'
                      : 'Search player, opponent, venue, or year...'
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
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-1.5">
                {FORMAT_FILTERS.map((fmt) => {
                  const active = formatFilter === fmt.id;
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => {
                        setFormatFilter(fmt.id);
                        updateFilterParams({ format: fmt.id });
                      }}
                      aria-pressed={active}
                      className={`px-3 py-1.5 min-h-[32px] rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
                        active
                          ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 border-gray-900 dark:border-slate-100'
                          : 'bg-stone-50 dark:bg-slate-800 text-gray-600 dark:text-slate-400 border-stone-200 dark:border-slate-700 hover:border-gray-400 dark:hover:border-slate-600'
                      }`}
                    >
                      {lang === 'bn' ? fmt.bn : fmt.en}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  aria-pressed={scorecardOnly}
                  onClick={() => {
                    const next = !scorecardOnly;
                    setScorecardOnly(next);
                    updateFilterParams({ scorecard: next });
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] rounded-lg text-xs font-bold border whitespace-nowrap cursor-pointer transition-colors ${
                    scorecardOnly
                      ? 'bg-flag-600 text-white border-flag-600'
                      : 'bg-stone-50 dark:bg-slate-800 text-gray-700 dark:text-slate-300 border-stone-200 dark:border-slate-700'
                  }`}
                >
                  <ScrollText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'স্কোরকার্ড সহ' : 'With Scorecard'}</span>
                </button>

                <select
                  aria-label={lang === 'bn' ? 'কীর্তি সাজান' : 'Sort honors'}
                  value={sortBy}
                  onChange={(e) => {
                    const val = e.target.value as HonorSort;
                    setSortBy(val);
                    updateFilterParams({ sort: val });
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-flag-500"
                >
                  <option value="curated">{lang === 'bn' ? 'নির্বাচিত ক্রম' : 'Curated Order'}</option>
                  <option value="votes">{lang === 'bn' ? 'সর্বাধিক ভোট' : 'Most Voted'}</option>
                  <option value="newest">{lang === 'bn' ? 'নতুন → পুরাতন' : 'Newest First'}</option>
                  <option value="oldest">{lang === 'bn' ? 'পুরাতন → নতুন' : 'Oldest First'}</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', en: 'All Eras', bn: 'সব যুগ' },
                    { id: 'early', en: '1990s–2009', bn: '১৯৯০–২০০৯' },
                    { id: '2010s', en: '2010s', bn: '২০১০ দশক' },
                    { id: '2020s', en: '2020s', bn: '২০২০ দশক' },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    aria-pressed={decadeFilter === d.id}
                    onClick={() => {
                      setDecadeFilter(d.id);
                      updateFilterParams({ decade: d.id });
                    }}
                    className={`px-2.5 py-1.5 min-h-[32px] rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                      decadeFilter === d.id
                        ? 'bg-flag-600 text-white border-flag-600'
                        : 'bg-stone-50 dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:border-flag-500/50'
                    }`}
                  >
                    {lang === 'bn' ? d.bn : d.en}
                  </button>
                ))}
              </div>

              <div
                className="inline-flex items-center p-1 bg-stone-100 dark:bg-slate-800 rounded-xl"
                role="group"
                aria-label={lang === 'bn' ? 'প্রদর্শনের ধরন' : 'View mode'}
              >
                <button
                  type="button"
                  aria-pressed={viewMode === 'cards'}
                  onClick={() => {
                    setViewMode('cards');
                    updateFilterParams({ view: 'cards' });
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                    viewMode === 'cards'
                      ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-white shadow-xs'
                      : 'text-gray-600 dark:text-slate-300'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'কার্ড' : 'Cards'}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === 'timeline'}
                  onClick={() => {
                    setViewMode('timeline');
                    updateFilterParams({ view: 'timeline' });
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                    viewMode === 'timeline'
                      ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-white shadow-xs'
                      : 'text-gray-600 dark:text-slate-300'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'টাইমলাইন' : 'Timeline'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-semibold text-gray-500 dark:text-slate-400">
            <span>
              {lang === 'bn'
                ? `${formatNumber(filteredEntries.length, lang)}টি ঐতিহাসিক পারফরম্যান্স দেখানো হচ্ছে`
                : `Showing ${filteredEntries.length} archival performances`}
            </span>
            {hasHonorFilters && (
              <button
                type="button"
                onClick={resetHonorFilters}
                className="text-flag-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
              >
                {lang === 'bn' ? 'ফিল্টার রিসেট করুন' : 'Reset filters'}
              </button>
            )}
          </div>
        </section>

        {/* Registry Cards Grid or Chronological Timeline */}
        {filteredEntries.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200 dark:border-slate-800 p-12 text-center">
            <Flame className="w-8 h-8 mx-auto text-gray-400 dark:text-slate-600 mb-3" aria-hidden="true" />
            <p className="text-base font-bold text-gray-900 dark:text-white">
              {lang === 'bn'
                ? 'এই ফিল্টারে কোনো মাইলফলক পাওয়া যায়নি।'
                : 'No honors match your current filters or search.'}
            </p>
            <button
              type="button"
              onClick={resetHonorFilters}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-flag-600 text-white text-xs font-bold cursor-pointer hover:bg-flag-700"
            >
              {lang === 'bn' ? 'সবগুলো দেখুন' : 'View All Honors'}
            </button>
          </div>
        ) : viewMode === 'timeline' ? (
          <section className="relative pl-6 sm:pl-10 space-y-4 before:content-[''] before:absolute before:left-[9px] sm:before:left-[13px] before:top-3 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-flag-600 before:via-flag-gold-400 before:to-flag-red-600">
            {timelineEntries.map((entry) => {
              const isBowling = entry.pollGroup === 'bowling';
              const playerObj = playersById.get(entry.playerId);
              const votes = votesById[entry.id] ?? 0;
              const lockedId = isBowling ? votedBowlingId : votedBattingId;
              const isVoted = lockedId === entry.id;
              const isVoteDisabled = Boolean(lockedId) || votingId === entry.id;

              return (
                <article
                  key={entry.id}
                  id={`htl-${entry.id}`}
                  className="relative bg-white dark:bg-slate-900 rounded-2xl border border-stone-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs"
                >
                  <span
                    className={`absolute -left-6 sm:-left-10 top-6 w-5 h-5 sm:w-6 sm:h-6 rounded-full ring-4 ring-stone-50 dark:ring-slate-950 flex items-center justify-center ${
                      isBowling ? 'bg-flag-red-600' : 'bg-flag-600'
                    }`}
                    aria-hidden="true"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  </span>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p
                        className={`text-[11px] font-black uppercase tracking-wider tabular-nums ${
                          isBowling
                            ? 'text-flag-red-600 dark:text-rose-400'
                            : 'text-flag-600 dark:text-emerald-400'
                        }`}
                      >
                        {lang === 'bn' ? entry.yearLabelBn : entry.yearLabelEn} · {entry.format} ·{' '}
                        {lang === 'bn' ? entry.opponentBn : entry.opponentEn}
                      </p>
                      <h3 className="text-lg font-black text-gray-900 dark:text-white leading-snug">
                        {lang === 'bn' ? entry.headlineBn : entry.headlineEn}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600 dark:text-slate-300">
                        <Link
                          to={`/players/${entry.playerId}`}
                          className="inline-flex items-center gap-2 font-bold text-gray-900 dark:text-white hover:text-flag-600 dark:hover:text-emerald-400"
                        >
                          <PlayerAvatar name={entry.playerNameEn} imageUrl={playerObj?.imageUrl} size="sm" />
                          <span>{lang === 'bn' ? entry.playerNameBn : entry.playerNameEn}</span>
                        </Link>
                        <span className="text-gray-400" aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-gray-500 dark:text-slate-400">
                          <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          {lang === 'bn' ? entry.venueBn : entry.venueEn}
                        </span>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                      <div
                        className={`text-3xl sm:text-4xl font-black tabular-nums leading-none ${
                          isBowling
                            ? 'text-flag-red-600 dark:text-rose-400'
                            : 'text-flag-600 dark:text-emerald-400'
                        }`}
                      >
                        {lang === 'bn' ? entry.figureBn : entry.figureEn}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isVoteDisabled}
                          onClick={() => void handleVote(entry)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer disabled:cursor-default tabular-nums ${
                            isVoted
                              ? 'bg-flag-600 text-white'
                              : lockedId
                                ? 'bg-stone-100 dark:bg-slate-800 text-gray-500'
                                : isBowling
                                  ? 'bg-flag-red-600 hover:bg-flag-red-700 text-white'
                                  : 'bg-flag-600 hover:bg-flag-700 text-white'
                          }`}
                        >
                          {isVoted ? <Check className="w-3 h-3" /> : <ThumbsUp className="w-3 h-3" />}
                          <span>{formatNumber(votes, lang)}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openShareCard(entry)}
                          aria-label={lang === 'bn' ? 'মাইলফলক কার্ড' : 'Milestone Card'}
                          className="p-1.5 rounded-lg bg-stone-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 cursor-pointer"
                        >
                          <ImageDown className="w-3.5 h-3.5" />
                        </button>
                        {entry.matchId && (
                          <Link
                            to={`/matches/${entry.matchId}`}
                            aria-label={lang === 'bn' ? 'স্কোরকার্ড' : 'Scorecard'}
                            className="p-1.5 rounded-lg border border-stone-200 dark:border-slate-700 text-gray-700 dark:text-slate-200"
                          >
                            <ScrollText className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        ) : (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredEntries.map((entry) => {
              const isBowling = entry.pollGroup === 'bowling';
              const playerObj = playersById.get(entry.playerId);
              const votes = votesById[entry.id] ?? 0;
              const lockedId = isBowling ? votedBowlingId : votedBattingId;
              const isVoted = lockedId === entry.id;
              const isVoteDisabled = Boolean(lockedId) || votingId === entry.id;

              return (
                <article
                  key={entry.id}
                  id={entry.id}
                  className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200/80 dark:border-slate-800 overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col"
                >
                  <div
                    className={`h-1 w-full ${
                      isBowling
                        ? 'bg-gradient-to-r from-flag-red-600 via-rose-500 to-amber-400'
                        : 'bg-gradient-to-r from-flag-600 via-emerald-500 to-flag-gold-400'
                    }`}
                    aria-hidden="true"
                  />

                  <div className="p-6 sm:p-7 flex-1 flex flex-col">
                    {/* Unboxed Kicker */}
                    <p
                      className={`text-[11px] font-black uppercase tracking-[0.18em] mb-4 ${
                        isBowling
                          ? 'text-flag-red-600 dark:text-rose-400'
                          : 'text-flag-600 dark:text-emerald-400'
                      }`}
                    >
                      {getCategoryLabel(entry.category, lang)} · {entry.format} ·{' '}
                      {lang === 'bn' ? entry.opponentBn : entry.opponentEn} ·{' '}
                      {lang === 'bn' ? entry.yearLabelBn : entry.yearLabelEn}
                    </p>

                    {/* Headline Figure + Player Row */}
                    <div className="flex items-start justify-between gap-5 mb-4">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-xl sm:text-2xl font-black tracking-tight text-gray-900 dark:text-white leading-snug">
                          {lang === 'bn' ? entry.headlineBn : entry.headlineEn}
                        </h3>
                        <p className="text-xs font-bold text-gray-500 dark:text-slate-400 mt-1.5">
                          {lang === 'bn' ? entry.metricLabelBn : entry.metricLabelEn}
                        </p>
                      </div>

                      <div className="text-right shrink-0 pl-2">
                        <div
                          className={`text-4xl sm:text-5xl font-black tracking-tight tabular-nums leading-none ${
                            isBowling
                              ? 'text-flag-red-600 dark:text-rose-400'
                              : 'text-flag-600 dark:text-emerald-400'
                          }`}
                        >
                          {lang === 'bn' ? entry.figureBn : entry.figureEn}
                        </div>
                      </div>
                    </div>

                    {/* Linked Player Profile */}
                    <Link
                      to={`/players/${entry.playerId}`}
                      className="group inline-flex items-center gap-3 p-2.5 pr-4 rounded-2xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200/70 dark:border-slate-800 hover:border-flag-500/50 dark:hover:border-emerald-500/50 transition-colors self-start mb-4"
                    >
                      <PlayerAvatar
                        name={entry.playerNameEn}
                        imageUrl={playerObj?.imageUrl}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-black text-gray-900 dark:text-white group-hover:text-flag-600 dark:group-hover:text-emerald-400 transition-colors">
                          {lang === 'bn' ? entry.playerNameBn : entry.playerNameEn}
                        </p>
                        <p className="text-[11px] font-semibold text-gray-500 dark:text-slate-400">
                          {lang === 'bn' ? 'প্রোফাইল দেখুন' : 'View Player Profile'} →
                        </p>
                      </div>
                    </Link>

                    {/* Match Story */}
                    <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed mb-4 flex-1">
                      {lang === 'bn' ? entry.storyBn : entry.storyEn}
                    </p>

                    {/* Venue */}
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-slate-400 mb-5">
                      <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{lang === 'bn' ? entry.venueBn : entry.venueEn}</span>
                    </p>

                    {/* Action Bar */}
                    <div className="pt-4 border-t border-stone-100 dark:border-slate-800 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={isVoteDisabled}
                        onClick={() => void handleVote(entry)}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default ${
                          isVoted
                            ? 'bg-flag-600 text-white'
                            : lockedId
                              ? 'bg-stone-100 dark:bg-slate-800 text-gray-500 dark:text-slate-500'
                              : isBowling
                                ? 'bg-flag-red-600 hover:bg-flag-red-700 text-white'
                                : 'bg-flag-600 hover:bg-flag-700 text-white'
                        }`}
                      >
                        {isVoted ? (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {isVoted
                            ? lang === 'bn'
                              ? 'ভোট দিয়েছেন'
                              : 'Voted'
                            : isBowling
                              ? lang === 'bn'
                                ? 'সেরা স্পেল ভোট'
                                : 'Vote Top Spell'
                              : lang === 'bn'
                                ? 'সেরা সেঞ্চুরি ভোট'
                                : 'Vote Top Century'}
                        </span>
                        <span className="tabular-nums opacity-90">
                          ({formatNumber(votes, lang)})
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openShareCard(entry)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-gray-800 dark:text-slate-200 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <ImageDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'মাইলফলক কার্ড' : 'Milestone Card'}</span>
                      </button>

                      {entry.matchId && (
                        <Link
                          to={`/matches/${entry.matchId}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 hover:border-flag-500/60 dark:hover:border-emerald-500/60 text-gray-700 dark:text-slate-300 hover:text-flag-600 dark:hover:text-emerald-400 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                        >
                          <ScrollText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{lang === 'bn' ? 'স্কোরকার্ড' : 'Scorecard'}</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* Cross-Vault Discovery Strip */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-flag-600 dark:text-emerald-400 mb-1">
              {lang === 'bn' ? 'আরও অন্বেষণ করুন' : 'CONTINUE EXPLORING'}
            </p>
            <h2 className="text-xl font-black text-gray-900 dark:text-white">
              {lang === 'bn'
                ? 'রেকর্ড বুক ও আইকনিক জুটি আর্কাইভ'
                : 'Explore the Full Record Book & Partnerships Vault'}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/partnerships"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <span>{lang === 'bn' ? 'জুটি আর্কাইভ' : 'Partnerships Vault'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              to="/records"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 hover:border-flag-500/60 dark:hover:border-emerald-500/60 text-gray-800 dark:text-slate-200 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <span>{lang === 'bn' ? 'রেকর্ড বুক' : 'Record Book'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      {cardPayload && (
        <StatCardModal
          isOpen={Boolean(cardPayload)}
          onClose={() => setCardPayload(null)}
          mode="honor"
          honor={cardPayload}
        />
      )}
    </div>
  );
}
