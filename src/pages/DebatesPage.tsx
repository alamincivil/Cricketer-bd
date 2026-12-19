import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Filter,
  ImageDown,
  Loader2,
  Scale,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTrackEvent } from '../hooks/useTrackEvent';
import { formatNumber, getLocalizedPlayerName } from '../i18n/translations';
import {
  CRICKET_DEBATES,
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
import { Player } from '../types/player';
import { DebateVerdictCardPayload } from '../utils/statCardCanvas';
import PlayerAvatar from '../components/PlayerAvatar';
import SEOHead from '../components/SEOHead';
import StatCardModal from '../components/StatCardModal';

type CategoryFilter = 'all' | DebateCategory;

const CATEGORY_ORDER: DebateCategory[] = [
  'era-battles',
  'player-duels',
  'greatest-wins',
  'tigresses',
];

export default function DebatesPage() {
  const { lang } = useLanguage();
  const { players } = useData();
  const { track } = useTrackEvent();
  const location = useLocation();

  const [category, setCategory] = useState<CategoryFilter>('all');
  const [unvotedOnly, setUnvotedOnly] = useState(false);
  const [tallies, setTallies] = useState<Record<string, DebateVoteTally>>({});
  const [loadingVotes, setLoadingVotes] = useState(true);
  const [localVotes, setLocalVotes] = useState<Record<string, DebateSideKey>>(() =>
    loadLocalDebateVotes()
  );
  const [submittingMap, setSubmittingMap] = useState<Record<string, DebateSideKey | null>>({});
  const [shareCardPayload, setShareCardPayload] = useState<DebateVerdictCardPayload | null>(null);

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
      all: CRICKET_DEBATES.length,
      'era-battles': 0,
      'player-duels': 0,
      'greatest-wins': 0,
      tigresses: 0,
    };
    CRICKET_DEBATES.forEach((d) => {
      counts[d.category] += 1;
    });
    return counts;
  }, []);

  const filteredDebates = useMemo(() => {
    return CRICKET_DEBATES.filter((debate) => {
      if (category !== 'all' && debate.category !== category) return false;
      if (unvotedOnly && localVotes[debate.id]) return false;
      return true;
    });
  }, [category, unvotedOnly, localVotes]);

  const totalCommunityBallots = useMemo(() => {
    return Object.values(tallies).reduce(
      (sum, t) => sum + t.sideAVotes + t.sideBVotes,
      0
    );
  }, [tallies]);

  const settledByUserCount = useMemo(() => {
    return CRICKET_DEBATES.filter((d) => Boolean(localVotes[d.id])).length;
  }, [localVotes]);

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
                {formatNumber(CRICKET_DEBATES.length, lang)}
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
                {formatNumber(settledByUserCount, lang)} / {formatNumber(CRICKET_DEBATES.length, lang)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Toolbar */}
      <div className="sticky top-16 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-gray-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
            <button
              type="button"
              onClick={() => setCategory('all')}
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
                  onClick={() => setCategory(cat)}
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

          <button
            type="button"
            onClick={() => setUnvotedOnly((prev) => !prev)}
            aria-pressed={unvotedOnly}
            className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              unvotedOnly
                ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 border-gray-900 dark:border-slate-100'
                : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-400 dark:hover:border-slate-500'
            }`}
          >
            <Filter className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{lang === 'bn' ? 'শুধু অবশিষ্ট ভোট' : 'Unvoted Only'}</span>
          </button>
        </div>
      </div>

      {/* Debate Cards Feed */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {filteredDebates.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-10 text-center">
            <Trophy className="w-10 h-10 text-flag-gold-500 mx-auto mb-3" aria-hidden="true" />
            <h2 className="text-lg font-black text-gray-900 dark:text-slate-100">
              {lang === 'bn'
                ? 'এই বিভাগের সব বিতর্কে আপনার ভোট দেওয়া হয়ে গেছে!'
                : 'You have settled every debate in this view!'}
            </h2>
            <p className="text-sm text-gray-600 dark:text-slate-400 mt-1.5">
              {lang === 'bn'
                ? 'সব বিতর্কের ফলাফল ও PNG রায় কার্ড দেখতে ফিল্টার বন্ধ করুন।'
                : 'Show all debates to revisit live community percentages and share your PNG Verdict Cards.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                setUnvotedOnly(false);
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
            const debateIndex = CRICKET_DEBATES.findIndex((d) => d.id === debate.id) + 1;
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

                    <div className="flex items-center gap-1.5 text-xs font-bold text-gray-500 dark:text-slate-400 tabular-nums">
                      <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {lang === 'bn'
                          ? `${formatNumber(stats.total, 'bn')} ফ্যান ভোট`
                          : `${formatNumber(stats.total, 'en')} ballots cast`}
                      </span>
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
                        {userVote && (
                          <span className="text-xs font-medium text-gray-500 dark:text-slate-400">
                            {lang === 'bn'
                              ? 'আপনার রায় সংরক্ষিত হয়েছে — কার্ড ডাউনলোড করে বন্ধুদের চ্যালেঞ্জ করুন।'
                              : 'Your verdict is locked in—share your PNG card to challenge friends.'}
                          </span>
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
