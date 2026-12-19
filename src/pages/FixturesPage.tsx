import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CalendarPlus,
  Check,
  Clock,
  ExternalLink,
  Globe,
  ImageDown,
  MapPin,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTrackEvent } from '../hooks/useTrackEvent';
import {
  formatNumber,
  getLocalizedPlayerName,
  translateFormat,
  translateRole,
} from '../i18n/translations';
import {
  BangladeshFixture,
  FixtureFormat,
  FixtureTeamScope,
  FixtureTimezoneMode,
  RECENT_BANGLADESH_RESULTS,
  UPCOMING_BANGLADESH_FIXTURES,
  buildFixtureIcsContent,
  buildSeriesIcsContent,
  formatFixtureDateTime,
} from '../data/fixturesSchedule';
import {
  LocalFixtureVote,
  MatchdayPredictionTally,
  StarPickKey,
  WinnerPickKey,
  createEmptyTally,
  fetchAllMatchdayPredictions,
  loadLocalMatchdayVotes,
  saveLocalMatchdayVote,
  voteMatchdayStar,
  voteMatchdayWinner,
} from '../services/matchdayPredictions';
import { Player } from '../types/player';
import { MatchdayCardPayload } from '../utils/statCardCanvas';
import PlayerAvatar from '../components/PlayerAvatar';
import SEOHead from '../components/SEOHead';
import StatCardModal from '../components/StatCardModal';

type HubTab = 'upcoming' | 'results';
type TeamFilter = 'all' | FixtureTeamScope;
type FormatFilter = 'all' | FixtureFormat;

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getCountdownParts(targetIso: string, nowMs: number): CountdownParts {
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  const diff = Math.max(0, targetMs - nowMs);
  const totalSec = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
  };
}

function padTwo(val: number, lang: 'en' | 'bn'): string {
  const s = formatNumber(val, lang);
  return val < 10 ? `${lang === 'bn' ? '০' : '0'}${s}` : s;
}

