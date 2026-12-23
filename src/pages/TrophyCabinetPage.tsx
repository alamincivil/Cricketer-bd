import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Check,
  Crown,
  Eye,
  Flame,
  ImageDown,
  MapPin,
  ScrollText,
  Shirt,
  Sparkles,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useData } from '../contexts/DataContext';
import { formatNumber } from '../i18n/translations';
import SEOHead from '../components/SEOHead';
import TrophySvg from '../components/TrophySvg';
import StatCardModal from '../components/StatCardModal';
import {
  TrophyCategory,
  TrophyEntry,
  TrophyPollGroup,
} from '../data/trophyCabinet';
import {
  castTrophyVote,
  fetchAllTrophyVotes,
  getSavedLocalTrophyVote,
  saveLocalTrophyVote,
} from '../services/trophyVotes';

const SHELF_META: Record<
  TrophyCategory,
  {
    titleEn: string;
    titleBn: string;
    subtitleEn: string;
    subtitleBn: string;
    accentText: string;
  }
> = {
  'global-titles': {
    titleEn: 'Global & Continental Titles',
    titleBn: 'বৈশ্বিক ও মহাদেশীয় শিরোপা',
    subtitleEn: 'World Cup, Asia Cup, and international tournament silverware earned across Men’s, Women’s & U19 cricket.',
    subtitleBn: 'পুরুষ, নারী ও অনূর্ধ্ব-১৯ ক্রিকেটে অর্জিত বিশ্বকাপ, এশিয়া কাপ এবং আন্তর্জাতিক টুর্নামেন্টের গৌরবময় ট্রফি।',
    accentText: 'text-amber-600 dark:text-amber-400',
  },
  banglawash: {
    titleEn: 'Banglawash Sweeps & Landmark Series',
    titleBn: 'বাংলাওয়াশ ও ঐতিহাসিক সিরিজ জয়',
    subtitleEn: 'Unforgettable clean sweeps and historic bilateral series triumphs at home and on foreign soil.',
    subtitleBn: 'দেশে এবং বিদেশের মাটিতে প্রতিপক্ষকে হোয়াইটওয়াশ ও স্মরণীয় দ্বিপাক্ষিক সিরিজ জয়ের সংগ্রহ।',
    accentText: 'text-emerald-700 dark:text-emerald-400',
  },
  'test-wins': {
    titleEn: 'Landmark Test Victories & Sweeps',
    titleBn: 'ঐতিহাসিক টেস্ট জয় ও হোয়াইটওয়াশ',
    subtitleEn: 'Defining five-day triumphs over England, Australia, New Zealand, and Pakistan that reshaped Test cricket.',
    subtitleBn: 'ইংল্যান্ড, অস্ট্রেলিয়া, নিউজিল্যান্ড ও পাকিস্তানের বিপক্ষে টেস্ট ক্রিকেটে বাংলাদেশের যুগান্তকারী সব জয়।',
    accentText: 'text-rose-700 dark:text-rose-400',
  },
};

const SHELF_ORDER: TrophyCategory[] = ['global-titles', 'banglawash', 'test-wins'];

