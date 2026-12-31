import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  BellOff,
  ChevronDown,
  ChevronUp,
  ListMusic,
  Pause,
  Play,
  Radio,
  RefreshCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useRadio } from '../contexts/RadioContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import AudioWaveformVisualizer from './AudioWaveformVisualizer';

const SPEED_OPTIONS = [0.85, 1, 1.15, 1.3] as const;

export default function RadioCommentaryBar() {
  const { lang } = useLanguage();
  const {
    isOpen,
    isPlaying,
    queue,
    currentIndex,
    currentItem,
    stationTitleEn,
    stationTitleBn,
    radioLang,
    setRadioLang,
    rate,
    setRate,
    speechEnabled,
    setSpeechEnabled,
    chimeEnabled,
    setChimeEnabled,
    speechMode,
    speechPulseRef,
    refreshVoices,
    togglePlayPause,
    next,
    prev,
    jumpTo,
    closeRadio,
  } = useRadio();

  const [expanded, setExpanded] = useState(false);

  if (!isOpen || !currentItem) return null;

  const isBnUI = lang === 'bn';
  const stationTitle = radioLang === 'bn' ? stationTitleBn : stationTitleEn;
  const badgeText = radioLang === 'bn' ? currentItem.badgeBn : currentItem.badgeEn;
  const headlineText = radioLang === 'bn' ? currentItem.headlineBn : currentItem.headlineEn;
  const scriptText = radioLang === 'bn' ? currentItem.scriptBn : currentItem.scriptEn;

  const cycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(rate as (typeof SPEED_OPTIONS)[number]);
    const nextIdx = idx === -1 ? 1 : (idx + 1) % SPEED_OPTIONS.length;
    setRate(SPEED_OPTIONS[nextIdx]);
  };

  return (
    <aside
      aria-label={isBnUI ? 'লাইভ রেডিও ধারাভাষ্য প্লেয়ার' : 'Live radio commentary player'}
      className="fixed left-3 right-3 sm:left-auto sm:right-5 sm:w-[430px] z-40 bottom-[calc(4.1rem+env(safe-area-inset-bottom))] lg:bottom-5 bg-gray-950/95 dark:bg-slate-900/98 text-white rounded-2xl border border-emerald-500/35 shadow-2xl backdrop-blur-md overflow-hidden"
    >
      {/* Top Broadcast Accent Strip */}
      <div className="h-1 bg-gradient-to-r from-flag-red-600 via-flag-gold-400 to-flag-500" />

      {/* Main Compact Header */}
      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <div className="relative flex items-center justify-center w-8 h-8 rounded-xl bg-flag-500/25 border border-emerald-400/30 shrink-0">
            <Radio className="w-4 h-4 text-emerald-300" aria-hidden="true" />
            {isPlaying && (
              <span
                className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-flag-red-500 animate-pulse ring-2 ring-gray-950"
                aria-hidden="true"
              />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={`text-[10px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded ${
                  isPlaying
                    ? 'bg-flag-red-600 text-white'
                    : 'bg-white/15 text-white/75'
                }`}
              >
                {isPlaying
                  ? isBnUI
                    ? 'অন এয়ার'
                    : 'ON AIR'
                  : isBnUI
                    ? 'বিরতি'
                    : 'PAUSED'}
              </span>
              <span className="text-[11px] font-bold text-flag-gold-300 truncate">
                {stationTitle}
              </span>
            </div>
            <p className="text-[11px] text-white/65 truncate tabular-nums">
              {badgeText} · {formatNumber(currentIndex + 1, lang)}/{formatNumber(queue.length, lang)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* Language Switcher */}
          <div
            className="inline-flex items-center rounded-lg bg-white/10 p-0.5"
            role="group"
            aria-label={isBnUI ? 'ধারাভাষ্যের ভাষা' : 'Commentary language'}
          >
            {(['en', 'bn'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setRadioLang(code)}
                aria-pressed={radioLang === code}
                className={`min-h-[26px] px-2 rounded-md text-[10px] font-black transition-colors cursor-pointer ${
                  radioLang === code
                    ? 'bg-flag-gold-400 text-gray-950'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                {code === 'en' ? 'EN' : 'বাংলা'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prevState) => !prevState)}
            aria-expanded={expanded}
            aria-label={
              expanded
                ? isBnUI
                  ? 'প্লেলিস্ট লুকান'
                  : 'Collapse transcript'
                : isBnUI
                  ? 'প্লেলিস্ট দেখুন'
                  : 'Show playlist'
            }
            className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/75 hover:text-white transition-colors cursor-pointer"
          >
            {expanded ? (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={closeRadio}
            aria-label={isBnUI ? 'রেডিও বন্ধ করুন' : 'Close radio'}
            className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/75 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Live Commentary Script & Waveform Area */}
      <div className="px-3.5 py-3 space-y-2.5">
        <div className="min-w-0">
          <p className="text-xs font-extrabold text-white leading-snug">
            {currentItem.route ? (
              <Link
                to={currentItem.route}
                className="hover:text-flag-gold-300 transition-colors underline-offset-2 hover:underline"
              >
                {headlineText}
              </Link>
            ) : (
              headlineText
            )}
          </p>
          <p className="mt-1 text-xs text-white/80 leading-relaxed line-clamp-3">
            {scriptText}
          </p>
        </div>

        {/* Animated Audio Waveform Visualizer */}
        <AudioWaveformVisualizer
          isPlaying={isPlaying}
          mode={speechMode}
          rate={rate}
          pulseRef={speechPulseRef}
        />

        {/* Smooth Bengali voice fallback with one-tap retry & EN voice switch */}
        {radioLang === 'bn' && speechEnabled && speechMode === 'ticker' && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-medium text-emerald-100/90 bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5">
            <span className="leading-snug">
              {isBnUI
                ? 'বাংলা ভয়েস পাওয়া যায়নি — লাইভ টেক্সট টিকার চলছে।'
                : 'Bengali voice unavailable here — running live ticker.'}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={refreshVoices}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                <span>{isBnUI ? 'পুনরায়' : 'Retry'}</span>
              </button>
              <button
                type="button"
                onClick={() => setRadioLang('en')}
                className="px-2 py-1 rounded-lg bg-flag-gold-400 hover:bg-flag-gold-300 text-gray-950 font-black transition-colors cursor-pointer"
              >
                {isBnUI ? 'EN ভয়েস' : 'Use EN Voice'}
              </button>
            </div>
          </div>
        )}

        {/* Transport Controls */}
        <div className="pt-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={prev}
              aria-label={isBnUI ? 'আগের আপডেট' : 'Previous update'}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
            >
              <SkipBack className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={togglePlayPause}
              aria-label={
                isPlaying
                  ? isBnUI
                    ? 'বিরতি দিন'
                    : 'Pause commentary'
                  : isBnUI
                    ? 'চালু করুন'
                    : 'Play commentary'
              }
              className="h-9 px-4 rounded-xl bg-flag-500 hover:bg-flag-600 text-white font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-white" aria-hidden="true" />
              ) : (
                <Play className="w-4 h-4 fill-white" aria-hidden="true" />
              )}
              <span>
                {isPlaying
                  ? isBnUI
                    ? 'বিরতি'
                    : 'Pause'
                  : isBnUI
                    ? 'শুনুন'
                    : 'Play'}
              </span>
            </button>
            <button
              type="button"
              onClick={next}
              aria-label={isBnUI ? 'পরের আপডেট' : 'Next update'}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
            >
              <SkipForward className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={cycleSpeed}
              aria-label={isBnUI ? 'গতি পরিবর্তন করুন' : 'Playback speed'}
              title={isBnUI ? 'স্পিড পরিবর্তন' : 'Change speed'}
              className="min-w-[42px] h-8 px-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white/90 tabular-nums transition-colors cursor-pointer"
            >
              {formatNumber(rate, lang)}×
            </button>

            <button
              type="button"
              onClick={() => setSpeechEnabled(!speechEnabled)}
              aria-pressed={speechEnabled}
              aria-label={
                speechEnabled
                  ? isBnUI
                    ? 'ভয়েস বন্ধ করুন'
                    : 'Mute speech voice'
                  : isBnUI
                    ? 'ভয়েস চালু করুন'
                    : 'Unmute speech voice'
              }
              title={speechEnabled ? 'Voice ON' : 'Ticker only'}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                speechEnabled
                  ? 'bg-emerald-500/25 text-emerald-300 hover:bg-emerald-500/35'
                  : 'bg-white/10 text-white/50 hover:text-white'
              }`}
            >
              {speechEnabled ? (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setChimeEnabled(!chimeEnabled)}
              aria-pressed={chimeEnabled}
              aria-label={
                chimeEnabled
                  ? isBnUI
                    ? 'চাইম বন্ধ করুন'
                    : 'Mute broadcast chimes'
                  : isBnUI
                    ? 'চাইম চালু করুন'
                    : 'Enable broadcast chimes'
              }
              title={chimeEnabled ? 'Chime ON' : 'Chime OFF'}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                chimeEnabled
                  ? 'bg-flag-gold-400/20 text-flag-gold-300 hover:bg-flag-gold-400/30'
                  : 'bg-white/10 text-white/50 hover:text-white'
              }`}
            >
              {chimeEnabled ? (
                <Bell className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Bulletin Queue Drawer */}
      {expanded && queue.length > 1 && (
        <div className="border-t border-white/10 bg-black/40 max-h-52 overflow-y-auto p-2 space-y-1">
          <div className="px-2 py-1 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-white/50">
            <ListMusic className="w-3 h-3" aria-hidden="true" />
            <span>{isBnUI ? 'ধারাভাষ্য তালিকা' : 'Commentary Queue'}</span>
          </div>
          {queue.map((item, idx) => {
            const active = idx === currentIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpTo(idx)}
                className={`w-full text-left px-2.5 py-2 rounded-xl transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-flag-500/25 border border-emerald-400/40 text-white'
                    : 'hover:bg-white/8 text-white/75 border border-transparent'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-wider text-flag-gold-300">
                    {radioLang === 'bn' ? item.badgeBn : item.badgeEn}
                  </p>
                  <p className="text-xs font-semibold truncate">
                    {radioLang === 'bn' ? item.headlineBn : item.headlineEn}
                  </p>
                </div>
                {active && (
                  <span className="text-[10px] font-black text-emerald-300 shrink-0">
                    {isPlaying ? '▶' : '❚❚'}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </aside>
  );
}
