import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  Bookmark,
  Check,
  Filter,
  ImageDown,
  Loader2,
  Scale,
  Search,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTrackEvent } from '../hooks/useTrackEvent';
import { formatNumber, getLocalizedPlayerName } from '../i18n/translations';
import {
  CricketDebate,
  DEBATE_CATEGORY_META,
  DebateCategory,
  DebateSide,
} from '../data/debateArena';
import {
  DebateSideKey,
  DebateVoteTally,
  castDebateVote,
  createEmptyDebateTally,
  fetchAllDebateVotes,
  loadLocalDebateVotes,
  saveLocalDebateVote,
} from '../services/debateVotes';
import { useDebateBookmarks } from '../services/fanActivityProgress';
import { Player } from '../types/player';
import { DebateVerdictCardPayload } from '../utils/statCardCanvas';
import PlayerAvatar from '../components/PlayerAvatar';
import SEOHead from '../components/SEOHead';
import StatCardModal from '../components/StatCardModal';

type CategoryFilter = 'all' | DebateCategory;
type DebateSort = 'curated' | 'most-voted' | 'least-voted' | 'closest' | 'decisive';
type ConsensusFilter = 'all' | 'unvoted' | 'voted' | 'majority' | 'underdog';

const CATEGORY_ORDER: DebateCategory[] = [
  'era-battles',
  'player-duels',
  'greatest-wins',
  'tigresses',
];

const BN_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

function normalizeDigits(value: string): string {
  return value.replace(/[০-৯]/g, (d) => BN_DIGITS[d] ?? d);
}