export default function TrophyCabinetPage() {
  const { lang } = useLanguage();
  const { players, trophies } = useData();
  const location = useLocation();

  const trophyById = useMemo(() => new Map(trophies.map((t) => [t.id, t])), [trophies]);
  const greatestTrophyNominees = useMemo(
    () => trophies.filter((t) => t.pollGroup === 'trophy'),
    [trophies]
  );
  const banglawashNominees = useMemo(
    () => trophies.filter((t) => t.pollGroup === 'banglawash'),
    [trophies]
  );
  const playerIdsSet = useMemo(() => new Set(players.map((p) => p.id)), [players]);

  const [category, setCategory] = useState<'all' | TrophyCategory>('all');
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [loadingVotes, setLoadingVotes] = useState(true);
  const [votedTrophy, setVotedTrophy] = useState<string | null>(() =>
    getSavedLocalTrophyVote('trophy')
  );
  const [votedBanglawash, setVotedBanglawash] = useState<string | null>(() =>
    getSavedLocalTrophyVote('banglawash')
  );
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [voteError, setVoteError] = useState<string | null>(null);

  const [inspectTrophy, setInspectTrophy] = useState<TrophyEntry | null>(null);
  const [cardTrophy, setCardTrophy] = useState<TrophyEntry | null>(null);

  useEffect(() => {
    let active = true;
    fetchAllTrophyVotes()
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

  // Scroll to deep-linked #trophy-id if present
  useEffect(() => {
    const hash = location.hash.replace('#', '');
    if (hash && trophyById.has(hash)) {
      const target = trophyById.get(hash);
      if (target) setCategory('all');
      const timer = window.setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 180);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [location.hash, trophyById]);

  // Body scroll lock & Escape handler for inspect modal
  useEffect(() => {
    if (!inspectTrophy) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInspectTrophy(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [inspectTrophy]);

  const spotlightTrophies = useMemo(
    () =>
      ['1997-icc-trophy', '2020-u19-world-cup', '2018-womens-asia-cup']
        .map((id) => trophyById.get(id))
        .filter((item): item is TrophyEntry => Boolean(item)),
    [trophyById]
  );

  const totalVotes = useMemo(
    () => Object.values(votes).reduce((acc, v) => acc + v, 0),
    [votes]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<'all' | TrophyCategory, number> = {
      all: trophies.length,
      'global-titles': 0,
      banglawash: 0,
      'test-wins': 0,
    };
    for (const item of trophies) {
      counts[item.category]++;
    }
    return counts;
  }, [trophies]);

  const shelvesToRender = useMemo(() => {
    if (category === 'all') return SHELF_ORDER;
    return [category];
  }, [category]);

  const getVotedForGroup = (group: TrophyPollGroup) =>
    group === 'trophy' ? votedTrophy : votedBanglawash;

  const handleVote = async (entry: TrophyEntry) => {
    if (submittingId) return;
    if (getVotedForGroup(entry.pollGroup)) return;

    setSubmittingId(entry.id);
    setVoteError(null);
    const prevCount = votes[entry.id] ?? 0;

    try {
      const updatedCount = await castTrophyVote(entry.id);
      if (updatedCount === null) {
        setVoteError(
          lang === 'bn'
            ? 'ভোট সংরক্ষণ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
            : 'Could not save your vote right now. Please try again.'
        );
        return;
      }

      setVotes((curr) => ({ ...curr, [entry.id]: Math.max(prevCount + 1, updatedCount) }));
      saveLocalTrophyVote(entry.pollGroup, entry.id);
      if (entry.pollGroup === 'trophy') {
        setVotedTrophy(entry.id);
      } else {
        setVotedBanglawash(entry.id);
      }
    } finally {
      setSubmittingId(null);
    }
  };

  const renderPollCard = (
    pollGroup: TrophyPollGroup,
    nominees: TrophyEntry[],
    titleEn: string,
    titleBn: string,
    subtitleEn: string,
    subtitleBn: string,
    accentClass: string,
    barClass: string,
    IconComponent: React.ComponentType<{ className?: string }>
  ) => {
    const pickedId = getVotedForGroup(pollGroup);
    const totalGroupVotes = nominees.reduce((sum, n) => sum + (votes[n.id] ?? 0), 0);
    const sorted = [...nominees].sort((a, b) => (votes[b.id] ?? 0) - (votes[a.id] ?? 0));

    return (
      <div className="rounded-3xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs flex flex-col">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <div className={`inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest mb-1.5 ${accentClass}`}>
              <IconComponent className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'bn' ? 'লাইভ ফ্যান পোল' : 'Live Community Poll'}</span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-gray-900 dark:text-slate-100 leading-tight">
              {lang === 'bn' ? titleBn : titleEn}
            </h3>
            <p className="text-xs text-gray-600 dark:text-slate-400 mt-1">
              {lang === 'bn' ? subtitleBn : subtitleEn}
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-xl font-black text-gray-900 dark:text-slate-100 tabular-nums">
              {loadingVotes ? '—' : formatNumber(totalGroupVotes, lang)}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
              {lang === 'bn' ? 'মোট ভোট' : 'votes'}
            </div>
          </div>
        </div>

        <div className="space-y-2.5 flex-1">
          {sorted.map((item, idx) => {
            const count = votes[item.id] ?? 0;
            const pct = totalGroupVotes > 0 ? Math.round((count / totalGroupVotes) * 100) : 0;
            const isPicked = pickedId === item.id;
            const isSubmitting = submittingId === item.id;

            return (
              <div
                key={item.id}
                className={`relative overflow-hidden rounded-2xl border transition-all ${
                  isPicked
                    ? 'border-amber-500 bg-amber-50/70 dark:border-amber-400/70 dark:bg-amber-950/30'
                    : 'border-gray-200 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-950/40'
                }`}
              >
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-500 ${barClass}`}
                  style={{ width: `${pct}%` }}
                  aria-hidden="true"
                />
                <div className="relative z-10 px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setInspectTrophy(item)}
                    className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
                  >
                    <span className="w-5 text-xs font-black text-gray-500 dark:text-slate-400 tabular-nums shrink-0">
                      #{formatNumber(idx + 1, lang)}
                    </span>
                    <div className="w-10 h-10 shrink-0 -my-1">
                      <TrophySvg trophy={item} className="w-full h-full" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-gray-900 dark:text-slate-100 truncate group-hover:text-flag-600 dark:group-hover:text-amber-300 transition-colors">
                        {lang === 'bn' ? item.titleBn : item.titleEn}
                      </div>
                      <div className="text-[11px] font-semibold text-gray-600 dark:text-slate-400 truncate">
                        {lang === 'bn' ? item.scorelineBn : item.scorelineEn}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="text-right hidden sm:block">
                      <div className="text-xs font-black text-gray-900 dark:text-slate-100 tabular-nums">
                        {formatNumber(pct, lang)}%
                      </div>
                      <div className="text-[10px] font-semibold text-gray-500 dark:text-slate-400 tabular-nums">
                        {formatNumber(count, lang)}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={Boolean(pickedId) || isSubmitting}
                      onClick={() => void handleVote(item)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default ${
                        isPicked
                          ? 'bg-amber-500 text-amber-950'
                          : pickedId
                            ? 'bg-gray-200/80 dark:bg-slate-800 text-gray-500 dark:text-slate-400'
                            : 'bg-flag-500 hover:bg-flag-600 text-white'
                      }`}
                    >
                      {isPicked ? (
                        <span className="inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          {lang === 'bn' ? 'ভোট দিয়েছেন' : 'Voted'}
                        </span>
                      ) : isSubmitting ? (
                        lang === 'bn' ? '...' : '...'
                      ) : lang === 'bn' ? (
                        'ভোট'
                      ) : (
                        'Vote'
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const tabItems: Array<{ key: 'all' | TrophyCategory; labelEn: string; labelBn: string }> = [
    { key: 'all', labelEn: 'All Shelves', labelBn: 'সব তাক' },
    { key: 'global-titles', labelEn: 'Global Titles', labelBn: 'বৈশ্বিক শিরোপা' },
    { key: 'banglawash', labelEn: 'Banglawash Sweeps', labelBn: 'বাংলাওয়াশ' },
    { key: 'test-wins', labelEn: 'Test Wins', labelBn: 'টেস্ট জয়' },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F4] dark:bg-slate-950 pb-20">
      <SEOHead
        title={
          lang === 'bn'
            ? 'ঐতিহাসিক সিরিজ ও ট্রফি ক্যাবিনেট ভল্ট | Cricketer.bd'
            : 'Historic Series & Trophy Cabinet Vault | Cricketer.bd'
        }
        description={
          lang === 'bn'
            ? 'বাংলাদেশ ক্রিকেটের ১৫টি গৌরবময় ট্রফি, বাংলাওয়াশ ও ঐতিহাসিক টেস্ট জয়ের ডিজিটাল জাদুঘর, লাইভ ফ্যান ভোটিং ও PNG ট্রফি কার্ড।'
            : 'Explore Bangladesh cricket’s museum trophy cabinet across 15 global titles, Banglawash sweeps, and landmark Test victories with custom illustrated trophies, live voting, and PNG share cards.'
        }
      />

      {/* Museum Gallery Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#041A13] via-[#072A1E] to-[#24140A] text-white border-b border-amber-500/20">
        <div
          className="absolute inset-0 pointer-events-none opacity-45"
          style={{
            backgroundImage:
              'radial-gradient(circle at 75% 32%, rgba(250, 204, 21, 0.28) 0%, transparent 45%), radial-gradient(circle at 20% 80%, rgba(16, 185, 129, 0.16) 0%, transparent 40%)',
          }}
          aria-hidden="true"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 text-amber-300 text-xs font-black uppercase tracking-widest">
                <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {lang === 'bn'
                    ? 'ক্রিকেটার.বিডি হেরিটেজ মিউজিয়াম'
                    : 'Cricketer.bd Heritage Museum'}
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.08]">
                {lang === 'bn' ? (
                  <>
                    বাংলাদেশের <span className="text-amber-300">ট্রফি ক্যাবিনেট</span> ও ঐতিহাসিক সিরিজ
                  </>
                ) : (
                  <>
                    The Tigers <span className="text-amber-300">Trophy Cabinet</span> & Series Vault
                  </>
                )}
              </h1>

              <p className="text-sm sm:text-base text-emerald-50/85 max-w-xl leading-relaxed">
                {lang === 'bn'
                  ? '১৯৯৭ সালের আইসিসি ট্রফি থেকে ২০১৮ নারী এশিয়া কাপ, ২০২০ অনূর্ধ্ব-১৯ বিশ্বকাপ, ঐতিহাসিক বাংলাওয়াশ ও পাকিস্তানের মাটিতে টেস্ট হোয়াইটওয়াশ—প্রতিটি গৌরবের স্মারক সাজানো জাদুঘরের তাকে।'
                  : 'From the 1997 ICC Trophy to the 2018 Women’s Asia Cup, 2020 U19 World Cup, iconic Banglawash sweeps, and the 2024 Test whitewash—every historic triumph displayed on walnut and brass museum shelves.'}
              </p>

              {/* KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {[
                  {
                    value: formatNumber(trophies.length, lang),
                    labelEn: 'Displayed Honors',
                    labelBn: 'মোট ট্রফি ও সিরিজ',
                  },
                  {
                    value: formatNumber(categoryCounts['global-titles'], lang),
                    labelEn: 'Global Titles',
                    labelBn: 'বৈশ্বিক শিরোপা',
                  },
                  {
                    value: formatNumber(categoryCounts.banglawash, lang),
                    labelEn: 'Banglawash Wins',
                    labelBn: 'বাংলাওয়াশ ও সিরিজ',
                  },
                  {
                    value: loadingVotes ? '—' : formatNumber(totalVotes, lang),
                    labelEn: 'Live Fan Votes',
                    labelBn: 'লাইভ ফ্যান ভোট',
                  },
                ].map((stat) => (
                  <div
                    key={stat.labelEn}
                    className="rounded-2xl border border-white/12 bg-black/25 px-3.5 py-3 backdrop-blur-xs"
                  >
                    <div className="text-2xl font-black text-amber-300 tabular-nums">
                      {stat.value}
                    </div>
                    <div className="text-[11px] font-bold text-white/75 mt-0.5">
                      {lang === 'bn' ? stat.labelBn : stat.labelEn}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Spotlighted Museum Shelf Preview */}
            <div className="lg:col-span-6">
              <div className="relative rounded-3xl border border-amber-400/25 bg-gradient-to-b from-black/30 to-[#1E120A]/80 px-4 sm:px-6 pt-6 pb-4 shadow-2xl">
                <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end">
                  {spotlightTrophies.map((t, index) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setInspectTrophy(t)}
                      className={`group flex flex-col items-center cursor-pointer transition-transform duration-300 hover:-translate-y-1.5 ${
                        index === 1 ? 'scale-105 pb-1' : 'opacity-95'
                      }`}
                    >
                      <div className="w-full max-w-[148px] drop-shadow-[0_14px_24px_rgba(250,204,21,0.18)]">
                        <TrophySvg trophy={t} className="w-full h-auto" />
                      </div>
                      <span className="mt-1 text-[11px] sm:text-xs font-extrabold text-amber-100/95 text-center leading-tight group-hover:text-amber-300 transition-colors">
                        {lang === 'bn' ? t.titleBn : t.titleEn}
                      </span>
                    </button>
                  ))}
                </div>
                {/* Walnut & brass exhibition shelf ledge */}
                <div className="mt-4 h-4 rounded-md bg-gradient-to-r from-[#1A0E07] via-[#5C341A] to-[#1A0E07] border-t-2 border-amber-400/80 shadow-[0_10px_24px_rgba(0,0,0,0.65)]" />
                <p className="mt-2.5 text-center text-[11px] font-bold uppercase tracking-widest text-amber-200/75">
                  {lang === 'bn'
                    ? 'বিস্তারিত দেখতে যেকোনো ট্রফিতে ক্লিক করুন'
                    : 'Click any trophy to inspect its historic story'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-12">
        {/* Dual Live Firestore Community Polls */}
        <section aria-labelledby="trophy-polls-heading">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
            <div>
              <h2
                id="trophy-polls-heading"
                className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-slate-100 tracking-tight"
              >
                {lang === 'bn' ? 'লাইভ কমিউনিটি ভোটিং' : 'Live Community Polls'}
              </h2>
              <p className="text-sm text-gray-600 dark:text-slate-400 mt-1">
                {lang === 'bn'
                  ? 'বাংলাদেশের সর্বকালের সেরা ট্রফি এবং সেরা বাংলাওয়াশ সিরিজে আলাদাভাবে আপনার ভোট দিন।'
                  : 'Cast one vote for Bangladesh’s Greatest Trophy and one for the Greatest Banglawash / Series Win.'}
              </p>
            </div>
          </div>

          {voteError && (
            <div className="mb-4 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm font-semibold text-rose-700 dark:text-rose-300">
              {voteError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {renderPollCard(
              'trophy',
              greatestTrophyNominees,
              'Greatest Trophy & Historic Win',
              'সর্বকালের সেরা ট্রফি ও ঐতিহাসিক জয়',
              'Which landmark silverware or historic victory stands tallest?',
              'বাংলাদেশ ক্রিকেটের সবচেয়ে বড় শিরোপা বা ঐতিহাসিক জয় কোনটি?',
              'text-amber-600 dark:text-amber-400',
              'bg-amber-400/18 dark:bg-amber-500/15',
              Crown
            )}
            {renderPollCard(
              'banglawash',
              banglawashNominees,
              'Greatest Banglawash & Series Sweep',
              'সেরা বাংলাওয়াশ ও সিরিজ জয়',
              'Pick the bilateral sweep or series victory that made fans proudest.',
              'কোন দ্বিপাক্ষিক সিরিজ বা বাংলাওয়াশ আপনাকে সবচেয়ে গর্বিত করেছে?',
              'text-emerald-700 dark:text-emerald-400',
              'bg-emerald-500/15 dark:bg-emerald-500/15',
              Flame
            )}
          </div>
        </section>

        {/* Shelf Filter Tabs */}
        <section aria-label={lang === 'bn' ? 'ট্রফি তাক ফিল্টার' : 'Trophy shelf filter'}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 dark:border-slate-800 pb-4 mb-8">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              {tabItems.map((tab) => {
                const active = category === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setCategory(tab.key)}
                    aria-pressed={active}
                    className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors border whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#063A29] text-amber-200 border-[#063A29] dark:bg-emerald-700 dark:text-white dark:border-emerald-600 shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:border-amber-500/60'
                    }`}
                  >
                    <span>{lang === 'bn' ? tab.labelBn : tab.labelEn}</span>
                    <span className="ml-2 text-xs opacity-75 tabular-nums">
                      ({formatNumber(categoryCounts[tab.key], lang)})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Museum Shelf Rows */}
          <div className="space-y-14">
            {shelvesToRender.map((shelfKey) => {
              const meta = SHELF_META[shelfKey];
              const shelfItems = trophies.filter((t) => t.category === shelfKey);

              return (
                <div key={shelfKey} className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                    <div>
                      <div className={`text-xs font-black uppercase tracking-widest mb-1 ${meta.accentText}`}>
                        {lang === 'bn' ? 'প্রদর্শনী তাক' : 'Exhibition Shelf'}
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-slate-100 tracking-tight">
                        {lang === 'bn' ? meta.titleBn : meta.titleEn}
                      </h2>
                      <p className="text-sm text-gray-600 dark:text-slate-400 mt-1 max-w-2xl">
                        {lang === 'bn' ? meta.subtitleBn : meta.subtitleEn}
                      </p>
                    </div>
                  </div>

                  {/* Cabinet Recessed Wall + Walnut & Brass Shelf */}
                  <div className="rounded-3xl bg-gradient-to-b from-[#07231A] via-[#0B2D22] to-[#1A110A] border border-amber-900/35 dark:border-amber-700/30 p-4 sm:p-6 shadow-xl">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {shelfItems.map((entry) => {
                        const pickedId = getVotedForGroup(entry.pollGroup);
                        const isPicked = pickedId === entry.id;
                        const entryVotes = votes[entry.id] ?? 0;

                        return (
                          <article
                            key={entry.id}
                            id={entry.id}
                            className="group rounded-2xl bg-gradient-to-b from-black/25 via-black/15 to-[#21130A]/85 border border-amber-200/15 hover:border-amber-400/50 transition-all p-4 flex flex-col scroll-mt-24"
                          >
                            {/* Spotlighted Trophy Display */}
                            <button
                              type="button"
                              onClick={() => setInspectTrophy(entry)}
                              className="w-full flex flex-col items-center pt-1 pb-2 cursor-pointer"
                            >
                              <div className="w-40 sm:w-44 transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_12px_20px_rgba(250,204,21,0.14)]">
                                <TrophySvg trophy={entry} className="w-full h-auto" />
                              </div>
                            </button>

                            {/* Engraved Brass Shelf Lip beneath each trophy */}
                            <div className="h-2.5 rounded-xs bg-gradient-to-r from-[#1A0F08] via-[#5E361B] to-[#1A0F08] border-t border-amber-400/70 mb-3.5 shadow-md" />

                            {/* Card Typography */}
                            <div className="flex-1 flex flex-col text-white">
                              <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-200/80 mb-1">
                                <span>{lang === 'bn' ? entry.formatLabelBn : entry.formatLabelEn}</span>
                                <span className="tabular-nums text-amber-300">
                                  {formatNumber(entryVotes, lang)}{' '}
                                  {lang === 'bn' ? 'ভোট' : 'votes'}
                                </span>
                              </div>

                              <h3 className="text-lg font-black leading-snug text-white group-hover:text-amber-200 transition-colors">
                                {lang === 'bn' ? entry.titleBn : entry.titleEn}
                              </h3>

                              <p className="text-xs font-extrabold text-amber-300 mt-1">
                                {lang === 'bn' ? entry.scorelineBn : entry.scorelineEn}
                              </p>

                              <p className="text-xs text-emerald-50/75 mt-2 leading-relaxed line-clamp-2">
                                {lang === 'bn' ? entry.highlightBn : entry.highlightEn}
                              </p>

                              <div className="mt-3 pt-3 border-t border-white/10 text-[11px] text-white/70 flex items-center justify-between gap-2">
                                <span className="truncate">
                                  {lang === 'bn' ? `অধিনায়ক: ${entry.captainBn}` : `Capt: ${entry.captainEn}`}
                                </span>
                                <span className="truncate text-right">
                                  {lang === 'bn' ? entry.venueBn : entry.venueEn}
                                </span>
                              </div>

                              {/* Actions */}
                              <div className="mt-3.5 grid grid-cols-3 gap-2">
                                <button
                                  type="button"
                                  onClick={() => setInspectTrophy(entry)}
                                  className="inline-flex items-center justify-center gap-1 min-h-[44px] sm:min-h-0 px-2 py-2.5 sm:py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <Eye className="w-3.5 h-3.5 shrink-0" />
                                  <span>{lang === 'bn' ? 'গল্প' : 'Story'}</span>
                                </button>

                                <button
                                  type="button"
                                  disabled={Boolean(pickedId) || submittingId === entry.id}
                                  onClick={() => void handleVote(entry)}
                                  className={`inline-flex items-center justify-center gap-1 min-h-[44px] sm:min-h-0 px-2 py-2.5 sm:py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-default ${
                                    isPicked
                                      ? 'bg-amber-400 text-amber-950'
                                      : pickedId
                                        ? 'bg-white/8 text-white/45'
                                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                  }`}
                                >
                                  {isPicked ? (
                                    <Check className="w-3.5 h-3.5 shrink-0" />
                                  ) : (
                                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                  <span>
                                    {isPicked
                                      ? lang === 'bn'
                                        ? 'ভোট'
                                        : 'Voted'
                                      : lang === 'bn'
                                        ? 'ভোট'
                                        : 'Vote'}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setCardTrophy(entry)}
                                  className="inline-flex items-center justify-center gap-1 min-h-[44px] sm:min-h-0 px-2 py-2.5 sm:py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-amber-200 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <ImageDown className="w-3.5 h-3.5 shrink-0" />
                                  <span>PNG</span>
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>

                    {/* Shelf lower walnut moulding */}
                    <div className="mt-5 h-3.5 rounded-sm bg-gradient-to-r from-[#120A05] via-[#4A2914] to-[#120A05] border-t border-amber-500/50" />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Explore Companion Vaults */}
        <section className="rounded-3xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
          <h2 className="text-lg sm:text-xl font-black text-gray-900 dark:text-slate-100 mb-4">
            {lang === 'bn' ? 'আরও ঐতিহাসিক ভল্ট দেখুন' : 'Explore Companion Vaults'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              {
                to: '/jerseys',
                labelEn: 'Kit Evolution Archive',
                labelBn: 'জার্সি বিবর্তন আর্কাইভ',
                subEn: '16 iconic kits 1997–2024',
                subBn: '১৬টি ঐতিহাসিক জার্সি',
                icon: Shirt,
              },
              {
                to: '/thrillers',
                labelEn: 'Hat-Tricks & Thrillers',
                labelBn: 'হ্যাটট্রিক ও থ্রিলার ভল্ট',
                subEn: 'Last-over classics & drama',
                subBn: 'শেষ ওভারের রোমাঞ্চকর জয়',
                icon: Flame,
              },
              {
                to: '/honors',
                labelEn: '100s & 5-Fers Registry',
                labelBn: 'সেঞ্চুরি ও ৫ উইকেট ভল্ট',
                subEn: 'Landmark individual feats',
                subBn: 'সেরা ব্যক্তিগত মাইলফলক',
                icon: Award,
              },
              {
                to: '/matches',
                labelEn: 'Historic Scorecards',
                labelBn: 'ঐতিহাসিক স্কোরকার্ড',
                subEn: 'Full innings memory archive',
                subBn: 'পূর্ণাঙ্গ ম্যাচের স্কোরকার্ড',
                icon: ScrollText,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group rounded-2xl border border-gray-200 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-950/50 hover:border-flag-500/60 dark:hover:border-amber-400/50 p-4 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-flag-50 dark:bg-emerald-950/60 text-flag-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-black text-gray-900 dark:text-slate-100 truncate">
                        {lang === 'bn' ? item.labelBn : item.labelEn}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-slate-400 truncate">
                        {lang === 'bn' ? item.subBn : item.subEn}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-flag-600 dark:group-hover:text-amber-300 group-hover:translate-x-0.5 transition-all shrink-0" />
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      {/* Inspect Full Story Modal */}
      {inspectTrophy && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/80 backdrop-blur-xs overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspectTrophy(null);
          }}
        >
          <div className="w-full max-w-3xl rounded-3xl overflow-hidden bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 shadow-2xl my-auto">
            <div className="relative bg-gradient-to-br from-[#041A13] via-[#072A1E] to-[#24140A] p-6 sm:p-8 text-white">
              <button
                type="button"
                onClick={() => setInspectTrophy(null)}
                aria-label={lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
                className="absolute top-4 right-4 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                <div className="sm:col-span-5 flex flex-col items-center">
                  <div className="w-48 sm:w-56 drop-shadow-[0_16px_28px_rgba(250,204,21,0.22)]">
                    <TrophySvg trophy={inspectTrophy} className="w-full h-auto" />
                  </div>
                  <div className="w-48 h-3 rounded-xs bg-gradient-to-r from-[#1A0E07] via-[#6B3D1F] to-[#1A0E07] border-t border-amber-400/80 mt-1" />
                </div>

                <div className="sm:col-span-7 space-y-3">
                  <div className="text-xs font-black uppercase tracking-widest text-emerald-300">
                    {lang === 'bn'
                      ? `${SHELF_META[inspectTrophy.category].titleBn} · ${inspectTrophy.yearBn}`
                      : `${SHELF_META[inspectTrophy.category].titleEn} · ${inspectTrophy.year}`}
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black leading-tight">
                    {lang === 'bn' ? inspectTrophy.titleBn : inspectTrophy.titleEn}
                  </h2>
                  <div className="inline-block rounded-xl bg-amber-400/15 border border-amber-400/40 px-3.5 py-1.5 text-sm font-black text-amber-200">
                    {lang === 'bn' ? inspectTrophy.scorelineBn : inspectTrophy.scorelineEn}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-white/80 pt-1">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-amber-300" />
                      {lang === 'bn' ? inspectTrophy.venueBn : inspectTrophy.venueEn}
                    </span>
                    <span className="tabular-nums text-amber-300 font-black">
                      {formatNumber(votes[inspectTrophy.id] ?? 0, lang)}{' '}
                      {lang === 'bn' ? 'লাইভ ভোট' : 'live votes'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-5">
              <p className="text-sm sm:text-base text-gray-800 dark:text-slate-200 leading-relaxed">
                {lang === 'bn' ? inspectTrophy.summaryBn : inspectTrophy.summaryEn}
              </p>

              <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/40 px-4 py-3 text-sm font-bold text-amber-900 dark:text-amber-200">
                {lang === 'bn' ? inspectTrophy.highlightBn : inspectTrophy.highlightEn}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-950/40 p-3.5">
                  <div className="text-[11px] font-black uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-1">
                    {lang === 'bn' ? 'অধিনায়ক' : 'Captain'}
                  </div>
                  {playerIdsSet.has(inspectTrophy.captainId) ? (
                    <Link
                      to={`/players/${inspectTrophy.captainId}`}
                      onClick={() => setInspectTrophy(null)}
                      className="inline-flex items-center gap-1.5 text-sm font-black text-flag-600 dark:text-emerald-400 hover:underline"
                    >
                      <User className="w-4 h-4 shrink-0" />
                      <span>{lang === 'bn' ? inspectTrophy.captainBn : inspectTrophy.captainEn}</span>
                    </Link>
                  ) : (
                    <span className="text-sm font-black text-gray-900 dark:text-slate-100">
                      {lang === 'bn' ? inspectTrophy.captainBn : inspectTrophy.captainEn}
                    </span>
                  )}
                </div>

                <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-950/40 p-3.5">
                  <div className="text-[11px] font-black uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-1">
                    {lang === 'bn' ? 'সেরা পারফরমার' : 'Key Hero / MVP'}
                  </div>
                  {inspectTrophy.mvpId && playerIdsSet.has(inspectTrophy.mvpId) ? (
                    <Link
                      to={`/players/${inspectTrophy.mvpId}`}
                      onClick={() => setInspectTrophy(null)}
                      className="inline-flex items-center gap-1.5 text-sm font-black text-flag-600 dark:text-emerald-400 hover:underline"
                    >
                      <Award className="w-4 h-4 shrink-0" />
                      <span>{lang === 'bn' ? inspectTrophy.mvpBn : inspectTrophy.mvpEn}</span>
                    </Link>
                  ) : (
                    <span className="text-sm font-black text-gray-900 dark:text-slate-100">
                      {lang === 'bn' ? inspectTrophy.mvpBn : inspectTrophy.mvpEn}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={
                    Boolean(getVotedForGroup(inspectTrophy.pollGroup)) ||
                    submittingId === inspectTrophy.id
                  }
                  onClick={() => void handleVote(inspectTrophy)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-flag-500 hover:bg-flag-600 disabled:bg-gray-200 dark:disabled:bg-slate-800 disabled:text-gray-500 dark:disabled:text-slate-400 text-white text-sm font-bold transition-colors cursor-pointer"
                >
                  {getVotedForGroup(inspectTrophy.pollGroup) === inspectTrophy.id ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{lang === 'bn' ? 'ভোট দিয়েছেন' : 'Voted'}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>
                        {lang === 'bn' ? 'সেরা হিসেবে ভোট দিন' : 'Vote for This Honor'}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const target = inspectTrophy;
                    setInspectTrophy(null);
                    setCardTrophy(target);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-amber-950 text-sm font-black transition-colors cursor-pointer"
                >
                  <ImageDown className="w-4 h-4" />
                  <span>{lang === 'bn' ? 'PNG ট্রফি কার্ড' : 'Share PNG Card'}</span>
                </button>

                {inspectTrophy.matchId && (
                  <Link
                    to={`/matches/${inspectTrophy.matchId}`}
                    onClick={() => setInspectTrophy(null)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 hover:border-flag-500 text-gray-800 dark:text-slate-200 text-sm font-bold transition-colors"
                  >
                    <ScrollText className="w-4 h-4" />
                    <span>
                      {lang === 'bn'
                        ? inspectTrophy.matchLabelBn || 'পূর্ণাঙ্গ স্কোরকার্ড'
                        : inspectTrophy.matchLabelEn || 'Full Scorecard'}
                    </span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bilingual PNG Trophy Card Modal */}
      {cardTrophy && (
        <StatCardModal
          isOpen={Boolean(cardTrophy)}
          onClose={() => setCardTrophy(null)}
          mode="trophy"
          trophy={{
            id: cardTrophy.id,
            year: cardTrophy.year,
            yearBn: cardTrophy.yearBn,
            category: cardTrophy.category,
            shape: cardTrophy.shape,
            metal: cardTrophy.metal,
            titleEn: cardTrophy.titleEn,
            titleBn: cardTrophy.titleBn,
            scorelineEn: cardTrophy.scorelineEn,
            scorelineBn: cardTrophy.scorelineBn,
            formatLabelEn: cardTrophy.formatLabelEn,
            formatLabelBn: cardTrophy.formatLabelBn,
            venueEn: cardTrophy.venueEn,
            venueBn: cardTrophy.venueBn,
            captainEn: cardTrophy.captainEn,
            captainBn: cardTrophy.captainBn,
            mvpEn: cardTrophy.mvpEn,
            mvpBn: cardTrophy.mvpBn,
            highlightEn: cardTrophy.highlightEn,
            highlightBn: cardTrophy.highlightBn,
            votes: votes[cardTrophy.id] ?? 0,
          }}
        />
      )}
    </div>
  );
}