function triggerIcsDownload(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function FixturesPage() {
  const { players } = useData();
  const { lang } = useLanguage();
  const { track } = useTrackEvent();

  const [hubTab, setHubTab] = useState<HubTab>('upcoming');
  const [teamFilter, setTeamFilter] = useState<TeamFilter>('all');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [tzMode, setTzMode] = useState<FixtureTimezoneMode>('bst');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [tallies, setTallies] = useState<Record<string, MatchdayPredictionTally>>({});
  const [localVotes, setLocalVotes] = useState<Record<string, LocalFixtureVote>>(() =>
    loadLocalMatchdayVotes()
  );
  const [submittingKey, setSubmittingKey] = useState<string | null>(null);
  const [downloadedIcsId, setDownloadedIcsId] = useState<string | null>(null);
  const [selectedMatchdayCard, setSelectedMatchdayCard] =
    useState<MatchdayCardPayload | null>(null);

  // Live 1-second countdown ticker
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Load all live Firestore prediction tallies in a single bounded read
  useEffect(() => {
    let active = true;
    void fetchAllMatchdayPredictions().then((map) => {
      if (active) setTallies(map);
    });
    return () => {
      active = false;
    };
  }, []);

  const playersById = useMemo(() => {
    const map = new Map<string, Player>();
    players.forEach((p) => map.set(p.id, p));
    return map;
  }, [players]);

  const nextMatch = useMemo(() => {
    const future = UPCOMING_BANGLADESH_FIXTURES.filter(
      (f) => new Date(f.startTimeIso).getTime() > nowMs
    ).sort(
      (a, b) => new Date(a.startTimeIso).getTime() - new Date(b.startTimeIso).getTime()
    );
    return future[0] || UPCOMING_BANGLADESH_FIXTURES[0];
  }, [nowMs]);

  const nextCountdown = useMemo(
    () => (nextMatch ? getCountdownParts(nextMatch.startTimeIso, nowMs) : null),
    [nextMatch, nowMs]
  );

  const filteredUpcoming = useMemo(() => {
    return UPCOMING_BANGLADESH_FIXTURES.filter((f) => {
      if (teamFilter !== 'all' && f.team !== teamFilter) return false;
      if (formatFilter !== 'all' && f.format !== formatFilter) return false;
      return true;
    });
  }, [teamFilter, formatFilter]);

  // Group filtered fixtures by seriesId preserving chronological order
  const groupedSeries = useMemo(() => {
    const order: string[] = [];
    const map = new Map<string, BangladeshFixture[]>();
    filteredUpcoming.forEach((f) => {
      const sId = f.seriesId || f.id;
      if (!map.has(sId)) {
        order.push(sId);
        map.set(sId, []);
      }
      map.get(sId)!.push(f);
    });
    return order.map((seriesId) => {
      const items = map.get(seriesId)!;
      return {
        seriesId,
        lead: items[0],
        fixtures: items,
      };
    });
  }, [filteredUpcoming]);

  const filteredResults = useMemo(() => {
    return RECENT_BANGLADESH_RESULTS.filter((r) => {
      if (teamFilter !== 'all' && r.team !== teamFilter) return false;
      if (formatFilter !== 'all' && r.format !== formatFilter) return false;
      return true;
    });
  }, [teamFilter, formatFilter]);

  const totalCommunityVotes = useMemo(() => {
    return Object.values(tallies).reduce(
      (sum, t) =>
        sum + t.banVotes + t.oppVotes + t.drawVotes + t.star1Votes + t.star2Votes + t.star3Votes,
      0
    );
  }, [tallies]);

  const getTally = (fixtureId: string): MatchdayPredictionTally =>
    tallies[fixtureId] || createEmptyTally(fixtureId);

  const handleWinnerVote = async (fixture: BangladeshFixture, pick: WinnerPickKey) => {
    if (localVotes[fixture.id]?.winner || submittingKey) return;
    const key = `${fixture.id}_w_${pick}`;
    setSubmittingKey(key);

    // Optimistic local state + persistence
    const updatedLocal = saveLocalMatchdayVote(fixture.id, { winner: pick });
    setLocalVotes(updatedLocal);
    const fieldName =
      pick === 'ban' ? 'banVotes' : pick === 'opp' ? 'oppVotes' : 'drawVotes';

    setTallies((prev) => {
      const cur = prev[fixture.id] || createEmptyTally(fixture.id);
      return {
        ...prev,
        [fixture.id]: { ...cur, [fieldName]: cur[fieldName] + 1 },
      };
    });

    const synced = await voteMatchdayWinner(fixture.id, pick);
    if (synced) {
      setTallies((prev) => ({ ...prev, [fixture.id]: synced }));
    }
    track('matchday_winner_vote', { fixture_id: fixture.id, pick, team: fixture.team });
    setSubmittingKey(null);
  };

  const handleStarVote = async (
    fixture: BangladeshFixture,
    pick: StarPickKey,
    playerId: string
  ) => {
    if (localVotes[fixture.id]?.star || submittingKey) return;
    const key = `${fixture.id}_s_${pick}`;
    setSubmittingKey(key);

    const updatedLocal = saveLocalMatchdayVote(fixture.id, { star: pick });
    setLocalVotes(updatedLocal);
    const fieldName =
      pick === 'star1' ? 'star1Votes' : pick === 'star2' ? 'star2Votes' : 'star3Votes';

    setTallies((prev) => {
      const cur = prev[fixture.id] || createEmptyTally(fixture.id);
      return {
        ...prev,
        [fixture.id]: { ...cur, [fieldName]: cur[fieldName] + 1 },
      };
    });

    const synced = await voteMatchdayStar(fixture.id, pick);
    if (synced) {
      setTallies((prev) => ({ ...prev, [fixture.id]: synced }));
    }
    track('matchday_star_vote', {
      fixture_id: fixture.id,
      player_id: playerId,
      team: fixture.team,
    });
    setSubmittingKey(null);
  };

  const handleDownloadFixtureIcs = (fixture: BangladeshFixture) => {
    const ics = buildFixtureIcsContent(fixture, lang);
    triggerIcsDownload(ics, `cricketerbd-${fixture.id}.ics`);
    setDownloadedIcsId(fixture.id);
    window.setTimeout(() => setDownloadedIcsId(null), 2200);
    track('fixture_ics_download', { fixture_id: fixture.id, scope: 'single' });
  };

  const handleDownloadSeriesIcs = (
    seriesId: string,
    seriesName: string,
    fixtures: BangladeshFixture[]
  ) => {
    const ics = buildSeriesIcsContent(fixtures, seriesName, lang);
    triggerIcsDownload(ics, `cricketerbd-series-${seriesId}.ics`);
    setDownloadedIcsId(`series_${seriesId}`);
    window.setTimeout(() => setDownloadedIcsId(null), 2200);
    track('fixture_ics_download', { fixture_id: seriesId, scope: 'series' });
  };

  const openMatchdayCard = (fixture: BangladeshFixture) => {
    const tally = getTally(fixture.id);
    const userVote = localVotes[fixture.id] || {};
    const totalWinnerVotes = tally.banVotes + tally.oppVotes + tally.drawVotes;
    const banPct =
      totalWinnerVotes > 0 ? Math.round((tally.banVotes / totalWinnerVotes) * 100) : 65;
    const drawPct =
      totalWinnerVotes > 0 ? Math.round((tally.drawVotes / totalWinnerVotes) * 100) : 0;
    const oppPct = totalWinnerVotes > 0 ? Math.max(0, 100 - banPct - drawPct) : 35;

    const banNameEn = fixture.team === 'women' ? 'Bangladesh Women Win' : 'Bangladesh Win';
    const banNameBn = fixture.team === 'women' ? 'বাংলাদেশ নারী দলের জয়' : 'বাংলাদেশের জয়';

    const winnerPickLabelEn =
      userVote.winner === 'opp'
        ? `${fixture.opponentEn} Win`
        : userVote.winner === 'draw'
          ? 'Draw / Tie'
          : banNameEn;
    const winnerPickLabelBn =
      userVote.winner === 'opp'
        ? `${fixture.opponentBn} জয়ী`
        : userVote.winner === 'draw'
          ? 'ড্র / টাই'
          : banNameBn;

    const totalStarVotes = tally.star1Votes + tally.star2Votes + tally.star3Votes;
    const starVotesArr = [tally.star1Votes, tally.star2Votes, tally.star3Votes];
    let chosenStarIdx = 0;
    if (userVote.star === 'star2') chosenStarIdx = 1;
    else if (userVote.star === 'star3') chosenStarIdx = 2;
    else if (!userVote.star && totalStarVotes > 0) {
      chosenStarIdx = starVotesArr.indexOf(Math.max(...starVotesArr));
    }

    const spotlightIds = fixture.spotlightPlayerIds || [];
    const starPlayerId = spotlightIds[chosenStarIdx];
    const starPlayer = starPlayerId ? playersById.get(starPlayerId) : undefined;
    const starSharePct =
      totalStarVotes > 0
        ? Math.round((starVotesArr[chosenStarIdx] / totalStarVotes) * 100)
        : undefined;

    const formatLabelEn = fixture.format === 'Multi-Format' ? 'Multi-Format' : fixture.format;
    const formatLabelBn =
      fixture.format === 'Multi-Format'
        ? 'মাল্টি-ফরম্যাট'
        : translateFormat(fixture.format, 'bn');

    setSelectedMatchdayCard({
      fixtureId: fixture.id,
      team: fixture.team,
      formatLabelEn,
      formatLabelBn,
      seriesEn: fixture.seriesEn,
      seriesBn: fixture.seriesBn,
      matchLabelEn: fixture.matchLabelEn,
      matchLabelBn: fixture.matchLabelBn,
      opponentEn: fixture.opponentEn,
      opponentBn: fixture.opponentBn,
      venueEn: fixture.venueEn,
      venueBn: fixture.venueBn,
      kickoffEn: formatFixtureDateTime(fixture.startTimeIso, 'en', tzMode, fixture.confirmedTime),
      kickoffBn: formatFixtureDateTime(fixture.startTimeIso, 'bn', tzMode, fixture.confirmedTime),
      winnerPickLabelEn,
      winnerPickLabelBn,
      banPct,
      oppPct,
      drawPct,
      totalWinnerVotes,
      starNameEn: starPlayer?.knownAs,
      starNameBn: starPlayer ? getLocalizedPlayerName(starPlayer, 'bn', 'short') : undefined,
      starImageUrl: starPlayer?.imageUrl,
      starSharePct,
      totalStarVotes,
    });
    track('matchday_card_open', { fixture_id: fixture.id });
  };

  const seoTitle =
    lang === 'bn'
      ? 'বাংলাদেশ ক্রিকেট সময়সূচি ও ম্যাচডে প্রেডিক্টর | Cricketer.bd'
      : 'Bangladesh Cricket Series Calendar & Matchday Predictor | Cricketer.bd';
  const seoDesc =
    lang === 'bn'
      ? 'বাংলাদেশ পুরুষ ও নারী দলের আসন্ন আন্তর্জাতিক সিরিজের সময়সূচি, বাংলাদেশ ও স্থানীয় সময় রূপান্তর, ক্যালেন্ডার রিমাইন্ডার (.ics), লাইভ ফ্যান পোল ও ম্যাচডে প্রেডিকশন কার্ড।'
      : 'Follow upcoming Bangladesh Men’s and Women’s international series with BST/Local kickoff times, one-click .ics calendar exports, live Match Winner & Player to Watch polls, and shareable PNG Matchday Cards.';

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 pb-20">
      <SEOHead title={seoTitle} description={seoDesc} />

      {/* Hero + Next Match Live Countdown */}
      <section className="relative bg-flag-600 dark:bg-[#03261d] text-white border-b border-white/10 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-flag-600 via-flag-500 to-flag-600/90 dark:from-[#021d16] dark:via-[#032a20] dark:to-slate-950" />
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 w-96 h-96 rounded-full border border-white/10 pointer-events-none"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-flag-gold-400">
                {lang === 'bn'
                  ? 'বাংলাদেশ আন্তর্জাতিক ক্রিকেট সূচি ও ফ্যান পোল'
                  : 'Bangladesh International Schedule & Fan Predictor'}
              </p>
              <h1 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-[1.08]">
                {lang === 'bn' ? (
                  <>
                    সিরিজ ক্যালেন্ডার ও{' '}
                    <span className="text-flag-gold-400">ম্যাচডে প্রেডিক্টর</span>
                  </>
                ) : (
                  <>
                    Series Calendar &{' '}
                    <span className="text-flag-gold-400">Matchday Predictor</span>
                  </>
                )}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-white/80 leading-relaxed max-w-2xl">
                {lang === 'bn'
                  ? 'পুরুষ ও নারী দলের আসন্ন আন্তর্জাতিক সিরিজের সময়সূচি দেখুন, বাংলাদেশ ও স্থানীয় সময় বদলান, ক্যালেন্ডারে সেভ করুন এবং ম্যাচ বিজয়ী ও নজরে থাকা তারকা নির্বাচন করে শেয়ারযোগ্য PNG কার্ড তৈরি করুন।'
                  : 'Track every upcoming Men’s and Women’s Bangladesh tour, toggle Dhaka (BST) or Local kickoff times, export .ics calendar reminders, vote in live community matchday polls, and share bilingual PNG Prediction Cards.'}
              </p>

              {/* Archival Ledger Counters */}
              <div className="mt-6 flex flex-wrap items-center gap-6 pt-5 border-t border-white/15">
                <div>
                  <p className="text-2xl font-black tabular-nums text-flag-gold-400">
                    {formatNumber(UPCOMING_BANGLADESH_FIXTURES.length, lang)}
                  </p>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-white/70">
                    {lang === 'bn' ? 'আসন্ন ম্যাচ ও সফর' : 'Upcoming Fixtures'}
                  </p>
                </div>
                <div className="h-8 w-px bg-white/15" aria-hidden="true" />
                <div>
                  <p className="text-2xl font-black tabular-nums text-white">
                    {formatNumber(totalCommunityVotes, lang)}
                  </p>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-white/70">
                    {lang === 'bn' ? 'লাইভ ফ্যান প্রেডিকশন' : 'Live Fan Predictions'}
                  </p>
                </div>
                <div className="h-8 w-px bg-white/15" aria-hidden="true" />
                <div>
                  <p className="text-2xl font-black tabular-nums text-white">
                    {lang === 'bn' ? 'পুরুষ ও নারী' : 'Men & Women'}
                  </p>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-white/70">
                    {lang === 'bn' ? 'আইসিসি এফটিপি ২০২৬–২৭' : 'ICC FTP 2026–27'}
                  </p>
                </div>
              </div>
            </div>

            {/* Next Match Live Countdown Card */}
            {nextMatch && nextCountdown && (
              <div className="lg:col-span-5 bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-black uppercase tracking-[0.18em] text-flag-gold-400">
                    {lang === 'bn' ? 'পরবর্তী বাংলাদেশ ম্যাচ' : 'Next Bangladesh Match'}
                  </p>
                  <span className="text-[11px] font-bold text-white/80">
                    {nextMatch.team === 'women'
                      ? lang === 'bn'
                        ? 'নারী টাইগ্রেস'
                        : 'Tigresses'
                      : lang === 'bn'
                        ? 'পুরুষ টাইগার্স'
                        : 'Tigers'}{' '}
                    ·{' '}
                    {nextMatch.format === 'Multi-Format'
                      ? lang === 'bn'
                        ? 'মাল্টি-ফরম্যাট'
                        : 'Multi-Format'
                      : translateFormat(nextMatch.format, lang)}
                  </span>
                </div>

                <h2 className="mt-2 text-lg sm:text-xl font-black text-white leading-snug">
                  {lang === 'bn' ? nextMatch.matchLabelBn : nextMatch.matchLabelEn}
                </h2>
                <p className="mt-1 text-xs text-white/75 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="tabular-nums">
                    {formatFixtureDateTime(
                      nextMatch.startTimeIso,
                      lang,
                      tzMode,
                      nextMatch.confirmedTime
                    )}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{lang === 'bn' ? nextMatch.venueBn : nextMatch.venueEn}</span>
                </p>

                {/* Live Countdown Digits */}
                <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                  {[
                    { val: nextCountdown.days, en: 'Days', bn: 'দিন' },
                    { val: nextCountdown.hours, en: 'Hrs', bn: 'ঘণ্টা' },
                    { val: nextCountdown.minutes, en: 'Min', bn: 'মিনিট' },
                    { val: nextCountdown.seconds, en: 'Sec', bn: 'সেকেন্ড' },
                  ].map((unit) => (
                    <div
                      key={unit.en}
                      className="rounded-xl bg-black/25 border border-white/15 py-2.5 px-1"
                    >
                      <p className="text-xl sm:text-2xl font-black tabular-nums text-flag-gold-400 leading-none">
                        {padTwo(unit.val, lang)}
                      </p>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-white/70 mt-1">
                        {lang === 'bn' ? unit.bn : unit.en}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <a
                    href={`#fixture-${nextMatch.id}`}
                    onClick={() => setHubTab('upcoming')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-flag-gold-400 hover:bg-flag-gold-300 text-gray-950 text-xs font-black transition-colors whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'এখনই প্রেডিক্ট করুন' : 'Predict Now'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDownloadFixtureIcs(nextMatch)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {downloadedIcsId === nextMatch.id ? (
                      <Check className="w-3.5 h-3.5 text-flag-gold-400 shrink-0" aria-hidden="true" />
                    ) : (
                      <CalendarPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {downloadedIcsId === nextMatch.id
                        ? lang === 'bn'
                          ? 'ডাউনলোড হয়েছে'
                          : 'Saved .ics'
                        : lang === 'bn'
                          ? 'ক্যালেন্ডারে যোগ করুন'
                          : 'Add .ics'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-6">
        {/* Controls Bar: View Switch, Team Filter, Format Filter, BST/Local Timezone Toggle */}
        <section
          aria-label={lang === 'bn' ? 'সূচি ফিল্টার ও সময় অঞ্চল' : 'Schedule Filters & Timezone'}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-4 space-y-4"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* View Tabs */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setHubTab('upcoming')}
                aria-pressed={hubTab === 'upcoming'}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  hubTab === 'upcoming'
                    ? 'bg-flag-600 text-white border-flag-600'
                    : 'bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-flag-500'
                }`}
              >
                {lang === 'bn'
                  ? `আসন্ন সিরিজ ও প্রেডিক্টর (${formatNumber(UPCOMING_BANGLADESH_FIXTURES.length, 'bn')})`
                  : `Upcoming & Predictor (${UPCOMING_BANGLADESH_FIXTURES.length})`}
              </button>
              <button
                type="button"
                onClick={() => setHubTab('results')}
                aria-pressed={hubTab === 'results'}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  hubTab === 'results'
                    ? 'bg-flag-600 text-white border-flag-600'
                    : 'bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-flag-500'
                }`}
              >
                {lang === 'bn'
                  ? `সাম্প্রতিক ফলাফল (${formatNumber(RECENT_BANGLADESH_RESULTS.length, 'bn')})`
                  : `Recent Results (${RECENT_BANGLADESH_RESULTS.length})`}
              </button>
            </div>

            {/* BST vs Local Timezone Segmented Toggle */}
            <div className="flex items-center gap-2 self-start lg:self-auto">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-gray-500 dark:text-slate-400 whitespace-nowrap">
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                {lang === 'bn' ? 'সময় অঞ্চল:' : 'Kickoff Time:'}
              </span>
              <div className="inline-flex rounded-xl bg-gray-100 dark:bg-slate-800 p-1 border border-gray-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setTzMode('bst')}
                  aria-pressed={tzMode === 'bst'}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    tzMode === 'bst'
                      ? 'bg-white dark:bg-slate-900 text-flag-600 dark:text-emerald-400 shadow-xs'
                      : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200'
                  }`}
                >
                  {lang === 'bn' ? 'ঢাকা (BST)' : 'Dhaka (BST)'}
                </button>
                <button
                  type="button"
                  onClick={() => setTzMode('local')}
                  aria-pressed={tzMode === 'local'}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    tzMode === 'local'
                      ? 'bg-white dark:bg-slate-900 text-flag-600 dark:text-emerald-400 shadow-xs'
                      : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200'
                  }`}
                >
                  {lang === 'bn' ? 'আমার স্থানীয় সময়' : 'My Local Time'}
                </button>
              </div>
            </div>
          </div>

          {/* Secondary Filter Row: Team + Format */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', en: 'All Teams', bn: 'সব দল' },
                  { id: 'men', en: "Men's Tigers", bn: 'পুরুষ টাইগার্স' },
                  { id: 'women', en: "Women's Tigresses", bn: 'নারী টাইগ্রেস' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTeamFilter(item.id)}
                  aria-pressed={teamFilter === item.id}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    teamFilter === item.id
                      ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 border-gray-900 dark:border-slate-100'
                      : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-400'
                  }`}
                >
                  {lang === 'bn' ? item.bn : item.en}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'Test', 'ODI', 'T20I', 'Multi-Format'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormatFilter(fmt)}
                  aria-pressed={formatFilter === fmt}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    formatFilter === fmt
                      ? 'bg-flag-50 dark:bg-emerald-950/60 text-flag-700 dark:text-emerald-300 border-flag-500/50 dark:border-emerald-500/60'
                      : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-400'
                  }`}
                >
                  {fmt === 'all'
                    ? lang === 'bn'
                      ? 'সব ফরম্যাট'
                      : 'All Formats'
                    : fmt === 'Multi-Format'
                      ? lang === 'bn'
                        ? 'মাল্টি-ফরম্যাট'
                        : 'Multi-Format'
                      : translateFormat(fmt, lang)}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* UPCOMING SERIES & LIVE MATCHDAY PREDICTOR */}
        {hubTab === 'upcoming' ? (
          groupedSeries.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-12 text-center">
              <Calendar className="w-10 h-10 text-gray-300 dark:text-slate-700 mx-auto mb-3" aria-hidden="true" />
              <p className="text-base font-bold text-gray-900 dark:text-slate-100">
                {lang === 'bn'
                  ? 'এই ফিল্টারে কোনো আসন্ন সিরিজ নেই'
                  : 'No upcoming fixtures match this filter'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setTeamFilter('all');
                  setFormatFilter('all');
                }}
                className="mt-4 px-4 py-2 rounded-xl bg-flag-600 text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'bn' ? 'সব সিরিজ দেখুন' : 'Show all series'}
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {groupedSeries.map(({ seriesId, lead, fixtures }) => {
                const isWomenSeries = lead.team === 'women';
                const seriesTitle = lang === 'bn' ? lead.seriesBn : lead.seriesEn;
                const seriesIcsKey = `series_${seriesId}`;

                return (
                  <section
                    key={seriesId}
                    aria-labelledby={`series-heading-${seriesId}`}
                    className="space-y-4"
                  >
                    {/* Series Header */}
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-gray-200 dark:border-slate-800">
                      <div>
                        <p
                          className={`text-[11px] font-black uppercase tracking-[0.18em] ${
                            isWomenSeries
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-flag-600 dark:text-emerald-400'
                          }`}
                        >
                          {isWomenSeries
                            ? lang === 'bn'
                              ? 'বাংলাদেশ নারী দল'
                              : 'Bangladesh Women’s Tigresses'
                            : lang === 'bn'
                              ? 'বাংলাদেশ পুরুষ দল'
                              : 'Bangladesh Men’s Tigers'}{' '}
                          ·{' '}
                          {lead.homeAway === 'home'
                            ? lang === 'bn'
                              ? 'হোম সিরিজ'
                              : 'Home Series'
                            : lead.homeAway === 'away'
                              ? lang === 'bn'
                                ? 'অ্যাওয়ে সফর'
                                : 'Away Tour'
                              : lang === 'bn'
                                ? 'আইসিসি আসর'
                                : 'ICC Global Event'}
                        </p>
                        <h2
                          id={`series-heading-${seriesId}`}
                          className="text-xl sm:text-2xl font-black text-gray-900 dark:text-slate-100 mt-1"
                        >
                          {seriesTitle}
                        </h2>
                      </div>

                      {fixtures.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDownloadSeriesIcs(seriesId, seriesTitle, fixtures)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-400 text-xs font-bold text-gray-800 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
                        >
                          {downloadedIcsId === seriesIcsKey ? (
                            <Check className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                          ) : (
                            <CalendarPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>
                            {downloadedIcsId === seriesIcsKey
                              ? lang === 'bn'
                                ? 'সিরিজ ক্যালেন্ডার সেভ হয়েছে'
                                : 'Series .ics Saved'
                              : lang === 'bn'
                                ? `সম্পূর্ণ সিরিজ সেভ করুন (${formatNumber(fixtures.length, 'bn')} ম্যাচ)`
                                : `Export Full Series (${fixtures.length} Matches .ics)`}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* Fixture Cards inside this Series */}
                    <div className="space-y-5">
                      {fixtures.map((fixture) => {
                        const tally = getTally(fixture.id);
                        const myVote = localVotes[fixture.id] || {};
                        const winnerTotal =
                          tally.banVotes + tally.oppVotes + tally.drawVotes;
                        const starTotal =
                          tally.star1Votes + tally.star2Votes + tally.star3Votes;

                        const banPct =
                          winnerTotal > 0
                            ? Math.round((tally.banVotes / winnerTotal) * 100)
                            : 0;
                        const oppPct =
                          winnerTotal > 0
                            ? Math.round((tally.oppVotes / winnerTotal) * 100)
                            : 0;
                        const drawPct =
                          winnerTotal > 0 ? Math.max(0, 100 - banPct - oppPct) : 0;

                        const winnerOptions: Array<{
                          key: WinnerPickKey;
                          label: string;
                          votes: number;
                          pct: number;
                        }> = [
                          {
                            key: 'ban',
                            label:
                              fixture.team === 'women'
                                ? lang === 'bn'
                                  ? 'বাংলাদেশ নারী দল'
                                  : 'Bangladesh Women'
                                : lang === 'bn'
                                  ? 'বাংলাদেশ'
                                  : 'Bangladesh',
                            votes: tally.banVotes,
                            pct: banPct,
                          },
                          {
                            key: 'opp',
                            label: lang === 'bn' ? fixture.opponentBn : fixture.opponentEn,
                            votes: tally.oppVotes,
                            pct: oppPct,
                          },
                          {
                            key: 'draw',
                            label:
                              fixture.format === 'Test' || fixture.format === 'Multi-Format'
                                ? lang === 'bn'
                                  ? 'ড্র / সমান'
                                  : 'Draw / Shared'
                                : lang === 'bn'
                                  ? 'টাই / বৃষ্টি'
                                  : 'Tie / No Result',
                            votes: tally.drawVotes,
                            pct: drawPct,
                          },
                        ];

                        const starKeys: StarPickKey[] = ['star1', 'star2', 'star3'];
                        const starVoteCounts = [
                          tally.star1Votes,
                          tally.star2Votes,
                          tally.star3Votes,
                        ];

                        return (
                          <article
                            key={fixture.id}
                            id={`fixture-${fixture.id}`}
                            className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden"
                          >
                            {/* Match Header & Schedule Meta */}
                            <div className="p-5 sm:p-6 border-b border-gray-100 dark:border-slate-800 flex flex-col md:flex-row md:items-start justify-between gap-4">
                              <div className="space-y-1.5 min-w-0">
                                <p className="text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400">
                                  {fixture.format === 'Multi-Format'
                                    ? lang === 'bn'
                                      ? 'মাল্টি-ফরম্যাট'
                                      : 'Multi-Format'
                                    : translateFormat(fixture.format, lang)}{' '}
                                  ·{' '}
                                  {fixture.confirmedTime
                                    ? lang === 'bn'
                                      ? 'নিশ্চিত সূচি'
                                      : 'Confirmed Kickoff'
                                    : lang === 'bn'
                                      ? 'আইসিসি এফটিপি উইন্ডো'
                                      : 'ICC FTP Window'}
                                </p>
                                <h3 className="text-lg sm:text-xl font-black text-gray-900 dark:text-slate-100">
                                  {lang === 'bn'
                                    ? fixture.matchLabelBn
                                    : fixture.matchLabelEn}
                                </h3>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-gray-600 dark:text-slate-300">
                                  <span className="inline-flex items-center gap-1.5 font-semibold text-gray-900 dark:text-slate-100 tabular-nums">
                                    <Clock className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400" aria-hidden="true" />
                                    {formatFixtureDateTime(
                                      fixture.startTimeIso,
                                      lang,
                                      tzMode,
                                      fixture.confirmedTime
                                    )}
                                  </span>
                                  <span aria-hidden="true" className="text-gray-300 dark:text-slate-700">
                                    ·
                                  </span>
                                  {fixture.venueLink ? (
                                    <Link
                                      to={fixture.venueLink}
                                      className="inline-flex items-center gap-1 text-flag-600 dark:text-emerald-400 hover:underline font-medium"
                                    >
                                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>
                                        {lang === 'bn' ? fixture.venueBn : fixture.venueEn}
                                      </span>
                                    </Link>
                                  ) : (
                                    <span className="inline-flex items-center gap-1">
                                      <MapPin className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" aria-hidden="true" />
                                      <span>
                                        {lang === 'bn' ? fixture.venueBn : fixture.venueEn}
                                      </span>
                                    </span>
                                  )}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleDownloadFixtureIcs(fixture)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-400 text-xs font-bold text-gray-800 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start"
                              >
                                {downloadedIcsId === fixture.id ? (
                                  <Check className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                                ) : (
                                  <CalendarPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                )}
                                <span>
                                  {downloadedIcsId === fixture.id
                                    ? lang === 'bn'
                                      ? 'ক্যালেন্ডারে সেভ হয়েছে'
                                      : 'Saved .ics'
                                    : lang === 'bn'
                                      ? 'ক্যালেন্ডারে যোগ (.ics)'
                                      : 'Add to Calendar (.ics)'}
                                </span>
                              </button>
                            </div>

                            {/* Pitch & Head-to-Head Brief */}
                            <div className="px-5 sm:px-6 py-3.5 bg-gray-50/70 dark:bg-slate-800/35 border-b border-gray-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                              <div>
                                <span className="font-black uppercase tracking-wider text-gray-400 dark:text-slate-500 mr-2">
                                  {lang === 'bn' ? 'পিচ ও কন্ডিশন:' : 'Pitch & Conditions:'}
                                </span>
                                <span className="text-gray-700 dark:text-slate-300 leading-relaxed">
                                  {lang === 'bn' ? fixture.pitchNoteBn : fixture.pitchNoteEn}
                                </span>
                              </div>
                              <div>
                                <span className="font-black uppercase tracking-wider text-gray-400 dark:text-slate-500 mr-2">
                                  {lang === 'bn' ? 'মুখোমুখি প্রেক্ষাপট:' : 'Matchup Context:'}
                                </span>
                                <span className="text-gray-700 dark:text-slate-300 leading-relaxed">
                                  {lang === 'bn'
                                    ? fixture.h2hSummaryBn
                                    : fixture.h2hSummaryEn}
                                </span>
                              </div>
                            </div>

                            {/* Live Firestore Matchday Predictor (2 Columns) */}
                            <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
                              {/* Poll 1: Match Winner */}
                              <div className="space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                  <h4 className="text-xs font-black uppercase tracking-widest text-gray-900 dark:text-slate-100 flex items-center gap-1.5">
                                    <Trophy className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400" aria-hidden="true" />
                                    <span>
                                      {lang === 'bn'
                                        ? 'ম্যাচ বিজয়ী কে হবে?'
                                        : 'Who Wins This Match?'}
                                    </span>
                                  </h4>
                                  <span className="text-[11px] font-bold text-gray-500 dark:text-slate-400 tabular-nums">
                                    {formatNumber(winnerTotal, lang)}{' '}
                                    {lang === 'bn' ? 'ভোট' : 'votes'}
                                  </span>
                                </div>

                                <div className="space-y-2">
                                  {winnerOptions.map((opt) => {
                                    const isSelected = myVote.winner === opt.key;
                                    const showBars = Boolean(myVote.winner) || winnerTotal > 0;

                                    return (
                                      <button
                                        key={opt.key}
                                        type="button"
                                        disabled={Boolean(myVote.winner) || Boolean(submittingKey)}
                                        onClick={() => void handleWinnerVote(fixture, opt.key)}
                                        aria-pressed={isSelected}
                                        className={`relative w-full text-left rounded-xl border px-3.5 py-2.5 overflow-hidden transition-all ${
                                          isSelected
                                            ? isWomenSeries
                                              ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30'
                                              : 'border-flag-500 bg-flag-50/70 dark:bg-emerald-950/35'
                                            : myVote.winner
                                              ? 'border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 opacity-85'
                                              : 'border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-flag-500 dark:hover:border-emerald-400 cursor-pointer'
                                        }`}
                                      >
                                        {showBars && (
                                          <div
                                            aria-hidden="true"
                                            style={{ width: `${opt.pct}%` }}
                                            className={`absolute inset-y-0 left-0 transition-all duration-500 ${
                                              isSelected
                                                ? isWomenSeries
                                                  ? 'bg-rose-500/15 dark:bg-rose-500/20'
                                                  : 'bg-flag-500/15 dark:bg-emerald-500/20'
                                                : 'bg-gray-100 dark:bg-slate-800/80'
                                            }`}
                                          />
                                        )}
                                        <div className="relative z-10 flex items-center justify-between gap-2">
                                          <span className="text-xs sm:text-sm font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2 truncate">
                                            {isSelected && (
                                              <Check
                                                className={`w-4 h-4 shrink-0 ${
                                                  isWomenSeries
                                                    ? 'text-rose-600 dark:text-rose-400'
                                                    : 'text-flag-600 dark:text-emerald-400'
                                                }`}
                                                aria-hidden="true"
                                              />
                                            )}
                                            <span className="truncate">{opt.label}</span>
                                          </span>

                                          {showBars ? (
                                            <span className="text-xs font-black tabular-nums text-gray-800 dark:text-slate-200 shrink-0">
                                              {formatNumber(opt.pct, lang)}%
                                            </span>
                                          ) : (
                                            <span className="text-[11px] font-bold text-flag-600 dark:text-emerald-400 shrink-0">
                                              {lang === 'bn' ? 'ভোট দিন' : 'Vote'}
                                            </span>
                                          )}
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Poll 2: Player to Watch */}
                              <div className="space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                  <h4 className="text-xs font-black uppercase tracking-widest text-gray-900 dark:text-slate-100 flex items-center gap-1.5">
                                    <Users className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400" aria-hidden="true" />
                                    <span>
                                      {lang === 'bn'
                                        ? 'ম্যাচসেরা / নজরে থাকবেন কে?'
                                        : 'Player to Watch Poll'}
                                    </span>
                                  </h4>
                                  <span className="text-[11px] font-bold text-gray-500 dark:text-slate-400 tabular-nums">
                                    {formatNumber(starTotal, lang)}{' '}
                                    {lang === 'bn' ? 'ভোট' : 'votes'}
                                  </span>
                                </div>

                                <div className="space-y-2">
                                  {(fixture.spotlightPlayerIds || []).map((pid, idx) => {
                                    const p = playersById.get(pid);
                                    const starKey = starKeys[idx];
                                    const votes = starVoteCounts[idx];
                                    const pct =
                                      starTotal > 0 ? Math.round((votes / starTotal) * 100) : 0;
                                    const isSelected = myVote.star === starKey;
                                    const showBars = Boolean(myVote.star) || starTotal > 0;
                                    const pName = p
                                      ? getLocalizedPlayerName(p, lang, 'short')
                                      : pid;

                                    return (
                                      <div
                                        key={pid}
                                        className={`relative rounded-xl border overflow-hidden transition-all flex items-center justify-between gap-2 pr-2.5 ${
                                          isSelected
                                            ? isWomenSeries
                                              ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30'
                                              : 'border-flag-500 bg-flag-50/70 dark:bg-emerald-950/35'
                                            : 'border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                                        }`}
                                      >
                                        {showBars && (
                                          <div
                                            aria-hidden="true"
                                            style={{ width: `${pct}%` }}
                                            className={`absolute inset-y-0 left-0 transition-all duration-500 ${
                                              isSelected
                                                ? isWomenSeries
                                                  ? 'bg-rose-500/15 dark:bg-rose-500/20'
                                                  : 'bg-flag-500/15 dark:bg-emerald-500/20'
                                                : 'bg-gray-100 dark:bg-slate-800/80'
                                            }`}
                                          />
                                        )}
                                        <button
                                          type="button"
                                          disabled={Boolean(myVote.star) || Boolean(submittingKey)}
                                          onClick={() =>
                                            void handleStarVote(fixture, starKey, pid)
                                          }
                                          aria-pressed={isSelected}
                                          className={`relative z-10 flex-1 flex items-center gap-3 px-3 py-2 text-left min-w-0 ${
                                            myVote.star ? 'cursor-default' : 'cursor-pointer'
                                          }`}
                                        >
                                          <PlayerAvatar
                                            name={p?.fullName || pName}
                                            imageUrl={p?.imageUrl}
                                            size="sm"
                                            division={fixture.team}
                                          />
                                          <div className="min-w-0 flex-1">
                                            <p className="text-xs sm:text-sm font-bold text-gray-900 dark:text-slate-100 truncate flex items-center gap-1.5">
                                              {isSelected && (
                                                <Check
                                                  className={`w-3.5 h-3.5 shrink-0 ${
                                                    isWomenSeries
                                                      ? 'text-rose-600 dark:text-rose-400'
                                                      : 'text-flag-600 dark:text-emerald-400'
                                                  }`}
                                                  aria-hidden="true"
                                                />
                                              )}
                                              <span className="truncate">{pName}</span>
                                            </p>
                                            {p && (
                                              <p className="text-[11px] text-gray-500 dark:text-slate-400 truncate">
                                                {translateRole(p.role, lang)}
                                              </p>
                                            )}
                                          </div>
                                          <span className="text-xs font-black tabular-nums text-gray-800 dark:text-slate-200 shrink-0">
                                            {showBars
                                              ? `${formatNumber(pct, lang)}%`
                                              : lang === 'bn'
                                                ? 'নির্বাচন'
                                                : 'Pick'}
                                          </span>
                                        </button>

                                        {p && (
                                          <Link
                                            to={`/players/${p.id}`}
                                            aria-label={`${pName} profile`}
                                            className="relative z-10 p-1.5 rounded-lg text-gray-400 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors shrink-0"
                                          >
                                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                          </Link>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>

                            {/* Fixture Card Footer: Share Matchday Prediction PNG */}
                            <div className="px-5 sm:px-6 py-3.5 bg-gray-50/80 dark:bg-slate-800/40 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                              <p className="text-xs text-gray-500 dark:text-slate-400">
                                {myVote.winner || myVote.star
                                  ? lang === 'bn'
                                    ? 'আপনার ভোট সংরক্ষিত হয়েছে — এবার বন্ধুদের সাথে PNG কার্ড শেয়ার করুন!'
                                    : 'Your matchday pick is locked in — share your bilingual PNG card!'
                                  : lang === 'bn'
                                    ? 'ভোট দিয়ে লাইভ ফ্যান ট্রেন্ড দেখুন এবং হোয়াটসঅ্যাপে শেয়ার করুন।'
                                    : 'Vote above to join the live fan poll and export a WhatsApp prediction card.'}
                              </p>
                              <button
                                type="button"
                                onClick={() => openMatchdayCard(fixture)}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                              >
                                <ImageDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>
                                  {lang === 'bn'
                                    ? 'ম্যাচডে কার্ড (PNG)'
                                    : 'Share Matchday Card (PNG)'}
                                </span>
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )
        ) : (
          /* RECENT RESULTS LEDGER */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredResults.map((res) => {
              const outcomeText =
                res.outcome === 'win'
                  ? lang === 'bn'
                    ? 'জয়'
                    : 'Win'
                  : res.outcome === 'draw'
                    ? lang === 'bn'
                      ? 'ড্র'
                      : 'Draw'
                    : lang === 'bn'
                      ? 'পরাজয়'
                      : 'Loss';
              const outcomeClass =
                res.outcome === 'win'
                  ? 'text-flag-600 dark:text-emerald-400'
                  : res.outcome === 'draw'
                    ? 'text-amber-600 dark:text-flag-gold-400'
                    : 'text-gray-500 dark:text-slate-400';

              return (
                <article
                  key={res.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-black uppercase tracking-wider text-gray-400 dark:text-slate-500">
                        {res.team === 'women'
                          ? lang === 'bn'
                            ? 'নারী টাইগ্রেস'
                            : 'Tigresses'
                          : lang === 'bn'
                            ? 'পুরুষ টাইগার্স'
                            : 'Tigers'}{' '}
                        · {translateFormat(res.format, lang)}
                      </span>
                      <span className={`font-black uppercase tracking-wider ${outcomeClass}`}>
                        {outcomeText}
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-black text-gray-900 dark:text-slate-100">
                      {lang === 'bn' ? res.seriesBn : res.seriesEn}
                    </h3>
                    <p className="text-xs font-semibold text-gray-600 dark:text-slate-400">
                      {lang === 'bn' ? res.matchLabelBn : res.matchLabelEn} ·{' '}
                      {lang === 'bn' ? res.venueBn : res.venueEn}
                    </p>
                    <p className="text-sm font-bold text-flag-600 dark:text-emerald-400 pt-1">
                      {lang === 'bn' ? res.resultBn : res.resultEn}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-slate-400 leading-relaxed">
                      {lang === 'bn' ? res.summaryBn : res.summaryEn}
                    </p>
                  </div>

                  <p className="text-[11px] font-semibold text-gray-400 dark:text-slate-500 tabular-nums pt-3 border-t border-gray-100 dark:border-slate-800">
                    {formatFixtureDateTime(`${res.dateIso}T00:00:00Z`, lang, tzMode, false)}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Downloadable Bilingual PNG Matchday Prediction Card Modal */}
      {selectedMatchdayCard && (
        <StatCardModal
          isOpen={Boolean(selectedMatchdayCard)}
          onClose={() => setSelectedMatchdayCard(null)}
          mode="matchday"
          matchday={selectedMatchdayCard}
        />
      )}
    </div>
  );
}
