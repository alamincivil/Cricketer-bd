import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpDown,
  Award,
  Check,
  Clock,
  Crown,
  ImageDown,
  LayoutGrid,
  ScrollText,
  Search,
  Sparkles,
  Star,
  ThumbsUp,
  Trophy,
  Vote,
  X,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  TIGRESS_NOMINEES,
  TIGRESS_TIMELINE,
  TigressNominee,
  TigressPollGroup,
  computeTigressTotals,
} from '../data/tigresses';
import {
  castTigressVote,
  fetchAllTigressVotes,
  getSavedLocalTigressVote,
  saveLocalTigressVote,
} from '../services/tigressVotes';
import {
  formatNumber,
  getLocalizedPlayerName,
  translateDistrict,
} from '../i18n/translations';
import { normalizeBnDigits } from '../services/recordsBookmarks';
import PlayerAvatar from '../components/PlayerAvatar';
import SEOHead from '../components/SEOHead';
import StatCardModal from '../components/StatCardModal';
import TigressesSquadExplorer from '../components/TigressesSquadExplorer';
import { TigressCardPayload } from '../utils/statCardCanvas';

type TimelineTier = 'all' | 'trophy' | 'landmark' | 'record';
type TimelineDecade = 'all' | '2007-2015' | '2016-2019' | '2020+';
type TimelineSort = 'oldest' | 'newest';
type TimelineView = 'cards' | 'timeline';

const VALID_TIERS: TimelineTier[] = ['all', 'trophy', 'landmark', 'record'];
const VALID_DECADES: TimelineDecade[] = ['all', '2007-2015', '2016-2019', '2020+'];
const VALID_SORTS: TimelineSort[] = ['oldest', 'newest'];
const VALID_VIEWS: TimelineView[] = ['cards', 'timeline'];

function extractEventYear(yearStr: string): number {
  const m = normalizeBnDigits(yearStr).match(/\d{4}/);
  return m ? Number(m[0]) : 0;
}

