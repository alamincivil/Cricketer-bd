import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookMarked,
  Check,
  Flame,
  ImageDown,
  Loader2,
  Radar,
  Shield,
  Target,
  Trophy,
  Users,
  Vote,
  Zap,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import PlayerAvatar from '../components/PlayerAvatar';
import StatCardModal from '../components/StatCardModal';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  getLocalizedPlayerName,
  localizeStatFigure,
  translateFormat,
} from '../i18n/translations';
import { getPlayerDivision } from '../services/players';
import { Player } from '../types/player';
import {
  ActiveMilestoneWatchItem,
  LANDMARK_RECORDS,
  LandmarkCategory,
  LandmarkRecord,
  OPPONENT_HEAD_TO_HEAD,
  OpponentHeadToHead,
  PARTNERSHIP_RECORDS,
  PartnershipRecord,
  UNBREAKABLE_RECORD_BALLOT,
  UnbreakableRecordBallotItem,
  computeActiveMilestoneWatch,
} from '../data/recordsBook';
import {
  RecordVoteId,
  castRecordVote,
  fetchRecordVoteTallies,
  getSavedLocalRecordVote,
} from '../services/recordVotes';
import { RecordBookCardPayload } from '../utils/statCardCanvas';

type SectionTab = 'all' | 'milestones' | 'partnerships' | 'landmarks' | 'h2h' | 'vote';
type PartnershipFilter = 'All' | 'Test' | 'ODI' | 'T20I' | 'Women';
type LandmarkFilter = 'all' | LandmarkCategory;
type H2HFormatFilter = 'All' | 'Test' | 'ODI' | 'T20I';
type MilestoneDivisionFilter = 'all' | 'men' | 'women';

function getFormatLabel(format: string, lang: 'en' | 'bn'): string {
  if (format === 'Test' || format === 'ODI' || format === 'T20I') {
    return translateFormat(format, lang);
  }
  if (format === 'Women') {
    return lang === 'bn' ? 'নারী আন্তর্জাতিক' : "Women's Int'l";
  }
  if (format === 'International') {
    return lang === 'bn' ? 'সব ফরম্যাট' : 'All Formats';
  }
  return format;
}

function getMetricLabel(metric: ActiveMilestoneWatchItem['metric'], lang: 'en' | 'bn'): string {
  switch (metric) {
    case 'runs':
      return lang === 'bn' ? 'রান' : 'Runs';
    case 'wickets':
      return lang === 'bn' ? 'উইকেট' : 'Wickets';
    case 'matches':
      return lang === 'bn' ? 'ম্যাচ' : 'Matches';
    case 'hundreds':
      return lang === 'bn' ? 'সেঞ্চুরি' : 'Centuries';
  }
}

function getLandmarkCategoryLabel(cat: LandmarkCategory, lang: 'en' | 'bn'): string {
  switch (cat) {
    case 'fastest':
      return lang === 'bn' ? 'দ্রুততম রেকর্ড' : 'Fastest Records';
    case 'team-total':
      return lang === 'bn' ? 'দলীয় রেকর্ড' : 'Team Totals';
    case 'bowling':
      return lang === 'bn' ? 'বোলিং কীর্তি' : 'Bowling Feats';
    case 'women':
      return lang === 'bn' ? 'নারী ক্রিকেট কীর্তি' : "Women's Landmarks";
  }
}

