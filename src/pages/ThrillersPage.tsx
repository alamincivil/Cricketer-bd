import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Clock,
  Flame,
  ImageDown,
  LayoutGrid,
  MapPin,
  ScrollText,
  Search,
  ThumbsUp,
  Vote,
  X,
  Zap,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  BallToken,
  THRILLER_VAULT,
  ThrillerCategory,
  ThrillerEntry,
  ThrillerPollGroup,
} from '../data/thrillers';
import {
  castThrillerVote,
  fetchAllThrillerVotes,
  getSavedLocalThrillerVote,
  saveLocalThrillerVote,
} from '../services/thrillerVotes';
import { formatNumber } from '../i18n/translations';
import PlayerAvatar from '../components/PlayerAvatar';
import SEOHead from '../components/SEOHead';
import StatCardModal from '../components/StatCardModal';
import { ThrillerCardPayload } from '../utils/statCardCanvas';

type CategoryFilter = 'all' | ThrillerCategory;
type FormatFilter = 'All' | 'Test' | 'ODI' | 'T20I' | 'Women';
type DecadeFilter = 'all' | '2000s' | '2010s' | '2020s';
type ThrillerSort = 'drama' | 'votes' | 'newest' | 'oldest';
type ThrillerView = 'cards' | 'timeline';

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
function normalizeDigits(str: string): string {
  return str.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

function extractYear(label: string): number {
  const m = normalizeDigits(label).match(/\d{4}/);
  return m ? Number(m[0]) : 0;
}

const VALID_CATS: CategoryFilter[] = ['all', 'hat-tricks', 'final-over-wins', 'dramatic-defenses'];
const VALID_FMTS: FormatFilter[] = ['All', 'Test', 'ODI', 'T20I', 'Women'];
const VALID_DECADES: DecadeFilter[] = ['all', '2000s', '2010s', '2020s'];
const VALID_SORTS: ThrillerSort[] = ['drama', 'votes', 'newest', 'oldest'];
const VALID_VIEWS: ThrillerView[] = ['cards', 'timeline'];

const CATEGORY_TABS: Array<{ id: CategoryFilter; en: string; bn: string }> = [
  { id: 'all', en: 'All Moments', bn: 'সব মুহূর্ত' },
  { id: 'hat-tricks', en: 'Hat-Tricks', bn: 'হ্যাটট্রিক' },
  { id: 'final-over-wins', en: 'Final-Over Wins', bn: 'শেষ ওভারের জয়' },
  { id: 'dramatic-defenses', en: 'Dramatic Defenses', bn: 'নাটকীয় প্রতিরোধ' },
];

const FORMAT_FILTERS: Array<{ id: FormatFilter; en: string; bn: string }> = [
  { id: 'All', en: 'All Formats', bn: 'সব ফরম্যাট' },
  { id: 'Test', en: 'Test', bn: 'টেস্ট' },
  { id: 'ODI', en: 'ODI', bn: 'ওয়ানডে' },
  { id: 'T20I', en: 'T20I', bn: 'টি-টোয়েন্টি' },
  { id: 'Women', en: 'Women', bn: 'নারী ক্রিকেট' },
];

function getTokenStyle(kind: BallToken['kind']): string {
  switch (kind) {
    case 'wicket':
      return 'bg-flag-red-600 text-white border-flag-red-700';
    case 'win':
    case 'six':
      return 'bg-flag-gold-400 text-slate-950 border-amber-500';
    case 'boundary':
      return 'bg-emerald-600 text-white border-emerald-700';
    default:
      return 'bg-stone-200 dark:bg-slate-700 text-gray-900 dark:text-white border-stone-300 dark:border-slate-600';
  }
}

function getCategoryLabel(category: ThrillerCategory, lang: 'en' | 'bn'): string {
  switch (category) {
    case 'hat-tricks':
      return lang === 'bn' ? 'আন্তর্জাতিক হ্যাটট্রিক' : 'Hat-Trick';
    case 'final-over-wins':
      return lang === 'bn' ? 'শেষ ওভারের জয়' : 'Final-Over Win';
    default:
      return lang === 'bn' ? 'নাটকীয় প্রতিরোধ' : 'Dramatic Defense';
  }
}

export default function ThrillersPage() {
  const { players } = useData();
  const { lang } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawCat = searchParams.get('category') as CategoryFilter | null;
  const rawFmt = searchParams.get('format') as FormatFilter | null;
  const rawDecade = searchParams.get('decade') as DecadeFilter | null;
  const rawSort = searchParams.get('sort') as ThrillerSort | null;
  const rawView = searchParams.get('view') as ThrillerView | null;

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>(
    rawCat && VALID_CATS.includes(rawCat) ? rawCat : 'all'
  );
  const [formatFilter, setFormatFilter] = useState<FormatFilter>(
    rawFmt && VALID_FMTS.includes(rawFmt) ? rawFmt : 'All'
  );
  const [decadeFilter, setDecadeFilter] = useState<DecadeFilter>(
    rawDecade && VALID_DECADES.includes(rawDecade) ? rawDecade : 'all'
  );
  const [sortBy, setSortBy] = useState<ThrillerSort>(
    rawSort && VALID_SORTS.includes(rawSort) ? rawSort : 'drama'
  );
  const [viewMode, setViewMode] = useState<ThrillerView>(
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
    sort?: ThrillerSort;
    view?: ThrillerView;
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
      if (updates.sort === 'drama') next.delete('sort');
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
  const [votedHatTrickId, setVotedHatTrickId] = useState<string | null>(() =>
    getSavedLocalThrillerVote('hat-trick')
  );
  const [votedThrillerId, setVotedThrillerId] = useState<string | null>(() =>
    getSavedLocalThrillerVote('thriller')
  );

  const [cardPayload, setCardPayload] = useState<ThrillerCardPayload | null>(null);

  useEffect(() => {
    let active = true;
    fetchAllThrillerVotes()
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

  const hatTrickEntries = useMemo(
    () => THRILLER_VAULT.filter((e) => e.pollGroup === 'hat-trick'),
    []
  );
  const thrillerEntries = useMemo(
    () => THRILLER_VAULT.filter((e) => e.pollGroup === 'thriller'),
    []
  );

  const hatTrickTotalVotes = useMemo(
    () => hatTrickEntries.reduce((sum, e) => sum + (votesById[e.id] ?? 0), 0),
    [hatTrickEntries, votesById]
  );
  const thrillerTotalVotes = useMemo(
    () => thrillerEntries.reduce((sum, e) => sum + (votesById[e.id] ?? 0), 0),
    [thrillerEntries, votesById]
  );
  const totalLiveVotes = hatTrickTotalVotes + thrillerTotalVotes;

  const topHatTricks = useMemo(
    () =>
      [...hatTrickEntries]
        .sort((a, b) => (votesById[b.id] ?? 0) - (votesById[a.id] ?? 0))
        .slice(0, 5),
    [hatTrickEntries, votesById]
  );
  const topThrillers = useMemo(
    () =>
      [...thrillerEntries]
        .sort((a, b) => (votesById[b.id] ?? 0) - (votesById[a.id] ?? 0))
        .slice(0, 5),
    [thrillerEntries, votesById]
  );

  const filteredEntries = useMemo(() => {
    const q = normalizeDigits(searchQuery.trim()).toLowerCase();
    const list = THRILLER_VAULT.filter((entry) => {
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;
      if (formatFilter === 'Women') {
        if (entry.format !== 'W-ODI' && entry.format !== 'W-T20I') return false;
      } else if (formatFilter !== 'All' && entry.format !== formatFilter) {
        return false;
      }
      const yr = extractYear(entry.yearEn);
      if (decadeFilter === '2000s' && yr >= 2010) return false;
      if (decadeFilter === '2010s' && (yr < 2010 || yr >= 2020)) return false;
      if (decadeFilter === '2020s' && yr < 2020) return false;
      if (scorecardOnly && !entry.matchId) return false;
      if (q) {
        const hay = normalizeDigits(
          [
            entry.titleEn,
            entry.titleBn,
            entry.heroNameEn,
            entry.heroNameBn,
            entry.opponentEn,
            entry.opponentBn,
            entry.venueEn,
            entry.venueBn,
            entry.yearEn,
            entry.yearBn,
            entry.format,
            entry.badgeFigureEn,
            entry.badgeFigureBn,
          ].join(' ')
        ).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'votes') return (votesById[b.id] ?? 0) - (votesById[a.id] ?? 0) || b.dramaScore - a.dramaScore;
      if (sortBy === 'newest') return extractYear(b.yearEn) - extractYear(a.yearEn) || b.dramaScore - a.dramaScore;
      if (sortBy === 'oldest') return extractYear(a.yearEn) - extractYear(b.yearEn) || b.dramaScore - a.dramaScore;
      return b.dramaScore - a.dramaScore;
    });
  }, [categoryFilter, formatFilter, decadeFilter, scorecardOnly, searchQuery, sortBy, votesById]);

  const timelineEntries = useMemo(() => {
    return [...filteredEntries].sort((a, b) => {
      const diff = extractYear(a.yearEn) - extractYear(b.yearEn);
      return sortBy === 'newest' ? -diff : diff;
    });
  }, [filteredEntries, sortBy]);

  const hasThrillerFilters =
    categoryFilter !== 'all' ||
    formatFilter !== 'All' ||
    decadeFilter !== 'all' ||
    scorecardOnly ||
    sortBy !== 'drama' ||
    searchQuery.trim() !== '';

  const resetThrillerFilters = () => {
    setCategoryFilter('all');
    setFormatFilter('All');
    setDecadeFilter('all');
    setScorecardOnly(false);
    setSortBy('drama');
    setSearchQuery('');
    const next = new URLSearchParams(searchParams);
    next.delete('category');
    next.delete('format');
    next.delete('decade');
    next.delete('sort');
    next.delete('scorecard');
    setSearchParams(next, { replace: true });
  };

  const handleVote = async (entry: ThrillerEntry) => {
    const isHatTrick = entry.pollGroup === 'hat-trick';
    if (votingId) return;
    if (isHatTrick && votedHatTrickId) return;
    if (!isHatTrick && votedThrillerId) return;

    setVotingId(entry.id);
    const updated = await castThrillerVote(entry.id);
    setVotingId(null);

    if (updated !== null) {
      setVotesById((prev) => ({ ...prev, [entry.id]: updated }));
      saveLocalThrillerVote(entry.pollGroup, entry.id);
      if (isHatTrick) {
        setVotedHatTrickId(entry.id);
      } else {
        setVotedThrillerId(entry.id);
      }
    }
  };

  const openMomentCard = (entry: ThrillerEntry) => {
    setCardPayload({
      id: entry.id,
      category: entry.category,
      pollGroup: entry.pollGroup,
      format: entry.format,
      dramaScore: entry.dramaScore,
      badgeFigureEn: entry.badgeFigureEn,
      badgeFigureBn: entry.badgeFigureBn,
      titleEn: entry.titleEn,
      titleBn: entry.titleBn,
      heroNameEn: entry.heroNameEn,
      heroNameBn: entry.heroNameBn,
      opponentEn: entry.opponentEn,
      opponentBn: entry.opponentBn,
      venueEn: entry.venueEn,
      venueBn: entry.venueBn,
      yearEn: entry.yearEn,
      yearBn: entry.yearBn,
      stripTitleEn: entry.stripTitleEn,
      stripTitleBn: entry.stripTitleBn,
      sequence: entry.sequence.map((s) => ({ label: s.label, kind: s.kind })),
      resultLineEn: entry.resultLineEn,
      resultLineBn: entry.resultLineBn,
      votes: votesById[entry.id] ?? 0,
    });
  };

  const renderPollCard = (
    pollGroup: ThrillerPollGroup,
    items: ThrillerEntry[],
    totalVotes: number,
    lockedId: string | null
  ) => {
    const isHatTrick = pollGroup === 'hat-trick';
    return (
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200/80 dark:border-slate-800 p-6 sm:p-7 shadow-xs">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-flag-red-600 dark:text-rose-400 mb-1 flex items-center gap-1.5">
              <Vote className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {isHatTrick
                  ? lang === 'bn'
                    ? 'লাইভ হ্যাটট্রিক পোল'
                    : 'LIVE HAT-TRICK POLL'
                  : lang === 'bn'
                    ? 'লাইভ থ্রিলার পোল'
                    : 'LIVE THRILLER POLL'}
              </span>
            </p>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-gray-900 dark:text-white">
              {isHatTrick
                ? lang === 'bn'
                  ? 'সেরা আন্তর্জাতিক হ্যাটট্রিক'
                  : 'Greatest Hat-Trick'
                : lang === 'bn'
                  ? 'সবচেয়ে রোমাঞ্চকর ম্যাচ'
                  : 'Greatest Last-Over Thriller'}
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
                        {lang === 'bn' ? item.heroNameBn : item.heroNameEn}{' '}
                        <span
                          className={
                            isHatTrick
                              ? 'text-flag-red-600 dark:text-rose-400'
                              : 'text-amber-700 dark:text-flag-gold-400'
                          }
                        >
                          ({lang === 'bn' ? item.yearBn : item.yearEn})
                        </span>
                      </p>
                      <p className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 truncate">
                        {item.format} · {lang === 'bn' ? item.opponentBn : item.opponentEn} ·{' '}
                        {lang === 'bn' ? item.badgeFigureBn : item.badgeFigureEn}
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
                            : isHatTrick
                              ? 'bg-flag-red-600 hover:bg-flag-red-700 text-white'
                              : 'bg-flag-600 hover:bg-flag-700 text-white'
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
                      isHatTrick
                        ? 'bg-flag-red-500 dark:bg-rose-400'
                        : 'bg-amber-500 dark:bg-flag-gold-400'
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
              ? 'নিচের যেকোনো কার্ড থেকেও সরাসরি ভোট দিতে পারবেন।'
              : 'Vote above or directly on any moment card below.'}
        </p>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 text-gray-900 dark:text-slate-100">
      <SEOHead
        title={
          lang === 'bn'
            ? 'হ্যাটট্রিক ও শেষ ওভারের থ্রিলার ভল্ট | Cricketer.bd'
            : 'Hat-Tricks & Last-Over Thrillers Vault | Cricketer.bd'
        }
        description={
          lang === 'bn'
            ? 'বাংলাদেশ ক্রিকেটের স্মরণীয় আন্তর্জাতিক হ্যাটট্রিক, শেষ বলের জয় ও নাটকীয় প্রতিরোধ—বল-বাই-বল স্ট্রিপ, ড্রামা মিটার, লাইভ ফ্যান পোল ও PNG কার্ডসহ।'
            : 'Relive Bangladesh cricket’s most dramatic hat-tricks, final-over wins, and nerve-shredding defenses with ball-by-ball strips, Drama Meter ratings, live fan polls, and shareable PNG cards.'
        }
      />

      {/* Archival Midnight-Emerald & Crimson Hero */}
      <section className="relative bg-gradient-to-br from-[#07111A] via-[#043426] to-[#2b0c15] text-white overflow-hidden">
        <div
          className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-flag-red-500 via-flag-gold-400 to-emerald-400"
          aria-hidden="true"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <p className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.22em] text-flag-gold-400 mb-4">
            <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'bn'
                ? 'বাংলাদেশ ক্রিকেটের সবচেয়ে নাটকীয় মুহূর্ত'
                : 'BANGLADESH CRICKET DRAMA ARCHIVE'}
            </span>
          </p>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.04]">
                {lang === 'bn'
                  ? 'হ্যাটট্রিক ও শেষ ওভারের থ্রিলার'
                  : 'Hat-Tricks & Last-Over Thrillers'}
              </h1>
              <p className="mt-4 text-base sm:text-lg text-white/85 leading-relaxed max-w-2xl">
                {lang === 'bn'
                  ? 'শাহাদাতের প্রথম হ্যাটট্রিক, সোহাগ গাজীর বিশ্বরেকর্ড, কলম্বোয় মাহমুদউল্লাহর জয়সূচক ছক্কা কিংবা এশিয়া কাপের শেষ বলের শিরোপা—বল-বাই-বল উত্তেজনা আবার অনুভব করুন।'
                  : 'From Sohag Gazi’s century-and-hat-trick wonder and Taijul’s debut triple strike to Colombo’s final-over six and Kuala Lumpur’s last-ball Asia Cup trophy.'}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 shrink-0">
              {[
                {
                  val: formatNumber(THRILLER_VAULT.length, lang),
                  label: lang === 'bn' ? 'মুহূর্ত' : 'Moments',
                },
                {
                  val: formatNumber(hatTrickEntries.length, lang),
                  label: lang === 'bn' ? 'হ্যাটট্রিক' : 'Hat-Tricks',
                },
                {
                  val: formatNumber(thrillerEntries.length, lang),
                  label: lang === 'bn' ? 'থ্রিলার ম্যাচ' : 'Thrillers',
                },
                {
                  val: loadingVotes ? '—' : formatNumber(totalLiveVotes, lang),
                  label: lang === 'bn' ? 'লাইভ ভোট' : 'Live Votes',
                },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-2xl bg-white/10 border border-white/15 px-4 py-3.5 text-center backdrop-blur-xs"
                >
                  <div className="text-2xl sm:text-3xl font-black tabular-nums text-flag-gold-400 leading-none">
                    {s.val}
                  </div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-white/80 mt-1.5 whitespace-nowrap">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10">
        {/* Dual Live Community Polls */}
        <section aria-label={lang === 'bn' ? 'লাইভ থ্রিলার পোলসমূহ' : 'Live Thrillers Polls'}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {renderPollCard('hat-trick', topHatTricks, hatTrickTotalVotes, votedHatTrickId)}
            {renderPollCard('thriller', topThrillers, thrillerTotalVotes, votedThrillerId)}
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
                      ? 'নায়ক, প্রতিপক্ষ, ভেন্যু বা সাল...'
                      : 'Search hero, opponent, venue, or year...'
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
                  aria-label={lang === 'bn' ? 'মুহূর্ত সাজান' : 'Sort thrillers'}
                  value={sortBy}
                  onChange={(e) => {
                    const val = e.target.value as ThrillerSort;
                    setSortBy(val);
                    updateFilterParams({ sort: val });
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-flag-500"
                >
                  <option value="drama">{lang === 'bn' ? 'ড্রামা মিটার' : 'Drama Meter'}</option>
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
                    { id: '2000s', en: '2000s', bn: '২০০০ দশক' },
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
                ? `${formatNumber(filteredEntries.length, lang)}টি আইকনিক মুহূর্ত দেখানো হচ্ছে`
                : `Showing ${filteredEntries.length} iconic moments`}
            </span>
            {hasThrillerFilters && (
              <button
                type="button"
                onClick={resetThrillerFilters}
                className="text-flag-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
              >
                {lang === 'bn' ? 'ফিল্টার রিসেট করুন' : 'Reset filters'}
              </button>
            )}
          </div>
        </section>

        {/* Vault Cards or Chronological Drama Timeline */}
        {filteredEntries.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200 dark:border-slate-800 p-12 text-center">
            <Flame className="w-8 h-8 mx-auto text-gray-400 dark:text-slate-600 mb-3" aria-hidden="true" />
            <p className="text-base font-bold text-gray-900 dark:text-white">
              {lang === 'bn'
                ? 'এই ফিল্টারে কোনো মুহূর্ত পাওয়া যায়নি।'
                : 'No thrillers match your current filters or search.'}
            </p>
            <button
              type="button"
              onClick={resetThrillerFilters}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-flag-600 text-white text-xs font-bold cursor-pointer hover:bg-flag-700"
            >
              {lang === 'bn' ? 'সবগুলো দেখুন' : 'Reset Filters'}
            </button>
          </div>
        ) : viewMode === 'timeline' ? (
          <section className="relative pl-6 sm:pl-10 space-y-4 before:content-[''] before:absolute before:left-[9px] sm:before:left-[13px] before:top-3 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-flag-red-600 before:via-amber-500 before:to-emerald-600">
            {timelineEntries.map((entry) => {
              const isHatTrick = entry.pollGroup === 'hat-trick';
              const heroObj = entry.heroPlayerId ? playersById.get(entry.heroPlayerId) : undefined;
              const votes = votesById[entry.id] ?? 0;
              const lockedId = isHatTrick ? votedHatTrickId : votedThrillerId;
              const isVoted = lockedId === entry.id;
              const isVoteDisabled = Boolean(lockedId) || votingId === entry.id;

              return (
                <article
                  key={entry.id}
                  id={`ttl-${entry.id}`}
                  className="relative bg-white dark:bg-slate-900 rounded-2xl border border-stone-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs"
                >
                  <span
                    className={`absolute -left-6 sm:-left-10 top-6 w-5 h-5 sm:w-6 sm:h-6 rounded-full ring-4 ring-stone-50 dark:ring-slate-950 flex items-center justify-center ${
                      isHatTrick ? 'bg-flag-red-600' : 'bg-amber-500'
                    }`}
                    aria-hidden="true"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  </span>

                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-black uppercase tracking-wider tabular-nums">
                        <span className={isHatTrick ? 'text-flag-red-600 dark:text-rose-400' : 'text-amber-700 dark:text-flag-gold-400'}>
                          {lang === 'bn' ? entry.yearBn : entry.yearEn}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-gray-500 dark:text-slate-400">{entry.format}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-gray-600 dark:text-slate-300">{lang === 'bn' ? entry.opponentBn : entry.opponentEn}</span>
                      </div>

                      <h3 className="text-lg font-black text-gray-900 dark:text-white leading-snug">
                        {lang === 'bn' ? entry.titleBn : entry.titleEn}
                      </h3>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {entry.sequence.map((tok, i) => (
                          <span
                            key={`${entry.id}-tb-${i}`}
                            className={`inline-flex items-center justify-center min-w-[28px] h-7 px-1.5 rounded-lg border text-[11px] font-black tabular-nums ${getTokenStyle(tok.kind)}`}
                          >
                            {tok.label}
                          </span>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        {entry.heroPlayerId ? (
                          <Link
                            to={`/players/${entry.heroPlayerId}`}
                            className="inline-flex items-center gap-1.5 font-bold text-gray-900 dark:text-white hover:text-flag-600 dark:hover:text-emerald-400"
                          >
                            <PlayerAvatar name={entry.heroNameEn} imageUrl={heroObj?.imageUrl} size="sm" />
                            <span>{lang === 'bn' ? entry.heroNameBn : entry.heroNameEn}</span>
                          </Link>
                        ) : (
                          <span className="font-bold text-gray-900 dark:text-white">
                            {lang === 'bn' ? entry.heroNameBn : entry.heroNameEn}
                          </span>
                        )}
                        <span className="text-gray-500 dark:text-slate-400 inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                          {lang === 'bn' ? entry.venueBn : entry.venueEn}
                        </span>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                      <div className="text-right">
                        <span className="text-[10px] font-black uppercase tracking-wider text-gray-400 block">
                          {lang === 'bn' ? 'ড্রামা' : 'DRAMA'}
                        </span>
                        <span className="text-2xl font-black tabular-nums text-flag-red-600 dark:text-rose-400 leading-none">
                          {formatNumber(entry.dramaScore, lang)}
                        </span>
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
                                : isHatTrick
                                  ? 'bg-flag-red-600 hover:bg-flag-red-700 text-white'
                                  : 'bg-flag-600 hover:bg-flag-700 text-white'
                          }`}
                        >
                          {isVoted ? <Check className="w-3 h-3" /> : <ThumbsUp className="w-3 h-3" />}
                          <span>{formatNumber(votes, lang)}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openMomentCard(entry)}
                          aria-label={lang === 'bn' ? 'মুহূর্ত PNG কার্ড' : 'Moment Card'}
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
              const isHatTrick = entry.pollGroup === 'hat-trick';
              const heroObj = entry.heroPlayerId ? playersById.get(entry.heroPlayerId) : undefined;
              const votes = votesById[entry.id] ?? 0;
              const lockedId = isHatTrick ? votedHatTrickId : votedThrillerId;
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
                      isHatTrick
                        ? 'bg-gradient-to-r from-flag-red-600 via-rose-500 to-amber-400'
                        : 'bg-gradient-to-r from-amber-500 via-flag-gold-400 to-emerald-500'
                    }`}
                    aria-hidden="true"
                  />

                  <div className="p-6 sm:p-7 flex-1 flex flex-col">
                    {/* Kicker + Drama Score */}
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <p
                        className={`text-[11px] font-black uppercase tracking-[0.18em] ${
                          isHatTrick
                            ? 'text-flag-red-600 dark:text-rose-400'
                            : 'text-amber-700 dark:text-flag-gold-400'
                        }`}
                      >
                        {getCategoryLabel(entry.category, lang)} · {entry.format} ·{' '}
                        {lang === 'bn' ? entry.opponentBn : entry.opponentEn} ·{' '}
                        {lang === 'bn' ? entry.yearBn : entry.yearEn}
                      </p>

                      <div className="text-right shrink-0">
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 block">
                          {lang === 'bn' ? 'ড্রামা' : 'DRAMA'}
                        </span>
                        <span className="text-xl font-black tabular-nums text-flag-red-600 dark:text-rose-400 leading-none">
                          {formatNumber(entry.dramaScore, lang)}
                        </span>
                      </div>
                    </div>

                    {/* Title & Hero */}
                    <h3 className="text-xl sm:text-2xl font-black tracking-tight text-gray-900 dark:text-white leading-snug mb-1.5">
                      {lang === 'bn' ? entry.titleBn : entry.titleEn}
                    </h3>
                    <p className="text-xs font-extrabold text-flag-600 dark:text-emerald-400 mb-4">
                      {lang === 'bn' ? entry.badgeFigureBn : entry.badgeFigureEn} ·{' '}
                      {lang === 'bn' ? entry.resultLineBn : entry.resultLineEn}
                    </p>

                    {/* Drama Meter Bar */}
                    <div className="mb-4">
                      <div className="w-full h-2 rounded-full bg-stone-200/80 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-flag-gold-400 to-flag-red-600 transition-all duration-500"
                          style={{ width: `${entry.dramaScore}%` }}
                        />
                      </div>
                    </div>

                    {/* Ball-by-Ball Final Over / Hat-Trick Strip */}
                    <div className="rounded-2xl bg-stone-50 dark:bg-slate-800/50 border border-stone-200/80 dark:border-slate-700/70 p-4 mb-4">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 dark:text-slate-400 mb-2.5">
                        {lang === 'bn' ? entry.stripTitleBn : entry.stripTitleEn}
                      </p>
                      <div className="flex flex-wrap items-stretch gap-2">
                        {entry.sequence.map((tok, i) => (
                          <div
                            key={`${entry.id}-b-${i}`}
                            title={lang === 'bn' ? tok.captionBn : tok.captionEn}
                            className="flex flex-col items-center gap-1 min-w-[56px] flex-1"
                          >
                            <div
                              className={`w-full h-11 rounded-xl border flex items-center justify-center font-black tabular-nums ${
                                tok.label.length > 3 ? 'text-xs' : 'text-base'
                              } ${getTokenStyle(tok.kind)}`}
                            >
                              {tok.label}
                            </div>
                            <span className="text-[10px] font-semibold text-gray-500 dark:text-slate-400 text-center leading-tight line-clamp-2">
                              {lang === 'bn' ? tok.captionBn : tok.captionEn}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Story */}
                    <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed mb-4 flex-1">
                      {lang === 'bn' ? entry.storyBn : entry.storyEn}
                    </p>

                    {/* Hero Link + Venue */}
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                      {entry.heroPlayerId ? (
                        <Link
                          to={`/players/${entry.heroPlayerId}`}
                          className="inline-flex items-center gap-2.5 pr-3 py-1 rounded-xl hover:bg-stone-100 dark:hover:bg-slate-800/70 transition-colors"
                        >
                          <PlayerAvatar
                            name={entry.heroNameEn}
                            imageUrl={heroObj?.imageUrl}
                            size="sm"
                          />
                          <span className="text-xs font-black text-gray-900 dark:text-white">
                            {lang === 'bn' ? entry.heroNameBn : entry.heroNameEn} →
                          </span>
                        </Link>
                      ) : (
                        <span className="text-xs font-black text-gray-900 dark:text-white">
                          {lang === 'bn' ? entry.heroNameBn : entry.heroNameEn}
                        </span>
                      )}

                      <p className="flex items-center gap-1 text-[11px] font-semibold text-gray-500 dark:text-slate-400">
                        <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{lang === 'bn' ? entry.venueBn : entry.venueEn}</span>
                      </p>
                    </div>

                    {/* Actions */}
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
                              : isHatTrick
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
                            : isHatTrick
                              ? lang === 'bn'
                                ? 'সেরা হ্যাটট্রিক ভোট'
                                : 'Vote Hat-Trick'
                              : lang === 'bn'
                                ? 'সেরা থ্রিলার ভোট'
                                : 'Vote Thriller'}
                        </span>
                        <span className="tabular-nums opacity-90">
                          ({formatNumber(votes, lang)})
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openMomentCard(entry)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-gray-800 dark:text-slate-200 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <ImageDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'মুহূর্ত PNG কার্ড' : 'Moment Card'}</span>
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

        {/* Cross-Vault Strip */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-flag-600 dark:text-emerald-400 mb-1">
              {lang === 'bn' ? 'আরও অন্বেষণ করুন' : 'CONTINUE EXPLORING'}
            </p>
            <h2 className="text-xl font-black text-gray-900 dark:text-white">
              {lang === 'bn'
                ? 'সেঞ্চুরি, ৫ উইকেট ও ঐতিহাসিক ম্যাচ আর্কাইভ'
                : 'Explore Centuries, Five-Fers & Historic Scorecards'}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/honors"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <span>{lang === 'bn' ? 'সেঞ্চুরি ও ৫ উইকেট' : '100s & 5-Fers'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              to="/matches"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 hover:border-flag-500/60 dark:hover:border-emerald-500/60 text-gray-800 dark:text-slate-200 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <span>{lang === 'bn' ? 'ম্যাচ আর্কাইভ' : 'Match Scorecards'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      {cardPayload && (
        <StatCardModal
          isOpen={Boolean(cardPayload)}
          onClose={() => setCardPayload(null)}
          mode="thriller"
          thriller={cardPayload}
        />
      )}
    </div>
  );
}
