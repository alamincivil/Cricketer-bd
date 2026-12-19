import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Brain,
  Gamepad2,
  Scale,
  Search,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  getGameSoundEnabled,
  playGameSound,
  setGameSoundEnabled,
} from '../utils/cricketMiniGames';
import GuessTheTigerGame from '../components/GuessTheTigerGame';
import StatDuelGame from '../components/StatDuelGame';
import DailyChallengeBanner from '../components/DailyChallengeBanner';
import SEOHead from '../components/SEOHead';

type ActiveMiniGame = 'guess' | 'duel';

function parseGameParam(raw: string | null): ActiveMiniGame {
  if (raw === 'duel' || raw === 'higher-lower' || raw === 'stat-duel') {
    return 'duel';
  }
  return 'guess';
}

export default function GamesPage() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => getGameSoundEnabled());

  const activeGame = parseGameParam(searchParams.get('game'));

  const handleSelectGame = (next: ActiveMiniGame) => {
    playGameSound('click', soundEnabled);
    const params = new URLSearchParams(searchParams);
    params.set('game', next);
    setSearchParams(params, { replace: true });
  };

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      setGameSoundEnabled(next);
      if (next) {
        playGameSound('click', true);
      }
      return next;
    });
  };

  return (
    <div className="bg-gray-50 dark:bg-slate-950 min-h-screen pb-20">
      <SEOHead title={t.gamesPage.seoTitle} description={t.gamesPage.seoDesc} />

      {/* Hero Header */}
      <div className="bg-flag-500 dark:bg-[#043628] py-12 md:py-16 relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-bold text-flag-gold-400 tracking-wide mb-2">
                {t.gamesPage.kicker}
              </p>
              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight text-balance">
                {t.gamesPage.title}
              </h1>
              <p className="text-sm sm:text-base text-white/80 font-medium mt-2.5 leading-relaxed">
                {t.gamesPage.subtitle}
              </p>
            </div>

            {/* Sound Toggle + Trivia Link */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleToggleSound}
                aria-pressed={soundEnabled}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-flag-gold-400" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4 text-white/60" aria-hidden="true" />
                )}
                <span>{soundEnabled ? t.gamesPage.soundOn : t.gamesPage.soundOff}</span>
              </button>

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

          {/* Primary Game Switcher Tabs */}
          <div
            role="tablist"
            aria-label={t.gamesPage.title}
            className="mt-8 inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-black/20 border border-white/15"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeGame === 'guess'}
              onClick={() => handleSelectGame('guess')}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
          className="absolute top-0 right-0 -mr-16 -mt-16 opacity-10 pointer-events-none"
          aria-hidden="true"
        >
          <Gamepad2 className="w-80 h-80 text-white" />
        </div>
      </div>

      {/* Active Game Container */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-6 relative z-20 space-y-6">
        <DailyChallengeBanner compact />
        {activeGame === 'guess' ? (
          <GuessTheTigerGame soundEnabled={soundEnabled} />
        ) : (
          <StatDuelGame soundEnabled={soundEnabled} />
        )}
      </div>
    </div>
  );
}