export default function TigressesPage() {
  const { players } = useData();
  const { lang } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [votesById, setVotesById] = useState<Record<string, number>>({});
  const [loadingVotes, setLoadingVotes] = useState(true);
  const [votingId, setVotingId] = useState<string | null>(null);
  const [votedGreatestId, setVotedGreatestId] = useState<string | null>(() =>
    getSavedLocalTigressVote('greatest')
  );
  const [votedRisingId, setVotedRisingId] = useState<string | null>(() =>
    getSavedLocalTigressVote('rising')
  );

  const [cardPayload, setCardPayload] = useState<TigressCardPayload | null>(null);

  const rawTier = searchParams.get('tier') as TimelineTier | null;
  const rawDecade = searchParams.get('tDecade') as TimelineDecade | null;
  const rawSort = searchParams.get('tSort') as TimelineSort | null;
  const rawView = searchParams.get('tView') as TimelineView | null;

  const [timelineFilter, setTimelineFilter] = useState<TimelineTier>(
    rawTier && VALID_TIERS.includes(rawTier) ? rawTier : 'all'
  );
  const [timelineDecade, setTimelineDecade] = useState<TimelineDecade>(
    rawDecade && VALID_DECADES.includes(rawDecade) ? rawDecade : 'all'
  );
  const [timelineSort, setTimelineSort] = useState<TimelineSort>(
    rawSort && VALID_SORTS.includes(rawSort) ? rawSort : 'oldest'
  );
  const [timelineView, setTimelineView] = useState<TimelineView>(
    rawView && VALID_VIEWS.includes(rawView) ? rawView : 'cards'
  );
  const [timelineQuery, setTimelineQuery] = useState('');

  const updateTimelineParams = (updates: {
    tier?: TimelineTier;
    tDecade?: TimelineDecade;
    tSort?: TimelineSort;
    tView?: TimelineView;
  }) => {
    const next = new URLSearchParams(searchParams);
    if (updates.tier !== undefined) {
      if (updates.tier === 'all') next.delete('tier');
      else next.set('tier', updates.tier);
    }
    if (updates.tDecade !== undefined) {
      if (updates.tDecade === 'all') next.delete('tDecade');
      else next.set('tDecade', updates.tDecade);
    }
    if (updates.tSort !== undefined) {
      if (updates.tSort === 'oldest') next.delete('tSort');
      else next.set('tSort', updates.tSort);
    }
    if (updates.tView !== undefined) {
      if (updates.tView === 'cards') next.delete('tView');
      else next.set('tView', updates.tView);
    }
    setSearchParams(next, { replace: true });
  };

  const visibleTimeline = useMemo(() => {
    const q = normalizeBnDigits(timelineQuery.trim()).toLowerCase();
    const filtered = TIGRESS_TIMELINE.filter((ev) => {
      if (timelineFilter !== 'all' && ev.tier !== timelineFilter) return false;
      const year = extractEventYear(ev.yearEn);
      if (timelineDecade === '2007-2015' && (year < 2007 || year > 2015)) return false;
      if (timelineDecade === '2016-2019' && (year < 2016 || year > 2019)) return false;
      if (timelineDecade === '2020+' && year < 2020) return false;
      if (q) {
        const hay = normalizeBnDigits(
          [
            ev.yearEn,
            ev.yearBn,
            ev.eraTagEn,
            ev.eraTagBn,
            ev.titleEn,
            ev.titleBn,
            ev.summaryEn,
            ev.summaryBn,
            ev.highlightEn,
            ev.highlightBn,
          ].join(' ')
        ).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const ya = extractEventYear(a.yearEn);
      const yb = extractEventYear(b.yearEn);
      return timelineSort === 'newest' ? yb - ya : ya - yb;
    });
  }, [timelineFilter, timelineDecade, timelineSort, timelineQuery]);

  const timelineYears = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ year: number; yearBn: string; anchorId: string }> = [];
    for (const ev of visibleTimeline) {
      const yr = extractEventYear(ev.yearEn);
      const key = String(yr);
      if (yr > 0 && !seen.has(key)) {
        seen.add(key);
        list.push({ year: yr, yearBn: ev.yearBn, anchorId: `tigress-ev-${ev.id}` });
      }
    }
    return list;
  }, [visibleTimeline]);

  const hasTimelineFilters =
    timelineFilter !== 'all' ||
    timelineDecade !== 'all' ||
    timelineSort !== 'oldest' ||
    timelineQuery.trim().length > 0;

  const resetTimelineFilters = () => {
    setTimelineFilter('all');
    setTimelineDecade('all');
    setTimelineSort('oldest');
    setTimelineQuery('');
    const next = new URLSearchParams(searchParams);
    next.delete('tier');
    next.delete('tDecade');
    next.delete('tSort');
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    let active = true;
    fetchAllTigressVotes()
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

  const womenPlayers = useMemo(
    () => players.filter((p) => p.division === 'women'),
    [players]
  );

  const playersById = useMemo(() => {
    const map = new Map<string, (typeof players)[number]>();
    for (const p of womenPlayers) map.set(p.id, p);
    return map;
  }, [womenPlayers]);

  const totals = useMemo(() => computeTigressTotals(womenPlayers), [womenPlayers]);

  const leaders = useMemo(() => {
    const odiRuns = [...womenPlayers]
      .sort((a, b) => (b.statsSummary.odi?.runs ?? 0) - (a.statsSummary.odi?.runs ?? 0))
      .slice(0, 5);
    const odiWickets = [...womenPlayers]
      .sort((a, b) => (b.statsSummary.odi?.wickets ?? 0) - (a.statsSummary.odi?.wickets ?? 0))
      .slice(0, 5);
    const t20Runs = [...womenPlayers]
      .sort((a, b) => (b.statsSummary.t20i?.runs ?? 0) - (a.statsSummary.t20i?.runs ?? 0))
      .slice(0, 5);
    const t20Wickets = [...womenPlayers]
      .sort((a, b) => (b.statsSummary.t20i?.wickets ?? 0) - (a.statsSummary.t20i?.wickets ?? 0))
      .slice(0, 5);
    return { odiRuns, odiWickets, t20Runs, t20Wickets };
  }, [womenPlayers]);

  const greatestNominees = useMemo(
    () =>
      TIGRESS_NOMINEES.filter((n) => n.pollGroup === 'greatest').sort(
        (a, b) => (votesById[b.id] ?? 0) - (votesById[a.id] ?? 0)
      ),
    [votesById]
  );
  const risingNominees = useMemo(
    () =>
      TIGRESS_NOMINEES.filter((n) => n.pollGroup === 'rising').sort(
        (a, b) => (votesById[b.id] ?? 0) - (votesById[a.id] ?? 0)
      ),
    [votesById]
  );

  const greatestTotalVotes = useMemo(
    () => greatestNominees.reduce((sum, n) => sum + (votesById[n.id] ?? 0), 0),
    [greatestNominees, votesById]
  );
  const risingTotalVotes = useMemo(
    () => risingNominees.reduce((sum, n) => sum + (votesById[n.id] ?? 0), 0),
    [risingNominees, votesById]
  );
  const totalLiveVotes = greatestTotalVotes + risingTotalVotes;

  const handleVote = async (nominee: TigressNominee) => {
    const isGreatest = nominee.pollGroup === 'greatest';
    if (votingId) return;
    if (isGreatest && votedGreatestId) return;
    if (!isGreatest && votedRisingId) return;

    setVotingId(nominee.id);
    const updated = await castTigressVote(nominee.id);
    setVotingId(null);

    if (updated !== null) {
      setVotesById((prev) => ({ ...prev, [nominee.id]: updated }));
      saveLocalTigressVote(nominee.pollGroup, nominee.id);
      if (isGreatest) {
        setVotedGreatestId(nominee.id);
      } else {
        setVotedRisingId(nominee.id);
      }
    }
  };

  const openTributeCard = (nominee: TigressNominee) => {
    const p = playersById.get(nominee.playerId);
    setCardPayload({
      id: nominee.id,
      pollGroup: nominee.pollGroup,
      nameEn: nominee.nameEn,
      nameBn: nominee.nameBn,
      tagEn: nominee.tagEn,
      tagBn: nominee.tagBn,
      blurbEn: nominee.blurbEn,
      blurbBn: nominee.blurbBn,
      signatureStatEn: nominee.signatureStatEn,
      signatureStatBn: nominee.signatureStatBn,
      odiMatches: p?.statsSummary.odi?.matches ?? 0,
      odiRuns: p?.statsSummary.odi?.runs ?? 0,
      odiWickets: p?.statsSummary.odi?.wickets ?? 0,
      t20Matches: p?.statsSummary.t20i?.matches ?? 0,
      t20Runs: p?.statsSummary.t20i?.runs ?? 0,
      t20Wickets: p?.statsSummary.t20i?.wickets ?? 0,
      votes: votesById[nominee.id] ?? 0,
    });
  };

  const renderPollCard = (
    pollGroup: TigressPollGroup,
    nominees: TigressNominee[],
    totalVotes: number,
    lockedId: string | null
  ) => {
    const isGreatest = pollGroup === 'greatest';
    return (
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200/80 dark:border-slate-800 p-6 sm:p-7 shadow-xs">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-flag-red-600 dark:text-rose-400 mb-1 flex items-center gap-1.5">
              {isGreatest ? (
                <Crown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Star className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>
                {isGreatest
                  ? lang === 'bn'
                    ? 'লাইভ কিংবদন্তি পোল'
                    : 'LIVE LEGEND POLL'
                  : lang === 'bn'
                    ? 'লাইভ রাইজিং স্টার পোল'
                    : 'LIVE RISING STAR POLL'}
              </span>
            </p>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-gray-900 dark:text-white">
              {isGreatest
                ? lang === 'bn'
                  ? 'সর্বকালের সেরা বাঘিনী'
                  : 'All-Time Greatest Tigress'
                : lang === 'bn'
                  ? 'সেরা উদীয়মান তারকা (রাইজিং স্টার)'
                  : 'Rising Star Tigress'}
            </h2>
          </div>

          <div className="text-right shrink-0">
            <div className="text-2xl font-black tabular-nums text-gray-900 dark:text-white leading-none">
              {loadingVotes ? '—' : formatNumber(totalVotes, lang)}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400 mt-1">
              {lang === 'bn' ? 'ভোট' : 'votes'}
            </div>
          </div>
        </div>

        <div className="space-y-3.5">
          {nominees.map((nominee, idx) => {
            const pObj = playersById.get(nominee.playerId);
            const count = votesById[nominee.id] ?? 0;
            const share = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
            const isVoted = lockedId === nominee.id;
            const isDisabled = Boolean(lockedId) || votingId === nominee.id;

            return (
              <div
                key={nominee.id}
                className="rounded-2xl border border-stone-200/70 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-800/40 p-3.5"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-black tabular-nums text-gray-400 dark:text-slate-500 w-5 shrink-0">
                      #{formatNumber(idx + 1, lang)}
                    </span>
                    <Link to={`/players/${nominee.playerId}`} className="shrink-0">
                      <PlayerAvatar
                        name={nominee.nameEn}
                        imageUrl={pObj?.imageUrl}
                        size="sm"
                      />
                    </Link>
                    <div className="min-w-0">
                      <Link
                        to={`/players/${nominee.playerId}`}
                        className="text-sm font-black text-gray-900 dark:text-white hover:text-flag-600 dark:hover:text-emerald-400 transition-colors truncate block"
                      >
                        {lang === 'bn' ? nominee.nameBn : nominee.nameEn}
                      </Link>
                      <p className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 truncate">
                        {lang === 'bn' ? nominee.signatureStatBn : nominee.signatureStatEn}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-xs font-black tabular-nums text-gray-700 dark:text-slate-200 mr-0.5">
                      {formatNumber(share, lang)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => openTributeCard(nominee)}
                      title={lang === 'bn' ? 'ট্রিবিউট PNG কার্ড' : 'Tribute PNG Card'}
                      aria-label={lang === 'bn' ? 'ট্রিবিউট PNG কার্ড' : 'Tribute PNG Card'}
                      className="p-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-flag-500/60 dark:hover:border-emerald-400/60 text-gray-600 dark:text-slate-300 cursor-pointer transition-colors"
                    >
                      <ImageDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={isDisabled}
                      onClick={() => void handleVote(nominee)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default ${
                        isVoted
                          ? 'bg-flag-600 text-white'
                          : lockedId
                            ? 'bg-stone-200 dark:bg-slate-800 text-stone-500 dark:text-slate-500'
                            : isGreatest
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
                      isGreatest
                        ? 'bg-flag-red-500 dark:bg-rose-400'
                        : 'bg-flag-500 dark:bg-emerald-400'
                    }`}
                    style={{ width: `${Math.max(share, count > 0 ? 4 : 0)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-4 text-xs text-gray-500 dark:text-slate-400 flex items-center gap-1.5">
          <Vote className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {lockedId
              ? lang === 'bn'
                ? 'এই পোলে আপনার ভোট জমা হয়েছে। পাশের পোলেও ভোট দিতে পারেন!'
                : 'Your vote is recorded for this poll. You can vote separately in the other poll too.'
              : lang === 'bn'
                ? 'আপনার পছন্দের বাঘিনীকে ভোট দিন এবং ট্রিবিউট PNG কার্ড শেয়ার করুন।'
                : 'Cast your vote and download a shareable Tigresses Tribute PNG card.'}
          </span>
        </p>
      </div>
    );
  };

  const renderLeaderCard = (
    titleEn: string,
    titleBn: string,
    kickerEn: string,
    kickerBn: string,
    list: typeof womenPlayers,
    getVal: (p: (typeof womenPlayers)[number]) => number,
    unitEn: string,
    unitBn: string,
    accentClass: string
  ) => (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
      <p className={`text-[10px] font-black uppercase tracking-[0.2em] mb-1 ${accentClass}`}>
        {lang === 'bn' ? kickerBn : kickerEn}
      </p>
      <h3 className="text-lg font-black text-gray-900 dark:text-white mb-4">
        {lang === 'bn' ? titleBn : titleEn}
      </h3>
      <div className="divide-y divide-stone-100 dark:divide-slate-800">
        {list.map((p, idx) => (
          <Link
            key={p.id}
            to={`/players/${p.id}`}
            className="flex items-center justify-between gap-2.5 py-2.5 hover:bg-stone-50 dark:hover:bg-slate-800/50 rounded-xl px-2 -mx-2 transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-xs font-black tabular-nums text-gray-400 dark:text-slate-500 w-5 shrink-0">
                #{formatNumber(idx + 1, lang)}
              </span>
              <PlayerAvatar name={p.knownAs} imageUrl={p.imageUrl} size="sm" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-gray-900 dark:text-white truncate">
                  {getLocalizedPlayerName(p, lang, 'full')}
                </p>
                <p className="text-[11px] text-gray-500 dark:text-slate-400 truncate">
                  {translateDistrict(p.district, lang)}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className={`text-base font-black tabular-nums ${accentClass}`}>
                {formatNumber(getVal(p), lang)}
              </span>
              <span className="block text-[10px] font-bold uppercase text-gray-400 dark:text-slate-500">
                {lang === 'bn' ? unitBn : unitEn}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 text-gray-900 dark:text-slate-100">
      <SEOHead
        title={
          lang === 'bn'
            ? 'বাঘিনী নারী ক্রিকেট হাব | Cricketer.bd'
            : 'Tigresses — Bangladesh Women’s Cricket Hub | Cricketer.bd'
        }
        description={
          lang === 'bn'
            ? 'বাংলাদেশ নারী ক্রিকেট দলের সম্পূর্ণ স্কোয়াড, সর্বকালের সেরা রেকর্ড, ২০১৮ এশিয়া কাপ জয়ের ইতিহাস, লাইভ ফ্যান পোল ও শেয়ারযোগ্য ট্রিবিউট PNG কার্ড।'
            : 'The flagship home of Bangladesh Women’s Cricket: full Tigresses squad, all-time W-ODI & W-T20I leaders, 2018 Asia Cup glory timeline, live fan polls, and shareable PNG cards.'
        }
      />

      {/* Archival Bottle-Green & Crimson Hero */}
      <section className="relative bg-gradient-to-br from-flag-600 via-[#064331] to-[#2e1019] dark:from-[#03261d] dark:via-[#042f23] dark:to-[#1f0b12] text-white overflow-hidden">
        <div
          className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-flag-red-500 via-flag-gold-400 to-emerald-400"
          aria-hidden="true"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <p className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.22em] text-flag-gold-400 mb-4">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'bn'
                ? 'বাংলাদেশ নারী ক্রিকেট ফ্ল্যাগশিপ হাব'
                : 'BANGLADESH WOMEN’S CRICKET FLAGSHIP HUB'}
            </span>
          </p>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.04]">
                {lang === 'bn' ? 'বাঘিনীরা — গর্ব ও ইতিহাসের দল' : 'The Tigresses Hub'}
              </h1>
              <p className="mt-4 text-base sm:text-lg text-white/85 leading-relaxed max-w-2xl">
                {lang === 'bn'
                  ? '২০১৮ সালের এশিয়া কাপ শিরোপা থেকে বিশ্বকাপের প্রথম জয়, ফারজানা ও জ্যোতির ঐতিহাসিক সেঞ্চুরি এবং মারুফা-রাবেয়াদের নতুন যুগ—বাংলাদেশ নারী ক্রিকেটের পূর্ণাঙ্গ সংগ্রহশালা।'
                  : 'From lifting Bangladesh’s first senior trophy at the 2018 Asia Cup and stunning Pakistan at the World Cup to landmark centuries and a fearless new generation.'}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 shrink-0">
              {[
                {
                  val: formatNumber(totals.squadCount, lang),
                  label: lang === 'bn' ? 'বাঘিনী খেলোয়াড়' : 'Tigresses',
                },
                {
                  val: formatNumber(totals.totalMatches, lang),
                  label: lang === 'bn' ? 'আন্তর্জাতিক ম্যাচ' : 'Int’l Caps',
                },
                {
                  val: formatNumber(totals.totalRuns, lang),
                  label: lang === 'bn' ? 'মোট রান' : 'Total Runs',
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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-12">
        {/* Dual Live Community Polls */}
        <section aria-label={lang === 'bn' ? 'বাঘিনীদের লাইভ পোল' : 'Live Tigresses Polls'}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {renderPollCard('greatest', greatestNominees, greatestTotalVotes, votedGreatestId)}
            {renderPollCard('rising', risingNominees, risingTotalVotes, votedRisingId)}
          </div>
        </section>

        {/* All-Time Tigresses Leaders */}
        <section aria-labelledby="tigresses-leaders-heading">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.2em] text-flag-600 dark:text-emerald-400 mb-1">
                {lang === 'bn' ? 'সর্বকালের পরিসংখ্যান' : 'ALL-TIME STATISTICAL LEADERS'}
              </p>
              <h2
                id="tigresses-leaders-heading"
                className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white"
              >
                {lang === 'bn' ? 'ওয়ানডে ও টি-টোয়েন্টি শীর্ষ বাঘিনীরা' : 'W-ODI & W-T20I Leaders'}
              </h2>
            </div>
            <Link
              to="/honors"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
            >
              <span>
                {lang === 'bn'
                  ? 'সেঞ্চুরি ও ৫ উইকেট ভল্ট দেখুন'
                  : 'View Centuries & 5-Fers Vault'}
              </span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {renderLeaderCard(
              'W-ODI Runs',
              'ওয়ানডে রান',
              'BATTING · 50 OVERS',
              'ব্যাটিং · ওয়ানডে',
              leaders.odiRuns,
              (p) => p.statsSummary.odi?.runs ?? 0,
              'runs',
              'রান',
              'text-flag-600 dark:text-emerald-400'
            )}
            {renderLeaderCard(
              'W-ODI Wickets',
              'ওয়ানডে উইকেট',
              'BOWLING · 50 OVERS',
              'বোলিং · ওয়ানডে',
              leaders.odiWickets,
              (p) => p.statsSummary.odi?.wickets ?? 0,
              'wkts',
              'উইকেট',
              'text-flag-red-600 dark:text-rose-400'
            )}
            {renderLeaderCard(
              'W-T20I Runs',
              'টি-টোয়েন্টি রান',
              'BATTING · T20I',
              'ব্যাটিং · টি-টোয়েন্টি',
              leaders.t20Runs,
              (p) => p.statsSummary.t20i?.runs ?? 0,
              'runs',
              'রান',
              'text-amber-700 dark:text-flag-gold-400'
            )}
            {renderLeaderCard(
              'W-T20I Wickets',
              'টি-টোয়েন্টি উইকেট',
              'BOWLING · T20I',
              'বোলিং · টি-টোয়েন্টি',
              leaders.t20Wickets,
              (p) => p.statsSummary.t20i?.wickets ?? 0,
              'wkts',
              'উইকেট',
              'text-flag-red-600 dark:text-rose-400'
            )}
          </div>
        </section>

        {/* Interactive Timeline & Trophy Room */}
        <section aria-labelledby="tigresses-timeline-heading">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.2em] text-amber-700 dark:text-flag-gold-400 mb-1 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {lang === 'bn' ? 'ট্রফি রুম ও ঐতিহাসিক যাত্রা' : 'TROPHY ROOM & HERITAGE TIMELINE'}
                </span>
              </p>
              <h2
                id="tigresses-timeline-heading"
                className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white"
              >
                {lang === 'bn'
                  ? '২০০৭ থেকে ২০২৫ — বাঘিনীদের স্বর্ণালি অধ্যায়'
                  : '2007 to 2025 — The Rise of the Tigresses'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div
                className="flex flex-wrap items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-xl border border-stone-200 dark:border-slate-800 shrink-0"
                role="group"
                aria-label={lang === 'bn' ? 'টাইমলাইন ফিল্টার' : 'Filter timeline milestones'}
              >
                {(
                  [
                    { id: 'all', en: 'All', bn: 'সব' },
                    { id: 'trophy', en: 'Trophies', bn: 'শিরোপা' },
                    { id: 'landmark', en: 'Landmarks', bn: 'মাইলফলক' },
                    { id: 'record', en: 'Records', bn: 'রেকর্ড' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={timelineFilter === tab.id}
                    onClick={() => {
                      setTimelineFilter(tab.id);
                      updateTimelineParams({ tier: tab.id });
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] ${
                      timelineFilter === tab.id
                        ? 'bg-flag-600 text-white shadow-xs'
                        : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    {lang === 'bn' ? tab.bn : tab.en}
                  </button>
                ))}
              </div>

              <div
                className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800"
                role="group"
                aria-label={lang === 'bn' ? 'প্রদর্শনের ধরন' : 'Timeline view mode'}
              >
                <button
                  type="button"
                  aria-pressed={timelineView === 'cards'}
                  onClick={() => {
                    setTimelineView('cards');
                    updateTimelineParams({ tView: 'cards' });
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] ${
                    timelineView === 'cards'
                      ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'কার্ড' : 'Cards'}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={timelineView === 'timeline'}
                  onClick={() => {
                    setTimelineView('timeline');
                    updateTimelineParams({ tView: 'timeline' });
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] ${
                    timelineView === 'timeline'
                      ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'টাইমলাইন' : 'Timeline'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Era Filter Chips, Search & Sort Toolbar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-stone-200 dark:border-slate-800 p-3.5 sm:p-4 mb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', en: 'All Eras', bn: 'সকল সময়' },
                  { id: '2007-2015', en: '2007–2015', bn: '২০০৭–২০১৫' },
                  { id: '2016-2019', en: '2016–2019', bn: '২০১৬–২০১৯' },
                  { id: '2020+', en: '2020–Present', bn: '২০২০–বর্তমান' },
                ] as const
              ).map((dec) => (
                <button
                  key={dec.id}
                  type="button"
                  aria-pressed={timelineDecade === dec.id}
                  onClick={() => {
                    setTimelineDecade(dec.id);
                    updateTimelineParams({ tDecade: dec.id });
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] border ${
                    timelineDecade === dec.id
                      ? 'bg-amber-500 text-gray-950 border-amber-500'
                      : 'bg-stone-50 dark:bg-slate-800 text-gray-700 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:border-amber-500/60'
                  }`}
                >
                  {lang === 'bn' ? dec.bn : dec.en}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 sm:w-56 sm:flex-initial">
                <Search
                  className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={timelineQuery}
                  onChange={(e) => setTimelineQuery(e.target.value)}
                  placeholder={lang === 'bn' ? 'সাল বা অর্জন খুঁজুন...' : 'Search year or milestone...'}
                  aria-label={lang === 'bn' ? 'টাইমলাইন অনুসন্ধান' : 'Search timeline milestones'}
                  className="w-full pl-8 pr-8 py-1.5 min-h-[34px] rounded-lg bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-flag-500/40"
                />
                {timelineQuery && (
                  <button
                    type="button"
                    onClick={() => setTimelineQuery('')}
                    aria-label={lang === 'bn' ? 'অনুসন্ধান মুছুন' : 'Clear search'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  const nextSort: TimelineSort = timelineSort === 'oldest' ? 'newest' : 'oldest';
                  setTimelineSort(nextSort);
                  updateTimelineParams({ tSort: nextSort });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-lg bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-xs font-bold text-gray-800 dark:text-slate-200 hover:border-flag-500/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span>
                  {timelineSort === 'oldest'
                    ? lang === 'bn'
                      ? 'পুরাতন → নতুন'
                      : 'Oldest → Newest'
                    : lang === 'bn'
                      ? 'নতুন → পুরাতন'
                      : 'Newest → Oldest'}
                </span>
              </button>

              {hasTimelineFilters && (
                <button
                  type="button"
                  onClick={resetTimelineFilters}
                  className="text-xs font-extrabold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] px-1"
                >
                  {lang === 'bn' ? 'রিসেট' : 'Reset'}
                </button>
              )}
            </div>
          </div>

          {/* Quick-Jump Year Strip (Timeline View) */}
          {timelineView === 'timeline' && timelineYears.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-4" aria-label={lang === 'bn' ? 'সালে দ্রুত যান' : 'Jump to year'}>
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400 shrink-0">
                {lang === 'bn' ? 'সাল:' : 'Jump:'}
              </span>
              {timelineYears.map((item) => (
                <a
                  key={item.year}
                  href={`#${item.anchorId}`}
                  className="px-2.5 py-1 rounded-lg text-xs font-black tabular-nums bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-400 hover:text-flag-600 dark:hover:text-emerald-400 whitespace-nowrap shrink-0 transition-colors min-h-[30px] inline-flex items-center"
                >
                  {lang === 'bn' ? item.yearBn : item.year}
                </a>
              ))}
            </div>
          )}

          {visibleTimeline.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200 dark:border-slate-800 p-10 text-center">
              <p className="text-sm font-bold text-gray-700 dark:text-slate-300 mb-3">
                {lang === 'bn'
                  ? 'এই ফিল্টারে কোনো ঐতিহাসিক মাইলফলক পাওয়া যায়নি।'
                  : 'No milestones match your current timeline filters.'}
              </p>
              <button
                type="button"
                onClick={resetTimelineFilters}
                className="px-4 py-2 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs font-bold cursor-pointer min-h-[36px]"
              >
                {lang === 'bn' ? 'সব মাইলফলক দেখুন' : 'Reset Timeline Filters'}
              </button>
            </div>
          ) : timelineView === 'timeline' ? (
            <div className="relative pl-6 sm:pl-10 space-y-5 before:content-[''] before:absolute before:left-[11px] sm:before:left-[19px] before:top-3 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-flag-600 before:via-flag-gold-400 before:to-flag-red-500">
              {visibleTimeline.map((ev) => {
                const isTrophy = ev.tier === 'trophy';
                return (
                  <article
                    key={ev.id}
                    id={`tigress-ev-${ev.id}`}
                    className="relative scroll-mt-24 bg-white dark:bg-slate-900 rounded-2xl border border-stone-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs"
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[22px] sm:-left-[30px] top-6 w-4 h-4 rounded-full border-2 border-white dark:border-slate-950 shadow-xs ${
                        isTrophy
                          ? 'bg-flag-gold-400 ring-2 ring-amber-500/40'
                          : 'bg-flag-600 dark:bg-emerald-400 ring-2 ring-flag-500/30'
                      }`}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xl sm:text-2xl font-black tabular-nums text-gray-900 dark:text-white leading-none">
                          {lang === 'bn' ? ev.yearBn : ev.yearEn}
                        </span>
                        <span
                          className={`text-[11px] font-black uppercase tracking-[0.16em] px-2 py-0.5 rounded-md ${
                            isTrophy
                              ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-flag-gold-400'
                              : 'bg-emerald-50 dark:bg-emerald-950/40 text-flag-600 dark:text-emerald-400'
                          }`}
                        >
                          {lang === 'bn' ? ev.eraTagBn : ev.eraTagEn}
                        </span>
                      </div>
                      <span className="text-xs font-extrabold text-gray-800 dark:text-slate-200 inline-flex items-center gap-1.5">
                        {isTrophy ? (
                          <Trophy className="w-3.5 h-3.5 text-amber-600 dark:text-flag-gold-400 shrink-0" aria-hidden="true" />
                        ) : (
                          <Award className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                        )}
                        <span>{lang === 'bn' ? ev.highlightBn : ev.highlightEn}</span>
                      </span>
                    </div>

                    <h3 className="text-lg font-black text-gray-900 dark:text-white leading-snug">
                      {lang === 'bn' ? ev.titleBn : ev.titleEn}
                    </h3>
                    <p className="mt-1.5 text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
                      {lang === 'bn' ? ev.summaryBn : ev.summaryEn}
                    </p>

                    {(ev.matchId || ev.playerId) && (
                      <div className="mt-3.5 pt-3 border-t border-stone-100 dark:border-slate-800 flex flex-wrap items-center gap-4">
                        {ev.matchId && (
                          <Link
                            to={`/matches/${ev.matchId}`}
                            className="inline-flex items-center gap-1 text-xs font-extrabold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
                          >
                            <ScrollText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{lang === 'bn' ? 'স্কোরকার্ড দেখুন' : 'View Scorecard'}</span>
                          </Link>
                        )}
                        {ev.playerId && (
                          <Link
                            to={`/players/${ev.playerId}`}
                            className="text-xs font-bold text-gray-600 dark:text-slate-300 hover:text-flag-600 dark:hover:text-emerald-400 whitespace-nowrap"
                          >
                            {lang === 'bn' ? 'খেলোয়াড় প্রোফাইল' : 'Player Profile'} →
                          </Link>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleTimeline.map((ev) => {
                const isTrophy = ev.tier === 'trophy';
                return (
                  <article
                    key={ev.id}
                    className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200/80 dark:border-slate-800 overflow-hidden shadow-xs flex flex-col"
                  >
                    <div
                      className={`h-1 w-full ${
                        isTrophy
                          ? 'bg-gradient-to-r from-flag-gold-400 via-amber-500 to-flag-red-500'
                          : 'bg-gradient-to-r from-flag-600 via-emerald-500 to-teal-400'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="p-6 flex-1 flex flex-col">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span
                          className={`text-[11px] font-black uppercase tracking-[0.18em] ${
                            isTrophy
                              ? 'text-amber-700 dark:text-flag-gold-400'
                              : 'text-flag-600 dark:text-emerald-400'
                          }`}
                        >
                          {lang === 'bn' ? ev.eraTagBn : ev.eraTagEn}
                        </span>
                        <span className="text-2xl font-black tabular-nums text-gray-900 dark:text-white leading-none">
                          {lang === 'bn' ? ev.yearBn : ev.yearEn}
                        </span>
                      </div>

                      <h3 className="text-lg font-black text-gray-900 dark:text-white leading-snug mb-2">
                        {lang === 'bn' ? ev.titleBn : ev.titleEn}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed mb-4 flex-1">
                        {lang === 'bn' ? ev.summaryBn : ev.summaryEn}
                      </p>

                      <div className="pt-3.5 border-t border-stone-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-gray-800 dark:text-slate-200 inline-flex items-center gap-1.5">
                          {isTrophy ? (
                            <Trophy className="w-3.5 h-3.5 text-amber-600 dark:text-flag-gold-400 shrink-0" aria-hidden="true" />
                          ) : (
                            <Award className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                          )}
                          <span>{lang === 'bn' ? ev.highlightBn : ev.highlightEn}</span>
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          {ev.matchId && (
                            <Link
                              to={`/matches/${ev.matchId}`}
                              className="inline-flex items-center gap-1 text-xs font-extrabold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
                            >
                              <ScrollText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>{lang === 'bn' ? 'স্কোরকার্ড' : 'Scorecard'}</span>
                            </Link>
                          )}
                          {ev.playerId && (
                            <Link
                              to={`/players/${ev.playerId}`}
                              className="text-xs font-bold text-gray-500 dark:text-slate-400 hover:text-flag-600 dark:hover:text-emerald-400 whitespace-nowrap"
                            >
                              {lang === 'bn' ? 'প্রোফাইল' : 'Profile'} →
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Interactive Squad & Player Profiles */}
        <TigressesSquadExplorer
          players={womenPlayers}
          lang={lang}
          onOpenTributeCard={(p) => {
            const matchedNominee = TIGRESS_NOMINEES.find((n) => n.playerId === p.id);
            if (matchedNominee) {
              openTributeCard(matchedNominee);
              return;
            }
            const oM = p.statsSummary.odi?.matches ?? 0;
            const oR = p.statsSummary.odi?.runs ?? 0;
            const oW = p.statsSummary.odi?.wickets ?? 0;
            const tM = p.statsSummary.t20i?.matches ?? 0;
            const tR = p.statsSummary.t20i?.runs ?? 0;
            const tW = p.statsSummary.t20i?.wickets ?? 0;
            setCardPayload({
              id: p.id,
              pollGroup: 'greatest',
              nameEn: p.fullName,
              nameBn: p.fullNameBn || p.fullName,
              tagEn: p.role,
              tagBn: p.role,
              blurbEn: p.bioEn,
              blurbBn: p.bioBn || p.bioEn,
              signatureStatEn: `${oM + tM} Caps · ${oR + tR} Runs · ${oW + tW} Wkts`,
              signatureStatBn: `${formatNumber(oM + tM, 'bn')} ম্যাচ · ${formatNumber(oR + tR, 'bn')} রান · ${formatNumber(oW + tW, 'bn')} উইকেট`,
              odiMatches: oM,
              odiRuns: oR,
              odiWickets: oW,
              t20Matches: tM,
              t20Runs: tR,
              t20Wickets: tW,
              votes: 0,
            });
          }}
        />

        {/* Cross-Vault Links */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-flag-600 dark:text-emerald-400 mb-1">
              {lang === 'bn' ? 'আরও বাঘিনী রেকর্ড' : 'MORE TIGRESSES ARCHIVES'}
            </p>
            <h2 className="text-xl font-black text-gray-900 dark:text-white">
              {lang === 'bn'
                ? 'ঐতিহাসিক জুটি, সেঞ্চুরি ও ম্যাচ স্কোরকার্ড'
                : 'Explore Iconic Stands, Centuries & Match Scorecards'}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/partnerships"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <span>{lang === 'bn' ? 'জুটি আর্কাইভ' : 'Partnerships'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              to="/honors"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 hover:border-flag-500/60 dark:hover:border-emerald-500/60 text-gray-800 dark:text-slate-200 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <span>{lang === 'bn' ? 'সেঞ্চুরি ও ৫ উইকেট' : '100s & 5-Fers'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              to="/rivalries"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 hover:border-flag-500/60 dark:hover:border-emerald-500/60 text-gray-800 dark:text-slate-200 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <span>{lang === 'bn' ? 'প্রতিদ্বন্দ্বিতা' : 'Rivalries'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      {cardPayload && (
        <StatCardModal
          isOpen={Boolean(cardPayload)}
          onClose={() => setCardPayload(null)}
          mode="tigress"
          tigress={cardPayload}
        />
      )}
    </div>
  );
}
