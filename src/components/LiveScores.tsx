import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BellRing,
  ArrowRight,
  Calendar,
  CalendarPlus,
  Check,
  Clock,
  MapPin,
  RefreshCw,
  Swords,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useData } from '../contexts/DataContext';
import { useFixtureReminders } from '../hooks/useFixtureReminders';
import { formatNumber, translateFormat } from '../i18n/translations';
import {
  BangladeshFixture,
  FixtureFormat,
  FixtureTeamScope,
  RECENT_BANGLADESH_RESULTS,
  buildFixtureIcsContent,
} from '../data/fixturesSchedule';
import {
  LiveApiMatch,
  fetchLiveScoresShared,
  formatLiveScoreLine,
  formatRelativeUpdateLabel,
  getCachedLiveScores,
  inferApiFormat,
  inferApiTeamScope,
  subscribeLiveScores,
} from '../services/liveScores';
import { FixtureReminderButton } from './FixtureReminderButton';

export interface LiveTickerMatch {
  id: string;
  name: string;
  status: string;
  scoreLine: string;
}

interface LiveScoresProps {
  onLiveMatchesChange?: (matches: LiveTickerMatch[]) => void;
}

type MatchCenterTab = 'live' | 'upcoming' | 'recent';
type TeamFilter = 'all' | FixtureTeamScope;

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
}

function getCountdownParts(targetIso: string, nowMs: number): CountdownParts {
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0 };
  }
  const diff = Math.max(0, targetMs - nowMs);
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, totalMs: diff };
}

function padTwo(n: number, lang: 'en' | 'bn'): string {
  const formatted = formatNumber(n, lang);
  if (n < 10) {
    return `${lang === 'bn' ? '০' : '0'}${formatted}`;
  }
  return formatted;
}

function formatDateBst(iso: string, lang: 'en' | 'bn', includeTime: boolean): string {
  const dateObj = new Date(iso);
  if (Number.isNaN(dateObj.getTime())) return '';
  const locale = lang === 'bn' ? 'bn-BD' : 'en-GB';
  try {
    const datePart = dateObj.toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Dhaka',
    });
    if (!includeTime) return datePart;
    const timePart = dateObj.toLocaleTimeString(locale, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Dhaka',
    });
    return `${datePart} · ${timePart}`;
  } catch {
    return dateObj.toDateString();
  }
}

const RIVALRY_IDS = [
  'india',
  'pakistan',
  'sri-lanka',
  'england',
  'australia',
  'new-zealand',
  'south-africa',
  'west-indies',
  'zimbabwe',
  'afghanistan',
  'ireland',
];

function resolveRivalryLink(fixture: BangladeshFixture): string {
  const hay = `${fixture.opponentEn} ${fixture.matchLabelEn}`.toLowerCase();
  const matched = RIVALRY_IDS.find((id) => hay.includes(id.replace('-', ' ')));
  if (!matched) return '/rivalries';
  if (fixture.team === 'women' && ['india', 'pakistan', 'sri-lanka'].includes(matched)) {
    return `/rivalries/tigresses-${matched}`;
  }
  return `/rivalries/${matched}`;
}