export default function DebatesPage() {
  const { lang } = useLanguage();
  const { players, debates } = useData();
  const { track } = useTrackEvent();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawCat = searchParams.get('cat');
  const category: CategoryFilter =
    rawCat === 'era-battles' ||
    rawCat === 'player-duels' ||
    rawCat === 'greatest-wins' ||
    rawCat === 'tigresses'
      ? rawCat
      : 'all';

  const rawConsensus = searchParams.get('consensus');
  const unvotedOnly = searchParams.get('unvoted') === '1';
  const consensusFilter: ConsensusFilter =
    rawConsensus === 'voted' ||
    rawConsensus === 'majority' ||
    rawConsensus === 'underdog' ||
    rawConsensus === 'unvoted'
      ? rawConsensus
      : unvotedOnly
        ? 'unvoted'
        : 'all';
  const savedOnly = searchParams.get('saved') === '1';

  const rawSort = searchParams.get('sort');
  const sortBy: DebateSort =
    rawSort === 'most-voted' ||
    rawSort === 'least-voted' ||
    rawSort === 'closest' ||
    rawSort === 'decisive'
      ? rawSort
      : 'curated';

  const [searchQuery, setSearchQuery] = useState('');
  const [tallies, setTallies] = useState<Record<string, DebateVoteTally>>({});
  const [loadingVotes, setLoadingVotes] = useState(true);
  const [localVotes, setLocalVotes] = useState<Record<string, DebateSideKey>>(() =>
    loadLocalDebateVotes()
  );
  const [submittingMap, setSubmittingMap] = useState<Record<string, DebateSideKey | null>>({});
  const [shareCardPayload, setShareCardPayload] = useState<DebateVerdictCardPayload | null>(null);
  const {
    ids: savedDebateIds,
    count: savedDebateCount,
    isSaved: isDebateSaved,
    toggle: toggleDebateSaved,
  } = useDebateBookmarks();

  const updateDebateParams = (next: {
    cat?: CategoryFilter;
    unvoted?: boolean;
    consensus?: ConsensusFilter;
    saved?: boolean;
    sort?: DebateSort;
  }) => {
    const params = new URLSearchParams(searchParams);
    if (next.cat !== undefined) {
      if (next.cat === 'all') params.delete('cat');
      else params.set('cat', next.cat);
    }
    if (next.consensus !== undefined) {
      params.delete('unvoted');
      if (next.consensus === 'all') params.delete('consensus');
      else params.set('consensus', next.consensus);
    } else if (next.unvoted !== undefined) {
      params.delete('consensus');
      if (!next.unvoted) params.delete('unvoted');
      else params.set('unvoted', '1');
    }
    if (next.saved !== undefined) {
      if (!next.saved) params.delete('saved');
      else params.set('saved', '1');
    }
    if (next.sort !== undefined) {
      if (next.sort === 'curated') params.delete('sort');
      else params.set('sort', next.sort);
    }
    setSearchParams(params, { replace: true });
  };

  const playerMap = useMemo(() => {
    const map = new Map<string, Player>();
    players.forEach((p) => map.set(p.id, p));
    return map;
  }, [players]);

  useEffect(() => {
    let active = true;
    setLoadingVotes(true);
    fetchAllDebateVotes()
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

  // Scroll smoothly to anchored debate when opening shared /debates#<id> link
  useEffect(() => {
    const hashId = location.hash.replace(/^#/, '');
    if (!hashId) return;
    const timer = window.setTimeout(() => {
      const target = document.getElementById(hashId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 150);
    return () => window.clearTimeout(timer);
  }, [location.hash]);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: debates.length,
      'era-battles': 0,
      'player-duels': 0,
      'greatest-wins': 0,
      tigresses: 0,
    };
    debates.forEach((d) => {
      counts[d.category] += 1;
    });
    return counts;
  }, [debates]);

  const userAlignmentStats = useMemo(() => {
    let voted = 0;
    let majority = 0;
    let underdog = 0;
    let tied = 0;
    debates.forEach((d) => {
      const vote = localVotes[d.id];
      if (!vote) return;
      voted += 1;
      const t = tallies[d.id] || createEmptyDebateTally(d.id);
      if (t.sideAVotes === t.sideBVotes) {
        tied += 1;
        return;
      }
      const leading: DebateSideKey = t.sideAVotes > t.sideBVotes ? 'sideA' : 'sideB';
      if (vote === leading) majority += 1;
      else underdog += 1;
    });
    const compared = majority + underdog;
    const agreementPct = compared > 0 ? Math.round((majority / compared) * 100) : 0;
    return { voted, majority, underdog, tied, compared, agreementPct };
  }, [debates, localVotes, tallies]);

  const filteredDebates = useMemo(() => {
    const q = normalizeDigits(searchQuery.trim().toLowerCase());
    const list = debates.filter((debate) => {
      if (category !== 'all' && debate.category !== category) return false;
      const userVote = localVotes[debate.id];
      if (consensusFilter === 'unvoted' && userVote) return false;
      if (consensusFilter === 'voted' && !userVote) return false;
      if (consensusFilter === 'majority' || consensusFilter === 'underdog') {
        if (!userVote) return false;
        const t = tallies[debate.id] || createEmptyDebateTally(debate.id);
        if (t.sideAVotes === t.sideBVotes) return false;
        const leading: DebateSideKey = t.sideAVotes > t.sideBVotes ? 'sideA' : 'sideB';
        if (consensusFilter === 'majority' && userVote !== leading) return false;
        if (consensusFilter === 'underdog' && userVote === leading) return false;
      }
      if (savedOnly && !savedDebateIds.includes(debate.id)) return false;
      if (!q) return true;
      const sidePlayerNames = [...debate.sideA.playerIds, ...debate.sideB.playerIds]
        .map((id) => playerMap.get(id))
        .filter((p): p is Player => Boolean(p))
        .flatMap((p) => [p.knownAs, p.fullName, p.nameBn, p.fullNameBn]);
      const haystack = normalizeDigits(
        [
          debate.titleEn,
          debate.titleBn,
          debate.questionEn,
          debate.questionBn,
          debate.sideA.nameEn,
          debate.sideA.nameBn,
          debate.sideB.nameEn,
          debate.sideB.nameBn,
          debate.sideA.taglineEn,
          debate.sideA.taglineBn,
          debate.sideB.taglineEn,
          debate.sideB.taglineBn,
          ...sidePlayerNames,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
      );
      return haystack.includes(q);
    });

    if (sortBy === 'curated') return list;
    return [...list].sort((a, b) => {
      const ta = tallies[a.id] || createEmptyDebateTally(a.id);
      const tb = tallies[b.id] || createEmptyDebateTally(b.id);
      const totalA = ta.sideAVotes + ta.sideBVotes;
      const totalB = tb.sideAVotes + tb.sideBVotes;
      if (sortBy === 'most-voted') return totalB - totalA;
      if (sortBy === 'least-voted') return totalA - totalB;
      const gapA = totalA === 0 ? 100 : Math.abs(Math.round((ta.sideAVotes / totalA) * 100) - 50);
      const gapB = totalB === 0 ? 100 : Math.abs(Math.round((tb.sideAVotes / totalB) * 100) - 50);
      if (sortBy === 'closest') return gapA - gapB || totalB - totalA;
      const decA = totalA === 0 ? -1 : gapA;
      const decB = totalB === 0 ? -1 : gapB;
      return decB - decA || totalB - totalA;
    });
  }, [debates, category, consensusFilter, savedOnly, savedDebateIds, localVotes, searchQuery, playerMap, sortBy, tallies]);

  const hasActiveFilters =
    category !== 'all' ||
    consensusFilter !== 'all' ||
    savedOnly ||
    sortBy !== 'curated' ||
    searchQuery.trim().length > 0;

  const totalCommunityBallots = useMemo(() => {
    return Object.values(tallies).reduce(
      (sum, t) => sum + t.sideAVotes + t.sideBVotes,
      0
    );
  }, [tallies]);

  const settledByUserCount = userAlignmentStats.voted;

  const verdictProgressPct =
    debates.length > 0 ? Math.round((settledByUserCount / debates.length) * 100) : 0;

  const nextUnvotedDebate = useMemo(
    () => debates.find((d) => !localVotes[d.id]) ?? null,
    [debates, localVotes]
  );

  const handleJumpToNextUnvoted = () => {
    if (!nextUnvotedDebate) return;
    if (consensusFilter !== 'all' || savedOnly || category !== 'all' || searchQuery.trim()) {
      setSearchQuery('');
      updateDebateParams({ cat: 'all', consensus: 'all', saved: false });
    }
    window.setTimeout(() => {
      const el = document.getElementById(nextUnvotedDebate.id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const getDebatePercentages = (debateId: string) => {
    const tally = tallies[debateId] || createEmptyDebateTally(debateId);
    const total = tally.sideAVotes + tally.sideBVotes;
    if (total === 0) {
      return {
        sideAVotes: 0,
        sideBVotes: 0,
        total: 0,
        sideAPct: 50,
        sideBPct: 50,
      };
    }
    const sideAPct = Math.round((tally.sideAVotes / total) * 100);
    const sideBPct = Math.max(0, 100 - sideAPct);
    return {
      sideAVotes: tally.sideAVotes,
      sideBVotes: tally.sideBVotes,
      total,
      sideAPct,
      sideBPct,
    };
  };

  const handleVote = async (debate: CricketDebate, side: DebateSideKey) => {
    if (localVotes[debate.id] || submittingMap[debate.id]) return;

    setSubmittingMap((prev) => ({ ...prev, [debate.id]: side }));
    const updatedLocal = saveLocalDebateVote(debate.id, side);
    setLocalVotes(updatedLocal);

    // Optimistic community tally update
    setTallies((prev) => {
      const current = prev[debate.id] || createEmptyDebateTally(debate.id);
      return {
        ...prev,
        [debate.id]: {
          ...current,
          sideAVotes: side === 'sideA' ? current.sideAVotes + 1 : current.sideAVotes,
          sideBVotes: side === 'sideB' ? current.sideBVotes + 1 : current.sideBVotes,
        },
      };
    });

    track('debate_vote', {
      debateId: debate.id,
      category: debate.category,
      side,
    });

    try {
      const serverTally = await castDebateVote(debate.id, side);
      if (serverTally) {
        setTallies((prev) => ({
          ...prev,
          [debate.id]: serverTally,
        }));
      }
    } finally {
      setSubmittingMap((prev) => ({ ...prev, [debate.id]: null }));
    }
  };

  const openVerdictCard = (debate: CricketDebate) => {
    const stats = getDebatePercentages(debate.id);
    const leadA = playerMap.get(debate.sideA.playerIds[0]);
    const leadB = playerMap.get(debate.sideB.playerIds[0]);
    const meta = DEBATE_CATEGORY_META[debate.category];

    setShareCardPayload({
      debateId: debate.id,
      categoryEn: meta.labelEn,
      categoryBn: meta.labelBn,
      titleEn: debate.titleEn,
      titleBn: debate.titleBn,
      questionEn: debate.questionEn,
      questionBn: debate.questionBn,
      sideANameEn: debate.sideA.nameEn,
      sideANameBn: debate.sideA.nameBn,
      sideAMetricEn: debate.sideA.keyMetricValueEn,
      sideAMetricBn: debate.sideA.keyMetricValueBn,
      sideAImageUrl: leadA?.imageUrl,
      sideADivision: debate.sideA.division,
      sideBNameEn: debate.sideB.nameEn,
      sideBNameBn: debate.sideB.nameBn,
      sideBMetricEn: debate.sideB.keyMetricValueEn,
      sideBMetricBn: debate.sideB.keyMetricValueBn,
      sideBImageUrl: leadB?.imageUrl,
      sideBDivision: debate.sideB.division,
      sideAPct: stats.sideAPct,
      sideBPct: stats.sideBPct,
      totalVotes: stats.total,
      userVote: localVotes[debate.id] || null,
    });
  };

  const renderSidePanel = (
    debate: CricketDebate,
    sideKey: DebateSideKey,
    side: DebateSide,
    pct: number,
    votes: number,
    totalVotes: number,
    isWomenDebate: boolean
  ) => {
    const userVote = localVotes[debate.id];
    const isPicked = userVote === sideKey;
    const isOtherPicked = Boolean(userVote && userVote !== sideKey);
    const isSubmitting = submittingMap[debate.id] === sideKey;

    const sideName = lang === 'bn' ? side.nameBn : side.nameEn;
    const tagline = lang === 'bn' ? side.taglineBn : side.taglineEn;
    const metricLabel = lang === 'bn' ? side.keyMetricLabelBn : side.keyMetricLabelEn;
    const metricValue = lang === 'bn' ? side.keyMetricValueBn : side.keyMetricValueEn;
    const casePoints = lang === 'bn' ? side.casePointsBn : side.casePointsEn;

    const sidePlayers = side.playerIds
      .map((id) => playerMap.get(id))
      .filter((p): p is Player => Boolean(p));

    const sideLabelText =
      sideKey === 'sideA'
        ? lang === 'bn'
          ? 'পক্ষ ক'
          : 'Side A'
        : lang === 'bn'
          ? 'পক্ষ খ'
          : 'Side B';

    const accentBorder = isPicked
      ? 'border-flag-500 dark:border-emerald-400 ring-1 ring-flag-500/30 dark:ring-emerald-400/30 bg-flag-50/40 dark:bg-emerald-950/25'
      : 'border-gray-200 dark:border-slate-800 bg-gray-50/60 dark:bg-slate-900/60';

    const metricAccent =
      sideKey === 'sideA'
        ? isWomenDebate
          ? 'text-rose-700 dark:text-rose-400'
          : 'text-flag-600 dark:text-emerald-400'
        : 'text-amber-700 dark:text-amber-400';

    const voteButtonClasses = isPicked
      ? 'bg-flag-600 dark:bg-emerald-600 text-white border-flag-600 dark:border-emerald-500 cursor-default'
      : isOtherPicked
        ? 'bg-white dark:bg-slate-900 text-gray-400 dark:text-slate-500 border-gray-200 dark:border-slate-800 cursor-not-allowed'
        : sideKey === 'sideA'
          ? isWomenDebate
            ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-600 cursor-pointer shadow-xs'
            : 'bg-flag-600 hover:bg-flag-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white border-flag-600 dark:border-emerald-600 cursor-pointer shadow-xs'
          : 'bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 border-amber-600 dark:border-amber-500 cursor-pointer shadow-xs';

    return (
      <div
        className={`rounded-2xl border p-5 sm:p-6 flex flex-col justify-between transition-all ${accentBorder}`}
      >
        <div>
          {/* Top Row: Side Tag & Headline Metric */}
          <div className="flex items-start justify-between gap-3 mb-3">
            <span className="text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400">
              {isPicked
                ? lang === 'bn'
                  ? `✓ আপনার রায় · ${sideLabelText}`
                  : `✓ Your Verdict · ${sideLabelText}`
                : sideLabelText}
            </span>
            <div className="text-right shrink-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500">
                {metricLabel}
              </div>
              <div className={`text-sm sm:text-base font-black tabular-nums ${metricAccent}`}>
                {metricValue}
              </div>
            </div>
          </div>

          {/* Side Title & Tagline */}
          <h3 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-slate-100 leading-tight">
            {sideName}
          </h3>
          <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-400 mt-1.5 leading-relaxed">
            {tagline}
          </p>

          {/* Key Players Portraits Strip */}
          {sidePlayers.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-200/80 dark:border-slate-800/80">
              <div className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-2.5">
                {lang === 'bn' ? 'মূল তারকারা' : 'Key Icons'}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {sidePlayers.map((player) => (
                  <Link
                    key={player.id}
                    to={`/players/${player.id}`}
                    className="group inline-flex items-center gap-2 pr-2.5 pl-1 py-1 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700/80 hover:border-flag-500 dark:hover:border-emerald-400 transition-colors"
                  >
                    <PlayerAvatar
                      name={player.knownAs}
                      imageUrl={player.imageUrl}
                      size="sm"
                      division={player.division}
                      className="w-8 h-8 text-[11px]"
                    />
                    <span className="text-xs font-bold text-gray-800 dark:text-slate-200 group-hover:text-flag-600 dark:group-hover:text-emerald-400 transition-colors">
                      {getLocalizedPlayerName(player, lang)}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Editorial Case Arguments */}
          <div className="mt-4 pt-4 border-t border-gray-200/80 dark:border-slate-800/80">
            <div className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-2.5">
              {lang === 'bn' ? 'পক্ষে মূল যুক্তি' : 'The Case For'}
            </div>
            <ul className="space-y-2">
              {casePoints.map((point, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-xs sm:text-sm text-gray-700 dark:text-slate-300 leading-relaxed"
                >
                  <span
                    className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                      sideKey === 'sideA'
                        ? isWomenDebate
                          ? 'bg-rose-500'
                          : 'bg-flag-500 dark:bg-emerald-400'
                        : 'bg-amber-500'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Vote Action & Share Readout */}
        <div className="mt-5 pt-4 border-t border-gray-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={Boolean(userVote) || Boolean(submittingMap[debate.id])}
            onClick={() => void handleVote(debate, sideKey)}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-all whitespace-nowrap shrink-0 ${voteButtonClasses}`}
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : isPicked ? (
              <Check className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Scale className="w-4 h-4" aria-hidden="true" />
            )}
            <span>
              {isPicked
                ? lang === 'bn'
                  ? 'ভোট গৃহীত'
                  : 'Verdict Cast'
                : sideKey === 'sideA'
                  ? lang === 'bn'
                    ? 'পক্ষ ক-কে ভোট দিন'
                    : 'Vote Side A'
                  : lang === 'bn'
                    ? 'পক্ষ খ-কে ভোট দিন'
                    : 'Vote Side B'}
            </span>
          </button>

          <div className="text-right tabular-nums">
            <div className={`text-lg sm:text-xl font-black leading-none ${metricAccent}`}>
              {formatNumber(pct, lang)}%
            </div>
            <div className="text-[11px] font-medium text-gray-500 dark:text-slate-400 mt-0.5">
              {totalVotes > 0
                ? lang === 'bn'
                  ? `${formatNumber(votes, 'bn')} ভোট`
                  : `${formatNumber(votes, 'en')} votes`
                : lang === 'bn'
                  ? 'প্রথম ভোট দিন'
                  : 'Be first to vote'}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 pb-20">
      <SEOHead
        title={
          lang === 'bn'
            ? 'সর্বকালের বিতর্ক মঞ্চ ও যুগের লড়াই | Cricketer.bd'
            : 'All-Time Debate Arena & Era Battle Hub | Cricketer.bd'
        }
        description={
          lang === 'bn'
            ? 'বাংলাদেশ ক্রিকেটের সেরা যুগ, তারকা বনাম তারকা, ঐতিহাসিক জয় ও নারী টাইগ্রেসদের অবিস্মরণীয় বিতর্কে লাইভ ভোট দিন এবং বাংলা-ইংরেজি PNG রায় কার্ড শেয়ার করুন।'
            : 'Settle Bangladesh cricket’s greatest all-time debates—Era Battles, Player Duels, Greatest Wins, and Tigresses Milestones—with live fan voting and shareable PNG Verdict Cards.'
        }
      />

      {/* Archival Editorial Hero */}
      <section className="relative bg-flag-600 dark:bg-[#03261d] text-white overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 35%, #FACC15 0%, transparent 45%), radial-gradient(circle at 85% 25%, #F42A41 0%, transparent 42%)',
          }}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-14 sm:pb-16 relative z-10">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-flag-gold-400 text-xs font-black uppercase tracking-[0.18em] mb-3">
              <Scale className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'bn'
                  ? 'বাংলাদেশ ক্রিকেট বিতর্ক ও যুগের লড়াই'
                  : 'Bangladesh Cricket Archival Showdowns'}
              </span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.08]">
              {lang === 'bn' ? (
                <>
                  সর্বকালের{' '}
                  <span className="text-flag-gold-400">বিতর্ক মঞ্চ</span>
                </>
              ) : (
                <>
                  All-Time{' '}
                  <span className="text-flag-gold-400">Debate Arena</span>
                </>
              )}
            </h1>
            <p className="mt-4 text-sm sm:text-base text-white/85 leading-relaxed max-w-2xl">
              {lang === 'bn'
                ? '২০০৭ বনাম ২০১৫ বিশ্বকাপ, তামিম বনাম মুশফিক, মাশরাফি বনাম সাকিব কিংবা নারী টাইগ্রেসদের সেরা অর্জন—প্রতিটি লড়াইয়ের পরিসংখ্যান ও যুক্তি দেখে লাইভ ভোট দিন এবং হোয়াটসঅ্যাপে আপনার PNG রায় কার্ড শেয়ার করুন।'
                : 'Weigh the stats, iconic stars, and editorial arguments behind Bangladesh cricket’s ten classic debates—from 2007 vs 2015 and Tamim vs Mushfiq to the Tigresses’ proudest triumphs—cast your live ballot, and share your bilingual PNG Verdict Card.'}
            </p>
          </div>

          {/* 3-Column Archival Ledger Stats */}
          <div className="mt-8 grid grid-cols-3 gap-3 sm:gap-5 max-w-2xl">
            <div className="rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15 px-4 py-3.5">
              <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-white/70">
                {lang === 'bn' ? 'মোট বিতর্ক' : 'Classic Debates'}
              </div>
              <div className="text-xl sm:text-3xl font-black text-white tabular-nums mt-1">
                {formatNumber(debates.length, lang)}
              </div>
            </div>

            <div className="rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15 px-4 py-3.5">
              <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-white/70">
                {lang === 'bn' ? 'ফ্যান ব্যালট' : 'Fan Ballots'}
              </div>
              <div className="text-xl sm:text-3xl font-black text-flag-gold-400 tabular-nums mt-1">
                {loadingVotes ? '—' : formatNumber(totalCommunityBallots, lang)}
              </div>
            </div>

            <div className="rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15 px-4 py-3.5">
              <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-white/70">
                {lang === 'bn' ? 'আপনার রায়' : 'Your Verdicts'}
              </div>
              <div className="text-xl sm:text-3xl font-black text-white tabular-nums mt-1">
                {formatNumber(settledByUserCount, lang)} / {formatNumber(debates.length, lang)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Toolbar */}
      <div className="sticky top-16 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-gray-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
              <button
                type="button"
                onClick={() => updateDebateParams({ cat: 'all' })}
                aria-pressed={category === 'all'}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all border whitespace-nowrap shrink-0 cursor-pointer ${
                  category === 'all'
                    ? 'bg-flag-600 dark:bg-emerald-600 text-white border-flag-600 dark:border-emerald-600 shadow-xs'
                    : 'bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-flag-500/60 dark:hover:border-emerald-500/60'
                }`}
              >
                {lang === 'bn' ? 'সব বিতর্ক' : 'All Debates'}{' '}
                <span className="opacity-75 tabular-nums">
                  ({formatNumber(categoryCounts.all, lang)})
                </span>
              </button>

              {CATEGORY_ORDER.map((cat) => {
                const meta = DEBATE_CATEGORY_META[cat];
                const isActive = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => updateDebateParams({ cat })}
                    aria-pressed={isActive}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all border whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? cat === 'tigresses'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                          : 'bg-flag-600 dark:bg-emerald-600 text-white border-flag-600 dark:border-emerald-600 shadow-xs'
                        : 'bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-flag-500/60 dark:hover:border-emerald-500/60'
                    }`}
                  >
                    {lang === 'bn' ? meta.labelBn : meta.labelEn}{' '}
                    <span className="opacity-75 tabular-nums">
                      ({formatNumber(categoryCounts[cat], lang)})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0 overflow-x-auto pb-0.5 sm:pb-0">
              <button
                type="button"
                onClick={() => updateDebateParams({ saved: !savedOnly })}
                aria-pressed={savedOnly}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-2 rounded-xl text-xs font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  savedOnly
                    ? 'bg-amber-500 text-slate-950 border-amber-500'
                    : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-amber-400'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {lang === 'bn'
                    ? `সংরক্ষিত (${formatNumber(savedDebateCount, 'bn')})`
                    : `Saved (${savedDebateCount})`}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  updateDebateParams({
                    consensus: consensusFilter === 'unvoted' ? 'all' : 'unvoted',
                  })
                }
                aria-pressed={consensusFilter === 'unvoted'}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-2 rounded-xl text-xs font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  consensusFilter === 'unvoted'
                    ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 border-gray-900 dark:border-slate-100'
                    : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-400 dark:hover:border-slate-500'
                }`}
              >
                <Filter className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{lang === 'bn' ? 'অবশিষ্ট ভোট' : 'Unvoted'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  updateDebateParams({
                    consensus: consensusFilter === 'voted' ? 'all' : 'voted',
                  })
                }
                aria-pressed={consensusFilter === 'voted'}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-2 rounded-xl text-xs font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  consensusFilter === 'voted'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-emerald-500'
                }`}
              >
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{lang === 'bn' ? 'আমার রায়' : 'My Votes'}</span>
              </button>
            </div>
          </div>

          {/* Personal Verdict Progress Bar + Next Unvoted Quick Jump */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="flex-1 min-w-[160px] flex items-center gap-2.5">
              <div className="flex-1 h-2 rounded-full bg-gray-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-flag-500 dark:bg-emerald-500 transition-all duration-500"
                  style={{ width: `${verdictProgressPct}%` }}
                />
              </div>
              <span className="text-[11px] font-bold text-gray-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                {lang === 'bn'
                  ? `${formatNumber(settledByUserCount, 'bn')}/${formatNumber(debates.length, 'bn')} রায় সম্পন্ন`
                  : `${settledByUserCount}/${debates.length} settled`}
              </span>
            </div>
            {nextUnvotedDebate && (
              <button
                type="button"
                onClick={handleJumpToNextUnvoted}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{lang === 'bn' ? 'পরবর্তী অবশিষ্ট বিতর্ক' : 'Next Unvoted'}</span>
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'খেলোয়াড়, যুগ বা বিতর্কের নাম খুঁজুন...'
                    : 'Search debates by player, era, or topic...'
                }
                className="w-full pl-9 pr-8 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs sm:text-sm text-gray-900 dark:text-slate-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-flag-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={lang === 'bn' ? 'সার্চ মুছুন' : 'Clear search'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                value={sortBy}
                onChange={(e) => updateDebateParams({ sort: e.target.value as DebateSort })}
                aria-label={lang === 'bn' ? 'বিতর্ক সাজান' : 'Sort debates'}
                className="min-h-[38px] px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-flag-500 cursor-pointer"
              >
                <option value="curated">{lang === 'bn' ? 'সম্পাদনা ক্রম' : 'Curated Order'}</option>
                <option value="most-voted">{lang === 'bn' ? 'সর্বাধিক ভোট' : 'Most Ballots'}</option>
                <option value="least-voted">{lang === 'bn' ? 'সবচেয়ে কম ভোট' : 'Needs Votes'}</option>
                <option value="closest">{lang === 'bn' ? 'হাড্ডাহাড্ডি লড়াই' : 'Closest Race'}</option>
                <option value="decisive">{lang === 'bn' ? 'একতরফা রায়' : 'Most Decisive'}</option>
              </select>

              <span className="text-xs font-bold text-gray-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                {formatNumber(filteredDebates.length, lang)}/{formatNumber(debates.length, lang)}
              </span>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    updateDebateParams({ cat: 'all', consensus: 'all', saved: false, sort: 'curated' });
                  }}
                  className="text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
                >
                  {lang === 'bn' ? 'রিসেট' : 'Reset'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Debate Cards Feed */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6 sm:space-y-8">
        {/* You vs Community Alignment Comparison Strip (zero-Firestore) */}
        {userAlignmentStats.voted > 0 && (
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <div className="text-[11px] font-black uppercase tracking-[0.14em] text-flag-600 dark:text-emerald-400">
                  {lang === 'bn' ? 'আপনি বনাম কমিউনিটি' : 'You vs Community'}
                </div>
                <p className="text-xs sm:text-sm font-bold text-gray-900 dark:text-slate-100 mt-0.5 tabular-nums">
                  {userAlignmentStats.compared > 0
                    ? lang === 'bn'
                      ? `${formatNumber(userAlignmentStats.agreementPct, 'bn')}% ক্ষেত্রে সংখ্যাগরিষ্ঠের সঙ্গে একমত (${formatNumber(userAlignmentStats.majority, 'bn')} মিল · ${formatNumber(userAlignmentStats.underdog, 'bn')} ভিন্নমত)`
                      : `${userAlignmentStats.agreementPct}% aligned with the majority (${userAlignmentStats.majority} majority · ${userAlignmentStats.underdog} bold picks)`
                    : lang === 'bn'
                      ? `${formatNumber(userAlignmentStats.voted, 'bn')}টি রায় দেওয়া হয়েছে (সবগুলো সমানে সমান)`
                      : `${userAlignmentStats.voted} verdict${userAlignmentStats.voted === 1 ? '' : 's'} cast (currently tied)`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', en: 'All', bn: 'সব' },
                    {
                      id: 'majority',
                      en: `Majority (${userAlignmentStats.majority})`,
                      bn: `সংখ্যাগরিষ্ঠ (${formatNumber(userAlignmentStats.majority, 'bn')})`,
                    },
                    {
                      id: 'underdog',
                      en: `Bold Picks (${userAlignmentStats.underdog})`,
                      bn: `ভিন্নমত (${formatNumber(userAlignmentStats.underdog, 'bn')})`,
                    },
                  ] as const
                ).map((chip) => {
                  const active = consensusFilter === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() =>
                        updateDebateParams({
                          consensus: active ? 'all' : chip.id,
                        })
                      }
                      aria-pressed={active}
                      className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                        active
                          ? 'bg-flag-600 dark:bg-emerald-600 text-white border-flag-600 dark:border-emerald-600'
                          : 'bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-flag-500'
                      }`}
                    >
                      {lang === 'bn' ? chip.bn : chip.en}
                    </button>
                  );
                })}
              </div>
            </div>
            {userAlignmentStats.compared > 0 && (
              <div className="h-2 w-full rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden flex">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${userAlignmentStats.agreementPct}%` }}
                />
                <div
                  className="h-full bg-amber-400 transition-all duration-300"
                  style={{ width: `${Math.max(0, 100 - userAlignmentStats.agreementPct)}%` }}
                />
              </div>
            )}
          </section>
        )}

        {/* Quick-Jump Debate Chips */}
        {filteredDebates.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {filteredDebates.map((d) => {
              const voted = Boolean(localVotes[d.id]);
              return (
                <a
                  key={`jump-${d.id}`}
                  href={`#${d.id}`}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap shrink-0 transition-colors ${
                    voted
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                      : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-800 text-gray-700 dark:text-slate-300 hover:border-flag-500'
                  }`}
                >
                  {voted && <Check className="w-3 h-3 shrink-0" aria-hidden="true" />}
                  <span>{lang === 'bn' ? d.titleBn : d.titleEn}</span>
                </a>
              );
            })}
          </div>
        )}

        {filteredDebates.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-10 text-center">
            <Trophy className="w-10 h-10 text-flag-gold-500 mx-auto mb-3" aria-hidden="true" />
            <h2 className="text-lg font-black text-gray-900 dark:text-slate-100">
              {searchQuery.trim()
                ? lang === 'bn'
                  ? 'এই সার্চে কোনো বিতর্ক পাওয়া যায়নি।'
                  : 'No debates match your search.'
                : lang === 'bn'
                  ? 'এই ফিল্টারে কোনো বিতর্ক পাওয়া যায়নি।'
                  : 'No debates match this filter view.'}
            </h2>
            <p className="text-sm text-gray-600 dark:text-slate-400 mt-1.5">
              {lang === 'bn'
                ? 'সব বিতর্কের ফলাফল ও PNG রায় কার্ড দেখতে ফিল্টার রিসেট করুন।'
                : 'Reset filters to revisit live community percentages and share your PNG Verdict Cards.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                updateDebateParams({ cat: 'all', consensus: 'all', saved: false, sort: 'curated' });
              }}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              <span>{lang === 'bn' ? 'সব বিতর্ক দেখুন' : 'Show All Debates'}</span>
            </button>
          </div>
        ) : (
          filteredDebates.map((debate, idx) => {
            const stats = getDebatePercentages(debate.id);
            const meta = DEBATE_CATEGORY_META[debate.category];
            const isWomenDebate =
              debate.sideA.division === 'women' && debate.sideB.division === 'women';
            const debateIndex = debates.findIndex((d) => d.id === debate.id) + 1;
            const userVote = localVotes[debate.id];

            return (
              <article
                key={debate.id}
                id={debate.id}
                className="scroll-mt-32 rounded-3xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden"
              >
                {/* Debate Header */}
                <div className="px-5 sm:px-8 pt-6 pb-5 border-b border-gray-100 dark:border-slate-800/90">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2.5 text-[11px] font-black uppercase tracking-[0.16em]">
                      <span className="text-gray-400 dark:text-slate-500 tabular-nums">
                        #{String(debateIndex).padStart(2, '0')}
                      </span>
                      <span className="text-gray-300 dark:text-slate-700" aria-hidden="true">
                        /
                      </span>
                      <span
                        className={
                          isWomenDebate
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-flag-600 dark:text-emerald-400'
                        }
                      >
                        {lang === 'bn' ? meta.labelBn : meta.labelEn}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-gray-500 dark:text-slate-400 tabular-nums">
                        <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {lang === 'bn'
                            ? `${formatNumber(stats.total, 'bn')} ফ্যান ভোট`
                            : `${formatNumber(stats.total, 'en')} ballots cast`}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleDebateSaved(debate.id)}
                        aria-pressed={isDebateSaved(debate.id)}
                        aria-label={
                          isDebateSaved(debate.id)
                            ? lang === 'bn'
                              ? 'বুকমার্ক সরান'
                              : 'Remove bookmark'
                            : lang === 'bn'
                              ? 'বিতর্কটি সংরক্ষণ করুন'
                              : 'Save debate'
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                          isDebateSaved(debate.id)
                            ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                            : 'bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-500 dark:text-slate-400 hover:border-amber-400'
                        }`}
                      >
                        <Bookmark
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isDebateSaved(debate.id) ? 'fill-amber-500 text-amber-500' : ''
                          }`}
                          aria-hidden="true"
                        />
                        <span className="hidden sm:inline">
                          {isDebateSaved(debate.id)
                            ? lang === 'bn'
                              ? 'সংরক্ষিত'
                              : 'Saved'
                            : lang === 'bn'
                              ? 'সেভ'
                              : 'Save'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <h2 className="text-xl sm:text-2xl lg:text-[1.7rem] font-black text-gray-900 dark:text-slate-100 tracking-tight leading-snug">
                    {lang === 'bn' ? debate.titleBn : debate.titleEn}
                  </h2>
                  <p className="mt-1.5 text-sm text-gray-600 dark:text-slate-400">
                    {lang === 'bn' ? debate.questionBn : debate.questionEn}
                  </p>
                </div>

                {/* Head-to-Head Comparison Grid */}
                <div className="p-5 sm:p-8">
                  <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-7">
                    {renderSidePanel(
                      debate,
                      'sideA',
                      debate.sideA,
                      stats.sideAPct,
                      stats.sideAVotes,
                      stats.total,
                      isWomenDebate
                    )}

                    {/* Centered VS Crest on desktop */}
                    <div
                      className="hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-slate-950 dark:bg-slate-950 border-2 border-flag-gold-400 text-flag-gold-400 font-black text-xs items-center justify-center shadow-md pointer-events-none"
                      aria-hidden="true"
                    >
                      VS
                    </div>

                    {renderSidePanel(
                      debate,
                      'sideB',
                      debate.sideB,
                      stats.sideBPct,
                      stats.sideBVotes,
                      stats.total,
                      isWomenDebate
                    )}
                  </div>

                  {/* Live Tug-of-War Community Meter */}
                  <div className="mt-6 pt-5 border-t border-gray-100 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold mb-2">
                      <span
                        className={`truncate ${
                          isWomenDebate
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-flag-700 dark:text-emerald-400'
                        }`}
                      >
                        {lang === 'bn' ? debate.sideA.nameBn : debate.sideA.nameEn} ·{' '}
                        <span className="tabular-nums font-black">
                          {formatNumber(stats.sideAPct, lang)}%
                        </span>
                      </span>
                      <span className="text-amber-700 dark:text-amber-400 truncate text-right">
                        <span className="tabular-nums font-black">
                          {formatNumber(stats.sideBPct, lang)}%
                        </span>{' '}
                        · {lang === 'bn' ? debate.sideB.nameBn : debate.sideB.nameEn}
                      </span>
                    </div>

                    <div
                      className="h-3.5 w-full rounded-full overflow-hidden flex bg-gray-200 dark:bg-slate-800"
                      role="img"
                      aria-label={`${debate.sideA.nameEn} ${stats.sideAPct}% vs ${debate.sideB.nameEn} ${stats.sideBPct}%`}
                    >
                      <div
                        className={`h-full transition-all duration-500 ${
                          isWomenDebate
                            ? 'bg-rose-500 dark:bg-rose-500'
                            : 'bg-flag-500 dark:bg-emerald-500'
                        }`}
                        style={{ width: `${stats.sideAPct}%` }}
                      />
                      <div
                        className="h-full bg-amber-500 dark:bg-amber-400 transition-all duration-500"
                        style={{ width: `${stats.sideBPct}%` }}
                      />
                    </div>

                    {/* Bottom Action Strip */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-3">
                        {stats.total > 0 && (() => {
                          const margin = Math.abs(stats.sideAPct - stats.sideBPct);
                          const isTied = stats.sideAVotes === stats.sideBVotes;
                          const leading: DebateSideKey = stats.sideAVotes > stats.sideBVotes ? 'sideA' : 'sideB';
                          const agreed = userVote && !isTied ? userVote === leading : null;
                          return (
                            <span
                              className={`text-[11px] font-bold px-2.5 py-1 rounded-lg tabular-nums ${
                                margin <= 10
                                  ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                                  : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300'
                              }`}
                            >
                              {isTied
                                ? lang === 'bn'
                                  ? 'সমানে সমান লড়াই'
                                  : 'Deadlock'
                                : lang === 'bn'
                                  ? `${margin <= 10 ? 'হাড্ডাহাড্ডি' : 'ব্যবধান'} ${formatNumber(margin, 'bn')}%`
                                  : `${margin <= 10 ? 'Close' : 'Lead'} +${margin}%`}
                              {agreed !== null && (
                                <span className="ml-1.5 opacity-85">
                                  ·{' '}
                                  {agreed
                                    ? lang === 'bn'
                                      ? 'সংখ্যাগরিষ্ঠের পক্ষে'
                                      : 'With majority'
                                    : lang === 'bn'
                                      ? 'ভিন্নমত'
                                      : 'Bold pick'}
                                </span>
                              )}
                            </span>
                          );
                        })()}
                        {debate.sideA.playerIds[0] &&
                          debate.sideB.playerIds[0] &&
                          debate.sideA.playerIds[0] !== debate.sideB.playerIds[0] && (
                            <Link
                              to={`/compare?a=${encodeURIComponent(debate.sideA.playerIds[0])}&b=${encodeURIComponent(debate.sideB.playerIds[0])}`}
                              className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors whitespace-nowrap"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>{lang === 'bn' ? 'পরিসংখ্যান তুলনা' : 'Compare Stats'}</span>
                            </Link>
                          )}
                        {debate.exploreLink && (
                          <Link
                            to={debate.exploreLink.to}
                            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-flag-600 dark:text-emerald-400 hover:underline"
                          >
                            <span>
                              {lang === 'bn'
                                ? debate.exploreLink.labelBn
                                : debate.exploreLink.labelEn}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </Link>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => openVerdictCard(debate)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-900 dark:bg-slate-800 hover:bg-black dark:hover:bg-slate-700 text-white text-xs font-bold border border-transparent dark:border-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <ImageDown className="w-4 h-4 text-flag-gold-400 shrink-0" aria-hidden="true" />
                        <span>
                          {lang === 'bn' ? 'রায় কার্ড (PNG)' : 'Verdict Card (PNG)'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Subtle divider accessibility hint for first featured card */}
                {idx === 0 && !userVote && (
                  <div className="px-5 sm:px-8 py-3 bg-gray-50 dark:bg-slate-800/50 border-t border-gray-100 dark:border-slate-800 flex items-center gap-2 text-xs text-gray-600 dark:text-slate-400">
                    <Sparkles className="w-3.5 h-3.5 text-flag-gold-500 shrink-0" aria-hidden="true" />
                    <span>
                      {lang === 'bn'
                        ? 'কোনো লগইন ছাড়াই সরাসরি ভোট দিন — সব ফ্যানের ভোট রিয়েল-টাইমে যুক্ত হয়।'
                        : 'No sign-in required—cast your ballot directly and watch live community verdicts update.'}
                    </span>
                  </div>
                )}
              </article>
            );
          })
        )}

        {/* Cross-Hub Archival Footer Strip */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-black uppercase tracking-widest text-flag-600 dark:text-emerald-400">
              {lang === 'bn' ? 'আরও গভীরে যান' : 'Settle With Numbers'}
            </div>
            <h2 className="text-lg sm:text-xl font-black text-gray-900 dark:text-slate-100 mt-1">
              {lang === 'bn'
                ? 'পরিসংখ্যান দিয়ে বিতর্ক যাচাই করতে চান?'
                : 'Want to back your take with official career numbers?'}
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-400 mt-1">
              {lang === 'bn'
                ? 'খেলোয়াড় তুলনা টুল, রেকর্ড বুক অথবা ঐতিহাসিক ম্যাচ স্কোরকার্ডে গিয়ে তথ্য যাচাই করুন।'
                : 'Head to Player Comparison, the Bangladesh Record Book, or the Historic Scorecards Vault.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/compare"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <span>{lang === 'bn' ? 'খেলোয়াড় তুলনা' : 'Compare Players'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              to="/records"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-900 dark:text-slate-100 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <span>{lang === 'bn' ? 'রেকর্ড বুক' : 'Record Book'}</span>
            </Link>
          </div>
        </section>
      </main>

      {shareCardPayload && (
        <StatCardModal
          isOpen={Boolean(shareCardPayload)}
          onClose={() => setShareCardPayload(null)}
          mode="debate"
          debate={shareCardPayload}
        />
      )}
    </div>
  );
}
