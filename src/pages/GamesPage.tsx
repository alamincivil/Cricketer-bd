import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Brain,
  Gamepad2,
  Grid3x3,
  Scale,
  Search,
  SlidersHorizontal,
  Trophy,
  Volume1,
  Volume2,
  VolumeX,
  Flame,
  Send,
  Shuffle,
} from 'lucide-react';
import { useFanSync } from '../contexts/FanSyncContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import {
  getGameSoundEnabled,
  getGameSoundVolume,
  loadGuessTigerStore,
  playGameSound,
  setGameSoundEnabled,
  setGameSoundVolume,
} from '../utils/cricketMiniGames';
import {
  recordLocalArcadeRun,
  useLocalArcadeStats,
} from '../services/fanActivityProgress';
import { ArcadeScoreCardPayload } from '../utils/statCardCanvas';
import { ArcadeScoreEntry, loadSavedArcadeIdentity } from '../services/arcadeLeaderboard';
import {
  FriendChallengePayload,
  decodeChallengePayload,
} from '../utils/challengeLinks';
import TigersGridGame, { ArcadeScoreReport } from '../components/TigersGridGame';
import GuessTheTigerGame from '../components/GuessTheTigerGame';
import StatDuelGame from '../components/StatDuelGame';
import ArcadeLeaderboard from '../components/ArcadeLeaderboard';
import ArcadeScoreSubmitModal from '../components/ArcadeScoreSubmitModal';
import StatCardModal from '../components/StatCardModal';
import DailyChallengeBanner from '../components/DailyChallengeBanner';
import DailyStreakLoopCard from '../components/DailyStreakLoopCard';
import FriendChallengeBanner from '../components/FriendChallengeBanner';
import ChallengeLinkGenerator from '../components/ChallengeLinkGenerator';
import SEOHead from '../components/SEOHead';

type ActiveMiniGame = 'grid' | 'guess' | 'duel';

function parseGameParam(raw: string | null): ActiveMiniGame {
  if (raw === 'duel' || raw === 'higher-lower' || raw === 'stat-duel') {
    return 'duel';
  }
  if (raw === 'guess' || raw === 'mystery') {
    return 'guess';
  }
  return 'grid';
}

