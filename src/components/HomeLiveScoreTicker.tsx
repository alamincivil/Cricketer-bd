import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Pause,
  Radio,
  RefreshCw,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useData } from '../contexts/DataContext';
import { useRadio } from '../contexts/RadioContext';
import { formatNumber, translateFormat } from '../i18n/translations';
import {
  LiveApiMatch,
  fetchLiveScoresShared,
  formatLiveScoreLine,
  formatRelativeUpdateLabel,
  getCachedLiveScores,
  inferApiFormat,
  subscribeLiveScores,
} from '../services/liveScores';

function formatShortBst(iso: string, lang: 'en' | 'bn'): string {
  const dateObj = new Date(iso);
  if (Number.isNaN(dateObj.getTime())) return '';
  const locale = lang === 'bn' ? 'bn-BD' : 'en-GB';
  try {
    return dateObj.toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
      timeZone: 'Asia/Dhaka',
    });
  } catch {
    return '';
  }
}

export default function HomeLiveScoreTicker() {
  const { lang, t } = useLanguage();
  const { fixtures } = useData();
  const { isOpen: radioOpen, isPlaying: radioPlaying, openDefaultBulletin } = useRadio();

  const [apiMatches, setApiMatches] = useState<LiveApiMatch[]>(
    () => getCachedLiveScores()?.matches || []
  );
  const [updatedAt, setUpdatedAt] = useState<string | null>(
    () => getCachedLiveScores()?.updatedAt || null
  );
  const [isStale, setIsStale] = useState<boolean>(
    () => Boolean(getCachedLiveScores()?.stale)
  );
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const loadScores = useCallback(async (force = false) => {
    if (force) setIsRefreshing(true);
    try {
      const payload = await fetchLiveScoresShared(force);
      setApiMatches(payload.matches);
      setUpdatedAt(payload.updatedAt);
      setIsStale(payload.stale);
    } finally {
      if (force) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeLiveScores((payload) => {
      setApiMatches(payload.matches);
      setUpdatedAt(payload.updatedAt);
      setIsStale(payload.stale);
    });
    void loadScores(false);
    return unsubscribe;
  }, [loadScores]);

  // Keep relative freshness text updated every 30s
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const liveMatches = useMemo(
    () => apiMatches.filter((m) => m.matchStarted && !m.matchEnded),
    [apiMatches]
  );

  const recentMatches = useMemo(
    () => apiMatches.filter((m) => m.matchEnded),
    [apiMatches]
  );

  const displayMatches = liveMatches.length > 0 ? liveMatches : recentMatches.slice(0, 3);
  const isLiveMode = liveMatches.length > 0;

  // Keep active index bounded whenever list changes
  useEffect(() => {
    if (activeIndex >= displayMatches.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, displayMatches.length]);

  // Auto-rotate multiple live/recent matches every 6 seconds unless hovered/paused
  useEffect(() => {
    if (displayMatches.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % displayMatches.length);
    }, 6_000);
    return () => window.clearInterval(timer);
  }, [displayMatches.length, paused]);

  const nextFixture = useMemo(() => {
    const upcoming = fixtures
      .filter((f) => new Date(f.startTimeIso).getTime() >= nowMs - 6 * 60 * 60 * 1000)
      .sort(
        (a, b) =>
          new Date(a.startTimeIso).getTime() - new Date(b.startTimeIso).getTime()
      );
    return upcoming[0] || null;
  }, [fixtures, nowMs]);

  const activeMatch = displayMatches[activeIndex] || null;

  // Hide cleanly if there's truly nothing live, recent, or upcoming to display
  if (!activeMatch && !nextFixture) {
    return null;
  }

  const handleScrollToLive = () => {
    const el = document.getElementById('live-scores');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const relativeUpdated = formatRelativeUpdateLabel(updatedAt, nowMs, lang);

  return (
    <div
      role="region"
      aria-label={t.home.liveTickerAria}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="bg-[#062C20] dark:bg-emerald-950/95 text-white border-b border-emerald-700/40"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-3 gap-y-1.5">
        {/* Left: Badge + Score/Fixture Summary */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {activeMatch ? (
            <>
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider shrink-0 ${
                  isLiveMode
                    ? 'bg-flag-red-500 text-white'
                    : 'bg-emerald-700 text-emerald-100'
                }`}
              >
                {isLiveMode && (
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"
                    aria-hidden="true"
                  />
                )}
                <span>
                  {isLiveMode
                    ? t.home.liveBadge
                    : lang === 'bn'
                      ? 'ফলাফল'
                      : 'Result'}
                </span>
              </span>

              <div className="min-w-0 flex-1 flex items-center gap-2 overflow-hidden">
                <span className="hidden md:inline-block text-[10px] font-extrabold uppercase tracking-wider text-emerald-200/80 shrink-0">
                  {translateFormat(inferApiFormat(activeMatch), lang)}
                </span>
                <p className="text-xs sm:text-sm font-bold text-white truncate">
                  {activeMatch.name}
                  {formatLiveScoreLine(activeMatch) ? (
                    <span className="text-flag-gold-300 font-extrabold tabular-nums ml-2">
                      {formatLiveScoreLine(activeMatch)}
                    </span>
                  ) : activeMatch.status ? (
                    <span className="text-emerald-200 font-medium ml-2">
                      {activeMatch.status}
                    </span>
                  ) : null}
                </p>
              </div>
            </>
          ) : (
            nextFixture && (
              <>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-800/90 border border-emerald-600/50 text-emerald-100 text-[10px] font-black uppercase tracking-wider shrink-0">
                  <Calendar className="w-3 h-3 text-flag-gold-300 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'পরবর্তী ম্যাচ' : 'Up Next'}</span>
                </span>
                <p className="text-xs sm:text-sm font-bold text-white truncate">
                  {lang === 'bn' ? nextFixture.matchLabelBn : nextFixture.matchLabelEn}
                  <span className="text-flag-gold-300 font-extrabold tabular-nums ml-2">
                    {formatShortBst(nextFixture.startTimeIso, lang)}
                  </span>
                </p>
              </>
            )
          )}
        </div>

        {/* Right: Carousel controls (when multiple), Freshness, Refresh & Links */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 ml-auto">
          {displayMatches.length > 1 && (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + displayMatches.length) % displayMatches.length)
                }
                aria-label={lang === 'bn' ? 'আগের ম্যাচ' : 'Previous match'}
                className="p-1 rounded hover:bg-white/15 text-emerald-100 hover:text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <span className="text-[11px] font-bold text-emerald-200 tabular-nums px-0.5">
                {formatNumber(activeIndex + 1, lang)}/{formatNumber(displayMatches.length, lang)}
              </span>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % displayMatches.length)}
                aria-label={lang === 'bn' ? 'পরবর্তী ম্যাচ' : 'Next match'}
                className="p-1 rounded hover:bg-white/15 text-emerald-100 hover:text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {relativeUpdated && (
            <span
              className="hidden lg:inline-block text-[11px] font-medium text-emerald-200/80 whitespace-nowrap tabular-nums"
              title={isStale ? (lang === 'bn' ? 'সর্বশেষ সংরক্ষিত তথ্য' : 'Last saved update') : undefined}
            >
              {relativeUpdated}
            </span>
          )}

          <button
            type="button"
            onClick={openDefaultBulletin}
            aria-pressed={radioOpen && radioPlaying}
            aria-label={
              radioOpen && radioPlaying
                ? lang === 'bn'
                  ? 'লাইভ রেডিও বিরতি দিন'
                  : 'Pause live radio commentary'
                : lang === 'bn'
                  ? 'লাইভ রেডিও চালু করুন'
                  : 'Play live radio commentary'
            }
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              radioOpen && radioPlaying
                ? 'bg-flag-red-600 text-white hover:bg-flag-red-700'
                : 'bg-white/10 hover:bg-white/20 text-emerald-100 hover:text-flag-gold-300'
            }`}
          >
            {radioOpen && radioPlaying ? (
              <Pause className="w-3 h-3 fill-white shrink-0" aria-hidden="true" />
            ) : (
              <Radio className="w-3 h-3 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden xs:inline sm:inline">
              {lang === 'bn' ? 'রেডিও' : 'Radio'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void loadScores(true)}
            disabled={isRefreshing}
            aria-label={t.matchCenter.refreshScores}
            className="p-1.5 rounded-lg hover:bg-white/15 text-emerald-100 hover:text-flag-gold-300 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>

          {activeMatch && (
            <button
              type="button"
              onClick={handleScrollToLive}
              className="hidden sm:inline-block text-xs font-extrabold text-flag-gold-300 hover:text-flag-gold-200 whitespace-nowrap cursor-pointer"
            >
              {t.home.viewLiveScore}
            </button>
          )}

          <Link
            to={isLiveMode ? '/fixtures#live' : '/fixtures'}
            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-100 hover:text-flag-gold-300 whitespace-nowrap transition-colors"
          >
            <span>
              {isLiveMode
                ? t.home.matchdayLabel
                : lang === 'bn'
                  ? 'সূচি দেখুন'
                  : 'Fixtures'}
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
