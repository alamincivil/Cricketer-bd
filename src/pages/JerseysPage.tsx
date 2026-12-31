import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  Clock,
  Eye,
  Flame,
  ImageDown,
  LayoutGrid,
  RotateCw,
  ScrollText,
  Search,
  Shirt,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useData } from '../contexts/DataContext';
import { formatNumber } from '../i18n/translations';
import SEOHead from '../components/SEOHead';
import JerseySvg from '../components/JerseySvg';
import StatCardModal from '../components/StatCardModal';
import {
  ALL_TIME_JERSEY_NOMINEES,
  JERSEY_BY_ID,
  JERSEY_ENTRIES,
  JerseyCategory,
  JerseyEntry,
  JerseyPollGroup,
  MODERN_JERSEY_NOMINEES,
} from '../data/jerseys';
import {
  castJerseyVote,
  fetchAllJerseyVotes,
  getSavedLocalJerseyVote,
  saveLocalJerseyVote,
} from '../services/jerseyVotes';

type DecadeFilter = 'all' | 'early' | '2010s' | '2020s';
type JerseySort = 'oldest' | 'newest' | 'votes';
type JerseyView = 'grid' | 'timeline';

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
function normalizeDigits(str: string): string {
  return str.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

const VALID_JERSEY_CATS: Array<'all' | JerseyCategory> = ['all', 'world-cup', 'test', 'tigresses', 'u19'];
const VALID_DECADES: DecadeFilter[] = ['all', 'early', '2010s', '2020s'];
const VALID_SORTS: JerseySort[] = ['oldest', 'newest', 'votes'];
const VALID_VIEWS: JerseyView[] = ['grid', 'timeline'];

export default function JerseysPage() {
  const { lang } = useLanguage();
  const { players } = useData();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const playerIdsSet = useMemo(() => new Set(players.map((p) => p.id)), [players]);

  const rawCat = searchParams.get('category') as ('all' | JerseyCategory) | null;
  const rawDecade = searchParams.get('decade') as DecadeFilter | null;
  const rawSort = searchParams.get('sort') as JerseySort | null;
  const rawView = searchParams.get('view') as JerseyView | null;

  const [category, setCategory] = useState<'all' | JerseyCategory>(
    rawCat && VALID_JERSEY_CATS.includes(rawCat) ? rawCat : 'all'
  );
  const [decade, setDecade] = useState<DecadeFilter>(
    rawDecade && VALID_DECADES.includes(rawDecade) ? rawDecade : 'all'
  );
  const [sortBy, setSortBy] = useState<JerseySort>(
    rawSort && VALID_SORTS.includes(rawSort) ? rawSort : 'oldest'
  );
  const [viewMode, setViewMode] = useState<JerseyView>(
    rawView && VALID_VIEWS.includes(rawView) ? rawView : 'grid'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [globalSide, setGlobalSide] = useState<'front' | 'back'>('front');
  const [flippedIds, setFlippedIds] = useState<Record<string, 'front' | 'back'>>({});

  const updateFilterParams = (updates: {
    category?: 'all' | JerseyCategory;
    decade?: DecadeFilter;
    sort?: JerseySort;
    view?: JerseyView;
  }) => {
    const next = new URLSearchParams(searchParams);
    if (updates.category !== undefined) {
      if (updates.category === 'all') next.delete('category');
      else next.set('category', updates.category);
    }
    if (updates.decade !== undefined) {
      if (updates.decade === 'all') next.delete('decade');
      else next.set('decade', updates.decade);
    }
    if (updates.sort !== undefined) {
      if (updates.sort === 'oldest') next.delete('sort');
      else next.set('sort', updates.sort);
    }
    if (updates.view !== undefined) {
      if (updates.view === 'grid') next.delete('view');
      else next.set('view', updates.view);
    }
    setSearchParams(next, { replace: true });
  };

  const [votes, setVotes] = useState<Record<string, number>>({});
  const [loadingVotes, setLoadingVotes] = useState(true);
  const [votedAllTime, setVotedAllTime] = useState<string | null>(() =>
    getSavedLocalJerseyVote('all-time')
  );
  const [votedModern, setVotedModern] = useState<string | null>(() =>
    getSavedLocalJerseyVote('modern')
  );
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [voteError, setVoteError] = useState<string | null>(null);

  const [cardJersey, setCardJersey] = useState<JerseyEntry | null>(null);
  const [inspectJersey, setInspectJersey] = useState<JerseyEntry | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  useEffect(() => {
    let active = true;
    fetchAllJerseyVotes()
      .then((data) => {
        if (active) setVotes(data);
      })
      .finally(() => {
        if (active) setLoadingVotes(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Scroll to deep-linked #jersey-id if present
  useEffect(() => {
    const hash = location.hash.replace('#', '');
    if (hash && JERSEY_BY_ID.has(hash)) {
      const timer = window.setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 150);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [location.hash]);

  // Body scroll lock for inspect/compare modals
  useEffect(() => {
    if (!inspectJersey && !showCompareModal) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectJersey(null);
        setShowCompareModal(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [inspectJersey, showCompareModal]);

  const totalVotes = useMemo(
    () => Object.values(votes).reduce((acc, v) => acc + v, 0),
    [votes]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<'all' | JerseyCategory, number> = {
      all: JERSEY_ENTRIES.length,
      'world-cup': 0,
      test: 0,
      tigresses: 0,
      u19: 0,
    };
    JERSEY_ENTRIES.forEach((j) => {
      counts[j.category] += 1;
    });
    return counts;
  }, []);

  const filteredJerseys = useMemo(() => {
    const q = normalizeDigits(searchQuery.trim()).toLowerCase();
    const matches = JERSEY_ENTRIES.filter((j) => {
      if (category !== 'all' && j.category !== category) return false;
      if (decade === 'early' && j.year >= 2010) return false;
      if (decade === '2010s' && (j.year < 2010 || j.year >= 2020)) return false;
      if (decade === '2020s' && j.year < 2020) return false;
      if (q) {
        const haystack = normalizeDigits(
          [
            String(j.year),
            j.yearBn,
            j.titleEn,
            j.titleBn,
            j.tournamentEn,
            j.tournamentBn,
            j.formatLabelEn,
            j.formatLabelBn,
            j.sampleName,
            ...j.heroNamesEn,
            ...j.heroNamesBn,
            ...j.palette.swatches.flatMap((s) => [s.labelEn, s.labelBn]),
          ].join(' ')
        ).toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return matches.sort((a, b) => {
      if (sortBy === 'newest') return b.year - a.year;
      if (sortBy === 'votes') return (votes[b.id] ?? 0) - (votes[a.id] ?? 0) || b.year - a.year;
      return a.year - b.year;
    });
  }, [category, decade, searchQuery, sortBy, votes]);

  const kitYears = useMemo(() => {
    const yrs = Array.from(new Set(filteredJerseys.map((j) => j.year)));
    return yrs.sort((a, b) => (sortBy === 'newest' ? b - a : a - b));
  }, [filteredJerseys, sortBy]);

  const scrollToKitYear = (yr: number) => {
    const target = filteredJerseys.find((j) => j.year === yr);
    if (!target) return;
    const id = viewMode === 'timeline' ? `jtl-${target.id}` : target.id;
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const hasGalleryFilters =
    category !== 'all' || decade !== 'all' || sortBy !== 'oldest' || searchQuery.trim() !== '';

  const resetGalleryFilters = () => {
    setCategory('all');
    setDecade('all');
    setSortBy('oldest');
    setSearchQuery('');
    const next = new URLSearchParams(searchParams);
    next.delete('category');
    next.delete('decade');
    next.delete('sort');
    setSearchParams(next, { replace: true });
  };

  const heroLeft = JERSEY_BY_ID.get('1999-wc-northampton')!;
  const heroCenter = JERSEY_BY_ID.get('2019-wc-england')!;
  const heroRight = JERSEY_BY_ID.get('2020-u19-wc-champions')!;

  const getJerseySide = (id: string): 'front' | 'back' => flippedIds[id] ?? globalSide;

  const toggleFlip = (id: string) => {
    const current = getJerseySide(id);
    setFlippedIds((prev) => ({
      ...prev,
      [id]: current === 'front' ? 'back' : 'front',
    }));
  };

  const toggleGlobalSide = () => {
    const next = globalSide === 'front' ? 'back' : 'front';
    setGlobalSide(next);
    setFlippedIds({});
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleVote = async (jersey: JerseyEntry) => {
    const pollGroup: JerseyPollGroup = jersey.pollGroup;
    const locked = pollGroup === 'all-time' ? votedAllTime : votedModern;
    if (locked || submittingId) return;

    setVoteError(null);
    setSubmittingId(jersey.id);
    const updatedCount = await castJerseyVote(jersey.id);
    setSubmittingId(null);

    if (updatedCount === null) {
      setVoteError(
        lang === 'bn'
          ? 'ভোট সংরক্ষণ করা যায়নি। অনুগ্রহ করে পরে আবার চেষ্টা করুন।'
          : 'Could not submit your vote right now. Please try again.'
      );
      return;
    }

    setVotes((prev) => ({ ...prev, [jersey.id]: updatedCount }));
    saveLocalJerseyVote(pollGroup, jersey.id);
    if (pollGroup === 'all-time') setVotedAllTime(jersey.id);
    else setVotedModern(jersey.id);
  };

  const categoryLabel = (cat: 'all' | JerseyCategory) => {
    const map: Record<'all' | JerseyCategory, { en: string; bn: string }> = {
      all: { en: 'All Kits', bn: 'সব জার্সি' },
      'world-cup': { en: 'World Cups', bn: 'বিশ্বকাপ' },
      test: { en: 'Test Whites', bn: 'টেস্ট সাদা' },
      tigresses: { en: 'Tigresses', bn: 'বাঘিনীরা' },
      u19: { en: 'U19 Champions', bn: 'অনূর্ধ্ব-১৯' },
    };
    return lang === 'bn' ? map[cat].bn : map[cat].en;
  };

  const renderPollCard = (
    pollGroup: JerseyPollGroup,
    titleEn: string,
    titleBn: string,
    subtitleEn: string,
    subtitleBn: string,
    nominees: JerseyEntry[],
    accentClass: string,
    barClass: string
  ) => {
    const sorted = [...nominees].sort((a, b) => (votes[b.id] ?? 0) - (votes[a.id] ?? 0));
    const pollTotal = nominees.reduce((sum, item) => sum + (votes[item.id] ?? 0), 0);
    const lockedId = pollGroup === 'all-time' ? votedAllTime : votedModern;

    return (
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col">
        <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-gray-100 dark:border-slate-800">
          <div>
            <p className={`text-[11px] font-black uppercase tracking-widest ${accentClass}`}>
              {lang === 'bn' ? 'লাইভ ফ্যান পোল' : 'Live Fan Poll'}
            </p>
            <h3 className="text-lg sm:text-xl font-black text-gray-900 dark:text-white mt-0.5">
              {lang === 'bn' ? titleBn : titleEn}
            </h3>
            <p className="text-xs text-gray-600 dark:text-slate-400 mt-1">
              {lang === 'bn' ? subtitleBn : subtitleEn}
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-xl font-black text-gray-900 dark:text-white tabular-nums">
              {loadingVotes ? '—' : formatNumber(pollTotal, lang)}
            </div>
            <div className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase">
              {lang === 'bn' ? 'মোট ভোট' : 'votes'}
            </div>
          </div>
        </div>

        <div className="space-y-2.5 flex-1">
          {sorted.map((item, idx) => {
            const count = votes[item.id] ?? 0;
            const pct = pollTotal > 0 ? Math.round((count / pollTotal) * 100) : 0;
            const isVoted = lockedId === item.id;
            const isSubmitting = submittingId === item.id;

            return (
              <div
                key={item.id}
                className={`rounded-xl border p-2.5 transition-colors ${
                  isVoted
                    ? 'border-flag-500 dark:border-emerald-500 bg-flag-50/70 dark:bg-emerald-950/30'
                    : 'border-gray-150 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-12 shrink-0 flex items-center justify-center rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 p-0.5">
                    <JerseySvg jersey={item} side="front" className="w-10 h-11" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <a
                        href={`#${item.id}`}
                        className="text-xs sm:text-sm font-extrabold text-gray-900 dark:text-white hover:text-flag-600 dark:hover:text-emerald-400 truncate"
                      >
                        <span className="text-gray-400 dark:text-slate-500 mr-1.5 tabular-nums">
                          {formatNumber(idx + 1, lang)}.
                        </span>
                        {lang === 'bn' ? item.titleBn : item.titleEn}
                      </a>
                      <span className="text-xs font-black text-gray-700 dark:text-slate-300 tabular-nums shrink-0">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-gray-200 dark:bg-slate-700 overflow-hidden mt-1.5">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1.5">
                      <span className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 tabular-nums">
                        {lang === 'bn' ? item.yearBn : item.year} ·{' '}
                        {formatNumber(count, lang)} {lang === 'bn' ? 'ভোট' : 'votes'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleVote(item)}
                        disabled={Boolean(lockedId) || Boolean(submittingId)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-colors whitespace-nowrap shrink-0 ${
                          isVoted
                            ? 'bg-flag-600 dark:bg-emerald-600 text-white'
                            : lockedId
                              ? 'bg-gray-200 dark:bg-slate-700 text-gray-500 dark:text-slate-400 cursor-not-allowed'
                              : 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-flag-600 dark:hover:bg-emerald-400 cursor-pointer'
                        }`}
                      >
                        {isVoted ? (
                          <>
                            <Check className="w-3 h-3" aria-hidden="true" />
                            <span>{lang === 'bn' ? 'ভোট সম্পন্ন' : 'Voted'}</span>
                          </>
                        ) : isSubmitting ? (
                          <span>{lang === 'bn' ? 'পাঠানো হচ্ছে...' : 'Saving...'}</span>
                        ) : (
                          <span>{lang === 'bn' ? 'ভোট দিন' : 'Vote'}</span>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const compareA = compareIds[0] ? JERSEY_BY_ID.get(compareIds[0]) ?? null : null;
  const compareB = compareIds[1] ? JERSEY_BY_ID.get(compareIds[1]) ?? null : null;

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 pb-20">
      <SEOHead
        title={
          lang === 'bn'
            ? 'আইকনিক জার্সি ও কিট বিবর্তন আর্কাইভ | ক্রিকেটার.বিডি'
            : 'Iconic Jerseys & Kit Evolution Archive | Cricketer.bd'
        }
        description={
          lang === 'bn'
            ? '১৯৯৭ থেকে ২০২৪ পর্যন্ত বাংলাদেশের বিশ্বকাপ, টেস্ট সাদা, বাঘিনী ও অনূর্ধ্ব-১৯ চ্যাম্পিয়ন জার্সির কাস্টম ইলাস্ট্রেটেড আর্কাইভ, লাইভ ফ্যান পোল ও PNG কার্ড।'
            : 'Explore Bangladesh cricket’s iconic jerseys from 1997 to 2024 across World Cups, Test Whites, Tigresses, and U19 champions with custom SVG kits, live fan polls, and PNG cards.'
        }
      />

      {/* Museum Exhibition Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#041A13] via-[#072E21] to-[#1D0A0E] text-white border-b border-emerald-900/60">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 35%, rgba(250,204,21,0.35), transparent 45%), radial-gradient(circle at 80% 50%, rgba(220,38,38,0.28), transparent 48%)',
          }}
          aria-hidden="true"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-black tracking-[0.2em] uppercase text-flag-gold-400">
                <Shirt className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {lang === 'bn'
                    ? 'হেরিটেজ গ্যালারি · ১৯৯৭–২০২৪'
                    : 'Heritage Gallery · 1997–2024'}
                </span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.08]">
                {lang === 'bn'
                  ? 'বাংলাদেশ ক্রিকেটের আইকনিক জার্সি ও কিট বিবর্তন'
                  : 'Iconic Jerseys & Kit Evolution Archive'}
              </h1>
              <p className="text-sm sm:text-base text-emerald-50/85 max-w-xl leading-relaxed">
                {lang === 'bn'
                  ? '১৯৯৭ সালের আইসিসি ট্রফি সবুজ থেকে ২০০০ অভিষেক টেস্ট সাদা, ২০১৮ বাঘিনী এশিয়া কাপ ও ২০২০ যুব বিশ্বচ্যাম্পিয়ন—প্রতিটি ঐতিহাসিক পোশাকের রঙ, নকশা ও গল্প এক জায়গায়।'
                  : 'From Kuala Lumpur green in 1997 and inaugural Test whites in 2000 to the 2018 Tigresses triumph and 2020 U19 World Cup crown—every iconic silhouette illustrated and preserved.'}
              </p>

              {/* Compact KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {[
                  {
                    value: formatNumber(JERSEY_ENTRIES.length, lang),
                    label: lang === 'bn' ? 'আইকনিক জার্সি' : 'Iconic Kits',
                  },
                  {
                    value: lang === 'bn' ? '১৯৯৭–২৪' : '1997–24',
                    label: lang === 'bn' ? 'যুগব্যাপ্তি' : 'Era Span',
                  },
                  {
                    value: formatNumber(4, lang),
                    label: lang === 'bn' ? 'সংগ্রহ ধারা' : 'Kit Lines',
                  },
                  {
                    value: loadingVotes ? '—' : formatNumber(totalVotes, lang),
                    label: lang === 'bn' ? 'লাইভ ভোট' : 'Live Votes',
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl bg-white/8 border border-white/15 px-3.5 py-2.5 backdrop-blur-sm"
                  >
                    <div className="text-lg sm:text-xl font-black text-flag-gold-400 tabular-nums">
                      {stat.value}
                    </div>
                    <div className="text-[11px] font-bold text-white/75 uppercase tracking-wide">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Three Fanned Hero SVG Kits */}
            <div className="lg:col-span-6 flex items-end justify-center gap-2 sm:gap-4 pt-4">
              <div className="w-28 sm:w-36 md:w-40 -rotate-6 opacity-90 hover:opacity-100 hover:-translate-y-1 transition-all">
                <JerseySvg jersey={heroLeft} side="front" className="w-full h-auto drop-shadow-2xl" />
                <p className="text-center text-[11px] font-extrabold text-emerald-200 mt-1 tabular-nums">
                  {lang === 'bn' ? '১৯৯৯ বিশ্বকাপ' : '1999 World Cup'}
                </p>
              </div>
              <div className="w-36 sm:w-44 md:w-52 -translate-y-3 z-10 hover:-translate-y-5 transition-all">
                <JerseySvg jersey={heroCenter} side="front" className="w-full h-auto drop-shadow-2xl" />
                <p className="text-center text-xs font-black text-flag-gold-400 mt-1 tabular-nums">
                  {lang === 'bn' ? '২০১৯ বিশ্বকাপ' : '2019 World Cup'}
                </p>
              </div>
              <div className="w-28 sm:w-36 md:w-40 rotate-6 opacity-90 hover:opacity-100 hover:-translate-y-1 transition-all">
                <JerseySvg jersey={heroRight} side="front" className="w-full h-auto drop-shadow-2xl" />
                <p className="text-center text-[11px] font-extrabold text-emerald-200 mt-1 tabular-nums">
                  {lang === 'bn' ? '২০২০ যুব বিশ্বজয়' : '2020 U19 Champions'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 space-y-12">
        {/* Dual Live Community Polls */}
        <section aria-labelledby="jersey-polls-heading" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2
                id="jersey-polls-heading"
                className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white flex items-center gap-2.5"
              >
                <Trophy className="w-6 h-6 text-amber-500 shrink-0" aria-hidden="true" />
                <span>
                  {lang === 'bn'
                    ? 'লাইভ কমিউনিটি জার্সি নির্বাচন'
                    : 'Dual Live Community Kit Polls'}
                </span>
              </h2>
              <p className="text-sm text-gray-600 dark:text-slate-400 mt-1">
                {lang === 'bn'
                  ? 'প্রতিটি পোলে একবার করে ভোট দিন—ফলাফল রিয়েল-টাইমে হালনাগাদ হয়।'
                  : 'Cast one vote in each poll to crown Bangladesh’s all-time icon and modern-era favorite.'}
              </p>
            </div>
          </div>

          {voteError && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm font-semibold text-rose-800 dark:text-rose-200">
              {voteError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {renderPollCard(
              'all-time',
              'All-Time Greatest Jersey',
              'সর্বকালের সেরা বাংলাদেশ জার্সি',
              'Classic heritage & title-winning icons (1997–2020)',
              'ক্লাসিক হেরিটেজ ও শিরোপাজয়ী আইকনিক জার্সি (১৯৯৭–২০২০)',
              ALL_TIME_JERSEY_NOMINEES,
              'text-flag-600 dark:text-emerald-400',
              'bg-gradient-to-r from-flag-600 to-emerald-500'
            )}
            {renderPollCard(
              'modern',
              'Best Modern Era Kit',
              'আধুনিক যুগের সেরা জার্সি',
              'Bold contemporary designs (2016–2024)',
              'সাম্প্রতিক সময়ের আধুনিক ও সৃজনশীল নকশা (২০১৬–২০২৪)',
              MODERN_JERSEY_NOMINEES,
              'text-flag-red-600 dark:text-rose-400',
              'bg-gradient-to-r from-flag-red-600 to-amber-500'
            )}
          </div>
        </section>

        {/* Filter Toolbar + Exhibition Gallery */}
        <section aria-labelledby="jersey-gallery-heading" className="space-y-6">
          <div className="flex flex-col gap-4 border-b border-gray-200 dark:border-slate-800 pb-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2
                  id="jersey-gallery-heading"
                  className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white"
                >
                  {lang === 'bn' ? 'জার্সি বিবর্তন গ্যালারি' : 'Chronological Kit Exhibition'}
                </h2>
                <p className="text-sm text-gray-600 dark:text-slate-400 mt-1">
                  {lang === 'bn'
                    ? 'সামনে ও পেছনে ঘুরিয়ে দেখুন, রঙের প্যালেট তুলনা করুন অথবা PNG কার্ড ডাউনলোড করুন।'
                    : 'Flip any shirt front-to-back, inspect fabric color palettes, compare any two kits, or download PNG cards.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={toggleGlobalSide}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-extrabold text-gray-900 dark:text-slate-100 hover:border-flag-500 dark:hover:border-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {globalSide === 'front'
                      ? lang === 'bn'
                        ? 'সব পেছনের দিক দেখুন'
                        : 'Show All Backs'
                      : lang === 'bn'
                        ? 'সব সামনের দিক দেখুন'
                        : 'Show All Fronts'}
                  </span>
                </button>

                {compareIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowCompareModal(true)}
                    disabled={compareIds.length < 2}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 ${
                      compareIds.length === 2
                        ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 cursor-pointer'
                        : 'bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 cursor-default'
                    }`}
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {compareIds.length === 2
                        ? lang === 'bn'
                          ? '২টি জার্সি তুলনা করুন'
                          : 'Compare 2 Kits'
                        : lang === 'bn'
                          ? 'আরও ১টি নির্বাচন করুন'
                          : 'Pick 1 More to Compare'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* Category Tabs */}
                <div className="flex flex-wrap items-center gap-2">
                  {(['all', 'world-cup', 'test', 'tigresses', 'u19'] as const).map((cat) => {
                    const active = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setCategory(cat);
                          updateFilterParams({ category: cat });
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-flag-700 dark:bg-emerald-600 text-white shadow-sm'
                            : 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-700 dark:text-slate-300 hover:border-flag-500 dark:hover:border-emerald-500'
                        }`}
                      >
                        <span>{categoryLabel(cat)}</span>
                        <span
                          className={`text-[11px] tabular-nums ${
                            active ? 'text-emerald-100' : 'text-gray-400 dark:text-slate-500'
                          }`}
                        >
                          {formatNumber(categoryCounts[cat], lang)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Search Input */}
                <div className="relative w-full md:w-72 shrink-0">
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
                        ? 'সাল, টুর্নামেন্ট, খেলোয়াড় বা রঙ খুঁজুন...'
                        : 'Search year, tournament, player, or color...'
                    }
                    className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-slate-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-flag-500 dark:focus:ring-emerald-400"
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

              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Decade Filter */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', en: 'All Eras', bn: 'সব যুগ' },
                      { id: 'early', en: '1997–2009', bn: '১৯৯৭–২০০৯' },
                      { id: '2010s', en: '2010–2019', bn: '২০১০–২০১৯' },
                      { id: '2020s', en: '2020–2024', bn: '২০২০–২০২৪' },
                    ] as const
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setDecade(d.id);
                        updateFilterParams({ decade: d.id });
                      }}
                      className={`px-3 py-1.5 min-h-[32px] rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        decade === d.id
                          ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900'
                          : 'text-gray-600 dark:text-slate-400 hover:bg-gray-200/70 dark:hover:bg-slate-800'
                      }`}
                    >
                      {lang === 'bn' ? d.bn : d.en}
                    </button>
                  ))}
                </div>

                {/* Sort + View Toggle + Count + Reset */}
                <div className="flex flex-wrap items-center gap-3">
                  <div
                    className="inline-flex items-center p-1 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl"
                    role="group"
                    aria-label={lang === 'bn' ? 'প্রদর্শনের ধরন' : 'View mode'}
                  >
                    <button
                      type="button"
                      aria-pressed={viewMode === 'grid'}
                      onClick={() => {
                        setViewMode('grid');
                        updateFilterParams({ view: 'grid' });
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                        viewMode === 'grid'
                          ? 'bg-flag-700 dark:bg-emerald-600 text-white'
                          : 'text-gray-600 dark:text-slate-300'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'গ্যালারি' : 'Grid'}</span>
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
                          ? 'bg-flag-700 dark:bg-emerald-600 text-white'
                          : 'text-gray-600 dark:text-slate-300'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'টাইমলাইন' : 'Timeline'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <label
                      htmlFor="jersey-sort"
                      className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 whitespace-nowrap"
                    >
                      {lang === 'bn' ? 'সাজান:' : 'Sort:'}
                    </label>
                    <select
                      id="jersey-sort"
                      value={sortBy}
                      onChange={(e) => {
                        const val = e.target.value as JerseySort;
                        setSortBy(val);
                        updateFilterParams({ sort: val });
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-flag-500 cursor-pointer"
                    >
                      <option value="oldest">{lang === 'bn' ? 'পুরাতন → নতুন' : 'Oldest → Newest'}</option>
                      <option value="newest">{lang === 'bn' ? 'নতুন → পুরাতন' : 'Newest → Oldest'}</option>
                      <option value="votes">{lang === 'bn' ? 'সর্বাধিক ভোট' : 'Most Voted'}</option>
                    </select>
                  </div>

                  <span className="text-xs font-semibold text-gray-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                    {lang === 'bn'
                      ? `${formatNumber(filteredJerseys.length, lang)}টি জার্সি`
                      : `${formatNumber(filteredJerseys.length, lang)} kits`}
                  </span>

                  {hasGalleryFilters && (
                    <button
                      type="button"
                      onClick={resetGalleryFilters}
                      className="text-xs font-extrabold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      {lang === 'bn' ? 'রিসেট' : 'Reset'}
                    </button>
                  )}
                </div>
              </div>

              {/* Horizontal Year Scrubber */}
              {kitYears.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pt-1 pb-0.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 whitespace-nowrap shrink-0 mr-1">
                    {lang === 'bn' ? 'বছরে যান:' : 'Jump year:'}
                  </span>
                  {kitYears.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => scrollToKitYear(yr)}
                      className="px-2.5 py-1 min-h-[30px] rounded-lg text-[11px] font-bold tabular-nums bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 hover:border-flag-500 dark:hover:border-emerald-400 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    >
                      {lang === 'bn' ? formatNumber(yr, lang) : yr}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {filteredJerseys.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 dark:border-slate-700 p-12 text-center">
              <p className="text-sm font-semibold text-gray-600 dark:text-slate-400">
                {lang === 'bn'
                  ? 'এই ফিল্টারে কোনো জার্সি পাওয়া যায়নি।'
                  : 'No jerseys match your current filters or search.'}
              </p>
              <button
                type="button"
                onClick={resetGalleryFilters}
                className="mt-3 text-xs font-extrabold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                {lang === 'bn' ? 'সব ফিল্টার রিসেট করুন' : 'Reset all filters'}
              </button>
            </div>
          ) : viewMode === 'timeline' ? (
            <div className="relative pl-6 sm:pl-10 space-y-5 before:content-[''] before:absolute before:left-[9px] sm:before:left-[13px] before:top-3 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-flag-600 before:via-amber-500 before:to-flag-red-600">
              {filteredJerseys.map((jersey) => {
                const side = getJerseySide(jersey.id);
                const count = votes[jersey.id] ?? 0;
                const lockedId = jersey.pollGroup === 'all-time' ? votedAllTime : votedModern;
                const isVoted = lockedId === jersey.id;
                const isCompared = compareIds.includes(jersey.id);

                return (
                  <article
                    key={jersey.id}
                    id={`jtl-${jersey.id}`}
                    className={`relative rounded-2xl border bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm scroll-mt-24 transition-colors ${
                      isCompared
                        ? 'border-amber-500 ring-2 ring-amber-400/35'
                        : 'border-gray-200 dark:border-slate-800'
                    }`}
                  >
                    <span
                      className="absolute -left-6 sm:-left-10 top-7 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-flag-600 dark:bg-emerald-500 ring-4 ring-stone-50 dark:ring-slate-950 flex items-center justify-center"
                      aria-hidden="true"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-white" />
                    </span>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      <div className="flex flex-col items-center gap-2 shrink-0">
                        <div className="w-24 sm:w-28 rounded-xl bg-stone-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-700 p-2">
                          <JerseySvg jersey={jersey} side={side} className="w-full h-auto" />
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleFlip(jersey.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          <RotateCw className="w-3 h-3" aria-hidden="true" />
                          <span>{side === 'front' ? (lang === 'bn' ? 'পেছনে' : 'Back') : lang === 'bn' ? 'সামনে' : 'Front'}</span>
                        </button>
                      </div>

                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-black uppercase tracking-wider">
                          <span className="text-flag-700 dark:text-emerald-400 tabular-nums">
                            {lang === 'bn' ? jersey.yearBn : jersey.year} ·{' '}
                            {lang === 'bn' ? jersey.formatLabelBn : jersey.formatLabelEn}
                          </span>
                          <span className="text-gray-500 dark:text-slate-400 tabular-nums">
                            {formatNumber(count, lang)} {lang === 'bn' ? 'ভোট' : 'votes'}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-lg sm:text-xl font-black text-gray-900 dark:text-white leading-snug">
                            {lang === 'bn' ? jersey.titleBn : jersey.titleEn}
                          </h3>
                          <p className="text-xs font-bold text-flag-red-600 dark:text-rose-400">
                            {lang === 'bn' ? jersey.tournamentBn : jersey.tournamentEn}
                          </p>
                        </div>

                        <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
                          {lang === 'bn' ? jersey.signatureMomentBn : jersey.signatureMomentEn}
                        </p>

                        {/* Palette Swatch Evolution Strip */}
                        <div className="flex flex-wrap items-center gap-3 pt-0.5">
                          {jersey.palette.swatches.map((sw) => (
                            <span
                              key={sw.hex}
                              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-gray-600 dark:text-slate-400"
                            >
                              <span
                                className="w-3.5 h-3.5 rounded-sm border border-black/20 dark:border-white/30 shrink-0"
                                style={{ backgroundColor: sw.hex }}
                              />
                              <span>{lang === 'bn' ? sw.labelBn : sw.labelEn}</span>
                            </span>
                          ))}
                        </div>

                        <div className="pt-2.5 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleVote(jersey)}
                            disabled={Boolean(lockedId) || Boolean(submittingId)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer disabled:cursor-default ${
                              isVoted
                                ? 'bg-flag-600 text-white'
                                : lockedId
                                  ? 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'
                                  : 'bg-flag-600 hover:bg-flag-700 text-white'
                            }`}
                          >
                            {isVoted ? <Check className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                            <span>{isVoted ? (lang === 'bn' ? 'ভোটকৃত' : 'Voted') : lang === 'bn' ? 'ভোট' : 'Vote'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCompare(jersey.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                              isCompared
                                ? 'bg-amber-500 text-slate-950 border-amber-500'
                                : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200'
                            }`}
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" />
                            <span>{isCompared ? (lang === 'bn' ? 'নির্বাচিত' : 'Selected') : lang === 'bn' ? 'তুলনা' : 'Compare'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setInspectJersey(jersey)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{lang === 'bn' ? 'বিস্তারিত' : 'Inspect'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setCardJersey(jersey)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 text-xs font-bold cursor-pointer"
                          >
                            <ImageDown className="w-3.5 h-3.5" />
                            <span>PNG</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredJerseys.map((jersey) => {
                const side = getJerseySide(jersey.id);
                const count = votes[jersey.id] ?? 0;
                const lockedId = jersey.pollGroup === 'all-time' ? votedAllTime : votedModern;
                const isVoted = lockedId === jersey.id;
                const isCompared = compareIds.includes(jersey.id);
                const isDarkCard = jersey.category === 'test';

                return (
                  <article
                    key={jersey.id}
                    id={jersey.id}
                    className={`group rounded-2xl border bg-white dark:bg-slate-900 overflow-hidden shadow-sm transition-all flex flex-col ${
                      isCompared
                        ? 'border-amber-500 ring-2 ring-amber-400/40'
                        : 'border-gray-200 dark:border-slate-800 hover:border-flag-500/60 dark:hover:border-emerald-500/60'
                    }`}
                  >
                    {/* Exhibition Plinth Stage */}
                    <div
                      className={`relative px-6 pt-5 pb-4 flex flex-col items-center justify-center ${
                        isDarkCard
                          ? 'bg-gradient-to-b from-slate-800 via-slate-900 to-emerald-950'
                          : 'bg-gradient-to-b from-emerald-50 via-stone-50 to-white dark:from-slate-800/80 dark:via-slate-900 dark:to-slate-900'
                      }`}
                    >
                      <div className="w-full flex items-center justify-between text-[11px] font-black tracking-wider uppercase mb-2">
                        <span
                          className={`tabular-nums ${
                            isDarkCard ? 'text-amber-300' : 'text-flag-700 dark:text-emerald-400'
                          }`}
                        >
                          {lang === 'bn' ? jersey.yearBn : jersey.year} ·{' '}
                          {lang === 'bn' ? jersey.formatLabelBn : jersey.formatLabelEn}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleFlip(jersey.id)}
                          aria-label={
                            side === 'front' ? 'Flip jersey to back' : 'Flip jersey to front'
                          }
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            isDarkCard
                              ? 'bg-white/10 text-white hover:bg-white/20'
                              : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-flag-500'
                          }`}
                        >
                          <RotateCw className="w-3 h-3" aria-hidden="true" />
                          <span>
                            {side === 'front'
                              ? lang === 'bn'
                                ? 'পেছনে'
                                : 'Back'
                              : lang === 'bn'
                                ? 'সামনে'
                                : 'Front'}
                          </span>
                        </button>
                      </div>

                      <div className="w-44 sm:w-48 py-1 transition-transform duration-300 group-hover:-translate-y-1">
                        <JerseySvg jersey={jersey} side={side} className="w-full h-auto drop-shadow-lg" />
                      </div>

                      {/* Official Color Swatches */}
                      <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
                        {jersey.palette.swatches.map((sw) => (
                          <span
                            key={sw.hex}
                            className={`inline-flex items-center gap-1.5 text-[10px] font-bold ${
                              isDarkCard ? 'text-slate-200' : 'text-gray-600 dark:text-slate-400'
                            }`}
                          >
                            <span
                              className="w-3 h-3 rounded-sm border border-black/20 dark:border-white/30 shrink-0"
                              style={{ backgroundColor: sw.hex }}
                            />
                            <span>{lang === 'bn' ? sw.labelBn : sw.labelEn}</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-5 flex-1 flex flex-col gap-3">
                      <div>
                        <p className="text-[11px] font-bold text-flag-red-600 dark:text-rose-400 uppercase tracking-wider">
                          {lang === 'bn' ? jersey.tournamentBn : jersey.tournamentEn}
                        </p>
                        <h3 className="text-lg font-black text-gray-900 dark:text-white leading-snug mt-0.5">
                          {lang === 'bn' ? jersey.titleBn : jersey.titleEn}
                        </h3>
                        <p className="text-xs text-gray-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                          {lang === 'bn' ? jersey.designerNoteBn : jersey.designerNoteEn}
                        </p>
                      </div>

                      <p className="text-xs font-semibold text-gray-800 dark:text-slate-200 bg-stone-100/80 dark:bg-slate-800/60 rounded-lg px-3 py-2">
                        <Sparkles
                          className="w-3.5 h-3.5 inline-block mr-1.5 text-amber-500 -mt-0.5"
                          aria-hidden="true"
                        />
                        {lang === 'bn' ? jersey.signatureMomentBn : jersey.signatureMomentEn}
                      </p>

                      {/* Linked Icons */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-bold text-gray-600 dark:text-slate-400">
                        <span className="text-gray-400 dark:text-slate-500 uppercase">
                          {lang === 'bn' ? 'প্রতীক:' : 'Icons:'}
                        </span>
                        {jersey.heroPlayerIds.map((pid, i) => {
                          const label =
                            lang === 'bn' ? jersey.heroNamesBn[i] : jersey.heroNamesEn[i];
                          return playerIdsSet.has(pid) ? (
                            <Link
                              key={`${jersey.id}-${pid}`}
                              to={`/player/${pid}`}
                              className="text-flag-700 dark:text-emerald-400 hover:underline"
                            >
                              {label}
                            </Link>
                          ) : (
                            <span key={`${jersey.id}-${pid}`}>{label}</span>
                          );
                        })}
                      </div>

                      {jersey.matchId && (
                        <Link
                          to={`/matches#${jersey.matchId}`}
                          className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-flag-600 dark:text-emerald-400 hover:underline w-fit"
                        >
                          <ScrollText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            {lang === 'bn' ? jersey.matchLabelBn : jersey.matchLabelEn}
                          </span>
                          <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                        </Link>
                      )}

                      {/* Action Footer */}
                      <div className="mt-auto pt-3 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleVote(jersey)}
                          disabled={Boolean(lockedId) || Boolean(submittingId)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                            isVoted
                              ? 'bg-flag-600 dark:bg-emerald-600 text-white'
                              : lockedId
                                ? 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400 cursor-not-allowed'
                                : 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-flag-600 dark:hover:bg-emerald-400 cursor-pointer'
                          }`}
                        >
                          {isVoted ? (
                            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>
                            {isVoted
                              ? lang === 'bn'
                                ? 'ভোট দিয়েছেন'
                                : 'Voted'
                              : lang === 'bn'
                                ? 'ভোট'
                                : 'Vote'}{' '}
                            ({formatNumber(count, lang)})
                          </span>
                        </button>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleCompare(jersey.id)}
                            title={lang === 'bn' ? 'তুলনা করুন' : 'Compare kit'}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                              isCompared
                                ? 'bg-amber-500 border-amber-500 text-slate-950'
                                : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 hover:border-amber-500'
                            }`}
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setInspectJersey(jersey)}
                            title={lang === 'bn' ? 'বিস্তারিত দেখুন' : 'Inspect story'}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 hover:border-flag-500 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setCardJersey(jersey)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold bg-flag-50 dark:bg-emerald-950/50 border border-flag-200 dark:border-emerald-800 text-flag-700 dark:text-emerald-300 hover:bg-flag-100 dark:hover:bg-emerald-900/60 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <ImageDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>PNG</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Inspect Full Story Modal */}
      {inspectJersey && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setInspectJersey(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-2xl max-w-2xl w-full max-h-[90dvh] sm:max-h-[90vh] overflow-y-auto shadow-2xl my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-slate-800">
              <div className="min-w-0">
                <p className="text-[11px] font-black uppercase tracking-widest text-flag-600 dark:text-emerald-400">
                  {lang === 'bn' ? inspectJersey.yearBn : inspectJersey.year} ·{' '}
                  {lang === 'bn' ? inspectJersey.formatLabelBn : inspectJersey.formatLabelEn}
                </p>
                <h3 className="text-xl font-black text-gray-900 dark:text-white truncate">
                  {lang === 'bn' ? inspectJersey.titleBn : inspectJersey.titleEn}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectJersey(null)}
                aria-label="Close modal"
                className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              <div className="bg-gradient-to-b from-[#041A13] to-[#0A2F23] rounded-2xl p-6 flex flex-col items-center">
                <JerseySvg
                  jersey={inspectJersey}
                  side={getJerseySide(inspectJersey.id)}
                  className="w-48 h-auto drop-shadow-2xl"
                />
                <button
                  type="button"
                  onClick={() => toggleFlip(inspectJersey.id)}
                  className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-extrabold text-white cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {getJerseySide(inspectJersey.id) === 'front'
                      ? lang === 'bn'
                        ? 'পেছনের নাম ও নম্বর দেখুন'
                        : 'Flip to Name & Number'
                      : lang === 'bn'
                        ? 'সামনের দিক দেখুন'
                        : 'Flip to Front'}
                  </span>
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-gray-400 dark:text-slate-500">
                    {lang === 'bn' ? 'ডিজাইন নোট' : 'Design Signature'}
                  </h4>
                  <p className="text-sm text-gray-700 dark:text-slate-300 mt-1 leading-relaxed">
                    {lang === 'bn' ? inspectJersey.designerNoteBn : inspectJersey.designerNoteEn}
                  </p>
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-gray-400 dark:text-slate-500">
                    {lang === 'bn' ? 'ঐতিহাসিক গল্প' : 'Archival Story'}
                  </h4>
                  <p className="text-sm text-gray-700 dark:text-slate-300 mt-1 leading-relaxed">
                    {lang === 'bn' ? inspectJersey.storyBn : inspectJersey.storyEn}
                  </p>
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-gray-400 dark:text-slate-500 mb-2">
                    {lang === 'bn' ? 'রঙের প্যালেট' : 'Official Swatches'}
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {inspectJersey.palette.swatches.map((sw) => (
                      <div
                        key={sw.hex}
                        className="inline-flex items-center gap-2 rounded-lg border border-gray-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-bold text-gray-800 dark:text-slate-200"
                      >
                        <span
                          className="w-4 h-4 rounded-sm border border-black/20"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <span>{lang === 'bn' ? sw.labelBn : sw.labelEn}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCardJersey(inspectJersey);
                      setInspectJersey(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-flag-700 hover:bg-flag-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer"
                  >
                    <ImageDown className="w-4 h-4" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'PNG কার্ড ডাউনলোড' : 'Download PNG Card'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Compare Modal */}
      {showCompareModal && compareA && compareB && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowCompareModal(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-2xl max-w-4xl w-full max-h-[90dvh] sm:max-h-[90vh] overflow-y-auto shadow-2xl my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-lg sm:text-xl font-black text-gray-900 dark:text-white flex items-center gap-2">
                <ArrowLeftRight className="w-5 h-5 text-amber-500" aria-hidden="true" />
                <span>{lang === 'bn' ? 'পাশাপাশি জার্সি তুলনা' : 'Side-by-Side Kit Comparison'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowCompareModal(false)}
                aria-label="Close comparison"
                className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {[compareA, compareB].map((kit) => (
                <div
                  key={kit.id}
                  className="rounded-2xl border border-gray-200 dark:border-slate-800 p-4 bg-stone-50 dark:bg-slate-800/40 flex flex-col items-center text-center"
                >
                  <JerseySvg jersey={kit} side="front" className="w-44 h-auto drop-shadow-lg" />
                  <p className="text-xs font-black text-flag-600 dark:text-emerald-400 uppercase mt-3 tabular-nums">
                    {lang === 'bn' ? kit.yearBn : kit.year} ·{' '}
                    {lang === 'bn' ? kit.formatLabelBn : kit.formatLabelEn}
                  </p>
                  <h4 className="text-lg font-black text-gray-900 dark:text-white mt-0.5">
                    {lang === 'bn' ? kit.titleBn : kit.titleEn}
                  </h4>
                  <p className="text-xs text-gray-600 dark:text-slate-400 mt-2 leading-relaxed">
                    {lang === 'bn' ? kit.designerNoteBn : kit.designerNoteEn}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 mt-3">
                    {kit.palette.swatches.map((sw) => (
                      <span
                        key={sw.hex}
                        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-gray-700 dark:text-slate-300"
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-sm border border-black/20"
                          style={{ backgroundColor: sw.hex }}
                        />
                        {lang === 'bn' ? sw.labelBn : sw.labelEn}
                      </span>
                    ))}
                  </div>
                  <div className="mt-3 text-xs font-black text-amber-600 dark:text-amber-400 tabular-nums">
                    {formatNumber(votes[kit.id] ?? 0, lang)} {lang === 'bn' ? 'লাইভ ভোট' : 'live votes'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Shareable PNG Showcase Card Modal */}
      {cardJersey && (
        <StatCardModal
          isOpen={Boolean(cardJersey)}
          onClose={() => setCardJersey(null)}
          mode="jersey"
          jersey={{
            id: cardJersey.id,
            year: cardJersey.year,
            yearBn: cardJersey.yearBn,
            category: cardJersey.category,
            formatLabelEn: cardJersey.formatLabelEn,
            formatLabelBn: cardJersey.formatLabelBn,
            titleEn: cardJersey.titleEn,
            titleBn: cardJersey.titleBn,
            tournamentEn: cardJersey.tournamentEn,
            tournamentBn: cardJersey.tournamentBn,
            signatureMomentEn: cardJersey.signatureMomentEn,
            signatureMomentBn: cardJersey.signatureMomentBn,
            pattern: cardJersey.pattern,
            palette: cardJersey.palette,
            votes: votes[cardJersey.id] ?? 0,
          }}
        />
      )}
    </div>
  );
}