export default function RecordsPage() {
  const { players } = useData();
  const { lang } = useLanguage();

  const [activeSection, setActiveSection] = useState<SectionTab>('all');
  const [partnershipFilter, setPartnershipFilter] = useState<PartnershipFilter>('All');
  const [landmarkFilter, setLandmarkFilter] = useState<LandmarkFilter>('all');
  const [h2hFormat, setH2HFormat] = useState<H2HFormatFilter>('All');
  const [selectedOpponentId, setSelectedOpponentId] = useState<string>(OPPONENT_HEAD_TO_HEAD[0].id);
  const [milestoneDivision, setMilestoneDivision] = useState<MilestoneDivisionFilter>('all');

  // Share Card Modal state
  const [activeShareCard, setActiveShareCard] = useState<RecordBookCardPayload | null>(null);

  // Live Firestore Unbreakable Record Vote state
  const [voteTallies, setVoteTallies] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const item of UNBREAKABLE_RECORD_BALLOT) {
      initial[item.id] = 0;
    }
    return initial;
  });
  const [loadingVotes, setLoadingVotes] = useState(true);
  const [votedId, setVotedId] = useState<RecordVoteId | null>(() => getSavedLocalRecordVote());
  const [submittingVoteId, setSubmittingVoteId] = useState<RecordVoteId | null>(null);
  const [voteFeedback, setVoteFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingVotes(true);
    fetchRecordVoteTallies()
      .then((tallies) => {
        if (active) setVoteTallies(tallies);
      })
      .finally(() => {
        if (active) setLoadingVotes(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const playerMap = useMemo(() => {
    const map = new Map<string, Player>();
    players.forEach((p) => map.set(p.id, p));
    return map;
  }, [players]);

  const liveMilestones = useMemo(() => {
    const items = computeActiveMilestoneWatch(players);
    if (milestoneDivision === 'all') return items;
    return items.filter((item) => getPlayerDivision(item.player) === milestoneDivision);
  }, [players, milestoneDivision]);

  const filteredPartnerships = useMemo(() => {
    if (partnershipFilter === 'All') return PARTNERSHIP_RECORDS;
    if (partnershipFilter === 'Women') {
      return PARTNERSHIP_RECORDS.filter((p) => p.division === 'women');
    }
    return PARTNERSHIP_RECORDS.filter(
      (p) => p.division === 'men' && p.format === partnershipFilter
    );
  }, [partnershipFilter]);

  const filteredLandmarks = useMemo(() => {
    if (landmarkFilter === 'all') return LANDMARK_RECORDS;
    return LANDMARK_RECORDS.filter((r) => r.category === landmarkFilter);
  }, [landmarkFilter]);

  const selectedOpponent = useMemo(
    () => OPPONENT_HEAD_TO_HEAD.find((o) => o.id === selectedOpponentId) || OPPONENT_HEAD_TO_HEAD[0],
    [selectedOpponentId]
  );

  const totalVotes = useMemo(
    () => Object.values(voteTallies).reduce((sum, count) => sum + count, 0),
    [voteTallies]
  );

  const leadingVoteId = useMemo(() => {
    if (totalVotes === 0) return null;
    let bestId: string | null = null;
    let bestCount = -1;
    for (const item of UNBREAKABLE_RECORD_BALLOT) {
      const count = voteTallies[item.id] ?? 0;
      if (count > bestCount) {
        bestCount = count;
        bestId = item.id;
      }
    }
    return bestId;
  }, [voteTallies, totalVotes]);

  const handleCastVote = async (recordId: RecordVoteId) => {
    if (votedId || submittingVoteId) return;
    setSubmittingVoteId(recordId);
    setVoteFeedback(null);

    // Optimistic update
    setVoteTallies((prev) => ({
      ...prev,
      [recordId]: (prev[recordId] ?? 0) + 1,
    }));

    try {
      const updatedCount = await castRecordVote(recordId);
      setVoteTallies((prev) => ({
        ...prev,
        [recordId]: Math.max(prev[recordId] ?? 0, updatedCount),
      }));
      setVotedId(recordId);
      setVoteFeedback(
        lang === 'bn'
          ? 'আপনার ভোট সফলভাবে রেকর্ড করা হয়েছে! চাইলে আপনার পছন্দের রেকর্ডটি কার্ড হিসেবে শেয়ার করুন।'
          : 'Your vote has been recorded live! Share your pick as a bilingual PNG card.'
      );
    } catch {
      // Revert optimistic increment on failure
      setVoteTallies((prev) => ({
        ...prev,
        [recordId]: Math.max(0, (prev[recordId] ?? 1) - 1),
      }));
      setVoteFeedback(
        lang === 'bn'
          ? 'ভোট সংরক্ষণ করা যায়নি। অনুগ্রহ করে একটু পর আবার চেষ্টা করুন।'
          : 'Could not submit your vote right now. Please try again shortly.'
      );
    } finally {
      setSubmittingVoteId(null);
    }
  };

  // Card payload builders for WhatsApp / Facebook PNG sharing
  const openPartnershipCard = (rec: PartnershipRecord) => {
    const figureStr = `${rec.runs}${rec.unbroken ? '*' : ''}`;
    setActiveShareCard({
      id: `partnership-${rec.id}`,
      categoryLabelEn: rec.division === 'women' ? "Women's Partnership" : 'Highest Partnership',
      categoryLabelBn: rec.division === 'women' ? 'নারী জুটি রেকর্ড' : 'সর্বোচ্চ জুটি রেকর্ড',
      formatLabelEn: rec.format,
      formatLabelBn: translateFormat(rec.format, 'bn'),
      figure: figureStr,
      figureLabelEn: `${rec.wicket} Stand`,
      figureLabelBn: `${rec.wicketBn} জুটি`,
      titleEn: `${figureStr} Runs for the ${rec.wicket}`,
      titleBn: `${rec.wicketBn} জুটিতে ${localizeStatFigure(figureStr, 'bn')} রান`,
      holderEn: rec.battersEn,
      holderBn: rec.battersBn,
      metaLineEn: `vs ${rec.opponentEn} · ${rec.venueEn} · ${rec.year}`,
      metaLineBn: `প্রতিপক্ষ ${rec.opponentBn} · ${rec.venueBn} · ${formatNumber(rec.year, 'bn')}`,
      contextEn: rec.contextEn,
      contextBn: rec.contextBn,
      accentTone: rec.division === 'women' ? 'crimson' : 'gold',
    });
  };

  const openLandmarkCard = (rec: LandmarkRecord) => {
    setActiveShareCard({
      id: `landmark-${rec.id}`,
      categoryLabelEn: getLandmarkCategoryLabel(rec.category, 'en'),
      categoryLabelBn: getLandmarkCategoryLabel(rec.category, 'bn'),
      formatLabelEn: getFormatLabel(rec.format, 'en'),
      formatLabelBn: getFormatLabel(rec.format, 'bn'),
      figure: rec.figure,
      figureLabelEn: rec.figureLabelEn,
      figureLabelBn: rec.figureLabelBn,
      titleEn: rec.titleEn,
      titleBn: rec.titleBn,
      holderEn: rec.holderEn,
      holderBn: rec.holderBn,
      metaLineEn: `vs ${rec.opponentEn} · ${rec.venueEn} · ${rec.year}`,
      metaLineBn: `প্রতিপক্ষ ${rec.opponentBn} · ${rec.venueBn} · ${formatNumber(rec.year, 'bn')}`,
      contextEn: rec.contextEn,
      contextBn: rec.contextBn,
      accentTone: rec.category === 'women' ? 'crimson' : rec.category === 'fastest' ? 'gold' : 'emerald',
    });
  };

  const openMilestoneCard = (item: ActiveMilestoneWatchItem) => {
    const nameEn = getLocalizedPlayerName(item.player, 'en');
    const nameBn = getLocalizedPlayerName(item.player, 'bn');
    const metricEn = getMetricLabel(item.metric, 'en');
    const metricBn = getMetricLabel(item.metric, 'bn');
    const fmtEn = getFormatLabel(item.format, 'en');
    const fmtBn = getFormatLabel(item.format, 'bn');

    setActiveShareCard({
      id: `milestone-${item.id}`,
      categoryLabelEn: 'Live Milestone Radar',
      categoryLabelBn: 'লাইভ মাইলফলক রাডার',
      formatLabelEn: fmtEn,
      formatLabelBn: fmtBn,
      figure: `${item.remaining}`,
      figureLabelEn: `${metricEn} To Reach ${item.target.toLocaleString()}`,
      figureLabelBn: `${formatNumber(item.target, 'bn')} ${metricBn}-এ বাকি`,
      titleEn: `${nameEn} Chasing ${item.target.toLocaleString()} ${fmtEn} ${metricEn}`,
      titleBn: `${formatNumber(item.target, 'bn')} ${fmtBn} ${metricBn}-এর দোরগোড়ায় ${nameBn}`,
      holderEn: `${item.current.toLocaleString()} / ${item.target.toLocaleString()} ${metricEn}`,
      holderBn: `${formatNumber(item.current, 'bn')} / ${formatNumber(item.target, 'bn')} ${metricBn}`,
      metaLineEn: `Active Bangladesh International · ${item.progressPct}% Complete`,
      metaLineBn: `বর্তমান বাংলাদেশ আন্তর্জাতিক তারকা · ${formatNumber(item.progressPct, 'bn')}% সম্পন্ন`,
      contextEn: `Only ${item.remaining.toLocaleString()} more ${metricEn.toLowerCase()} needed in ${fmtEn} cricket to join Bangladesh’s milestone club.`,
      contextBn: `${fmtBn} ক্রিকেটে বাংলাদেশের এই ঐতিহাসিক মাইলফলক ছুঁতে আর মাত্র ${formatNumber(item.remaining, 'bn')} ${metricBn} প্রয়োজন।`,
      accentTone: getPlayerDivision(item.player) === 'women' ? 'crimson' : 'gold',
      progressPct: item.progressPct,
      progressLabelEn: `${item.progressPct}% towards ${item.target.toLocaleString()} ${metricEn}`,
      progressLabelBn: `${formatNumber(item.target, 'bn')} ${metricBn}-এর পথে ${formatNumber(item.progressPct, 'bn')}% অগ্রগতি`,
    });
  };

  const openOpponentCard = (opp: OpponentHeadToHead) => {
    const stats = getOpponentStatsForFormat(opp, h2hFormat);
    const winPct = stats.played > 0 ? Math.round((stats.won / stats.played) * 100) : 0;
    const fmtEn = h2hFormat === 'All' ? 'All Formats' : h2hFormat;
    const fmtBn = h2hFormat === 'All' ? 'সব ফরম্যাট' : translateFormat(h2hFormat, 'bn');

    setActiveShareCard({
      id: `h2h-${opp.id}-${h2hFormat.toLowerCase()}`,
      categoryLabelEn: 'Opponent Head-to-Head',
      categoryLabelBn: 'প্রতিপক্ষ মুখোমুখি রেকর্ড',
      formatLabelEn: fmtEn,
      formatLabelBn: fmtBn,
      figure: `${stats.won}-${stats.lost}`,
      figureLabelEn: `Wins – Losses (${stats.played} Matches)`,
      figureLabelBn: `জয় – হার (${formatNumber(stats.played, 'bn')} ম্যাচ)`,
      titleEn: `Bangladesh vs ${opp.nameEn} (${fmtEn})`,
      titleBn: `বাংলাদেশ বনাম ${opp.nameBn} (${fmtBn})`,
      holderEn: `${stats.won} Wins · ${stats.lost} Losses · ${stats.other} Draw/NR · ${winPct}% Win Rate`,
      holderBn: `${formatNumber(stats.won, 'bn')} জয় · ${formatNumber(stats.lost, 'bn')} হার · ${formatNumber(stats.other, 'bn')} ড্র/পরিত্যক্ত · ${formatNumber(winPct, 'bn')}% জয়`,
      metaLineEn: opp.bilateralSeriesNoteEn,
      metaLineBn: opp.bilateralSeriesNoteBn,
      contextEn: `Iconic Win: ${opp.signatureWinEn}`,
      contextBn: `স্মরণীয় জয়: ${opp.signatureWinBn}`,
      accentTone: 'emerald',
    });
  };

  const openBallotCard = (item: UnbreakableRecordBallotItem) => {
    const count = voteTallies[item.id] ?? 0;
    const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
    setActiveShareCard({
      id: `ballot-${item.id}`,
      categoryLabelEn: 'Unbreakable Record Vote',
      categoryLabelBn: 'অভঙ্গনীয় রেকর্ড ভোট',
      formatLabelEn: getFormatLabel(item.format, 'en'),
      formatLabelBn: getFormatLabel(item.format, 'bn'),
      figure: item.figure,
      figureLabelEn:
        totalVotes > 0
          ? `${pct}% Fan Vote Share (${count.toLocaleString()} Votes)`
          : 'Unbreakable Nominee',
      figureLabelBn:
        totalVotes > 0
          ? `${formatNumber(pct, 'bn')}% সমর্থক ভোট (${formatNumber(count, 'bn')} ভোট)`
          : 'অভঙ্গনীয় রেকর্ড মনোনীত',
      titleEn: item.titleEn,
      titleBn: item.titleBn,
      holderEn: item.holderEn,
      holderBn: item.holderBn,
      metaLineEn: `${item.year} · Community Poll on Cricketer.bd`,
      metaLineBn: `${formatNumber(item.year, 'bn')} · Cricketer.bd সমর্থক জরিপ`,
      contextEn: item.detailEn,
      contextBn: item.detailBn,
      accentTone: 'gold',
    });
  };

  const getOpponentStatsForFormat = (opp: OpponentHeadToHead, fmt: H2HFormatFilter) => {
    if (fmt === 'Test') return opp.test;
    if (fmt === 'ODI') return opp.odi;
    if (fmt === 'T20I') return opp.t20i;
    return {
      played: opp.test.played + opp.odi.played + opp.t20i.played,
      won: opp.test.won + opp.odi.won + opp.t20i.won,
      lost: opp.test.lost + opp.odi.lost + opp.t20i.lost,
      other: opp.test.other + opp.odi.other + opp.t20i.other,
    };
  };

  const showMilestones = activeSection === 'all' || activeSection === 'milestones';
  const showPartnerships = activeSection === 'all' || activeSection === 'partnerships';
  const showLandmarks = activeSection === 'all' || activeSection === 'landmarks';
  const showH2H = activeSection === 'all' || activeSection === 'h2h';
  const showVote = activeSection === 'all' || activeSection === 'vote';

  const sectionTabs: { id: SectionTab; labelEn: string; labelBn: string }[] = [
    { id: 'all', labelEn: 'Full Record Book', labelBn: 'সম্পূর্ণ রেকর্ড বুক' },
    { id: 'milestones', labelEn: 'Live Milestone Radar', labelBn: 'লাইভ মাইলফলক রাডার' },
    { id: 'partnerships', labelEn: 'Partnerships', labelBn: 'সর্বোচ্চ জুটি' },
    { id: 'landmarks', labelEn: 'Fastest & Landmarks', labelBn: 'দ্রুততম ও দলীয়' },
    { id: 'h2h', labelEn: 'Opponent H2H', labelBn: 'প্রতিপক্ষ মুখোমুখি' },
    { id: 'vote', labelEn: 'Unbreakable Vote', labelBn: 'অভঙ্গনীয় ভোট' },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-slate-950 transition-colors">
      <SEOHead
        title={
          lang === 'bn'
            ? 'বাংলাদেশ ক্রিকেট রেকর্ড বুক ও লাইভ মাইলফলক রাডার | Cricketer.bd'
            : 'Bangladesh Cricket Record Book & Live Milestone Radar | Cricketer.bd'
        }
        description={
          lang === 'bn'
            ? 'বাংলাদেশ ক্রিকেটের সর্বোচ্চ জুটি, দ্রুততম সেঞ্চুরি, দলীয় স্কোর, ১০ প্রতিপক্ষের মুখোমুখি রেকর্ড, বর্তমান তারকাদের লাইভ মাইলফলক রাডার ও অভঙ্গনীয় রেকর্ড ভোট।'
            : 'The official Bangladesh cricket record book: highest partnerships, fastest centuries, team totals, 10-opponent head-to-head matrix, live active Tigers milestone radar, and fan vote.'
        }
      />

      {/* Archival Institutional Hero */}
      <section className="bg-flag-600 dark:bg-[#03261d] text-white border-b border-emerald-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-flag-gold-400 mb-3 flex items-center gap-2">
                <BookMarked className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {lang === 'bn'
                    ? 'বাংলাদেশ ক্রিকেট পরিসংখ্যান আর্কাইভ'
                    : 'BANGLADESH CRICKET STATISTICAL ALMANAC'}
                </span>
              </p>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-[1.08]">
                {lang === 'bn' ? (
                  <>
                    বাংলাদেশ <span className="text-flag-gold-400">রেকর্ড বুক</span> ও মাইলফলক রাডার
                  </>
                ) : (
                  <>
                    Bangladesh <span className="text-flag-gold-400">Record Book</span>
                  </>
                )}
              </h1>
              <p className="mt-4 text-sm sm:text-base text-emerald-50/85 leading-relaxed max-w-2xl">
                {lang === 'bn'
                  ? 'সর্বোচ্চ জুটি, দ্রুততম সেঞ্চুরি, দলীয় সর্বোচ্চ স্কোর, ১০ বড় প্রতিপক্ষের মুখোমুখি ইতিহাস, বর্তমান টাইগারদের আসন্ন মাইলফলক এবং সমর্থকদের অভঙ্গনীয় রেকর্ড ভোট—সবকিছু এক আর্কাইভে।'
                  : 'Highest partnerships, fastest hundreds, team totals, 10-rival head-to-head history, live active Tigers milestone radar, and the fan-voted Unbreakable Record poll—built to share.'}
              </p>
            </div>

            {/* Quick cross-links */}
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/leaders"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold transition-colors border border-white/15 whitespace-nowrap shrink-0"
              >
                <Trophy className="w-4 h-4 text-flag-gold-400" aria-hidden="true" />
                <span>{lang === 'bn' ? 'ব্যক্তিগত লিডারবোর্ড' : 'Player Leaderboards'}</span>
              </Link>
              <Link
                to="/matches"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-flag-gold-400 hover:bg-flag-gold-300 text-gray-950 text-xs sm:text-sm font-extrabold transition-colors whitespace-nowrap shrink-0"
              >
                <span>{lang === 'bn' ? 'ঐতিহাসিক স্কোরকার্ড' : 'Historic Scorecards'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Hairline 4-KPI Archival Strip */}
          <div className="mt-10 pt-6 border-t border-white/15 grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <div className="text-2xl sm:text-3xl font-black text-white tabular-nums">
                {formatNumber(PARTNERSHIP_RECORDS.length, lang)}
              </div>
              <div className="text-xs font-semibold text-emerald-100/80 mt-0.5">
                {lang === 'bn' ? 'ঐতিহাসিক জুটি রেকর্ড' : 'Iconic Partnerships'}
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-flag-gold-400 tabular-nums">
                {formatNumber(LANDMARK_RECORDS.length, lang)}
              </div>
              <div className="text-xs font-semibold text-emerald-100/80 mt-0.5">
                {lang === 'bn' ? 'দ্রুততম, দলীয় ও নারী রেকর্ড' : 'Fastest, Team & Women Records'}
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-white tabular-nums">
                {formatNumber(OPPONENT_HEAD_TO_HEAD.length, lang)}
              </div>
              <div className="text-xs font-semibold text-emerald-100/80 mt-0.5">
                {lang === 'bn' ? 'প্রতিপক্ষ মুখোমুখি ডসিয়ার' : 'Major Rivals Head-to-Head'}
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-300 tabular-nums">
                {formatNumber(liveMilestones.length, lang)}
              </div>
              <div className="text-xs font-semibold text-emerald-100/80 mt-0.5">
                {lang === 'bn' ? 'সক্রিয় মাইলফলক রাডার' : 'Live Active Milestones'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Section Filter Bar */}
      <div className="sticky top-16 z-20 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-gray-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {sectionTabs.map((tab) => {
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-flag-500 text-white border-flag-500 shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-800 hover:border-flag-500/60 dark:hover:border-emerald-500/60'
                }`}
              >
                {lang === 'bn' ? tab.labelBn : tab.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-16">
        {/* =================================================================
            SECTION 1: LIVE ACTIVE TIGERS MILESTONE WATCH RADAR
           ================================================================= */}
        {showMilestones && (
          <section aria-labelledby="section-milestone-radar">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-gray-200 dark:border-slate-800">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-flag-600 dark:text-emerald-400 flex items-center gap-1.5 mb-1.5">
                  <Radar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {lang === 'bn' ? 'লাইভ ডাটাবেস থেকে স্বয়ংক্রিয় গণনা' : 'AUTO-COMPUTED FROM LIVE ROSTER'}
                  </span>
                </p>
                <h2
                  id="section-milestone-radar"
                  className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white"
                >
                  {lang === 'bn' ? 'সক্রিয় টাইগারদের মাইলফলক রাডার' : 'Active Tigers Milestone Radar'}
                </h2>
                <p className="text-sm text-gray-600 dark:text-slate-400 mt-1">
                  {lang === 'bn'
                    ? 'বর্তমান পুরুষ ও নারী দলের যেসব ক্রিকেটার বড় রান, উইকেট, ম্যাচ বা সেঞ্চুরির মাইলফলকের খুব কাছাকাছি রয়েছেন।'
                    : 'Current Men’s and Women’s internationals closing in on major runs, wickets, caps, and century landmarks.'}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {(
                  [
                    { id: 'all', en: 'All Squads', bn: 'সব দল' },
                    { id: 'men', en: "Men's", bn: 'পুরুষ' },
                    { id: 'women', en: "Women's", bn: 'নারী' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMilestoneDivision(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${
                      milestoneDivision === opt.id
                        ? 'bg-gray-900 dark:bg-white text-white dark:text-slate-950 border-gray-900 dark:border-white'
                        : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-800 hover:border-gray-400'
                    }`}
                  >
                    {lang === 'bn' ? opt.bn : opt.en}
                  </button>
                ))}
              </div>
            </div>

            {liveMilestones.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-gray-600 dark:text-slate-400">
                {lang === 'bn'
                  ? 'এই বিভাগে বর্তমানে কোনো আসন্ন মাইলফলক তালিকাভুক্ত নেই।'
                  : 'No active milestones currently within radar threshold for this division.'}
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {liveMilestones.slice(0, 9).map((item) => {
                  const div = getPlayerDivision(item.player);
                  const playerName = getLocalizedPlayerName(item.player, lang);
                  const fmtLabel = getFormatLabel(item.format, lang);
                  const metricLabel = getMetricLabel(item.metric, lang);

                  return (
                    <article
                      key={item.id}
                      className="rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4 hover:border-flag-500/60 dark:hover:border-emerald-500/60 transition-colors"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <Link
                            to={`/players/${item.player.id}`}
                            className="flex items-center gap-3 min-w-0 group"
                          >
                            <PlayerAvatar
                              name={item.player.knownAs}
                              imageUrl={item.player.imageUrl}
                              size="md"
                              division={div}
                            />
                            <div className="min-w-0">
                              <h3 className="text-base font-extrabold text-gray-900 dark:text-white group-hover:text-flag-600 dark:group-hover:text-emerald-400 transition-colors truncate">
                                {playerName}
                              </h3>
                              <p className="text-xs font-semibold text-gray-500 dark:text-slate-400">
                                {fmtLabel} · {metricLabel}
                                {div === 'women'
                                  ? ` · ${lang === 'bn' ? 'নারী দল' : "Women's"}`
                                  : ''}
                              </p>
                            </div>
                          </Link>

                          <div className="text-right shrink-0">
                            <div className="text-xl font-black text-flag-600 dark:text-emerald-400 tabular-nums leading-none">
                              {formatNumber(item.remaining, lang)}
                            </div>
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400 mt-1">
                              {lang === 'bn' ? 'বাকি' : 'TO GO'}
                            </div>
                          </div>
                        </div>

                        <div className="mt-4">
                          <div className="flex items-baseline justify-between text-xs mb-1.5">
                            <span className="font-bold text-gray-700 dark:text-slate-200 tabular-nums">
                              {formatNumber(item.current, lang)} / {formatNumber(item.target, lang)}{' '}
                              {metricLabel}
                            </span>
                            <span className="font-extrabold text-gray-500 dark:text-slate-400 tabular-nums">
                              {formatNumber(item.progressPct, lang)}%
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                div === 'women'
                                  ? 'bg-flag-red-500'
                                  : 'bg-flag-500 dark:bg-emerald-500'
                              }`}
                              style={{ width: `${Math.max(8, Math.min(100, item.progressPct))}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-2">
                        <Link
                          to={`/players/${item.player.id}`}
                          className="text-xs font-bold text-gray-600 dark:text-slate-300 hover:text-flag-600 dark:hover:text-emerald-400 inline-flex items-center gap-1"
                        >
                          <span>{lang === 'bn' ? 'প্রোফাইল দেখুন' : 'View Profile'}</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openMilestoneCard(item)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold text-flag-600 dark:text-emerald-400 hover:bg-flag-50 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <ImageDown className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{lang === 'bn' ? 'কার্ড শেয়ার' : 'Share Card'}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* =================================================================
            SECTION 2: HIGHEST PARTNERSHIPS
           ================================================================= */}
        {showPartnerships && (
          <section aria-labelledby="section-partnerships">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-gray-200 dark:border-slate-800">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-flag-600 dark:text-emerald-400 flex items-center gap-1.5 mb-1.5">
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'ঐতিহাসিক ব্যাটিং জুটি' : 'TEAM STANDS ARCHIVE'}</span>
                </p>
                <h2
                  id="section-partnerships"
                  className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white"
                >
                  {lang === 'bn' ? 'সর্বোচ্চ আন্তর্জাতিক জুটি' : 'Highest Partnerships'}
                </h2>
                <p className="text-sm text-gray-600 dark:text-slate-400 mt-1">
                  {lang === 'bn'
                    ? 'ওয়েলিংটনের ৩৫৯ থেকে সিলেটের ২৯২ ও কার্ডিফের ২২৪—বাংলাদেশের ম্যাচ জেতানো ও ইতিহাস গড়া সেরা জুটিগুলো।'
                    : 'From Wellington’s 359 to Sylhet’s 292 and Cardiff’s 224—the partnerships that defined Bangladesh cricket.'}
                </p>
                <Link
                  to="/partnerships"
                  className="inline-flex items-center gap-1.5 mt-2.5 text-xs font-extrabold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                >
                  <span>
                    {lang === 'bn'
                      ? 'সম্পূর্ণ জুটি ও বোলিং যুগলবন্দি ভল্ট খুলুন (লাইভ ভোট ও PNG কার্ড)'
                      : 'Open Full Partnerships & Bowling Duos Vault (Live Vote & PNG Cards)'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {(['All', 'Test', 'ODI', 'T20I', 'Women'] as PartnershipFilter[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setPartnershipFilter(fmt)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${
                      partnershipFilter === fmt
                        ? 'bg-gray-900 dark:bg-white text-white dark:text-slate-950 border-gray-900 dark:border-white'
                        : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-800 hover:border-gray-400'
                    }`}
                  >
                    {fmt === 'All'
                      ? lang === 'bn'
                        ? 'সব ফরম্যাট'
                        : 'All'
                      : getFormatLabel(fmt, lang)}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredPartnerships.map((rec) => {
                const figureStr = `${rec.runs}${rec.unbroken ? '*' : ''}`;
                const linkedPlayers = rec.playerIds
                  .map((id) => playerMap.get(id))
                  .filter((p): p is Player => Boolean(p));

                return (
                  <article
                    key={rec.id}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-4 hover:border-flag-500/60 dark:hover:border-emerald-500/60 transition-colors"
                  >
                    <div className="flex items-start gap-5">
                      {/* Giant Archival Runs Column */}
                      <div className="shrink-0 w-24 sm:w-28 text-center py-3 px-2 rounded-xl bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800">
                        <div className="text-3xl sm:text-4xl font-black tracking-tight text-flag-600 dark:text-emerald-400 tabular-nums leading-none">
                          {localizeStatFigure(figureStr, lang)}
                        </div>
                        <div className="text-[11px] font-bold text-gray-500 dark:text-slate-400 mt-1.5">
                          {lang === 'bn' ? rec.wicketBn : rec.wicket}
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                          {translateFormat(rec.format, lang)}
                          {rec.division === 'women'
                            ? ` · ${lang === 'bn' ? 'নারী দল' : "Women's"}`
                            : ''}{' '}
                          · {formatNumber(rec.year, lang)}
                        </p>
                        <h3 className="text-lg font-black text-gray-900 dark:text-white mt-1 leading-snug">
                          {lang === 'bn' ? rec.battersBn : rec.battersEn}
                        </h3>
                        <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 mt-1">
                          {lang === 'bn'
                            ? `প্রতিপক্ষ ${rec.opponentBn} · ${rec.venueBn}`
                            : `vs ${rec.opponentEn} · ${rec.venueEn}`}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-slate-300 mt-2.5 leading-relaxed">
                          {lang === 'bn' ? rec.contextBn : rec.contextEn}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold">
                        {linkedPlayers.map((p) => (
                          <Link
                            key={p.id}
                            to={`/players/${p.id}`}
                            className="text-gray-700 dark:text-slate-300 hover:text-flag-600 dark:hover:text-emerald-400 underline decoration-gray-300 dark:decoration-slate-700 underline-offset-4"
                          >
                            {getLocalizedPlayerName(p, lang)}
                          </Link>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => openPartnershipCard(rec)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold text-flag-600 dark:text-emerald-400 hover:bg-flag-50 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <ImageDown className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'কার্ড শেয়ার' : 'Share Card'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* =================================================================
            SECTION 3: FASTEST RECORDS, TEAM TOTALS, BOWLING & WOMEN'S LANDMARKS
           ================================================================= */}
        {showLandmarks && (
          <section aria-labelledby="section-landmarks">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-gray-200 dark:border-slate-800">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-flag-600 dark:text-emerald-400 flex items-center gap-1.5 mb-1.5">
                  <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'জাতীয় কীর্তি ও মাইলফলক' : 'NATIONAL BENCHMARKS'}</span>
                </p>
                <h2
                  id="section-landmarks"
                  className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white"
                >
                  {lang === 'bn'
                    ? 'দ্রুততম রেকর্ড, দলীয় স্কোর ও বোলিং কীর্তি'
                    : 'Fastest Records, Team Totals & Landmarks'}
                </h2>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-2.5">
                  <Link
                    to="/honors"
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    <span>
                      {lang === 'bn'
                        ? 'সেঞ্চুরি, ডাবল টন ও ৫ উইকেট হল অব ফেম খুলুন (লাইভ পোল ও PNG কার্ড)'
                        : 'Open Centuries & Five-Wicket Hauls Vault (Live Polls & PNG Cards)'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/thrillers"
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    <span>
                      {lang === 'bn'
                        ? 'হ্যাটট্রিক ও শেষ ওভারের থ্রিলার ভল্ট (ড্রামা মিটার ও বল-বাই-বল)'
                        : 'Open Hat-Tricks & Last-Over Thrillers Vault'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/jerseys"
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-flag-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    <span>
                      {lang === 'bn'
                        ? 'আইকনিক জার্সি ও কিট বিবর্তন আর্কাইভ'
                        : 'Explore Iconic Jerseys & Kit Archive'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/cabinet"
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    <span>
                      {lang === 'bn'
                        ? 'ঐতিহাসিক সিরিজ ও ট্রফি ক্যাবিনেট ভল্ট'
                        : 'Visit Trophy Cabinet & Series Vault'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {(
                  [
                    { id: 'all', en: 'All', bn: 'সব' },
                    { id: 'fastest', en: 'Fastest', bn: 'দ্রুততম' },
                    { id: 'team-total', en: 'Team Totals', bn: 'দলীয় স্কোর' },
                    { id: 'bowling', en: 'Bowling', bn: 'বোলিং' },
                    { id: 'women', en: "Women's", bn: 'নারী দল' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setLandmarkFilter(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${
                      landmarkFilter === cat.id
                        ? 'bg-gray-900 dark:bg-white text-white dark:text-slate-950 border-gray-900 dark:border-white'
                        : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-800 hover:border-gray-400'
                    }`}
                  >
                    {lang === 'bn' ? cat.bn : cat.en}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredLandmarks.map((rec) => {
                const primaryPlayer = rec.playerIds[0] ? playerMap.get(rec.playerIds[0]) : undefined;
                return (
                  <article
                    key={rec.id}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4 hover:border-flag-500/60 dark:hover:border-emerald-500/60 transition-colors"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                          {getFormatLabel(rec.format, lang)} ·{' '}
                          {getLandmarkCategoryLabel(rec.category, lang)}
                        </p>
                        <span className="text-xs font-bold text-gray-400 dark:text-slate-500 tabular-nums">
                          {formatNumber(rec.year, lang)}
                        </span>
                      </div>

                      <div className="mt-3 flex items-baseline gap-2.5">
                        <span
                          className={`text-3xl sm:text-4xl font-black tracking-tight tabular-nums leading-none ${
                            rec.category === 'women'
                              ? 'text-flag-red-600 dark:text-rose-400'
                              : 'text-flag-600 dark:text-emerald-400'
                          }`}
                        >
                          {localizeStatFigure(rec.figure, lang)}
                        </span>
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                          {lang === 'bn' ? rec.figureLabelBn : rec.figureLabelEn}
                        </span>
                      </div>

                      <h3 className="text-base font-extrabold text-gray-900 dark:text-white mt-3 leading-snug">
                        {lang === 'bn' ? rec.titleBn : rec.titleEn}
                      </h3>
                      <p className="text-sm font-bold text-gray-800 dark:text-slate-200 mt-1">
                        {lang === 'bn' ? rec.holderBn : rec.holderEn}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                        {lang === 'bn'
                          ? `প্রতিপক্ষ ${rec.opponentBn} · ${rec.venueBn}`
                          : `vs ${rec.opponentEn} · ${rec.venueEn}`}
                      </p>
                      <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300 mt-2.5 leading-relaxed">
                        {lang === 'bn' ? rec.contextBn : rec.contextEn}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      {primaryPlayer ? (
                        <Link
                          to={`/players/${primaryPlayer.id}`}
                          className="text-xs font-bold text-gray-600 dark:text-slate-300 hover:text-flag-600 dark:hover:text-emerald-400 inline-flex items-center gap-1"
                        >
                          <span>{getLocalizedPlayerName(primaryPlayer, lang)}</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                      ) : (
                        <span className="text-xs font-semibold text-gray-400 dark:text-slate-500">
                          {lang === 'bn' ? 'দলীয় রেকর্ড' : 'Team Record'}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => openLandmarkCard(rec)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold text-flag-600 dark:text-emerald-400 hover:bg-flag-50 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <ImageDown className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'কার্ড শেয়ার' : 'Share Card'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* =================================================================
            SECTION 4: OPPONENT HEAD-TO-HEAD MATRIX (10 MAJOR RIVALS)
           ================================================================= */}
        {showH2H && (
          <section aria-labelledby="section-h2h">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-gray-200 dark:border-slate-800">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-flag-600 dark:text-emerald-400 flex items-center gap-1.5 mb-1.5">
                  <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'আন্তর্জাতিক মুখোমুখি ইতিহাস' : 'OPPOSITION LEDGER'}</span>
                </p>
                <h2
                  id="section-h2h"
                  className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white"
                >
                  {lang === 'bn'
                    ? '১০ প্রতিপক্ষের বিপক্ষে বাংলাদেশের মুখোমুখি রেকর্ড'
                    : 'Opponent Head-to-Head Matrix'}
                </h2>
                <p className="text-sm text-gray-600 dark:text-slate-400 mt-1">
                  {lang === 'bn'
                    ? 'যেকোনো প্রতিপক্ষে ক্লিক করে দ্বিপাক্ষিক সিরিজের ইতিহাস, স্মরণীয় জয় ও সেরা পারফর্মারদের দেখুন।'
                    : 'Select any rival to inspect format splits, bilateral series highlights, iconic wins, and standout Tigers.'}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {(['All', 'Test', 'ODI', 'T20I'] as H2HFormatFilter[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setH2HFormat(fmt)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${
                      h2hFormat === fmt
                        ? 'bg-gray-900 dark:bg-white text-white dark:text-slate-950 border-gray-900 dark:border-white'
                        : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-800 hover:border-gray-400'
                    }`}
                  >
                    {fmt === 'All'
                      ? lang === 'bn'
                        ? 'সব ফরম্যাট'
                        : 'All Formats'
                      : translateFormat(fmt, lang)}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Archival Data Table */}
              <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-slate-800 bg-gray-50/80 dark:bg-slate-950/60 text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                        <th className="py-3.5 px-4">{lang === 'bn' ? 'প্রতিপক্ষ' : 'Opponent'}</th>
                        <th className="py-3.5 px-3 text-right">{lang === 'bn' ? 'ম্যাচ' : 'P'}</th>
                        <th className="py-3.5 px-3 text-right">{lang === 'bn' ? 'জয়' : 'W'}</th>
                        <th className="py-3.5 px-3 text-right">{lang === 'bn' ? 'হার' : 'L'}</th>
                        <th className="py-3.5 px-3 text-right">{lang === 'bn' ? 'ড্র/অন্য' : 'D/NR'}</th>
                        <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'জয়ের হার' : 'Win %'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-sm">
                      {OPPONENT_HEAD_TO_HEAD.map((opp) => {
                        const stats = getOpponentStatsForFormat(opp, h2hFormat);
                        const winRate =
                          stats.played > 0 ? Math.round((stats.won / stats.played) * 100) : 0;
                        const isSelected = opp.id === selectedOpponent.id;

                        return (
                          <tr
                            key={opp.id}
                            onClick={() => setSelectedOpponentId(opp.id)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-flag-50/80 dark:bg-emerald-950/50'
                                : 'hover:bg-gray-50 dark:hover:bg-slate-800/50'
                            }`}
                          >
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className={`text-[11px] font-black tracking-wider w-9 text-center py-0.5 rounded-md tabular-nums ${
                                    isSelected
                                      ? 'bg-flag-500 text-white'
                                      : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300'
                                  }`}
                                >
                                  {opp.code}
                                </span>
                                <span className="font-bold text-gray-900 dark:text-white whitespace-nowrap">
                                  {lang === 'bn' ? opp.nameBn : opp.nameEn}
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 px-3 text-right font-semibold text-gray-600 dark:text-slate-300 tabular-nums">
                              {formatNumber(stats.played, lang)}
                            </td>
                            <td className="py-3.5 px-3 text-right font-extrabold text-flag-600 dark:text-emerald-400 tabular-nums">
                              {formatNumber(stats.won, lang)}
                            </td>
                            <td className="py-3.5 px-3 text-right font-semibold text-gray-600 dark:text-slate-400 tabular-nums">
                              {formatNumber(stats.lost, lang)}
                            </td>
                            <td className="py-3.5 px-3 text-right text-gray-500 dark:text-slate-400 tabular-nums">
                              {formatNumber(stats.other, lang)}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="inline-flex items-center gap-2 justify-end">
                                <div className="w-14 h-1.5 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden hidden sm:block">
                                  <div
                                    className="h-full rounded-full bg-flag-500 dark:bg-emerald-500"
                                    style={{ width: `${Math.min(100, winRate)}%` }}
                                  />
                                </div>
                                <span className="text-xs font-extrabold text-gray-800 dark:text-slate-200 tabular-nums w-9">
                                  {formatNumber(winRate, lang)}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Right: Selected Opponent Editorial Dossier */}
              <aside className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-6 space-y-5">
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-widest text-flag-600 dark:text-emerald-400">
                      {lang === 'bn' ? 'প্রতিপক্ষ ডসিয়ার' : 'RIVAL DOSSIER'} · {selectedOpponent.code}
                    </p>
                    <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
                      {lang === 'bn'
                        ? `বাংলাদেশ বনাম ${selectedOpponent.nameBn}`
                        : `Bangladesh vs ${selectedOpponent.nameEn}`}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => openOpponentCard(selectedOpponent)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-flag-50 dark:bg-emerald-950/60 text-flag-700 dark:text-emerald-300 hover:bg-flag-100 dark:hover:bg-emerald-900/60 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ImageDown className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'কার্ড' : 'Share Card'}</span>
                  </button>
                </div>

                {/* Format Breakdown Grid */}
                <div className="grid grid-cols-3 gap-3">
                  {(
                    [
                      { key: 'test', label: translateFormat('Test', lang), data: selectedOpponent.test },
                      { key: 'odi', label: translateFormat('ODI', lang), data: selectedOpponent.odi },
                      { key: 't20i', label: translateFormat('T20I', lang), data: selectedOpponent.t20i },
                    ] as const
                  ).map((row) => (
                    <div
                      key={row.key}
                      className="rounded-xl bg-gray-50 dark:bg-slate-950 border border-gray-200/80 dark:border-slate-800 p-3 text-center"
                    >
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                        {row.label}
                      </div>
                      <div className="text-lg font-black text-gray-900 dark:text-white mt-1 tabular-nums">
                        <span className="text-flag-600 dark:text-emerald-400">
                          {formatNumber(row.data.won, lang)}
                        </span>
                        <span className="text-gray-400 mx-1">-</span>
                        <span>{formatNumber(row.data.lost, lang)}</span>
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {formatNumber(row.data.played, lang)} {lang === 'bn' ? 'ম্যাচ' : 'played'}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Bilateral Series Note */}
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-1.5">
                    {lang === 'bn' ? 'দ্বিপাক্ষিক সিরিজের ইতিহাস' : 'Bilateral Series History'}
                  </h4>
                  <p className="text-sm text-gray-700 dark:text-slate-300 leading-relaxed">
                    {lang === 'bn'
                      ? selectedOpponent.bilateralSeriesNoteBn
                      : selectedOpponent.bilateralSeriesNoteEn}
                  </p>
                </div>

                {/* Signature Win */}
                <div className="rounded-xl bg-flag-50/70 dark:bg-emerald-950/40 border border-flag-200/70 dark:border-emerald-900/60 p-4">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-flag-700 dark:text-emerald-400 mb-1">
                    <Award className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'স্মরণীয় জয়' : 'Signature Historic Win'}</span>
                  </div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white leading-relaxed">
                    {lang === 'bn'
                      ? selectedOpponent.signatureWinBn
                      : selectedOpponent.signatureWinEn}
                  </p>
                  {selectedOpponent.signatureMatchId && (
                    <Link
                      to={`/matches/${selectedOpponent.signatureMatchId}`}
                      className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-extrabold text-flag-600 dark:text-emerald-400 hover:underline"
                    >
                      <span>{lang === 'bn' ? 'পূর্ণ স্কোরকার্ড দেখুন' : 'Open Full Scorecard'}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>

                {/* Standout Tigers */}
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-2.5">
                    {lang === 'bn' ? 'এই প্রতিপক্ষের বিপক্ষে সেরা টাইগার' : 'Standout Tigers vs Rival'}
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedOpponent.standoutPlayerIds.map((pid) => {
                      const p = playerMap.get(pid);
                      if (!p) return null;
                      return (
                        <Link
                          key={pid}
                          to={`/players/${pid}`}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 hover:border-flag-500 dark:hover:border-emerald-500 transition-colors"
                        >
                          <PlayerAvatar
                            name={p.knownAs}
                            imageUrl={p.imageUrl}
                            size="sm"
                            division={getPlayerDivision(p)}
                          />
                          <span className="text-xs font-bold text-gray-800 dark:text-slate-200">
                            {getLocalizedPlayerName(p, lang)}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </aside>
            </div>
          </section>
        )}

        {/* =================================================================
            SECTION 5: "UNBREAKABLE BANGLADESH RECORD" LIVE COMMUNITY VOTE
           ================================================================= */}
        {showVote && (
          <section aria-labelledby="section-unbreakable-vote">
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 overflow-hidden">
              <div className="px-6 sm:px-8 py-6 bg-gray-950 dark:bg-[#03261d] text-white flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-flag-gold-400 flex items-center gap-1.5 mb-2">
                    <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'সমর্থকদের লাইভ জরিপ' : 'LIVE COMMUNITY BALLOT'}</span>
                  </p>
                  <h2
                    id="section-unbreakable-vote"
                    className="text-2xl sm:text-3xl font-black tracking-tight text-white"
                  >
                    {lang === 'bn'
                      ? 'বাংলাদেশের সবচেয়ে অভঙ্গনীয় রেকর্ড কোনটি?'
                      : 'Most Unbreakable Bangladesh Record'}
                  </h2>
                  <p className="text-sm text-white/75 mt-1 max-w-2xl">
                    {lang === 'bn'
                      ? 'আপনার মতে বাংলাদেশের কোন রেকর্ডটি ভাঙা সবচেয়ে কঠিন? ভোট দিন, লাইভ ফলাফল দেখুন এবং হোয়াটসঅ্যাপ ও ফেসবুকে শেয়ার করুন।'
                      : 'Vote for the Bangladesh cricket record you believe will stand the longest, track live fan totals, and share your pick.'}
                  </p>
                </div>

                <div className="shrink-0 text-left sm:text-right">
                  <div className="text-2xl sm:text-3xl font-black text-flag-gold-400 tabular-nums">
                    {loadingVotes ? '—' : formatNumber(totalVotes, lang)}
                  </div>
                  <div className="text-xs font-semibold text-white/70">
                    {lang === 'bn' ? 'মোট সমর্থক ভোট' : 'Total Fan Votes'}
                  </div>
                </div>
              </div>

              <div className="p-6 sm:p-8">
                {voteFeedback && (
                  <div
                    role="status"
                    className="mb-6 px-4 py-3 rounded-xl bg-flag-50 dark:bg-emerald-950/60 border border-flag-200 dark:border-emerald-800 text-xs sm:text-sm font-semibold text-flag-800 dark:text-emerald-200"
                  >
                    {voteFeedback}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {UNBREAKABLE_RECORD_BALLOT.map((item) => {
                    const count = voteTallies[item.id] ?? 0;
                    const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                    const isUserPick = votedId === item.id;
                    const isLeader = leadingVoteId === item.id && totalVotes > 0;
                    const isSubmitting = submittingVoteId === item.id;

                    return (
                      <div
                        key={item.id}
                        className={`rounded-2xl p-5 border transition-colors flex flex-col justify-between gap-4 ${
                          isUserPick
                            ? 'bg-flag-50/70 dark:bg-emerald-950/40 border-flag-500 dark:border-emerald-500'
                            : 'bg-[#FAF9F6] dark:bg-slate-950 border-gray-200 dark:border-slate-800'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                                {getFormatLabel(item.format, lang)} · {formatNumber(item.year, lang)}
                                {isLeader
                                  ? ` · ${lang === 'bn' ? 'শীর্ষে' : 'Leading'}`
                                  : ''}
                              </p>
                              <h3 className="text-base font-black text-gray-900 dark:text-white mt-1 leading-snug">
                                {lang === 'bn' ? item.titleBn : item.titleEn}
                              </h3>
                              <p className="text-xs font-bold text-flag-700 dark:text-emerald-400 mt-0.5">
                                {lang === 'bn' ? item.holderBn : item.holderEn}
                              </p>
                            </div>
                            <span className="text-2xl font-black text-gray-900 dark:text-white tabular-nums shrink-0">
                              {localizeStatFigure(item.figure, lang)}
                            </span>
                          </div>

                          <p className="text-xs text-gray-600 dark:text-slate-400 mt-2 leading-relaxed">
                            {lang === 'bn' ? item.detailBn : item.detailEn}
                          </p>

                          {/* Live Vote Progress Bar */}
                          <div className="mt-4">
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="font-bold text-gray-700 dark:text-slate-300 tabular-nums">
                                {formatNumber(count, lang)} {lang === 'bn' ? 'ভোট' : 'votes'}
                              </span>
                              <span className="font-extrabold text-flag-600 dark:text-emerald-400 tabular-nums">
                                {formatNumber(pct, lang)}%
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-gray-200/80 dark:bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  isUserPick || isLeader
                                    ? 'bg-flag-500 dark:bg-emerald-500'
                                    : 'bg-gray-400 dark:bg-slate-600'
                                }`}
                                style={{ width: `${totalVotes > 0 ? Math.max(pct, count > 0 ? 4 : 0) : 0}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-gray-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            disabled={Boolean(votedId) || Boolean(submittingVoteId)}
                            onClick={() => void handleCastVote(item.id)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 ${
                              isUserPick
                                ? 'bg-flag-500 text-white cursor-default'
                                : votedId
                                  ? 'bg-gray-100 dark:bg-slate-900 text-gray-400 dark:text-slate-600 cursor-not-allowed'
                                  : 'bg-gray-900 dark:bg-white text-white dark:text-slate-950 hover:bg-flag-600 dark:hover:bg-emerald-400 cursor-pointer'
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
                                  ? 'আপনার পছন্দ'
                                  : 'Your Pick'
                                : lang === 'bn'
                                  ? 'ভোট দিন'
                                  : 'Vote Unbreakable'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openBallotCard(item)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold text-flag-600 dark:text-emerald-400 hover:bg-flag-50 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <ImageDown className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{lang === 'bn' ? 'কার্ড শেয়ার' : 'Share Card'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Editorial Footer Navigation Strip */}
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Target className="w-5 h-5 text-flag-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-base font-extrabold text-gray-900 dark:text-white">
                {lang === 'bn'
                  ? 'আরও গভীর পরিসংখ্যান ও তুলনা দেখতে চান?'
                  : 'Explore Individual Leaderboards & 3-Player Comparisons'}
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-400 mt-0.5">
                {lang === 'bn'
                  ? 'সর্বকালের সেরা রানসংগ্রাহক, উইকেটশিকারী এবং ৩ খেলোয়াড়ের মুখোমুখি রাডার চার্ট দেখুন।'
                  : 'Compare up to three Bangladesh legends side by side or inspect all-time career leaderboards.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/leaders"
              className="px-4 py-2 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs font-extrabold transition-colors whitespace-nowrap shrink-0"
            >
              {lang === 'bn' ? 'শীর্ষ লিডারবোর্ড' : 'Career Leaders'}
            </Link>
            <Link
              to="/compare"
              className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-800 dark:text-slate-200 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0"
            >
              {lang === 'bn' ? 'খেলোয়াড় তুলনা' : 'Compare Players'}
            </Link>
          </div>
        </section>
      </div>

      {activeShareCard && (
        <StatCardModal
          isOpen={Boolean(activeShareCard)}
          onClose={() => setActiveShareCard(null)}
          mode="record"
          record={activeShareCard}
        />
      )}
    </div>
  );
}