export default function LiveScores({ onLiveMatchesChange }: LiveScoresProps = {}) {
  const { lang, t } = useLanguage();
  const { fixtures } = useData();
  const { reminders, savedCount, defaultLead, isSaved, toggle: toggleReminder } =
    useFixtureReminders();
  const [apiMatches, setApiMatches] = useState<LiveApiMatch[]>(
    () => getCachedLiveScores()?.matches || []
  );
  const [liveUpdatedAt, setLiveUpdatedAt] = useState<string | null>(
    () => getCachedLiveScores()?.updatedAt || null
  );
  const [liveStale, setLiveStale] = useState<boolean>(
    () => Boolean(getCachedLiveScores()?.stale)
  );
  const [liveConfigured, setLiveConfigured] = useState<boolean>(
    () => getCachedLiveScores()?.configured !== false
  );
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<MatchCenterTab>('upcoming');
  const [teamFilter, setTeamFilter] = useState<TeamFilter>('all');
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);
  const [savedIcsId, setSavedIcsId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const userSelectedTabRef = useRef(false);
  const icsTimerRef = useRef<number | null>(null);

  const fetchLiveScores = useCallback(async (isManual = false) => {
    if (isManual) setIsRefreshing(true);
    try {
      const payload = await fetchLiveScoresShared(isManual);
      setApiMatches(payload.matches);
      setLiveUpdatedAt(payload.updatedAt);
      setLiveStale(payload.stale);
      setLiveConfigured(payload.configured);

      const hasLiveNow = payload.matches.some((m) => m.matchStarted && !m.matchEnded);
      if (hasLiveNow && !userSelectedTabRef.current) {
        setActiveTab('live');
      }
    } finally {
      if (isManual) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeLiveScores((payload) => {
      setApiMatches(payload.matches);
      setLiveUpdatedAt(payload.updatedAt);
      setLiveStale(payload.stale);
      setLiveConfigured(payload.configured);
      const hasLiveNow = payload.matches.some((m) => m.matchStarted && !m.matchEnded);
      if (hasLiveNow && !userSelectedTabRef.current) {
        setActiveTab('live');
      }
    });
    void fetchLiveScores(false);
    return unsubscribe;
  }, [fetchLiveScores]);

  // 1-second live countdown ticker
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    return () => {
      if (icsTimerRef.current !== null) {
        window.clearTimeout(icsTimerRef.current);
      }
    };
  }, []);

  const liveApiMatches = useMemo(
    () =>
      apiMatches.filter((m) => {
        if (!(m.matchStarted && !m.matchEnded)) return false;
        if (teamFilter !== 'all' && inferApiTeamScope(m) !== teamFilter) return false;
        return true;
      }),
    [apiMatches, teamFilter]
  );

  const totalLiveCount = useMemo(
    () => apiMatches.filter((m) => m.matchStarted && !m.matchEnded).length,
    [apiMatches]
  );

  // Auto-refresh every 5m while visible and a match is live or Live tab is active
  useEffect(() => {
    if (totalLiveCount === 0 && activeTab !== 'live') return;
    const poll = () => {
      if (document.visibilityState === 'visible') {
        void fetchLiveScores(false);
      }
    };
    const timer = window.setInterval(poll, 5 * 60_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchLiveScores(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [activeTab, totalLiveCount, fetchLiveScores]);

  useEffect(() => {
    if (!onLiveMatchesChange) return;
    const active = apiMatches
      .filter((m) => m.matchStarted && !m.matchEnded)
      .map((m) => ({
        id: m.id,
        name: m.name,
        status: m.status || '',
        scoreLine: formatLiveScoreLine(m),
      }));
    onLiveMatchesChange(active);
  }, [apiMatches, onLiveMatchesChange]);

  const upcomingFixtures = useMemo(() => {
    // Merge any future API matches cleanly ahead of curated FTP fixtures
    const apiUpcoming: BangladeshFixture[] = apiMatches
      .filter((m) => !m.matchStarted && !m.matchEnded && m.dateTimeGMT)
      .map((m) => {
        const team = inferApiTeamScope(m);
        const fmt = inferApiFormat(m);
        const opp =
          m.teams?.find((tm) => !tm.toLowerCase().includes('bangladesh')) || m.name;
        return {
          id: `api-${m.id}`,
          team,
          format: fmt,
          seriesEn: m.status || 'International Fixture',
          seriesBn: m.status || 'আন্তর্জাতিক সূচি',
          matchLabelEn: m.name,
          matchLabelBn: m.name,
          opponentEn: opp,
          opponentBn: opp,
          venueEn: m.venue || 'International Venue',
          venueBn: m.venue || 'আন্তর্জাতিক ভেন্যু',
          startTimeIso: m.dateTimeGMT,
          confirmedTime: true,
          homeAway: (m.venue || '').toLowerCase().includes('bangladesh') ? 'home' : 'away',
        };
      });

    const merged = [...apiUpcoming, ...fixtures]
      .filter((f) => {
        if (teamFilter !== 'all' && f.team !== teamFilter) return false;
        return new Date(f.startTimeIso).getTime() >= nowMs - 6 * 60 * 60 * 1000;
      })
      .sort(
        (a, b) =>
          new Date(a.startTimeIso).getTime() - new Date(b.startTimeIso).getTime()
      );

    // If all dates in list are ever in the far past, still show the latest curated items gracefully
    if (merged.length === 0) {
      return fixtures.filter((f) => teamFilter === 'all' || f.team === teamFilter);
    }
    return merged;
  }, [apiMatches, fixtures, teamFilter, nowMs]);

  const nextFixture = upcomingFixtures[0] || null;
  const remainingUpcoming = showAllUpcoming
    ? upcomingFixtures.slice(1)
    : upcomingFixtures.slice(1, 5);

  const recentResults = useMemo(() => {
    const apiEnded = apiMatches
      .filter((m) => m.matchEnded)
      .filter((m) => teamFilter === 'all' || inferApiTeamScope(m) === teamFilter)
      .map((m) => {
        const team = inferApiTeamScope(m);
        const fmt = inferApiFormat(m);
        const scoreLine = (m.score || [])
          .map((s) => `${s.inning}: ${s.r}/${s.w} (${s.o})`)
          .join(' · ');
        const statusLower = (m.status || '').toLowerCase();
        const outcome: 'win' | 'loss' | 'draw' = statusLower.includes('bangladesh won')
          ? 'win'
          : statusLower.includes('draw') || statusLower.includes('tie')
            ? 'draw'
            : 'loss';
        return {
          id: `api-res-${m.id}`,
          team,
          format: fmt,
          seriesEn: 'International Result',
          seriesBn: 'আন্তর্জাতিক ম্যাচ ফলাফল',
          matchLabelEn: m.name,
          matchLabelBn: m.name,
          opponentEn: m.teams?.find((tm) => !tm.toLowerCase().includes('bangladesh')) || '',
          opponentBn: m.teams?.find((tm) => !tm.toLowerCase().includes('bangladesh')) || '',
          venueEn: m.venue || '',
          venueBn: m.venue || '',
          dateIso: m.dateTimeGMT || m.date,
          resultEn: m.status,
          resultBn: m.status,
          summaryEn: scoreLine,
          summaryBn: scoreLine,
          outcome,
        };
      });

    const curated = RECENT_BANGLADESH_RESULTS.filter(
      (r) => teamFilter === 'all' || r.team === teamFilter
    );

    return [...apiEnded, ...curated];
  }, [apiMatches, teamFilter]);

  const handleDownloadIcs = (fixture: BangladeshFixture) => {
    const alarmMinutes = reminders[fixture.id]?.leadMinutes ?? defaultLead;
    const content = buildFixtureIcsContent(fixture, lang, alarmMinutes);
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cricketerbd-${fixture.id}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    setSavedIcsId(fixture.id);
    if (icsTimerRef.current !== null) {
      window.clearTimeout(icsTimerRef.current);
    }
    icsTimerRef.current = window.setTimeout(() => {
      setSavedIcsId(null);
      icsTimerRef.current = null;
    }, 2400);
  };

  const getFormatLabel = (fmt: FixtureFormat): string => {
    if (fmt === 'Multi-Format') return t.matchCenter.multiFormatLabel;
    return translateFormat(fmt, lang);
  };

  const getTeamLabel = (team: FixtureTeamScope): string =>
    team === 'women' ? t.matchCenter.teamWomen : t.matchCenter.teamMen;

  const getHomeAwayLabel = (ha: BangladeshFixture['homeAway']): string => {
    if (ha === 'home') return t.matchCenter.homeLabel;
    if (ha === 'away') return t.matchCenter.awayLabel;
    return t.matchCenter.neutralLabel;
  };

  const handleSelectTab = (tab: MatchCenterTab) => {
    userSelectedTabRef.current = true;
    setActiveTab(tab);
  };

  const countdown = nextFixture ? getCountdownParts(nextFixture.startTimeIso, nowMs) : null;

  return (
    <section
      aria-labelledby="match-center-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16"
    >
      {/* Header + Segmented Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold uppercase tracking-widest text-flag-600 dark:text-emerald-400 mb-1.5">
            {t.matchCenter.kicker}
          </p>
          <h2
            id="match-center-heading"
            className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight"
          >
            {t.matchCenter.titlePrefix}{' '}
            <span className="text-flag-500 dark:text-emerald-400">
              {t.matchCenter.titleHighlight}
            </span>
          </h2>
          <p className="text-gray-600 dark:text-slate-400 font-medium text-sm sm:text-base mt-1.5">
            {t.matchCenter.subtitle}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link
              to="/fixtures"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              <span>
                {lang === 'bn'
                  ? 'ম্যাচডে লাইভ হাব ও প্রেডিক্টর খুলুন'
                  : 'Open Matchday Live Hub & Predictor'}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
            {savedCount > 0 && (
              <Link
                to="/fixtures#reminders"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-gray-700 dark:text-slate-300 hover:text-flag-600 dark:hover:text-emerald-400 hover:underline whitespace-nowrap tabular-nums"
              >
                <BellRing className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span>
                  {lang === 'bn'
                    ? `আমার রিমাইন্ডার (${formatNumber(savedCount, 'bn')})`
                    : `My Reminders (${savedCount})`}
                </span>
              </Link>
            )}
          </div>
        </div>

        {/* Interactive Controls: View Tabs & Team Filter */}
        <div className="flex flex-wrap items-center gap-3">
          {/* View Tabs */}
          <div
            role="tablist"
            aria-label={t.matchCenter.kicker}
            className="inline-flex items-center p-1 rounded-xl bg-gray-100 dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'live'}
              onClick={() => handleSelectTab('live')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'live'
                  ? 'bg-white dark:bg-slate-800 text-gray-900 dark:text-white shadow-xs'
                  : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {totalLiveCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-flag-red-500 animate-pulse" aria-hidden="true" />
              )}
              <span>{t.matchCenter.tabLive}</span>
              {totalLiveCount > 0 && (
                <span className="text-[11px] font-black text-flag-red-500 dark:text-rose-400 tabular-nums">
                  ({formatNumber(totalLiveCount, lang)})
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'upcoming'}
              onClick={() => handleSelectTab('upcoming')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'upcoming'
                  ? 'bg-white dark:bg-slate-800 text-gray-900 dark:text-white shadow-xs'
                  : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {t.matchCenter.tabUpcoming}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'recent'}
              onClick={() => handleSelectTab('recent')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'recent'
                  ? 'bg-white dark:bg-slate-800 text-gray-900 dark:text-white shadow-xs'
                  : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {t.matchCenter.tabRecent}
            </button>
          </div>

          {/* Team Filter */}
          <div className="inline-flex items-center p-1 rounded-xl bg-gray-100 dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800">
            {(
              [
                { id: 'all', label: t.matchCenter.teamAll },
                { id: 'men', label: t.matchCenter.teamMen },
                { id: 'women', label: t.matchCenter.teamWomen },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={teamFilter === opt.id}
                onClick={() => setTeamFilter(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  teamFilter === opt.id
                    ? 'bg-flag-500 text-white shadow-xs'
                    : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* LIVE TAB */}
      {activeTab === 'live' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <p className="text-xs font-bold text-gray-500 dark:text-slate-400">
                {liveApiMatches.length > 0
                  ? `${formatNumber(liveApiMatches.length, lang)} ${t.home.liveSubtitle}`
                  : !liveConfigured
                    ? lang === 'bn'
                      ? 'লাইভ স্কোর ফিড এই মুহূর্তে সংযুক্ত নয়'
                      : 'Live score feed is unavailable right now'
                    : t.matchCenter.noLiveTitle}
              </p>
              {liveUpdatedAt && (
                <p className="text-[11px] font-medium text-gray-500 dark:text-slate-400 tabular-nums">
                  {formatRelativeUpdateLabel(liveUpdatedAt, nowMs, lang)}
                  {liveStale
                    ? lang === 'bn'
                      ? ' · সর্বশেষ সংরক্ষিত স্কোর দেখানো হচ্ছে'
                      : ' · Showing last saved update'
                    : ''}
                </p>
              )}
              {!liveUpdatedAt && liveStale && (
                <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                  {lang === 'bn'
                    ? 'ইন্টারনেট ধীর থাকায় এখন স্কোর আপডেট করা যায়নি'
                    : 'Could not reach live scores right now — please try again shortly'}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => void fetchLiveScores(true)}
              disabled={isRefreshing}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-500 text-xs font-bold text-gray-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{t.matchCenter.refreshScores}</span>
            </button>
          </div>

          {liveApiMatches.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {liveApiMatches.map((match) => (
                <article
                  key={match.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 shadow-xs p-5 sm:p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wider mb-3">
                      <span className="inline-flex items-center gap-1.5 text-flag-red-600 dark:text-rose-400">
                        <span className="w-2 h-2 rounded-full bg-flag-red-500 animate-pulse" aria-hidden="true" />
                        <span>{t.home.liveBadge}</span>
                        <span className="text-gray-300 dark:text-slate-600">·</span>
                        <span className="text-gray-600 dark:text-slate-300">
                          {getFormatLabel(inferApiFormat(match))}
                        </span>
                      </span>
                      <span className="text-gray-500 dark:text-slate-400 tabular-nums">
                        {formatDateBst(match.dateTimeGMT || match.date, lang, false)}
                      </span>
                    </div>

                    <h3 className="text-lg font-black text-gray-900 dark:text-white leading-snug mb-3">
                      {match.name}
                    </h3>

                    <div className="space-y-1.5">
                      {match.score?.length ? (
                        match.score.map((s, idx) => (
                          <p
                            key={idx}
                            className="text-sm text-gray-800 dark:text-slate-200 font-semibold tabular-nums"
                          >
                            {s.inning}:{' '}
                            <span className="font-black text-gray-950 dark:text-white">
                              {formatNumber(s.r, lang)}/{formatNumber(s.w, lang)}
                            </span>{' '}
                            <span className="text-gray-500 dark:text-slate-400">
                              ({formatNumber(s.o, lang)} {t.home.oversShort})
                            </span>
                          </p>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500 dark:text-slate-400">
                          {lang === 'bn'
                            ? 'টস বা প্রথম ইনিংসের অপেক্ষায়'
                            : 'Waiting for innings score'}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-3.5 border-t border-gray-100 dark:border-slate-800 space-y-1">
                    <p className="text-xs font-bold text-flag-600 dark:text-emerald-400">
                      {match.status}
                    </p>
                    {match.venue && (
                      <p className="text-xs text-gray-500 dark:text-slate-400 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{match.venue}</span>
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="max-w-xl">
                <h3 className="text-lg font-black text-gray-900 dark:text-white">
                  {!liveConfigured
                    ? lang === 'bn'
                      ? 'লাইভ স্কোর এখন সংযুক্ত নয়'
                      : 'Live scores are temporarily paused'
                    : t.matchCenter.noLiveTitle}
                </h3>
                <p className="text-sm text-gray-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {!liveConfigured
                    ? lang === 'bn'
                      ? 'নিচে বাংলাদেশের আসন্ন ম্যাচের সময়সূচি, কাউন্টডাউন ও সাম্প্রতিক ফলাফল দেখুন।'
                      : 'Check upcoming Bangladesh fixtures, countdowns, and recent results while the live feed reconnects.'
                    : t.matchCenter.noLiveDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSelectTab('upcoming')}
                className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{t.matchCenter.viewUpcomingBtn}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* UPCOMING FIXTURES TAB */}
      {activeTab === 'upcoming' && (
        <div className="space-y-6">
          {/* Next Match Countdown Spotlight */}
          {nextFixture && countdown && (
            <div className="bg-flag-500 dark:bg-[#043628] text-white rounded-2xl border border-flag-600/40 dark:border-emerald-900/60 p-6 sm:p-8 shadow-sm">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold uppercase tracking-widest text-flag-gold-300">
                    {t.matchCenter.nextMatchLabel}
                    <span className="mx-2 text-white/40">·</span>
                    {getFormatLabel(nextFixture.format)}
                    <span className="mx-2 text-white/40">·</span>
                    {getTeamLabel(nextFixture.team)}
                  </p>

                  <h3 className="mt-2 text-2xl sm:text-3xl font-black tracking-tight leading-snug">
                    {lang === 'bn' ? nextFixture.matchLabelBn : nextFixture.matchLabelEn}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-white/85">
                    {lang === 'bn' ? nextFixture.seriesBn : nextFixture.seriesEn}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-white/85">
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Calendar className="w-4 h-4 text-flag-gold-300 shrink-0" aria-hidden="true" />
                      <span>
                        {formatDateBst(
                          nextFixture.startTimeIso,
                          lang,
                          nextFixture.confirmedTime
                        )}
                        {nextFixture.confirmedTime ? ` (${t.matchCenter.bstLabel})` : ''}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-flag-gold-300 shrink-0" aria-hidden="true" />
                      <span>{lang === 'bn' ? nextFixture.venueBn : nextFixture.venueEn}</span>
                    </span>
                  </div>

                  {/* Matchday Companion Quick Links */}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Link
                      to="/predictor"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/12 hover:bg-white/22 border border-white/15 text-xs font-bold text-white transition-colors whitespace-nowrap"
                    >
                      <Zap className="w-3.5 h-3.5 text-flag-gold-300 shrink-0" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'ম্যাচ প্রেডিক্টর' : 'Predictor'}</span>
                    </Link>
                    <Link
                      to={resolveRivalryLink(nextFixture)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/12 hover:bg-white/22 border border-white/15 text-xs font-bold text-white transition-colors whitespace-nowrap"
                    >
                      <Swords className="w-3.5 h-3.5 text-flag-gold-300 shrink-0" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'মুখোমুখি রেকর্ড' : 'Rivalry H2H'}</span>
                    </Link>
                    <Link
                      to={nextFixture.venueLink || '/venues'}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/12 hover:bg-white/22 border border-white/15 text-xs font-bold text-white transition-colors whitespace-nowrap"
                    >
                      <MapPin className="w-3.5 h-3.5 text-flag-gold-300 shrink-0" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'ভেন্যু গাইড' : 'Venue Guide'}</span>
                    </Link>
                  </div>
                </div>

                {/* Live Tabular Countdown + Calendar Action */}
                <div className="flex flex-col sm:items-end gap-4 shrink-0">
                  <div
                    aria-label="Countdown to next match"
                    className="grid grid-cols-4 gap-2 sm:gap-3"
                  >
                    {[
                      { val: formatNumber(countdown.days, lang), label: t.matchCenter.countdownDays },
                      { val: padTwo(countdown.hours, lang), label: t.matchCenter.countdownHrs },
                      { val: padTwo(countdown.minutes, lang), label: t.matchCenter.countdownMin },
                      { val: padTwo(countdown.seconds, lang), label: t.matchCenter.countdownSec },
                    ].map((unit) => (
                      <div
                        key={unit.label}
                        className="min-w-[60px] sm:min-w-[68px] px-2.5 py-2.5 rounded-xl bg-black/25 border border-white/15 text-center"
                      >
                        <p className="text-xl sm:text-2xl font-black text-flag-gold-300 tabular-nums leading-none">
                          {unit.val}
                        </p>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-white/75 mt-1.5">
                          {unit.label}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <FixtureReminderButton
                      fixtureId={nextFixture.id}
                      isSaved={isSaved(nextFixture.id)}
                      leadMinutes={reminders[nextFixture.id]?.leadMinutes ?? defaultLead}
                      lang={lang}
                      onToggle={(id) => toggleReminder(id, defaultLead)}
                      tone="hero"
                      compact
                    />

                    <button
                      type="button"
                      onClick={() => handleDownloadIcs(nextFixture)}
                      className="min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {savedIcsId === nextFixture.id ? (
                        <Check className="w-3.5 h-3.5 text-flag-gold-300" aria-hidden="true" />
                      ) : (
                        <CalendarPlus className="w-3.5 h-3.5 text-flag-gold-300" aria-hidden="true" />
                      )}
                      <span>
                        {savedIcsId === nextFixture.id
                          ? t.matchCenter.calendarSaved
                          : t.matchCenter.addToCalendar}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Subsequent Fixtures Grid */}
          {remainingUpcoming.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {remainingUpcoming.map((fixture) => {
                const daysAway = Math.ceil(
                  (new Date(fixture.startTimeIso).getTime() - nowMs) / 86_400_000
                );
                const venueLabel = lang === 'bn' ? fixture.venueBn : fixture.venueEn;

                return (
                  <article
                    key={fixture.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 p-5 flex flex-col justify-between gap-4 hover:border-flag-500/40 dark:hover:border-emerald-500/40 transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-black uppercase tracking-widest">
                        <span className="text-flag-600 dark:text-emerald-400 truncate">
                          {getFormatLabel(fixture.format)}
                          <span className="mx-1.5 text-gray-300 dark:text-slate-600">·</span>
                          {getTeamLabel(fixture.team)}
                          <span className="mx-1.5 text-gray-300 dark:text-slate-600">·</span>
                          {getHomeAwayLabel(fixture.homeAway)}
                        </span>
                        <span className="text-gray-500 dark:text-slate-400 tabular-nums shrink-0">
                          {daysAway > 0
                            ? `${t.matchCenter.inDaysPrefix} ${formatNumber(daysAway, lang)} ${t.matchCenter.daysUnit}`
                            : t.matchCenter.startingSoon}
                        </span>
                      </div>

                      <h3 className="mt-2.5 text-base sm:text-lg font-black text-gray-900 dark:text-white leading-snug">
                        {lang === 'bn' ? fixture.matchLabelBn : fixture.matchLabelEn}
                      </h3>
                      <p className="mt-1 text-xs sm:text-sm font-medium text-gray-600 dark:text-slate-400">
                        {lang === 'bn' ? fixture.seriesBn : fixture.seriesEn}
                      </p>

                      <div className="mt-3.5 space-y-1.5 text-xs text-gray-600 dark:text-slate-400">
                        <p className="flex items-center gap-1.5 tabular-nums">
                          <Clock className="w-3.5 h-3.5 text-flag-500 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                          <span>
                            {formatDateBst(fixture.startTimeIso, lang, fixture.confirmedTime)}
                            {fixture.confirmedTime
                              ? ` (${t.matchCenter.bstLabel})`
                              : ` · ${t.matchCenter.ftpWindowLabel}`}
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-flag-500 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                          {fixture.venueLink ? (
                            <Link
                              to={fixture.venueLink}
                              className="hover:text-flag-600 dark:hover:text-emerald-400 hover:underline font-semibold"
                            >
                              {venueLabel}
                            </Link>
                          ) : (
                            <span>{venueLabel}</span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3.5 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <FixtureReminderButton
                        fixtureId={fixture.id}
                        isSaved={isSaved(fixture.id)}
                        leadMinutes={reminders[fixture.id]?.leadMinutes ?? defaultLead}
                        lang={lang}
                        onToggle={(id) => toggleReminder(id, defaultLead)}
                        tone={fixture.team === 'women' ? 'women' : 'default'}
                        compact
                      />

                      <button
                        type="button"
                        onClick={() => handleDownloadIcs(fixture)}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-50 dark:bg-slate-800 hover:bg-flag-50 dark:hover:bg-emerald-950/60 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-700 dark:text-slate-200 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {savedIcsId === fixture.id ? (
                          <Check className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400" aria-hidden="true" />
                        ) : (
                          <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {savedIcsId === fixture.id
                            ? t.matchCenter.calendarSaved
                            : t.matchCenter.addToCalendar}
                        </span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {upcomingFixtures.length > 5 && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setShowAllUpcoming((prev) => !prev)}
                className="px-5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-500 text-xs sm:text-sm font-bold text-gray-800 dark:text-slate-200 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {showAllUpcoming
                  ? t.matchCenter.showFewerFixtures
                  : `${t.matchCenter.showMoreFixtures} (${formatNumber(upcomingFixtures.length, lang)})`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* RECENT RESULTS TAB */}
      {activeTab === 'recent' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {recentResults.map((res) => (
            <article
              key={res.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px] font-black uppercase tracking-widest">
                  <span className="text-flag-600 dark:text-emerald-400 truncate">
                    {getFormatLabel(res.format)}
                    <span className="mx-1.5 text-gray-300 dark:text-slate-600">·</span>
                    {getTeamLabel(res.team)}
                  </span>
                  <span className="text-gray-500 dark:text-slate-400 tabular-nums shrink-0">
                    {formatDateBst(res.dateIso, lang, false)}
                  </span>
                </div>

                <h3 className="mt-2.5 text-base sm:text-lg font-black text-gray-900 dark:text-white leading-snug">
                  {lang === 'bn' ? res.matchLabelBn : res.matchLabelEn}
                </h3>
                <p className="mt-1 text-xs font-semibold text-gray-500 dark:text-slate-400">
                  {lang === 'bn' ? res.seriesBn : res.seriesEn}
                </p>

                <p
                  className={`mt-3 text-sm font-black ${
                    res.outcome === 'win'
                      ? 'text-flag-600 dark:text-emerald-400'
                      : res.outcome === 'draw'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-gray-800 dark:text-slate-200'
                  }`}
                >
                  {lang === 'bn' ? res.resultBn : res.resultEn}
                </p>
                {(res.summaryEn || res.summaryBn) && (
                  <p className="mt-1.5 text-xs sm:text-sm text-gray-600 dark:text-slate-400 leading-relaxed">
                    {lang === 'bn' ? res.summaryBn : res.summaryEn}
                  </p>
                )}
              </div>

              {(res.venueEn || res.venueBn) && (
                <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center gap-1.5 text-xs text-gray-500 dark:text-slate-400">
                  <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? res.venueBn : res.venueEn}</span>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Quiet Institutional Footer Strip */}
      <div className="mt-6 pt-4 border-t border-gray-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-gray-500 dark:text-slate-400">
        <p>{t.matchCenter.ftpFootnote}</p>
        <div className="flex flex-wrap items-center gap-4 shrink-0">
          <Link
            to="/matches"
            className="inline-flex items-center gap-1 font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
          >
            <span>{t.matchCenter.historicVaultLink}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
          <Link
            to="/venues"
            className="inline-flex items-center gap-1 font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
          >
            <span>{t.matchCenter.venuesGuideLink}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
