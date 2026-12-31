import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Flame,
  ImageDown,
  Loader2,
  ScrollText,
  Search,
  Shield,
  Swords,
  ThumbsUp,
  Trophy,
  X,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTrackEvent } from '../hooks/useTrackEvent';
import { formatNumber, getLocalizedPlayerName, translateFormat } from '../i18n/translations';
import {
  RIVALRY_DOSSIERS,
  RivalryDivision,
  RivalryDossier,
  computeOverallH2H,
} from '../data/rivalries';
import {
  LocalRivalryVoteStore,
  RivalryConfidencePick,
  RivalryVoteTally,
  castGreatestRivalryVote,
  castRivalryConfidenceVote,
  createEmptyRivalryTally,
  fetchAllRivalryVotes,
  loadLocalRivalryVotes,
  saveLocalRivalryVotes,
} from '../services/rivalryVotes';
import { RivalryCardFormatRow, RivalryCardPayload } from '../utils/statCardCanvas';
import PlayerAvatar from '../components/PlayerAvatar';
import SEOHead from '../components/SEOHead';
import StatCardModal from '../components/StatCardModal';
import RivalryCompareExplorer from '../components/RivalryCompareExplorer';

type DivisionFilter = 'all' | RivalryDivision;
type RivalrySort = 'curated' | 'wins' | 'winpct' | 'played' | 'votes' | 'oldest';

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
function normalizeDigits(str: string): string {
  return str.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

const VALID_DIVS: DivisionFilter[] = ['all', 'men', 'women'];
const VALID_SORTS: RivalrySort[] = ['curated', 'wins', 'winpct', 'played', 'votes', 'oldest'];

export default function RivalriesPage() {
  const { rivalId } = useParams<{ rivalId?: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { lang } = useLanguage();
  const { players } = useData();
  const { track } = useTrackEvent();

  const dossierRef = useRef<HTMLElement | null>(null);

  const rawDiv = searchParams.get('division') as DivisionFilter | null;
  const rawSort = searchParams.get('sort') as RivalrySort | null;

  const [divisionFilter, setDivisionFilter] = useState<DivisionFilter>(
    rawDiv && VALID_DIVS.includes(rawDiv) ? rawDiv : 'all'
  );
  const [sortBy, setSortBy] = useState<RivalrySort>(
    rawSort && VALID_SORTS.includes(rawSort) ? rawSort : 'curated'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(() => {
    if (rivalId && RIVALRY_DOSSIERS.some((r) => r.id === rivalId)) {
      return rivalId;
    }
    return RIVALRY_DOSSIERS[0].id;
  });

  const updateFilterParams = (updates: { division?: DivisionFilter; sort?: RivalrySort }) => {
    const next = new URLSearchParams(searchParams);
    if (updates.division !== undefined) {
      if (updates.division === 'all') next.delete('division');
      else next.set('division', updates.division);
    }
    if (updates.sort !== undefined) {
      if (updates.sort === 'curated') next.delete('sort');
      else next.set('sort', updates.sort);
    }
    setSearchParams(next, { replace: true });
  };

  const [tallies, setTallies] = useState<Record<string, RivalryVoteTally>>({});
  const [loadingVotes, setLoadingVotes] = useState(true);
  const [localVotes, setLocalVotes] = useState<LocalRivalryVoteStore>(() =>
    loadLocalRivalryVotes()
  );
  const [submittingGreatestId, setSubmittingGreatestId] = useState<string | null>(null);
  const [submittingConfidence, setSubmittingConfidence] = useState<RivalryConfidencePick | null>(
    null
  );
  const [sharePayload, setSharePayload] = useState<RivalryCardPayload | null>(null);

  // Sync route param changes
  useEffect(() => {
    if (rivalId && RIVALRY_DOSSIERS.some((r) => r.id === rivalId)) {
      setSelectedId(rivalId);
    }
  }, [rivalId]);

  // Fetch all live Firestore rivalry tallies in a single bounded read
  useEffect(() => {
    let active = true;
    setLoadingVotes(true);
    fetchAllRivalryVotes()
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

  const filteredDossiers = useMemo(() => {
    const q = normalizeDigits(searchQuery.trim()).toLowerCase();
    const list = RIVALRY_DOSSIERS.filter((r) => {
      if (divisionFilter !== 'all' && r.division !== divisionFilter) return false;
      if (q) {
        const hay = normalizeDigits(
          `${r.code} ${r.opponentEn} ${r.opponentBn} ${r.rivalryTitleEn} ${r.rivalryTitleBn} ${r.firstMeetingYear}`
        ).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'wins') {
      return [...list].sort((a, b) => computeOverallH2H(b).won - computeOverallH2H(a).won);
    }
    if (sortBy === 'winpct') {
      return [...list].sort((a, b) => computeOverallH2H(b).winPct - computeOverallH2H(a).winPct);
    }
    if (sortBy === 'played') {
      return [...list].sort((a, b) => computeOverallH2H(b).played - computeOverallH2H(a).played);
    }
    if (sortBy === 'votes') {
      return [...list].sort(
        (a, b) => (tallies[b.id]?.greatestVotes || 0) - (tallies[a.id]?.greatestVotes || 0)
      );
    }
    if (sortBy === 'oldest') {
      return [...list].sort((a, b) => a.firstMeetingYear - b.firstMeetingYear);
    }
    return list;
  }, [divisionFilter, searchQuery, sortBy, tallies]);

  const hasDirFilters = divisionFilter !== 'all' || sortBy !== 'curated' || searchQuery.trim() !== '';

  const resetDirFilters = () => {
    setDivisionFilter('all');
    setSortBy('curated');
    setSearchQuery('');
    const next = new URLSearchParams(searchParams);
    next.delete('division');
    next.delete('sort');
    setSearchParams(next, { replace: true });
  };

  const activeDossier: RivalryDossier = useMemo(() => {
    return RIVALRY_DOSSIERS.find((r) => r.id === selectedId) || RIVALRY_DOSSIERS[0];
  }, [selectedId]);

  // Aggregate portal stats
  const portalTotals = useMemo(() => {
    let matches = 0;
    let wins = 0;
    RIVALRY_DOSSIERS.forEach((r) => {
      const ov = computeOverallH2H(r);
      matches += ov.played;
      wins += ov.won;
    });
    const ballots = Object.values(tallies).reduce(
      (sum, t) => sum + t.greatestVotes + t.confidentVotes + t.cautiousVotes,
      0
    );
    return { matches, wins, ballots };
  }, [tallies]);

  // Top 5 Greatest Bangladesh Rivalry Leaderboard
  const greatestLeaderboard = useMemo(() => {
    const totalGreatest = Object.values(tallies).reduce((s, t) => s + t.greatestVotes, 0);
    const ranked = RIVALRY_DOSSIERS.map((d) => {
      const votes = tallies[d.id]?.greatestVotes || 0;
      const pct = totalGreatest > 0 ? Math.round((votes / totalGreatest) * 100) : 0;
      return { dossier: d, votes, pct };
    }).sort((a, b) => b.votes - a.votes);
    return { totalGreatest, top: ranked.slice(0, 5) };
  }, [tallies]);

  const handleSelectRival = (id: string, shouldScroll = true) => {
    setSelectedId(id);
    navigate(`/rivalries/${id}`, { replace: true });
    if (shouldScroll && dossierRef.current) {
      dossierRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleVoteGreatest = async (rivalryId: string) => {
    if (localVotes.greatestRivalryId || submittingGreatestId) return;
    setSubmittingGreatestId(rivalryId);
    try {
      const updated = await castGreatestRivalryVote(rivalryId);
      setTallies((prev) => {
        const current = prev[rivalryId] || createEmptyRivalryTally(rivalryId);
        return {
          ...prev,
          [rivalryId]: updated || { ...current, greatestVotes: current.greatestVotes + 1 },
        };
      });
      const nextLocal = saveLocalRivalryVotes({
        ...localVotes,
        greatestRivalryId: rivalryId,
      });
      setLocalVotes(nextLocal);
      track('rivalry_greatest_vote', { rivalryId });
    } finally {
      setSubmittingGreatestId(null);
    }
  };

  const handleVoteConfidence = async (rivalryId: string, pick: RivalryConfidencePick) => {
    if (localVotes.confidenceByRival[rivalryId] || submittingConfidence) return;
    setSubmittingConfidence(pick);
    try {
      const updated = await castRivalryConfidenceVote(rivalryId, pick);
      setTallies((prev) => {
        const current = prev[rivalryId] || createEmptyRivalryTally(rivalryId);
        const fallback: RivalryVoteTally =
          pick === 'confident'
            ? { ...current, confidentVotes: current.confidentVotes + 1 }
            : { ...current, cautiousVotes: current.cautiousVotes + 1 };
        return {
          ...prev,
          [rivalryId]: updated || fallback,
        };
      });
      const nextLocal = saveLocalRivalryVotes({
        ...localVotes,
        confidenceByRival: {
          ...localVotes.confidenceByRival,
          [rivalryId]: pick,
        },
      });
      setLocalVotes(nextLocal);
      track('rivalry_confidence_vote', { rivalryId, pick });
    } finally {
      setSubmittingConfidence(null);
    }
  };

  const activeOverall = useMemo(() => computeOverallH2H(activeDossier), [activeDossier]);
  const activeTally = tallies[activeDossier.id] || createEmptyRivalryTally(activeDossier.id);
  const activeConfidenceTotal = activeTally.confidentVotes + activeTally.cautiousVotes;
  const activeConfidencePct =
    activeConfidenceTotal > 0
      ? Math.round((activeTally.confidentVotes / activeConfidenceTotal) * 100)
      : null;
  const userConfidencePick = localVotes.confidenceByRival[activeDossier.id] || null;
  const isUserGreatestPick = localVotes.greatestRivalryId === activeDossier.id;

  const activeFormatRows: RivalryCardFormatRow[] = useMemo(() => {
    const rows: RivalryCardFormatRow[] = [];
    if (activeDossier.formats.test) {
      rows.push({
        labelEn: 'Test Cricket',
        labelBn: 'টেস্ট ক্রিকেট',
        played: activeDossier.formats.test.played,
        won: activeDossier.formats.test.won,
        lost: activeDossier.formats.test.lost,
        drawnNr: activeDossier.formats.test.drawn + activeDossier.formats.test.nr,
      });
    }
    rows.push({
      labelEn: activeDossier.division === 'women' ? 'Women’s ODI' : 'One Day Internationals',
      labelBn: activeDossier.division === 'women' ? 'নারী ওয়ানডে' : 'ওয়ানডে আন্তর্জাতিক',
      played: activeDossier.formats.odi.played,
      won: activeDossier.formats.odi.won,
      lost: activeDossier.formats.odi.lost,
      drawnNr: activeDossier.formats.odi.drawn + activeDossier.formats.odi.nr,
    });
    rows.push({
      labelEn: activeDossier.division === 'women' ? 'Women’s T20I' : 'T20 Internationals',
      labelBn: activeDossier.division === 'women' ? 'নারী টি-টোয়েন্টি' : 'টি-টোয়েন্টি আন্তর্জাতিক',
      played: activeDossier.formats.t20i.played,
      won: activeDossier.formats.t20i.won,
      lost: activeDossier.formats.t20i.lost,
      drawnNr: activeDossier.formats.t20i.drawn + activeDossier.formats.t20i.nr,
    });
    return rows;
  }, [activeDossier]);

  const handleOpenShareCard = (dossier: RivalryDossier) => {
    const ov = computeOverallH2H(dossier);
    const tally = tallies[dossier.id] || createEmptyRivalryTally(dossier.id);
    const confTotal = tally.confidentVotes + tally.cautiousVotes;
    const confPct = confTotal > 0 ? Math.round((tally.confidentVotes / confTotal) * 100) : null;
    const starEntry = dossier.topPerformers[0];
    const starPlayer = starEntry ? playerMap.get(starEntry.playerId) : undefined;
    const winEntry = dossier.famousWins[0];

    const rows: RivalryCardFormatRow[] = [];
    if (dossier.formats.test) {
      rows.push({
        labelEn: 'Test',
        labelBn: 'টেস্ট',
        played: dossier.formats.test.played,
        won: dossier.formats.test.won,
        lost: dossier.formats.test.lost,
        drawnNr: dossier.formats.test.drawn + dossier.formats.test.nr,
      });
    }
    rows.push({
      labelEn: dossier.division === 'women' ? 'W-ODI' : 'ODI',
      labelBn: dossier.division === 'women' ? 'নারী ওয়ানডে' : 'ওয়ানডে',
      played: dossier.formats.odi.played,
      won: dossier.formats.odi.won,
      lost: dossier.formats.odi.lost,
      drawnNr: dossier.formats.odi.drawn + dossier.formats.odi.nr,
    });
    rows.push({
      labelEn: dossier.division === 'women' ? 'W-T20I' : 'T20I',
      labelBn: dossier.division === 'women' ? 'নারী টি-টোয়েন্টি' : 'টি-টোয়েন্টি',
      played: dossier.formats.t20i.played,
      won: dossier.formats.t20i.won,
      lost: dossier.formats.t20i.lost,
      drawnNr: dossier.formats.t20i.drawn + dossier.formats.t20i.nr,
    });

    setSharePayload({
      rivalryId: dossier.id,
      division: dossier.division,
      code: dossier.code,
      opponentEn: dossier.opponentEn,
      opponentBn: dossier.opponentBn,
      rivalryTitleEn: dossier.rivalryTitleEn,
      rivalryTitleBn: dossier.rivalryTitleBn,
      accentHex: dossier.accentHex,
      firstMeetingYear: dossier.firstMeetingYear,
      totalPlayed: ov.played,
      totalWon: ov.won,
      totalLost: ov.lost,
      homeWins: dossier.homeWins,
      awayNeutralWins: dossier.awayNeutralWins,
      formatRows: rows,
      starNameEn: starPlayer?.knownAs || 'Shakib Al Hasan',
      starNameBn: starPlayer ? getLocalizedPlayerName(starPlayer, 'bn') : 'সাকিব আল হাসান',
      starHighlightEn: starEntry?.highlightEn || '',
      starHighlightBn: starEntry?.highlightBn || '',
      starImageUrl: starPlayer?.imageUrl,
      famousWinHeadlineEn: winEntry?.headlineEn || '',
      famousWinHeadlineBn: winEntry?.headlineBn || '',
      famousWinYear: winEntry?.year || dossier.firstMeetingYear,
      confidencePct: confPct,
      confidenceVotes: confTotal,
    });
  };

  return (
    <div className="min-h-screen bg-[#f6f5f0] dark:bg-[#0d1115] transition-colors">
      <SEOHead
        title={
          lang === 'bn'
            ? `বাংলাদেশ বনাম ${activeDossier.opponentBn} — প্রতিদ্বন্দ্বিতা ও প্রতিপক্ষ ডসিয়ার`
            : `Bangladesh vs ${activeDossier.opponentEn} — Rivalry & Opponent Dossier Hub`
        }
        description={
          lang === 'bn'
            ? 'সব ১০টি টেস্ট খেলুড়ে দেশ ও নারী টাইগ্রেসদের স্মরণীয় প্রতিদ্বন্দ্বিতার টেস্ট, ওয়ানডে ও টি-টোয়েন্টি হেড-টু-হেড রেকর্ড, শীর্ষ খেলোয়াড় ও বিখ্যাত জয়।'
            : 'Explore Bangladesh’s complete Test, ODI & T20I head-to-head dossiers against all 10 Test nations plus Women’s Tigresses rivalries, top performers, famous wins, and live fan polls.'
        }
      />

      {/* Archival Bottle-Green Hero */}
      <section className="relative bg-flag-600 dark:bg-[#03261d] text-white border-b border-flag-700/60 dark:border-emerald-950/80 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 82% 22%, rgba(250, 204, 21, 0.34), transparent 46%), radial-gradient(circle at 12% 84%, rgba(244, 42, 65, 0.25), transparent 40%)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-amber-300">
              <Swords className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'bn'
                  ? 'আন্তর্জাতিক হেড-টু-হেড আর্কাইভ'
                  : 'International Head-to-Head Archive'}
              </span>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold text-emerald-100">
              <Link to="/matches" className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0">
                {lang === 'bn' ? 'ঐতিহাসিক ম্যাচ' : 'Historic Matches'}
              </Link>
              <span aria-hidden="true" className="text-emerald-300/40">·</span>
              <Link to="/debates" className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0">
                {lang === 'bn' ? 'বিতর্ক মঞ্চ' : 'Debate Arena'}
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-4">
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.12] text-white">
                {lang === 'bn'
                  ? 'বাংলাদেশ প্রতিদ্বন্দ্বিতা ও প্রতিপক্ষ ডসিয়ার হাব'
                  : 'Bangladesh Rivalry & Opponent Dossier Hub'}
              </h1>
              <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed max-w-2xl">
                {lang === 'bn'
                  ? 'সব ১০টি টেস্ট খেলুড়ে দেশ এবং নারী টাইগ্রেসদের ৩টি স্মরণীয় প্রতিদ্বন্দ্বিতার পূর্ণাঙ্গ হেড-টু-হেড পরিসংখ্যান, ঘর বনাম বিদেশের জয়, শীর্ষ তারকা, ঐতিহাসিক স্কোরকার্ড ও লাইভ ফ্যান ভোট।'
                  : 'Complete Test, ODI, and T20I head-to-head ledgers across all 10 Men’s Test nations plus 3 iconic Women’s Tigresses rivalries—with top performers, famous victories, live community polls, and shareable PNG cards.'}
              </p>

              {/* Division Filter Segmented Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                {(
                  [
                    { key: 'all', en: 'All 13 Rivalries', bn: 'সব ১৩টি প্রতিদ্বন্দ্বিতা' },
                    { key: 'men', en: 'Men’s 10 Test Nations', bn: 'পুরুষ ১০ টেস্ট দেশ' },
                    { key: 'women', en: 'Women’s Tigresses (3)', bn: 'নারী টাইগ্রেস (৩)' },
                  ] as Array<{ key: DivisionFilter; en: string; bn: string }>
                ).map((tab) => {
                  const active = divisionFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setDivisionFilter(tab.key);
                        updateFilterParams({ division: tab.key });
                      }}
                      className={`px-4 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-amber-400 text-slate-950 border-amber-400'
                          : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                      }`}
                    >
                      {lang === 'bn' ? tab.bn : tab.en}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right KPI Strip */}
            <div className="lg:col-span-5 grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-black/20 border border-white/15 px-3.5 py-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80">
                  {lang === 'bn' ? 'মোট ডসিয়ার' : 'Dossiers'}
                </div>
                <div className="mt-1 text-2xl font-bold tabular-nums text-white">
                  {formatNumber(RIVALRY_DOSSIERS.length, lang)}
                </div>
              </div>
              <div className="rounded-xl bg-black/20 border border-white/15 px-3.5 py-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80">
                  {lang === 'bn' ? 'বাংলাদেশ জয়' : 'BD Wins'}
                </div>
                <div className="mt-1 text-2xl font-bold tabular-nums text-amber-300">
                  {formatNumber(portalTotals.wins, lang)}
                </div>
              </div>
              <div className="rounded-xl bg-black/20 border border-white/15 px-3.5 py-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80">
                  {lang === 'bn' ? 'ফ্যান ব্যালট' : 'Fan Votes'}
                </div>
                <div className="mt-1 text-2xl font-bold tabular-nums text-white">
                  {loadingVotes ? '—' : formatNumber(portalTotals.ballots, lang)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Opponent Switcher Strip */}
      <div className="bg-white dark:bg-[#13191e] border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-2 overflow-x-auto">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0 mr-1">
            {lang === 'bn' ? 'প্রতিপক্ষ:' : 'Opponents:'}
          </span>
          {RIVALRY_DOSSIERS.filter((r) => divisionFilter === 'all' || r.division === divisionFilter).map((r) => {
            const active = r.id === activeDossier.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => handleSelectRival(r.id, false)}
                className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-flag-600 dark:bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {lang === 'bn' ? r.opponentBn : r.opponentEn}
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {/* Section 1: Active Opponent Deep-Dive Dossier */}
        <section
          ref={dossierRef}
          className="rounded-2xl bg-white dark:bg-[#13191e] border border-slate-200 dark:border-slate-800 overflow-hidden"
        >
          {/* Dossier Top Banner */}
          <div className="p-6 sm:p-8 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f151a]">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
              <div className="space-y-2.5 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <span className="font-bold text-flag-600 dark:text-emerald-400">
                    {activeDossier.division === 'women'
                      ? lang === 'bn'
                        ? 'নারী টাইগ্রেস দ্বৈরথ'
                        : 'Women’s Tigresses Rivalry'
                      : lang === 'bn'
                        ? 'পুরুষ আন্তর্জাতিক দ্বৈরথ'
                        : 'Men’s International Rivalry'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {lang === 'bn'
                      ? activeDossier.intensityLabelBn
                      : activeDossier.intensityLabelEn}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {lang === 'bn'
                      ? `প্রথম দেখা ${formatNumber(activeDossier.firstMeetingYear, 'bn')}`
                      : `First Met ${activeDossier.firstMeetingYear}`}
                  </span>
                </div>

                <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {lang === 'bn'
                    ? `${activeDossier.division === 'women' ? 'বাংলাদেশ নারী দল' : 'বাংলাদেশ'} বনাম ${activeDossier.opponentBn}`
                    : `${activeDossier.division === 'women' ? 'Bangladesh Women' : 'Bangladesh'} vs ${activeDossier.opponentEn}`}
                </h2>
                <div className="text-sm sm:text-base font-bold text-flag-600 dark:text-emerald-400">
                  {lang === 'bn' ? activeDossier.rivalryTitleBn : activeDossier.rivalryTitleEn}
                </div>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-prose">
                  {lang === 'bn' ? activeDossier.summaryBn : activeDossier.summaryEn}
                </p>
              </div>

              {/* Primary Dossier Actions */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenShareCard(activeDossier)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-flag-600 hover:bg-flag-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ImageDown className="w-4 h-4" />
                  <span>{lang === 'bn' ? 'ডসিয়ার কার্ড (PNG)' : 'Rivalry Card (PNG)'}</span>
                </button>

                <button
                  type="button"
                  disabled={Boolean(localVotes.greatestRivalryId) || Boolean(submittingGreatestId)}
                  onClick={() => handleVoteGreatest(activeDossier.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold border transition-colors whitespace-nowrap shrink-0 ${
                    isUserGreatestPick
                      ? 'bg-amber-400/20 border-amber-500 text-amber-800 dark:text-amber-300 cursor-default'
                      : localVotes.greatestRivalryId
                        ? 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400 cursor-not-allowed'
                        : 'bg-white dark:bg-[#13191e] border-slate-300 dark:border-slate-700 hover:border-amber-500 text-slate-900 dark:text-white cursor-pointer'
                  }`}
                >
                  {submittingGreatestId === activeDossier.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isUserGreatestPick ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Flame className="w-4 h-4 text-amber-500" />
                  )}
                  <span>
                    {isUserGreatestPick
                      ? lang === 'bn'
                        ? 'আমার #১ প্রতিদ্বন্দ্বিতা'
                        : 'My #1 Rivalry'
                      : lang === 'bn'
                        ? 'সেরা প্রতিদ্বন্দ্বিতা ভোট দিন'
                        : 'Vote #1 Rivalry'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Dossier Body: Head-to-Head Table + Home/Away + Live Confidence Meter */}
          <div className="p-6 sm:p-8 space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Format Head-to-Head Ledger Table */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                    {lang === 'bn'
                      ? 'ফরম্যাটভিত্তিক হেড-টু-হেড রেকর্ড'
                      : 'Format-by-Format Head-to-Head Ledger'}
                  </h3>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                    {lang === 'bn'
                      ? `মোট ${formatNumber(activeOverall.played, 'bn')} ম্যাচ · ${formatNumber(activeOverall.won, 'bn')} জয়`
                      : `${activeOverall.played} Played · ${activeOverall.won} Wins`}
                  </span>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-[#0d1115] border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <th className="py-3 px-4">{lang === 'bn' ? 'ফরম্যাট' : 'Format'}</th>
                        <th className="py-3 px-3 text-right">{lang === 'bn' ? 'ম্যাচ' : 'P'}</th>
                        <th className="py-3 px-3 text-right">{lang === 'bn' ? 'জয়' : 'W'}</th>
                        <th className="py-3 px-3 text-right">{lang === 'bn' ? 'হার' : 'L'}</th>
                        <th className="py-3 px-3 text-right">{lang === 'bn' ? 'ড্র/পরিত্যক্ত' : 'D/NR'}</th>
                        <th className="py-3 px-4 text-right">{lang === 'bn' ? 'জয়ের হার' : 'Win %'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                      {activeFormatRows.map((row) => {
                        const pct = row.played > 0 ? Math.round((row.won / row.played) * 100) : 0;
                        return (
                          <tr
                            key={row.labelEn}
                            className="bg-white dark:bg-[#13191e] hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                          >
                            <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                              {lang === 'bn' ? row.labelBn : row.labelEn}
                            </td>
                            <td className="py-3.5 px-3 text-right tabular-nums text-slate-700 dark:text-slate-300">
                              {formatNumber(row.played, lang)}
                            </td>
                            <td className="py-3.5 px-3 text-right tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                              {formatNumber(row.won, lang)}
                            </td>
                            <td className="py-3.5 px-3 text-right tabular-nums text-rose-700 dark:text-rose-400">
                              {formatNumber(row.lost, lang)}
                            </td>
                            <td className="py-3.5 px-3 text-right tabular-nums text-slate-500 dark:text-slate-400">
                              {formatNumber(row.drawnNr, lang)}
                            </td>
                            <td className="py-3.5 px-4 text-right tabular-nums font-bold text-slate-900 dark:text-white">
                              {formatNumber(pct, lang)}%
                            </td>
                          </tr>
                        );
                      })}
                      <tr className="bg-slate-50 dark:bg-[#0d1115] font-bold">
                        <td className="py-3.5 px-4 text-slate-900 dark:text-white">
                          {lang === 'bn' ? 'সর্বমোট' : 'All Formats Total'}
                        </td>
                        <td className="py-3.5 px-3 text-right tabular-nums text-slate-900 dark:text-white">
                          {formatNumber(activeOverall.played, lang)}
                        </td>
                        <td className="py-3.5 px-3 text-right tabular-nums text-emerald-700 dark:text-emerald-400">
                          {formatNumber(activeOverall.won, lang)}
                        </td>
                        <td className="py-3.5 px-3 text-right tabular-nums text-rose-700 dark:text-rose-400">
                          {formatNumber(activeOverall.lost, lang)}
                        </td>
                        <td className="py-3.5 px-3 text-right tabular-nums text-slate-500 dark:text-slate-400">
                          {formatNumber(activeOverall.drawnNr, lang)}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums text-slate-900 dark:text-white">
                          {formatNumber(activeOverall.winPct, lang)}%
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Home vs Away/Neutral Win Distribution */}
                <div className="rounded-xl bg-slate-50 dark:bg-[#0d1115] border border-slate-200 dark:border-slate-800 p-4">
                  <div className="flex items-center justify-between text-xs font-bold mb-2">
                    <span className="text-slate-700 dark:text-slate-200">
                      {lang === 'bn'
                        ? `ঘরের মাঠে জয়: ${formatNumber(activeDossier.homeWins, 'bn')}`
                        : `Home Wins: ${activeDossier.homeWins}`}
                    </span>
                    <span className="text-slate-700 dark:text-slate-200">
                      {lang === 'bn'
                        ? `বিদেশ ও নিরপেক্ষ ভেন্যুতে জয়: ${formatNumber(activeDossier.awayNeutralWins, 'bn')}`
                        : `Away & Neutral Wins: ${activeDossier.awayNeutralWins}`}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
                    {activeDossier.homeWins + activeDossier.awayNeutralWins > 0 ? (
                      <>
                        <div
                          className="h-full bg-flag-600 dark:bg-emerald-500"
                          style={{
                            width: `${Math.round(
                              (activeDossier.homeWins /
                                (activeDossier.homeWins + activeDossier.awayNeutralWins)) *
                                100
                            )}%`,
                          }}
                        />
                        <div
                          className="h-full bg-amber-400"
                          style={{
                            width: `${Math.round(
                              (activeDossier.awayNeutralWins /
                                (activeDossier.homeWins + activeDossier.awayNeutralWins)) *
                                100
                            )}%`,
                          }}
                        />
                      </>
                    ) : (
                      <div className="h-full w-full bg-slate-300 dark:bg-slate-700" />
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Live Rival Confidence Meter (Firestore) */}
              <div className="lg:col-span-5 flex flex-col justify-between rounded-xl bg-slate-50 dark:bg-[#0d1115] border border-slate-200 dark:border-slate-800 p-5 space-y-5">
                <div>
                  <div className="text-xs font-bold uppercase tracking-[0.14em] text-flag-600 dark:text-emerald-400">
                    {lang === 'bn' ? 'লাইভ ফ্যান জরিপ' : 'Live Community Pulse'}
                  </div>
                  <h3 className="mt-1 font-serif text-xl font-bold text-slate-900 dark:text-white">
                    {lang === 'bn'
                      ? `${activeDossier.opponentBn}-এর বিপক্ষে ফ্যান আত্মবিশ্বাস`
                      : `Rival Confidence Meter vs ${activeDossier.opponentEn}`}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                    {lang === 'bn'
                      ? 'পরবর্তী সিরিজে বাংলাদেশ মুখোমুখি হলে আপনার প্রত্যাশা কী?'
                      : 'When Bangladesh face this opponent next, how confident are you in a Tigers win?'}
                  </p>
                </div>

                {/* Live Meter Readout */}
                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      {lang === 'bn' ? 'টাইগার্স এগিয়ে' : 'Back the Tigers'}
                    </span>
                    <span className="text-2xl font-black tabular-nums text-slate-900 dark:text-white">
                      {activeConfidencePct !== null
                        ? `${formatNumber(activeConfidencePct, lang)}%`
                        : '—'}
                    </span>
                    <span className="text-xs font-bold text-amber-700 dark:text-amber-400">
                      {lang === 'bn' ? 'কঠিন পরীক্ষা' : 'Tough Test'}
                    </span>
                  </div>

                  <div className="h-3.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
                    <div
                      className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-500"
                      style={{ width: `${activeConfidencePct ?? 50}%` }}
                    />
                    <div
                      className="h-full bg-amber-500 transition-all duration-500"
                      style={{ width: `${100 - (activeConfidencePct ?? 50)}%` }}
                    />
                  </div>

                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums text-center">
                    {activeConfidenceTotal > 0
                      ? lang === 'bn'
                        ? `মোট ${formatNumber(activeConfidenceTotal, 'bn')} জন ফ্যান মতামত দিয়েছেন`
                        : `${formatNumber(activeConfidenceTotal, 'en')} community responses recorded`
                      : lang === 'bn'
                        ? 'প্রথম ফ্যান হিসেবে আপনার মতামত দিন!'
                        : 'Be the first fan to rate this matchup!'}
                  </div>
                </div>

                {/* Confidence Buttons */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={Boolean(userConfidencePick) || Boolean(submittingConfidence)}
                    onClick={() => handleVoteConfidence(activeDossier.id, 'confident')}
                    className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
                      userConfidencePick === 'confident'
                        ? 'bg-emerald-600 text-white border-emerald-600 cursor-default'
                        : userConfidencePick
                          ? 'bg-white/60 dark:bg-[#13191e]/60 text-slate-400 border-slate-200 dark:border-slate-800 cursor-not-allowed'
                          : 'bg-white dark:bg-[#13191e] text-slate-900 dark:text-white border-slate-300 dark:border-slate-700 hover:border-emerald-500 cursor-pointer'
                    }`}
                  >
                    {submittingConfidence === 'confident' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : userConfidencePick === 'confident' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <ThumbsUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    )}
                    <span>{lang === 'bn' ? 'আত্মবিশ্বাসী' : 'Back Tigers'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={Boolean(userConfidencePick) || Boolean(submittingConfidence)}
                    onClick={() => handleVoteConfidence(activeDossier.id, 'cautious')}
                    className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
                      userConfidencePick === 'cautious'
                        ? 'bg-amber-500 text-slate-950 border-amber-500 cursor-default'
                        : userConfidencePick
                          ? 'bg-white/60 dark:bg-[#13191e]/60 text-slate-400 border-slate-200 dark:border-slate-800 cursor-not-allowed'
                          : 'bg-white dark:bg-[#13191e] text-slate-900 dark:text-white border-slate-300 dark:border-slate-700 hover:border-amber-500 cursor-pointer'
                    }`}
                  >
                    {submittingConfidence === 'cautious' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : userConfidencePick === 'cautious' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Shield className="w-3.5 h-3.5 text-amber-500" />
                    )}
                    <span>{lang === 'bn' ? 'কঠিন লড়াই' : 'Tough Test'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Top Bangladesh Performers vs Rival */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <h3 className="font-serif text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-4">
                {lang === 'bn'
                  ? `${activeDossier.opponentBn}-এর বিপক্ষে শীর্ষ বাংলাদেশি তারকা`
                  : `Top Bangladesh Performers vs ${activeDossier.opponentEn}`}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {activeDossier.topPerformers.map((perf) => {
                  const player = playerMap.get(perf.playerId);
                  const displayName = player
                    ? lang === 'bn'
                      ? getLocalizedPlayerName(player, 'bn')
                      : player.knownAs
                    : perf.playerId;
                  return (
                    <Link
                      key={perf.playerId}
                      to={`/players/${perf.playerId}`}
                      className="group flex items-start gap-3.5 rounded-xl bg-slate-50 dark:bg-[#0d1115] border border-slate-200 dark:border-slate-800 hover:border-flag-500 dark:hover:border-emerald-500 p-4 transition-colors"
                    >
                      <PlayerAvatar
                        name={player?.knownAs || perf.playerId}
                        imageUrl={player?.imageUrl}
                        size="sm"
                        className="shrink-0 mt-0.5"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-flag-600 dark:group-hover:text-emerald-400 transition-colors truncate">
                          {displayName}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {lang === 'bn' ? perf.roleBn : perf.roleEn}
                        </div>
                        <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                          {lang === 'bn' ? perf.highlightBn : perf.highlightEn}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Famous Bangladesh Wins Against Rival */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <h3 className="font-serif text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-4">
                {lang === 'bn'
                  ? `${activeDossier.opponentBn}-এর বিপক্ষে স্মরণীয় বাংলাদেশ জয়`
                  : `Famous Bangladesh Wins vs ${activeDossier.opponentEn}`}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {activeDossier.famousWins.map((win) => (
                  <div
                    key={`${win.year}-${win.headlineEn}`}
                    className="flex flex-col justify-between rounded-xl bg-white dark:bg-[#0d1115] border border-slate-200 dark:border-slate-800 p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                        <span className="font-bold text-flag-600 dark:text-emerald-400">
                          {formatNumber(win.year, lang)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {lang === 'bn' ? translateFormat(win.format, 'bn') : win.format}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">
                          {lang === 'bn' ? win.venueBn : win.venueEn}
                        </span>
                      </div>
                      <h4 className="mt-2 font-serif text-base font-bold text-slate-900 dark:text-white leading-snug">
                        {lang === 'bn' ? win.headlineBn : win.headlineEn}
                      </h4>
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {lang === 'bn' ? win.detailBn : win.detailEn}
                      </p>
                    </div>

                    {win.matchId && (
                      <Link
                        to={`/matches/${win.matchId}`}
                        className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 inline-flex items-center gap-1.5 text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                      >
                        <ScrollText className="w-3.5 h-3.5" />
                        <span>
                          {lang === 'bn' ? 'পূর্ণ স্কোরকার্ড দেখুন' : 'View Full Scorecard'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Greatest Bangladesh Rivalry Live Community Poll */}
        <section className="rounded-2xl bg-white dark:bg-[#13191e] border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.16em] text-flag-600 dark:text-emerald-400">
                {lang === 'bn' ? 'সর্বকালের ফ্যান জরিপ' : 'Live Firestore Community Poll'}
              </div>
              <h2 className="mt-1 font-serif text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                {lang === 'bn'
                  ? 'বাংলাদেশের সেরা ক্রিকেট প্রতিদ্বন্দ্বিতা কোনটি?'
                  : 'Greatest Bangladesh Cricket Rivalry Leaderboard'}
              </h2>
            </div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              {lang === 'bn'
                ? `মোট ভোট: ${formatNumber(greatestLeaderboard.totalGreatest, 'bn')}`
                : `Total Ballots: ${formatNumber(greatestLeaderboard.totalGreatest, 'en')}`}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-5 gap-3">
            {greatestLeaderboard.top.map(({ dossier, votes, pct }, idx) => {
              const picked = localVotes.greatestRivalryId === dossier.id;
              return (
                <div
                  key={dossier.id}
                  className={`flex flex-col justify-between rounded-xl p-4 border transition-colors ${
                    picked
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500'
                      : 'bg-slate-50 dark:bg-[#0d1115] border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">
                        #{formatNumber(idx + 1, lang)}
                      </span>
                      <span className="text-flag-600 dark:text-emerald-400">
                        {formatNumber(pct, lang)}%
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectRival(dossier.id, true)}
                      className="mt-1 text-left font-serif text-base font-bold text-slate-900 dark:text-white hover:text-flag-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
                    >
                      {lang === 'bn' ? dossier.opponentBn : dossier.opponentEn}
                    </button>
                    <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatNumber(votes, lang)}{' '}
                      {lang === 'bn' ? 'ভোট' : votes === 1 ? 'vote' : 'votes'}
                    </div>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-flag-600 dark:bg-emerald-500 rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(pct, votes > 0 ? 6 : 0)}%` }}
                      />
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(localVotes.greatestRivalryId) || Boolean(submittingGreatestId)}
                      onClick={() => handleVoteGreatest(dossier.id)}
                      className={`w-full py-1.5 px-2.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
                        picked
                          ? 'bg-emerald-600 text-white border-emerald-600 cursor-default'
                          : localVotes.greatestRivalryId
                            ? 'bg-white/60 dark:bg-[#13191e]/60 text-slate-400 border-slate-200 dark:border-slate-800 cursor-not-allowed'
                            : 'bg-white dark:bg-[#13191e] text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-flag-600 cursor-pointer'
                      }`}
                    >
                      {picked
                        ? lang === 'bn'
                          ? 'ভোট দেওয়া হয়েছে'
                          : 'Voted #1'
                        : lang === 'bn'
                          ? 'ভোট দিন'
                          : 'Vote #1'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 3: Complete 13-Opponent Rivalry Matrix Grid */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.16em] text-flag-600 dark:text-emerald-400">
                {lang === 'bn' ? 'সব প্রতিপক্ষের তালিকা' : 'Complete Opponent Directory'}
              </div>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {lang === 'bn'
                  ? 'যেকোনো প্রতিপক্ষের ডসিয়ার খুলুন'
                  : 'Inspect Any Bangladesh Opponent Dossier'}
              </h2>
            </div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              {formatNumber(filteredDossiers.length, lang)}{' '}
              {lang === 'bn' ? 'টি ডসিয়ার' : 'dossiers shown'}
            </span>
          </div>

          <div className="bg-white dark:bg-[#13191e] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'প্রতিপক্ষ, কোড বা সাল খুঁজুন...'
                    : 'Search opponent, code, or year...'
                }
                className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-[#0d1115] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-flag-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={lang === 'bn' ? 'সার্চ মুছুন' : 'Clear search'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label={lang === 'bn' ? 'প্রতিপক্ষ সাজান' : 'Sort opponents'}
                value={sortBy}
                onChange={(e) => {
                  const val = e.target.value as RivalrySort;
                  setSortBy(val);
                  updateFilterParams({ sort: val });
                }}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 dark:bg-[#0d1115] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-flag-500"
              >
                <option value="curated">{lang === 'bn' ? 'নির্বাচিত ক্রম' : 'Curated Order'}</option>
                <option value="wins">{lang === 'bn' ? 'সর্বাধিক বাংলাদেশ জয়' : 'Most BD Wins'}</option>
                <option value="winpct">{lang === 'bn' ? 'সেরা জয়ের হার' : 'Best Win %'}</option>
                <option value="played">{lang === 'bn' ? 'সর্বাধিক ম্যাচ' : 'Most Matches'}</option>
                <option value="votes">{lang === 'bn' ? 'সর্বাধিক ভোট' : 'Most Voted'}</option>
                <option value="oldest">{lang === 'bn' ? 'পুরাতন প্রতিদ্বন্দ্বিতা' : 'Oldest Rivalry'}</option>
              </select>

              {hasDirFilters && (
                <button
                  type="button"
                  onClick={resetDirFilters}
                  className="text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
                >
                  {lang === 'bn' ? 'রিসেট' : 'Reset'}
                </button>
              )}
            </div>
          </div>

          {filteredDossiers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#13191e] p-10 text-center">
              <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                {lang === 'bn'
                  ? 'এই সার্চে কোনো প্রতিপক্ষ পাওয়া যায়নি।'
                  : 'No rival dossiers match your current filter or search.'}
              </p>
              <button
                type="button"
                onClick={resetDirFilters}
                className="mt-3 px-4 py-2 rounded-xl bg-flag-600 text-white text-xs font-bold cursor-pointer hover:bg-flag-700"
              >
                {lang === 'bn' ? 'সব প্রতিপক্ষ দেখুন' : 'Reset Filters'}
              </button>
            </div>
          ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDossiers.map((dossier) => {
              const ov = computeOverallH2H(dossier);
              const isSelected = dossier.id === activeDossier.id;
              const tally = tallies[dossier.id];
              const confTotal = (tally?.confidentVotes || 0) + (tally?.cautiousVotes || 0);
              const confPct =
                confTotal > 0
                  ? Math.round(((tally?.confidentVotes || 0) / confTotal) * 100)
                  : null;

              return (
                <button
                  key={dossier.id}
                  type="button"
                  onClick={() => handleSelectRival(dossier.id, true)}
                  className={`text-left rounded-xl p-5 border transition-colors cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-flag-600 dark:bg-[#053528] text-white border-amber-400 ring-1 ring-amber-400/40'
                      : 'bg-white dark:bg-[#13191e] text-slate-900 dark:text-white border-slate-200 dark:border-slate-800 hover:border-flag-500 dark:hover:border-emerald-500'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`text-xs font-extrabold uppercase tracking-wider font-mono ${
                          isSelected
                            ? 'text-amber-300'
                            : 'text-flag-600 dark:text-emerald-400'
                        }`}
                      >
                        BAN vs {dossier.code}
                      </span>
                      <span
                        className={`text-[11px] font-semibold tabular-nums ${
                          isSelected ? 'text-emerald-100/80' : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {dossier.division === 'women'
                          ? lang === 'bn'
                            ? 'নারী'
                            : 'Women'
                          : lang === 'bn'
                            ? 'পুরুষ'
                            : 'Men'}{' '}
                        · {formatNumber(dossier.firstMeetingYear, lang)}
                      </span>
                    </div>

                    <div className="font-serif text-xl font-bold leading-snug">
                      {lang === 'bn' ? dossier.opponentBn : dossier.opponentEn}
                    </div>
                    <div
                      className={`mt-1 text-xs font-medium line-clamp-1 ${
                        isSelected ? 'text-emerald-100/85' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {lang === 'bn' ? dossier.rivalryTitleBn : dossier.rivalryTitleEn}
                    </div>
                  </div>

                  {/* Compact Format W-L Strip */}
                  <div className="mt-4 pt-3.5 border-t border-current/10 space-y-2.5">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className={isSelected ? 'text-emerald-100' : 'text-slate-600 dark:text-slate-300'}>
                        {lang === 'bn'
                          ? `মোট ${formatNumber(ov.played, 'bn')} ম্যাচ`
                          : `${ov.played} Matches`}
                      </span>
                      <span className="font-bold">
                        {lang === 'bn'
                          ? `${formatNumber(ov.won, 'bn')} জয় · ${formatNumber(ov.lost, 'bn')} হার`
                          : `${ov.won}W · ${ov.lost}L`}
                      </span>
                    </div>

                    <div
                      className={`h-1.5 w-full rounded-full overflow-hidden flex ${
                        isSelected ? 'bg-white/15' : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                    >
                      <div
                        className={isSelected ? 'bg-amber-400 h-full' : 'bg-emerald-600 dark:bg-emerald-500 h-full'}
                        style={{ width: `${ov.winPct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums">
                      <span className={isSelected ? 'text-amber-300' : 'text-slate-500 dark:text-slate-400'}>
                        {confPct !== null
                          ? lang === 'bn'
                            ? `আত্মবিশ্বাস ${formatNumber(confPct, 'bn')}%`
                            : `${confPct}% Fan Confidence`
                          : lang === 'bn'
                            ? `জয়ের হার ${formatNumber(ov.winPct, 'bn')}%`
                            : `${ov.winPct}% Win Rate`}
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold">
                        <Trophy className="w-3 h-3" />
                        <span>{lang === 'bn' ? 'ডসিয়ার' : 'Dossier'}</span>
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          )}
        </section>

        {/* Zero-Firestore Side-by-Side Opponent Comparison Explorer */}
        <RivalryCompareExplorer
          lang={lang}
          activeRivalId={activeDossier.id}
          onOpenDossier={(id) => handleSelectRival(id, true)}
        />
      </div>

      {/* Bilingual PNG Rivalry Dossier Card Modal */}
      {sharePayload && (
        <StatCardModal
          mode="rivalry"
          isOpen={Boolean(sharePayload)}
          onClose={() => setSharePayload(null)}
          rivalry={sharePayload}
        />
      )}
    </div>
  );
}