export default function GamesPage() {
  const { lang, t } = useLanguage();
  const { passport } = useFanSync();
  const [searchParams, setSearchParams] = useSearchParams();

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => getGameSoundEnabled());
  const [soundVolume, setSoundVolume] = useState<number>(() => getGameSoundVolume());
  const [audioMenuOpen, setAudioMenuOpen] = useState(false);
  const audioMenuRef = useRef<HTMLDivElement | null>(null);

  const [submitReport, setSubmitReport] = useState<ArcadeScoreReport | null>(null);
  const [sharePayload, setSharePayload] = useState<ArcadeScoreCardPayload | null>(null);
  const [leaderboardRefresh, setLeaderboardRefresh] = useState(0);
  const [highlightEntryId, setHighlightEntryId] = useState<string | null>(null);
  const [challengeResult, setChallengeResult] = useState<{
    score: number;
    won?: boolean;
    rematchPayload?: FriendChallengePayload;
  } | null>(null);
  const { stats: localArcadeStats } = useLocalArcadeStats();
  const guessTigerLocal = useMemo(() => loadGuessTigerStore(), [leaderboardRefresh, challengeResult]);

  const incomingChallenge = useMemo(() => {
    const decoded = decodeChallengePayload(searchParams.get('ch'));
    if (!decoded || decoded.game === 'daily') return null;
    return decoded;
  }, [searchParams]);

  const rawGameParam = searchParams.get('game');
  const activeGame: ActiveMiniGame = incomingChallenge
    ? incomingChallenge.game === 'duel'
      ? 'duel'
      : incomingChallenge.game === 'guess'
        ? 'guess'
        : 'grid'
    : parseGameParam(rawGameParam);

  useEffect(() => {
    setChallengeResult(null);
  }, [searchParams]);

  const handleDismissChallenge = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('ch');
    setSearchParams(next, { replace: true });
    setChallengeResult(null);
  };

  useEffect(() => {
    if (!audioMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (audioMenuRef.current && !audioMenuRef.current.contains(e.target as Node)) {
        setAudioMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAudioMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [audioMenuOpen]);

  const handleSelectGame = (next: ActiveMiniGame) => {
    playGameSound('tab', soundEnabled);
    const params = new URLSearchParams(searchParams);
    params.set('game', next);
    params.delete('ch');
    setSearchParams(params, { replace: true });
  };

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      setGameSoundEnabled(next);
      if (next) {
        playGameSound('bat_hit', true, { intensity: 0.4, volume: soundVolume });
      }
      return next;
    });
  };

  const handleVolumeChange = (nextVol: number) => {
    setSoundVolume(nextVol);
    setGameSoundVolume(nextVol);
    if (!soundEnabled) {
      setSoundEnabled(true);
      setGameSoundEnabled(true);
    }
  };

  const handlePreviewSound = (kind: 'bat_hit' | 'leaderboard_post' | 'immaculate') => {
    if (!soundEnabled) {
      setSoundEnabled(true);
      setGameSoundEnabled(true);
    }
    playGameSound(kind, true, {
      intensity: kind === 'bat_hit' ? 0.8 : 1,
      volume: soundVolume,
    });
  };

  const handlePickRandomGame = () => {
    const others = (['grid', 'guess', 'duel'] as ActiveMiniGame[]).filter((g) => g !== activeGame);
    const chosen = others[Math.floor(Math.random() * others.length)] ?? 'grid';
    handleSelectGame(chosen);
  };

  const handleOpenPostModal = (report: ArcadeScoreReport) => {
    recordLocalArcadeRun(report.game, report.score);
    playGameSound('click', soundEnabled);
    setSubmitReport(report);
  };

  const openShareCardFromReport = (report: ArcadeScoreReport) => {
    playGameSound('share', soundEnabled);
    const saved = loadSavedArcadeIdentity();
    const nickname =
      (passport.fanName && passport.fanName !== 'Tiger Fan' ? passport.fanName : '') ||
      saved.nickname ||
      (lang === 'bn' ? 'টাইগার ফ্যান' : 'Tiger Fan');
    const district = passport.homeDistrict || saved.district || '';

    setSharePayload({
      game: report.game,
      nickname,
      district,
      score: report.score,
      detailLabel: report.detailLabel,
      boardTitleEn: report.boardTitleEn,
      boardTitleBn: report.boardTitleBn,
      gridPattern: report.gridPattern,
    });
  };

  const handleScoreSubmitted = (entry: ArcadeScoreEntry) => {
    setSubmitReport(null);
    setHighlightEntryId(entry.id);
    setLeaderboardRefresh((prev) => prev + 1);

    // Extra sparkling podium fanfare for elite runs, otherwise celebratory submission chord
    const isElite =
      (entry.game === 'grid' && entry.score >= 1200) ||
      (entry.game === 'duel' && entry.score >= 8) ||
      (entry.game === 'guess' && entry.score >= 800);
    playGameSound(isElite ? 'podium' : 'leaderboard_post', soundEnabled);

    const el = document.getElementById('arcade-leaderboard');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const volumePct = Math.round(soundVolume * 100);
  const VolumeIcon = !soundEnabled ? VolumeX : soundVolume < 0.45 ? Volume1 : Volume2;

  return (
    <div className="bg-[#f6f5f0] dark:bg-slate-950 min-h-screen pb-20">
      <SEOHead
        title={
          lang === 'bn'
            ? 'টাইগার্স আর্কেড — গ্রিড ৩×৩, স্ট্যাট ডুয়েল ও লাইভ লিডারবোর্ড | Cricketer.bd'
            : 'Tigers Arcade — Grid 3×3, Stat Duel & Live Leaderboard | Cricketer.bd'
        }
        description={
          lang === 'bn'
            ? 'বাংলাদেশ ক্রিকেটের তিনটি ইন্টারঅ্যাকটিভ মিনি-গেম খেলুন—টাইগার্স গ্রিড ৩×৩, টাইগার অনুমান ও স্ট্যাট ডুয়েল—ইমারসিভ সাউন্ড এফেক্ট, লাইভ গ্লোবাল লিডারবোর্ড ও শেয়ারযোগ্য PNG স্কোর কার্ডসহ।'
            : 'Play three interactive Bangladesh cricket mini-games—Tigers Grid 3×3, Guess the Tiger, and Stat Duel—with synthesized stadium sound effects, a live global Firestore leaderboard, and shareable PNG score cards.'
        }
      />

      {/* Hero Header */}
      <div className="bg-flag-600 dark:bg-[#03261d] py-12 md:py-16 relative overflow-visible">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-flag-gold-400 mb-2">
                {lang === 'bn'
                  ? 'টাইগার্স আর্কেড ও গ্লোবাল র‍্যাংকিং'
                  : 'Tigers Cricket Arcade & Rankings'}
              </p>
              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight text-balance">
                {t.gamesPage.title}
              </h1>
              <p className="text-sm sm:text-base text-white/80 font-medium mt-2.5 leading-relaxed">
                {lang === 'bn'
                  ? 'টাইগার্স গ্রিড ৩×৩, টাইগার অনুমান ও স্ট্যাট ডুয়েল খেলে লাইভ গ্লোবাল লিডারবোর্ডে আপনার নাম তুলুন এবং PNG স্কোর কার্ড শেয়ার করুন।'
                  : 'Challenge yourself in Tigers Grid 3×3, Guess the Tiger, and Stat Duel—then post to the live global leaderboard and share your PNG score card.'}
              </p>
            </div>

            {/* Utility Actions + Audio Feedback Controls */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href="#arcade-leaderboard"
                onClick={() => playGameSound('click', soundEnabled)}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-flag-gold-400 hover:bg-amber-300 text-gray-950 text-xs font-black transition-colors whitespace-nowrap shrink-0"
              >
                <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{lang === 'bn' ? 'লিডারবোর্ড' : 'Leaderboard'}</span>
              </a>

              {/* Combined Audio Toggle + Settings Popover */}
              <div className="relative flex items-center" ref={audioMenuRef}>
                <button
                  type="button"
                  onClick={handleToggleSound}
                  aria-pressed={soundEnabled}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-l-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <VolumeIcon
                    className={`w-4 h-4 ${soundEnabled ? 'text-flag-gold-400' : 'text-white/60'}`}
                    aria-hidden="true"
                  />
                  <span>
                    {soundEnabled
                      ? `${t.gamesPage.soundOn} (${formatNumber(volumePct, lang)}%)`
                      : t.gamesPage.soundOff}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setAudioMenuOpen((prev) => !prev)}
                  aria-expanded={audioMenuOpen}
                  aria-label={lang === 'bn' ? 'অডিও সেটিংস' : 'Audio settings'}
                  className="inline-flex items-center justify-center px-2.5 py-2.5 rounded-r-xl bg-white/10 hover:bg-white/20 text-white border-y border-r border-white/20 transition-colors cursor-pointer shrink-0"
                >
                  <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                </button>

                {audioMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 shadow-2xl p-4 z-50 text-gray-900 dark:text-slate-100 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black uppercase tracking-wider text-gray-600 dark:text-slate-300">
                        {lang === 'bn' ? 'আর্কেড সাউন্ড এফেক্ট' : 'Arcade Sound FX'}
                      </span>
                      <button
                        type="button"
                        onClick={handleToggleSound}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                          soundEnabled
                            ? 'bg-emerald-600 text-white'
                            : 'bg-stone-200 dark:bg-slate-700 text-gray-700 dark:text-slate-200'
                        }`}
                      >
                        {soundEnabled
                          ? lang === 'bn'
                            ? 'চালু'
                            : 'ON'
                          : lang === 'bn'
                            ? 'বন্ধ'
                            : 'OFF'}
                      </button>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                        <label htmlFor="arcade-sfx-volume" className="text-gray-600 dark:text-slate-400">
                          {lang === 'bn' ? 'ভলিউম' : 'Volume'}
                        </label>
                        <span className="tabular-nums text-flag-600 dark:text-emerald-400">
                          {formatNumber(volumePct, lang)}%
                        </span>
                      </div>
                      <input
                        id="arcade-sfx-volume"
                        type="range"
                        min={10}
                        max={100}
                        step={5}
                        value={volumePct}
                        onChange={(e) => handleVolumeChange(Number(e.target.value) / 100)}
                        className="w-full accent-[#006a4e] cursor-pointer"
                      />
                    </div>

                    <div className="pt-2 border-t border-stone-100 dark:border-slate-800 space-y-1.5">
                      <div className="text-[10px] font-extrabold uppercase tracking-widest text-gray-500 dark:text-slate-400">
                        {lang === 'bn' ? 'সাউন্ড প্রিভিউ' : 'Preview Sound Effects'}
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => handlePreviewSound('bat_hit')}
                          className="px-2 py-1.5 rounded-lg bg-stone-100 dark:bg-slate-800 hover:bg-flag-50 dark:hover:bg-emerald-950/40 text-[11px] font-bold text-gray-800 dark:text-slate-200 cursor-pointer transition-colors"
                        >
                          {lang === 'bn' ? 'ব্যাট শট' : 'Bat Hit'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePreviewSound('leaderboard_post')}
                          className="px-2 py-1.5 rounded-lg bg-stone-100 dark:bg-slate-800 hover:bg-flag-50 dark:hover:bg-emerald-950/40 text-[11px] font-bold text-gray-800 dark:text-slate-200 cursor-pointer transition-colors"
                        >
                          {lang === 'bn' ? 'সাবমিট' : 'Rank Post'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePreviewSound('immaculate')}
                          className="px-2 py-1.5 rounded-lg bg-stone-100 dark:bg-slate-800 hover:bg-flag-50 dark:hover:bg-emerald-950/40 text-[11px] font-bold text-gray-800 dark:text-slate-200 cursor-pointer transition-colors"
                        >
                          {lang === 'bn' ? '৯/৯ জয়' : '9/9 Roar'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <Link
                to="/quiz"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-flag-700 hover:bg-flag-50 text-xs font-bold transition-colors whitespace-nowrap shrink-0 shadow-xs"
              >
                <Brain className="w-4 h-4 text-flag-600" aria-hidden="true" />
                <span>{t.gamesPage.playTriviaLink}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Primary 3-Game Switcher Tabs */}
          <div
            role="tablist"
            aria-label={t.gamesPage.title}
            className="mt-8 flex items-center gap-1.5 p-1.5 rounded-2xl bg-black/25 border border-white/15 overflow-x-auto max-w-full"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeGame === 'grid'}
              onClick={() => handleSelectGame('grid')}
              className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeGame === 'grid'
                  ? 'bg-flag-gold-400 text-gray-950 shadow-sm'
                  : 'text-white/85 hover:text-white hover:bg-white/10'
              }`}
            >
              <Grid3x3 className="w-4 h-4" aria-hidden="true" />
              <span>{lang === 'bn' ? 'টাইগার্স গ্রিড ৩×৩' : 'Tigers Grid 3×3'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeGame === 'guess'}
              onClick={() => handleSelectGame('guess')}
              className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeGame === 'guess'
                  ? 'bg-white text-flag-700 shadow-sm'
                  : 'text-white/85 hover:text-white hover:bg-white/10'
              }`}
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>{t.gamesPage.tabGuess}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeGame === 'duel'}
              onClick={() => handleSelectGame('duel')}
              className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeGame === 'duel'
                  ? 'bg-white text-flag-700 shadow-sm'
                  : 'text-white/85 hover:text-white hover:bg-white/10'
              }`}
            >
              <Scale className="w-4 h-4" aria-hidden="true" />
              <span>{t.gamesPage.tabDuel}</span>
            </button>
          </div>
        </div>

        <div
          className="absolute inset-0 overflow-hidden pointer-events-none"
          aria-hidden="true"
        >
          <Gamepad2 className="w-80 h-80 text-white opacity-10 absolute top-0 right-0 -mr-16 -mt-16" />
        </div>
      </div>

      {/* Active Game + Global Leaderboard */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-6 relative z-20 space-y-6 sm:space-y-8">
        {/* Mobile-First Quick Explorer & Jump Strip */}
        <nav
          aria-label={lang === 'bn' ? 'আর্কেড দ্রুত নেভিগেশন' : 'Arcade quick navigation'}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-stone-200 dark:border-slate-800 shadow-sm p-2 flex items-center gap-1.5 overflow-x-auto"
        >
          <a
            href="#arcade-stage"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-flag-50 dark:bg-emerald-950/60 text-flag-700 dark:text-emerald-300 hover:bg-flag-100 dark:hover:bg-emerald-900/60 whitespace-nowrap shrink-0 transition-colors"
          >
            <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{lang === 'bn' ? 'খেলুন' : 'Play Now'}</span>
          </a>
          <a
            href="#arcade-streak"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <Flame className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            <span>{lang === 'bn' ? 'দৈনিক ধারা' : 'Daily Streak'}</span>
          </a>
          <a
            href="#arcade-challenge"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <Send className="w-3.5 h-3.5 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
            <span>{lang === 'bn' ? 'বন্ধুকে চ্যালেঞ্জ' : 'Challenge Friend'}</span>
          </a>
          <a
            href="#arcade-leaderboard"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <Trophy className="w-3.5 h-3.5 text-flag-gold-500" aria-hidden="true" />
            <span>{lang === 'bn' ? 'লিডারবোর্ড' : 'Leaderboard'}</span>
          </a>
          <Link
            to="/daily"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <span>{lang === 'bn' ? 'দৈনিক পাজল' : 'Daily Puzzle'}</span>
            <ArrowRight className="w-3 h-3 opacity-70" aria-hidden="true" />
          </Link>
          <Link
            to="/quiz"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <span>{lang === 'bn' ? 'কুইজ' : 'Trivia Quiz'}</span>
            <ArrowRight className="w-3 h-3 opacity-70" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={handlePickRandomGame}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-flag-700 dark:text-emerald-300 bg-flag-50/60 dark:bg-emerald-950/40 hover:bg-flag-100 dark:hover:bg-emerald-900/50 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{lang === 'bn' ? 'যেকোনো গেম' : 'Surprise Game'}</span>
          </button>
        </nav>

        <DailyChallengeBanner compact />

        {incomingChallenge && (
          <FriendChallengeBanner
            challenge={incomingChallenge}
            playerResult={challengeResult}
            rematchPayload={challengeResult?.rematchPayload ?? null}
            onDismiss={handleDismissChallenge}
          />
        )}

        {/* Active Mode Quick Switch & Tip Strip */}
        <div
          id="arcade-stage"
          className="scroll-mt-24 grid grid-cols-1 md:grid-cols-3 gap-3"
        >
          {(
            [
              {
                id: 'grid' as const,
                icon: Grid3x3,
                titleEn: 'Tigers Grid 3×3',
                titleBn: 'টাইগার্স গ্রিড ৩×৩',
                metaEn: '9 Cells · Uniqueness Score',
                metaBn: '৯ ঘর · ইউনিকনেস স্কোর',
                descEn: 'Match row & column criteria with 9 different Bangladesh cricketers.',
                descBn: 'সারি ও কলামের শর্ত মিলিয়ে ৯ জন ভিন্ন বাংলাদেশি ক্রিকেটার বসান।',
              },
              {
                id: 'guess' as const,
                icon: Search,
                titleEn: 'Guess the Tiger',
                titleBn: 'টাইগার অনুমান',
                metaEn: '6 Tries · Endless Mode',
                metaBn: '৬ চেষ্টা · আনলিমিটেড মোড',
                descEn: 'Deduce the mystery player using district, era, role, and stat clues.',
                descBn: 'জেলা, যুগ, ভূমিকা ও পরিসংখ্যানের ইঙ্গিত দেখে রহস্যময় টাইগার চিনুন।',
              },
              {
                id: 'duel' as const,
                icon: Scale,
                titleEn: 'Stat Duel',
                titleBn: 'স্ট্যাট ডুয়েল',
                metaEn: 'Higher / Lower · Streak',
                metaBn: 'বেশি / কম · স্ট্রিক মোড',
                descEn: 'Compare runs, wickets, and matches head-to-head to build a record run.',
                descBn: 'রান, উইকেট ও ম্যাচের তুলনা করে টানা সঠিক উত্তরের রেকর্ড গড়ুন।',
              },
            ] as const
          ).map((card) => {
            const Icon = card.icon;
            const isActive = activeGame === card.id;
            const gameLocal = localArcadeStats[card.id];
            const bestLabelEn =
              card.id === 'guess'
                ? `${Math.max(gameLocal.bestScore, guessTigerLocal.bestDailyStreak)}d streak · ${Math.max(gameLocal.plays, guessTigerLocal.totalSolved)} solved`
                : gameLocal.plays > 0
                  ? `Best ${gameLocal.bestScore} · ${gameLocal.plays} played`
                  : 'No local run yet';
            const bestLabelBn =
              card.id === 'guess'
                ? `সর্বোচ্চ ${formatNumber(Math.max(gameLocal.bestScore, guessTigerLocal.bestDailyStreak), 'bn')} দি ধারা · ${formatNumber(Math.max(gameLocal.plays, guessTigerLocal.totalSolved), 'bn')} সমাধান`
                : gameLocal.plays > 0
                  ? `সেরা ${formatNumber(gameLocal.bestScore, 'bn')} · ${formatNumber(gameLocal.plays, 'bn')} রাউন্ড`
                  : 'এখনো খেলা হয়নি';
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleSelectGame(card.id)}
                className={`text-left rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between ${
                  isActive
                    ? 'bg-flag-50/90 dark:bg-emerald-950/50 border-flag-500 dark:border-emerald-500 shadow-xs'
                    : 'bg-white dark:bg-slate-900 border-stone-200 dark:border-slate-800 hover:border-flag-300 dark:hover:border-emerald-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="inline-flex items-center gap-2 font-black text-sm text-gray-900 dark:text-slate-100">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-flag-600 dark:text-emerald-400' : 'text-gray-400 dark:text-slate-500'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{lang === 'bn' ? card.titleBn : card.titleEn}</span>
                    </span>
                    <span
                      className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-flag-500 text-white'
                          : 'bg-stone-100 dark:bg-slate-800 text-gray-600 dark:text-slate-400'
                      }`}
                    >
                      {isActive
                        ? lang === 'bn'
                          ? 'চালু'
                          : 'Active'
                        : lang === 'bn'
                          ? 'খেলুন'
                          : 'Play'}
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-flag-600 dark:text-emerald-400 mb-1">
                    {lang === 'bn' ? card.metaBn : card.metaEn}
                  </p>
                  <p className="text-xs text-gray-600 dark:text-slate-400 leading-relaxed">
                    {lang === 'bn' ? card.descBn : card.descEn}
                  </p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-stone-200/70 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] font-bold text-gray-500 dark:text-slate-400 tabular-nums">
                  <span className="inline-flex items-center gap-1 truncate">
                    <Trophy className="w-3 h-3 text-amber-500 shrink-0" aria-hidden="true" />
                    <span className="truncate">{lang === 'bn' ? bestLabelBn : bestLabelEn}</span>
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {activeGame === 'grid' ? (
          <TigersGridGame
            soundEnabled={soundEnabled}
            incomingChallenge={incomingChallenge?.game === 'grid' ? incomingChallenge : null}
            onChallengeComplete={(res) => {
              recordLocalArcadeRun('grid', res.score);
              setChallengeResult(res);
            }}
            onFinish={handleOpenPostModal}
            onShareCard={openShareCardFromReport}
          />
        ) : activeGame === 'guess' ? (
          <GuessTheTigerGame
            soundEnabled={soundEnabled}
            incomingChallenge={incomingChallenge?.game === 'guess' ? incomingChallenge : null}
            onChallengeComplete={(res) => {
              recordLocalArcadeRun('guess', res.score);
              setChallengeResult(res);
            }}
            onPostScore={handleOpenPostModal}
            onShareCard={openShareCardFromReport}
          />
        ) : (
          <StatDuelGame
            soundEnabled={soundEnabled}
            incomingChallenge={incomingChallenge?.game === 'duel' ? incomingChallenge : null}
            onChallengeComplete={(res) => {
              recordLocalArcadeRun('duel', res.score);
              setChallengeResult(res);
            }}
            onPostScore={handleOpenPostModal}
            onShareCard={openShareCardFromReport}
          />
        )}

        <div id="arcade-streak" className="scroll-mt-24">
          <DailyStreakLoopCard compact />
        </div>

        <div id="arcade-challenge" className="scroll-mt-24">
          <ChallengeLinkGenerator
            defaultGame="quiz"
            soundEnabled={soundEnabled}
          />
        </div>

        <ArcadeLeaderboard
          refreshTrigger={leaderboardRefresh}
          highlightEntryId={highlightEntryId}
          soundEnabled={soundEnabled}
        />
      </div>

      {/* Leaderboard Score Submission Modal (Passport Auto-fill) */}
      <ArcadeScoreSubmitModal
        isOpen={Boolean(submitReport)}
        report={submitReport}
        soundEnabled={soundEnabled}
        onClose={() => {
          playGameSound('click', soundEnabled);
          setSubmitReport(null);
        }}
        onSubmitted={handleScoreSubmitted}
      />

      {/* Bilingual PNG Arcade Score Card Modal */}
      {sharePayload && (
        <StatCardModal
          isOpen={true}
          onClose={() => setSharePayload(null)}
          mode="arcade"
          arcade={sharePayload}
        />
      )}
    </div>
  );
}
