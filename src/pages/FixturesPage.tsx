import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpDown,
  Bell,
  BellOff,
  BellRing,
  Calendar,
  CalendarPlus,
  Check,
  Clock,
  ExternalLink,
  Globe,
  ImageDown,
  MapPin,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTrackEvent } from '../hooks/useTrackEvent';
import { useFixtureReminders } from '../hooks/useFixtureReminders';
import {
  formatNumber,
  getLocalizedPlayerName,
  translateFormat,
  translateRole,
} from '../i18n/translations';
import {
  BangladeshFixture,
  BangladeshRecentResult,
  FixtureFormat,
  FixtureTeamScope,
  FixtureTimezoneMode,
  RECENT_BANGLADESH_RESULTS,
  buildFixtureIcsContent,
  buildGoogleCalendarUrl,
  buildSeriesIcsContent,
  formatFixtureDateTime,
} from '../data/fixturesSchedule';
import {
  LiveApiMatch,
  fetchLiveScoresShared,
  formatRelativeUpdateLabel,
  getCachedLiveScores,
  inferApiFormat,
  inferApiTeamScope,
} from '../services/liveScores';
import {
  REMINDER_LEAD_OPTIONS,
  ReminderLeadMinutes,
  getBrowserNotificationStatus,
  loadBrowserAlertsEnabled,
  requestBrowserNotificationPermission,
  saveBrowserAlertsEnabled,
} from '../services/fixtureReminders';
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
import {
  FixtureReminderButton,
  FixtureShareButtons,
} from '../components/FixtureReminderButton';
import PlayerAvatar from '../components/PlayerAvatar';
import SEOHead from '../components/SEOHead';
import StatCardModal from '../components/StatCardModal';

import { normalizeBnDigits } from '../services/recordsBookmarks';

type HubTab = 'live' | 'upcoming' | 'reminders' | 'results';
type TeamFilter = 'all' | FixtureTeamScope;
type FormatFilter = 'all' | FixtureFormat;
type VenueScopeFilter = 'all' | 'home' | 'away' | 'neutral';
type OutcomeFilter = 'all' | 'win' | 'draw' | 'loss';
type UpcomingSortMode = 'soonest' | 'latest' | 'opponent';
type ResultsSortMode = 'newest' | 'oldest';

const HASH_TO_TAB: Record<string, HubTab> = {
  '#live': 'live',
  '#upcoming': 'upcoming',
  '#reminders': 'reminders',
  '#results': 'results',
};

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

function formatCompactCountdown(targetIso: string, nowMs: number, lang: 'en' | 'bn'): string {
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) return '';
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return lang === 'bn' ? 'শুরু হয়েছে / আসন্ন' : 'Starting / Live window';
  }
  const totalMinutes = Math.floor(diff / 60_000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days >= 1) {
    return lang === 'bn'
      ? `${formatNumber(days, 'bn')} দিন ${formatNumber(hours, 'bn')} ঘণ্টা বাকি`
      : `In ${days}d ${hours}h`;
  }
  if (hours >= 1) {
    return lang === 'bn'
      ? `${formatNumber(hours, 'bn')} ঘণ্টা ${formatNumber(minutes, 'bn')} মিনিট বাকি`
      : `In ${hours}h ${minutes}m`;
  }
  return lang === 'bn'
    ? `${formatNumber(Math.max(1, minutes), 'bn')} মিনিট বাকি`
    : `In ${Math.max(1, minutes)}m`;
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
  const { players, fixtures } = useData();
  const { lang } = useLanguage();
  const { track } = useTrackEvent();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    reminders,
    savedCount,
    defaultLead,
    isSaved,
    toggle: toggleReminder,
    updateLead: updateReminderLead,
    remove: removeReminder,
    clearAll: clearAllReminders,
    setDefaultLead,
  } = useFixtureReminders();

  const initialTabFromHash = HASH_TO_TAB[location.hash] || 'upcoming';
  const [hubTab, setHubTab] = useState<HubTab>(initialTabFromHash);
  const [teamFilter, setTeamFilter] = useState<TeamFilter>('all');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [venueFilter, setVenueFilter] = useState<VenueScopeFilter>('all');
  const [outcomeFilter, setOutcomeFilter] = useState<OutcomeFilter>('all');
  const [opponentFilter, setOpponentFilter] = useState<string>('all');
  const [upcomingSort, setUpcomingSort] = useState<UpcomingSortMode>('soonest');
  const [resultsSort, setResultsSort] = useState<ResultsSortMode>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [tzMode, setTzMode] = useState<FixtureTimezoneMode>('bst');
  const [nowMs, setNowMs] = useState(() => Date.now());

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
  const [isRefreshingLive, setIsRefreshingLive] = useState(false);

  const [tallies, setTallies] = useState<Record<string, MatchdayPredictionTally>>({});
  const [localVotes, setLocalVotes] = useState<Record<string, LocalFixtureVote>>(() =>
    loadLocalMatchdayVotes()
  );
  const [submittingKey, setSubmittingKey] = useState<string | null>(null);
  const [downloadedIcsId, setDownloadedIcsId] = useState<string | null>(null);
  const [selectedMatchdayCard, setSelectedMatchdayCard] =
    useState<MatchdayCardPayload | null>(null);

  const [browserAlertStatus, setBrowserAlertStatus] = useState<
    'unsupported' | 'default' | 'granted' | 'denied'
  >(() => getBrowserNotificationStatus());
  const [browserAlertsEnabled, setBrowserAlertsEnabled] = useState<boolean>(() =>
    loadBrowserAlertsEnabled()
  );
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const userSwitchedTabRef = useRef(Boolean(HASH_TO_TAB[location.hash]));

  // Keep tab synced with URL hash (#live, #upcoming, #reminders, #results)
  useEffect(() => {
    const mapped = HASH_TO_TAB[location.hash];
    if (mapped) {
      userSwitchedTabRef.current = true;
      setHubTab(mapped);
      return;
    }
    if (location.hash.startsWith('#fixture-')) {
      userSwitchedTabRef.current = true;
      setHubTab('upcoming');
      const targetId = location.hash.slice(1);
      window.setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 150);
    }
  }, [location.hash]);

  const selectTab = (next: HubTab) => {
    userSwitchedTabRef.current = true;
    setHubTab(next);
    navigate({ hash: `#${next}` }, { replace: true });
  };

  // Live 1-second countdown ticker
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Load shared live scores (45s client cache prevents extra CricAPI usage)
  const loadLiveScores = useCallback(async (force = false) => {
    if (force) setIsRefreshingLive(true);
    try {
      const payload = await fetchLiveScoresShared(force);
      setApiMatches(payload.matches);
      setLiveUpdatedAt(payload.updatedAt);
      setLiveStale(payload.stale);
      setLiveConfigured(payload.configured);
      const hasLive = payload.matches.some((m) => m.matchStarted && !m.matchEnded);
      if (hasLive && !userSwitchedTabRef.current) {
        setHubTab('live');
      }
    } finally {
      if (force) setIsRefreshingLive(false);
    }
  }, []);

  useEffect(() => {
    void loadLiveScores(false);
  }, [loadLiveScores]);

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

  const liveMatchesAll = useMemo(
    () => apiMatches.filter((m) => m.matchStarted && !m.matchEnded),
    [apiMatches]
  );

  // Auto-refresh every 5m while visible and on the Live tab or when a match is live
  useEffect(() => {
    if (liveMatchesAll.length === 0 && hubTab !== 'live') return;
    const poll = () => {
      if (document.visibilityState === 'visible') {
        void loadLiveScores(false);
      }
    };
    const timer = window.setInterval(poll, 5 * 60_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void loadLiveScores(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [hubTab, liveMatchesAll.length, loadLiveScores]);

  const filteredLiveMatches = useMemo(
    () =>
      liveMatchesAll.filter((m) => {
        if (teamFilter !== 'all' && inferApiTeamScope(m) !== teamFilter) return false;
        if (formatFilter !== 'all' && inferApiFormat(m) !== formatFilter) return false;
        return true;
      }),
    [liveMatchesAll, teamFilter, formatFilter]
  );

  const nextMatch = useMemo(() => {
    const future = fixtures
      .filter((f) => new Date(f.startTimeIso).getTime() > nowMs)
      .sort(
        (a, b) => new Date(a.startTimeIso).getTime() - new Date(b.startTimeIso).getTime()
      );
    return future[0] || fixtures[0];
  }, [fixtures, nowMs]);

  const nextCountdown = useMemo(
    () => (nextMatch ? getCountdownParts(nextMatch.startTimeIso, nowMs) : null),
    [nextMatch, nowMs]
  );

  const normalizedQuery = normalizeBnDigits(searchQuery).trim().toLowerCase();

  const allResultsPool = useMemo(() => {
    const apiEnded: BangladeshRecentResult[] = apiMatches
      .filter((m) => m.matchEnded)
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
        const oppName = m.teams?.find((tm) => !tm.toLowerCase().includes('bangladesh')) || '';
        return {
          id: `api-res-${m.id}`,
          team,
          format: fmt,
          seriesEn: 'International Result',
          seriesBn: 'আন্তর্জাতিক ম্যাচ ফলাফল',
          matchLabelEn: m.name,
          matchLabelBn: m.name,
          opponentEn: oppName,
          opponentBn: oppName,
          venueEn: m.venue || '',
          venueBn: m.venue || '',
          dateIso: (m.dateTimeGMT || m.date || '').slice(0, 10),
          resultEn: m.status,
          resultBn: m.status,
          summaryEn: scoreLine,
          summaryBn: scoreLine,
          outcome,
        };
      });
    return [...apiEnded, ...RECENT_BANGLADESH_RESULTS];
  }, [apiMatches]);

  const opponentOptions = useMemo(() => {
    const map = new Map<string, { value: string; en: string; bn: string }>();
    const source = hubTab === 'results' ? allResultsPool : fixtures;
    source.forEach((item) => {
      const en = (item.opponentEn || '').trim();
      if (!en) return;
      const key = en.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          value: key,
          en,
          bn: (item.opponentBn || en).trim(),
        });
      }
    });
    return Array.from(map.values()).sort((a, b) =>
      lang === 'bn' ? a.bn.localeCompare(b.bn) : a.en.localeCompare(b.en)
    );
  }, [hubTab, allResultsPool, fixtures, lang]);

  const filteredUpcoming = useMemo(() => {
    const list = fixtures.filter((f) => {
      if (teamFilter !== 'all' && f.team !== teamFilter) return false;
      if (formatFilter !== 'all' && f.format !== formatFilter) return false;
      if (opponentFilter !== 'all' && (f.opponentEn || '').trim().toLowerCase() !== opponentFilter) {
        return false;
      }
      if (venueFilter !== 'all') {
        const ha = f.homeAway || 'neutral';
        if (venueFilter === 'neutral') {
          if (ha === 'home' || ha === 'away') return false;
        } else if (ha !== venueFilter) {
          return false;
        }
      }
      if (normalizedQuery) {
        const haystack = [
          f.seriesEn,
          f.seriesBn,
          f.matchLabelEn,
          f.matchLabelBn,
          f.opponentEn,
          f.opponentBn,
          f.venueEn,
          f.venueBn,
          f.startTimeIso,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (upcomingSort === 'latest') {
        return new Date(b.startTimeIso).getTime() - new Date(a.startTimeIso).getTime();
      }
      if (upcomingSort === 'opponent') {
        const nameA = lang === 'bn' ? a.opponentBn : a.opponentEn;
        const nameB = lang === 'bn' ? b.opponentBn : b.opponentEn;
        const cmp = nameA.localeCompare(nameB);
        if (cmp !== 0) return cmp;
      }
      return new Date(a.startTimeIso).getTime() - new Date(b.startTimeIso).getTime();
    });
  }, [fixtures, teamFilter, formatFilter, opponentFilter, venueFilter, normalizedQuery, upcomingSort, lang]);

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

  const savedReminderFixtures = useMemo(() => {
    return fixtures
      .filter((f) => Boolean(reminders[f.id]))
      .sort(
        (a, b) => new Date(a.startTimeIso).getTime() - new Date(b.startTimeIso).getTime()
      );
  }, [fixtures, reminders]);

  const filteredResults = useMemo(() => {
    const list = allResultsPool.filter((r) => {
      if (teamFilter !== 'all' && r.team !== teamFilter) return false;
      if (formatFilter !== 'all' && r.format !== formatFilter) return false;
      if (outcomeFilter !== 'all' && r.outcome !== outcomeFilter) return false;
      if (opponentFilter !== 'all' && (r.opponentEn || '').trim().toLowerCase() !== opponentFilter) {
        return false;
      }
      if (normalizedQuery) {
        const haystack = [
          r.seriesEn,
          r.seriesBn,
          r.matchLabelEn,
          r.matchLabelBn,
          r.opponentEn,
          r.opponentBn,
          r.venueEn,
          r.venueBn,
          r.resultEn,
          r.resultBn,
          r.dateIso,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const dateA = a.dateIso || '';
      const dateB = b.dateIso || '';
      if (resultsSort === 'oldest') {
        return dateA.localeCompare(dateB);
      }
      return dateB.localeCompare(dateA);
    });
  }, [allResultsPool, teamFilter, formatFilter, outcomeFilter, opponentFilter, normalizedQuery, resultsSort]);

  const resultsSummary = useMemo(() => {
    const played = filteredResults.length;
    const won = filteredResults.filter((r) => r.outcome === 'win').length;
    const drawn = filteredResults.filter((r) => r.outcome === 'draw').length;
    const lost = filteredResults.filter((r) => r.outcome === 'loss').length;
    const winPct = played > 0 ? Math.round((won / played) * 100) : 0;
    const drawPct = played > 0 ? Math.round((drawn / played) * 100) : 0;
    const lossPct = played > 0 ? Math.max(0, 100 - winPct - drawPct) : 0;
    return { played, won, drawn, lost, winPct, drawPct, lossPct };
  }, [filteredResults]);

  const hasActiveFilters =
    teamFilter !== 'all' ||
    formatFilter !== 'all' ||
    venueFilter !== 'all' ||
    outcomeFilter !== 'all' ||
    opponentFilter !== 'all' ||
    upcomingSort !== 'soonest' ||
    resultsSort !== 'newest' ||
    normalizedQuery.length > 0;

  const resetFilters = () => {
    setTeamFilter('all');
    setFormatFilter('all');
    setVenueFilter('all');
    setOutcomeFilter('all');
    setOpponentFilter('all');
    setUpcomingSort('soonest');
    setResultsSort('newest');
    setSearchQuery('');
  };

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
    const alarmMinutes = reminders[fixture.id]?.leadMinutes ?? defaultLead;
    const ics = buildFixtureIcsContent(fixture, lang, alarmMinutes);
    triggerIcsDownload(ics, `cricketerbd-${fixture.id}.ics`);
    setDownloadedIcsId(fixture.id);
    window.setTimeout(() => setDownloadedIcsId(null), 2200);
    track('fixture_ics_download', { fixture_id: fixture.id, scope: 'single' });
  };

  const handleDownloadSeriesIcs = (
    seriesId: string,
    seriesName: string,
    seriesFixtures: BangladeshFixture[]
  ) => {
    const ics = buildSeriesIcsContent(
      seriesFixtures,
      seriesName,
      lang,
      (fixtureId) => reminders[fixtureId]?.leadMinutes ?? defaultLead
    );
    triggerIcsDownload(ics, `cricketerbd-series-${seriesId}.ics`);
    setDownloadedIcsId(`series_${seriesId}`);
    window.setTimeout(() => setDownloadedIcsId(null), 2200);
    track('fixture_ics_download', { fixture_id: seriesId, scope: 'series' });
  };

  const handleExportAllReminders = () => {
    if (savedReminderFixtures.length === 0) return;
    const title =
      lang === 'bn' ? 'Cricketer.bd সংরক্ষিত ম্যাচ রিমাইন্ডার' : 'Cricketer.bd Saved Match Reminders';
    const ics = buildSeriesIcsContent(
      savedReminderFixtures,
      title,
      lang,
      (fixtureId) => reminders[fixtureId]?.leadMinutes ?? defaultLead
    );
    triggerIcsDownload(ics, 'cricketerbd-my-reminders.ics');
    setDownloadedIcsId('all_reminders');
    window.setTimeout(() => setDownloadedIcsId(null), 2200);
    track('fixture_ics_download', { fixture_id: 'my_reminders', scope: 'watchlist' });
  };

  const handleToggleBrowserAlerts = async () => {
    const status = getBrowserNotificationStatus();
    if (status === 'unsupported') {
      setBrowserAlertStatus('unsupported');
      return;
    }
    if (status === 'granted') {
      const next = !browserAlertsEnabled;
      saveBrowserAlertsEnabled(next);
      setBrowserAlertsEnabled(next);
      return;
    }
    const perm = await requestBrowserNotificationPermission();
    setBrowserAlertStatus(perm);
    setBrowserAlertsEnabled(perm === 'granted');
  };

  const handleToggleFixtureReminder = (fixtureId: string) => {
    const saved = toggleReminder(fixtureId, defaultLead);
    track('fixture_reminder_toggle', { fixture_id: fixtureId, saved });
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
      venueBn: fixture.venueEn ? fixture.venueBn : fixture.venueEn,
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
      ? 'ম্যাচডে লাইভ হাব, সময়সূচি ও রিমাইন্ডার | Cricketer.bd'
      : 'Matchday Live Hub, Fixtures & Reminders | Cricketer.bd';
  const seoDesc =
    lang === 'bn'
      ? 'বাংলাদেশ পুরুষ ও নারী দলের লাইভ স্কোর, আসন্ন সিরিজের সময়সূচি, ম্যাচ রিমাইন্ডার, ক্যালেন্ডার অ্যালার্ম (.ics ও Google Calendar) এবং লাইভ ফ্যান প্রেডিক্টর।'
      : 'Follow Bangladesh Men’s and Women’s live scores, upcoming series fixtures, personal match reminders with .ics & Google Calendar alarms, BST/Local kickoff conversion, and live fan predictions.';

  const showFilterBar = hubTab !== 'reminders';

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

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-10 sm:pb-12">
          {liveMatchesAll.length > 0 && (
            <button
              type="button"
              onClick={() => selectTab('live')}
              className="mb-5 w-full sm:w-auto inline-flex items-center justify-between sm:justify-start gap-2.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-left text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5 text-flag-gold-300 font-bold shrink-0">
                <Radio className="w-4 h-4" aria-hidden="true" />
                {lang === 'bn' ? 'লাইভ চলছে' : 'Live Now'}
              </span>
              <span className="text-white/40" aria-hidden="true">
                ·
              </span>
              <span className="truncate">{liveMatchesAll[0].name}</span>
            </button>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-end">
            <div className="lg:col-span-7">
              <p className="text-xs font-bold text-flag-gold-300">
                {lang === 'bn'
                  ? 'বাংলাদেশ পুরুষ ও নারী আন্তর্জাতিক ক্রিকেট'
                  : 'Bangladesh Men’s & Women’s International Cricket'}
              </p>
              <h1 className="mt-2.5 text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.1] [text-wrap:balance]">
                {lang === 'bn' ? (
                  <>
                    ম্যাচডে লাইভ হাব ও{' '}
                    <span className="text-flag-gold-300">রিমাইন্ডার</span>
                  </>
                ) : (
                  <>
                    Matchday Live Hub &{' '}
                    <span className="text-flag-gold-300">Reminders</span>
                  </>
                )}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-white/85 leading-relaxed max-w-2xl">
                {lang === 'bn'
                  ? 'লাইভ স্কোর, আসন্ন সিরিজের সময়সূচি, এক ক্লিকে ম্যাচ রিমাইন্ডার ও ক্যালেন্ডার অ্যালার্ম (.ics ও Google Calendar) এবং লাইভ ফ্যান প্রেডিক্টর—সব এক জায়গায়।'
                  : 'Track live scores, upcoming series, personal match reminders with .ics & Google Calendar alarms, BST or local kickoff times, and live fan predictions in one fast mobile-ready hub.'}
              </p>

              {/* Archival Ledger Counters */}
              <div className="mt-6 flex flex-wrap items-center gap-6 pt-5 border-t border-white/15">
                <div>
                  <p className="text-2xl font-extrabold tabular-nums text-flag-gold-300">
                    {formatNumber(fixtures.length, lang)}
                  </p>
                  <p className="text-xs text-white/75">
                    {lang === 'bn' ? 'আসন্ন ম্যাচ ও সফর' : 'Upcoming Fixtures'}
                  </p>
                </div>
                <div className="h-8 w-px bg-white/15" aria-hidden="true" />
                <div>
                  <p className="text-2xl font-extrabold tabular-nums text-white">
                    {formatNumber(savedCount, lang)}
                  </p>
                  <p className="text-xs text-white/75">
                    {lang === 'bn' ? 'আমার রিমাইন্ডার' : 'Saved Reminders'}
                  </p>
                </div>
                <div className="h-8 w-px bg-white/15" aria-hidden="true" />
                <div>
                  <p className="text-2xl font-extrabold tabular-nums text-white">
                    {formatNumber(totalCommunityVotes, lang)}
                  </p>
                  <p className="text-xs text-white/75">
                    {lang === 'bn' ? 'ফ্যান প্রেডিকশন' : 'Fan Predictions'}
                  </p>
                </div>
                <div className="h-8 w-px bg-white/15 hidden sm:block" aria-hidden="true" />
                <Link
                  to="/predictor"
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-flag-gold-400 hover:bg-flag-gold-300 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  <span>
                    {lang === 'bn' ? 'ম্যাচ সিমুলেটর খুলুন' : 'Open Match Simulator'}
                  </span>
                </Link>
              </div>
            </div>

            {/* Next Match Live Countdown Card */}
            {nextMatch && nextCountdown && (
              <div className="lg:col-span-5 bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <p className="font-bold text-flag-gold-300">
                    {lang === 'bn' ? 'পরবর্তী বাংলাদেশ ম্যাচ' : 'Next Match'}
                  </p>
                  <span className="text-white/80">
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

                <h2 className="mt-2 text-lg sm:text-xl font-bold text-white leading-snug">
                  {lang === 'bn' ? nextMatch.matchLabelBn : nextMatch.matchLabelEn}
                </h2>
                <p className="mt-1 text-xs text-white/80 flex flex-wrap items-center gap-x-2 gap-y-1">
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
                      <p className="text-xl sm:text-2xl font-extrabold tabular-nums text-flag-gold-300 leading-none">
                        {padTwo(unit.val, lang)}
                      </p>
                      <p className="text-[11px] font-medium text-white/75 mt-1">
                        {lang === 'bn' ? unit.bn : unit.en}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      selectTab('upcoming');
                      window.setTimeout(() => {
                        document
                          .getElementById(`fixture-${nextMatch.id}`)
                          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }, 100);
                    }}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-flag-gold-400 hover:bg-flag-gold-300 text-gray-950 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'এখনই প্রেডিক্ট করুন' : 'Predict Now'}</span>
                  </button>

                  <FixtureReminderButton
                    fixtureId={nextMatch.id}
                    isSaved={isSaved(nextMatch.id)}
                    leadMinutes={reminders[nextMatch.id]?.leadMinutes ?? defaultLead}
                    lang={lang}
                    onToggle={handleToggleFixtureReminder}
                    tone="hero"
                    compact
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 sm:mt-8 space-y-6">
        {/* Controls Bar: Hash-Synced Tabs + Timezone + Filters */}
        <section
          aria-label={lang === 'bn' ? 'ম্যাচডে ট্যাব ও ফিল্টার' : 'Matchday Tabs & Filters'}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-3.5 sm:p-4 space-y-3.5"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
            {/* Scrollable Mobile-Friendly Tab Bar */}
            <div
              role="tablist"
              aria-label={lang === 'bn' ? 'ম্যাচডে বিভাগসমূহ' : 'Matchday Sections'}
              className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 -mx-1 px-1"
            >
              {(
                [
                  {
                    id: 'live',
                    labelEn: 'Live Hub',
                    labelBn: 'লাইভ হাব',
                    count: liveMatchesAll.length,
                  },
                  {
                    id: 'upcoming',
                    labelEn: 'Upcoming & Predictor',
                    labelBn: 'আসন্ন ও প্রেডিক্টর',
                    count: fixtures.length,
                  },
                  {
                    id: 'reminders',
                    labelEn: 'My Reminders',
                    labelBn: 'আমার রিমাইন্ডার',
                    count: savedCount,
                  },
                  {
                    id: 'results',
                    labelEn: 'Results',
                    labelBn: 'ফলাফল',
                    count: filteredResults.length,
                  },
                ] as const
              ).map((tab) => {
                const active = hubTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => selectTab(tab.id)}
                    className={`min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                      active
                        ? 'bg-flag-600 text-white border-flag-600'
                        : 'bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-400'
                    }`}
                  >
                    <span>{lang === 'bn' ? tab.labelBn : tab.labelEn}</span>
                    {tab.count > 0 && (
                      <span
                        className={`text-xs tabular-nums ${
                          active ? 'text-flag-gold-300' : 'text-gray-500 dark:text-slate-400'
                        }`}
                      >
                        ({formatNumber(tab.count, lang)})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* BST vs Local Timezone Segmented Toggle */}
            <div className="flex items-center justify-between sm:justify-start gap-2 shrink-0">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-slate-400 whitespace-nowrap">
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                {lang === 'bn' ? 'সময়:' : 'Kickoff:'}
              </span>
              <div className="inline-flex rounded-xl bg-gray-100 dark:bg-slate-800 p-1 border border-gray-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setTzMode('bst')}
                  aria-pressed={tzMode === 'bst'}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    tzMode === 'local'
                      ? 'bg-white dark:bg-slate-900 text-flag-600 dark:text-emerald-400 shadow-xs'
                      : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200'
                  }`}
                >
                  {lang === 'bn' ? 'স্থানীয় সময়' : 'Local Time'}
                </button>
              </div>
            </div>
          </div>

          {/* Secondary Filter Row: Team + Format */}
          {showFilterBar && (
            <div className="space-y-2.5 pt-3 border-t border-gray-100 dark:border-slate-800">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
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
                      className={`min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        teamFilter === item.id
                          ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 border-gray-900 dark:border-slate-100'
                          : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-400'
                      }`}
                    >
                      {lang === 'bn' ? item.bn : item.en}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  {(['all', 'Test', 'ODI', 'T20I', 'Multi-Format'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setFormatFilter(fmt)}
                      aria-pressed={formatFilter === fmt}
                      className={`min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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

              {/* Search + Context Filter Row (Home/Away for Upcoming, Outcome for Results) */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                <div className="relative w-full md:max-w-sm">
                  <Search
                    className="w-4 h-4 text-gray-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      lang === 'bn'
                        ? 'প্রতিপক্ষ, সিরিজ বা ভেন্যু খুঁজুন...'
                        : 'Search opponent, series, or venue...'
                    }
                    aria-label={
                      lang === 'bn'
                        ? 'প্রতিপক্ষ, সিরিজ বা ভেন্যু খুঁজুন'
                        : 'Search opponent, series, or venue'
                    }
                    className="w-full min-h-[40px] pl-9 pr-9 py-1.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-flag-500/40 focus:border-flag-500 transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label={lang === 'bn' ? 'খোঁজ মুছুন' : 'Clear search'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {hubTab === 'upcoming' &&
                    (
                      [
                        { id: 'all', en: 'All Venues', bn: 'সব ভেন্যু' },
                        { id: 'home', en: 'Home', bn: 'হোম' },
                        { id: 'away', en: 'Away', bn: 'অ্যাওয়ে' },
                        { id: 'neutral', en: 'ICC Event', bn: 'আইসিসি আসর' },
                      ] as const
                    ).map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setVenueFilter(v.id)}
                        aria-pressed={venueFilter === v.id}
                        className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          venueFilter === v.id
                            ? 'bg-flag-600 text-white border-flag-600'
                            : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-flag-500'
                        }`}
                      >
                        {lang === 'bn' ? v.bn : v.en}
                      </button>
                    ))}

                  {hubTab === 'results' &&
                    (
                      [
                        { id: 'all', en: 'All Results', bn: 'সব ফল' },
                        { id: 'win', en: 'Wins', bn: 'জয়' },
                        { id: 'draw', en: 'Draws', bn: 'ড্র' },
                        { id: 'loss', en: 'Losses', bn: 'হার' },
                      ] as const
                    ).map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => setOutcomeFilter(o.id)}
                        aria-pressed={outcomeFilter === o.id}
                        className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          outcomeFilter === o.id
                            ? 'bg-flag-600 text-white border-flag-600'
                            : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-flag-500'
                        }`}
                      >
                        {lang === 'bn' ? o.bn : o.en}
                      </button>
                    ))}

                  {opponentOptions.length > 0 && (hubTab === 'upcoming' || hubTab === 'results') && (
                    <label className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-700 dark:text-slate-200 shrink-0">
                      <span className="sr-only">
                        {lang === 'bn' ? 'প্রতিপক্ষ নির্বাচন করুন' : 'Filter by opponent'}
                      </span>
                      <select
                        value={opponentFilter}
                        onChange={(e) => setOpponentFilter(e.target.value)}
                        aria-label={lang === 'bn' ? 'প্রতিপক্ষ নির্বাচন করুন' : 'Filter by opponent'}
                        className="bg-transparent text-xs font-bold text-gray-800 dark:text-slate-100 focus:outline-none cursor-pointer max-w-[140px]"
                      >
                        <option value="all" className="bg-white dark:bg-slate-900">
                          {lang === 'bn' ? 'সব প্রতিপক্ষ' : 'All Opponents'}
                        </option>
                        {opponentOptions.map((opt) => (
                          <option
                            key={opt.value}
                            value={opt.value}
                            className="bg-white dark:bg-slate-900"
                          >
                            {lang === 'bn' ? opt.bn : opt.en}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  {(hubTab === 'upcoming' || hubTab === 'results') && (
                    <label className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-700 dark:text-slate-200 shrink-0">
                      <ArrowUpDown className="w-3.5 h-3.5 text-gray-400 shrink-0" aria-hidden="true" />
                      {hubTab === 'upcoming' ? (
                        <select
                          value={upcomingSort}
                          onChange={(e) => setUpcomingSort(e.target.value as UpcomingSortMode)}
                          aria-label={lang === 'bn' ? 'সূচি সাজান' : 'Sort fixtures'}
                          className="bg-transparent text-xs font-bold text-gray-800 dark:text-slate-100 focus:outline-none cursor-pointer"
                        >
                          <option value="soonest" className="bg-white dark:bg-slate-900">
                            {lang === 'bn' ? 'আগে আসন্ন' : 'Soonest First'}
                          </option>
                          <option value="latest" className="bg-white dark:bg-slate-900">
                            {lang === 'bn' ? 'পরে আসন্ন' : 'Latest First'}
                          </option>
                          <option value="opponent" className="bg-white dark:bg-slate-900">
                            {lang === 'bn' ? 'প্রতিপক্ষ অনুযায়ী' : 'By Opponent'}
                          </option>
                        </select>
                      ) : (
                        <select
                          value={resultsSort}
                          onChange={(e) => setResultsSort(e.target.value as ResultsSortMode)}
                          aria-label={lang === 'bn' ? 'ফলাফল সাজান' : 'Sort results'}
                          className="bg-transparent text-xs font-bold text-gray-800 dark:text-slate-100 focus:outline-none cursor-pointer"
                        >
                          <option value="newest" className="bg-white dark:bg-slate-900">
                            {lang === 'bn' ? 'সাম্প্রতিক আগে' : 'Newest First'}
                          </option>
                          <option value="oldest" className="bg-white dark:bg-slate-900">
                            {lang === 'bn' ? 'পুরোনো আগে' : 'Oldest First'}
                          </option>
                        </select>
                      )}
                    </label>
                  )}

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
                    </button>
                  )}
                </div>
              </div>

              {hubTab === 'results' && resultsSummary.played > 0 && (
                <div className="pt-2.5 border-t border-gray-100 dark:border-slate-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold tabular-nums">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-gray-700 dark:text-slate-200">
                        {lang === 'bn'
                          ? `মোট ম্যাচ: ${formatNumber(resultsSummary.played, 'bn')}`
                          : `Played: ${resultsSummary.played}`}
                      </span>
                      <span className="text-emerald-700 dark:text-emerald-400">
                        {lang === 'bn'
                          ? `জয়: ${formatNumber(resultsSummary.won, 'bn')}`
                          : `Won: ${resultsSummary.won}`}
                      </span>
                      <span className="text-amber-700 dark:text-amber-400">
                        {lang === 'bn'
                          ? `ড্র: ${formatNumber(resultsSummary.drawn, 'bn')}`
                          : `Drawn: ${resultsSummary.drawn}`}
                      </span>
                      <span className="text-rose-700 dark:text-rose-400">
                        {lang === 'bn'
                          ? `হার: ${formatNumber(resultsSummary.lost, 'bn')}`
                          : `Lost: ${resultsSummary.lost}`}
                      </span>
                    </div>
                    <span className="text-flag-700 dark:text-emerald-300">
                      {lang === 'bn'
                        ? `জয়ের হার: ${formatNumber(resultsSummary.winPct, 'bn')}%`
                        : `Win Rate: ${resultsSummary.winPct}%`}
                    </span>
                  </div>
                  <div
                    className="flex h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-slate-800"
                    role="img"
                    aria-label={
                      lang === 'bn'
                        ? `জয় ${formatNumber(resultsSummary.won, 'bn')}, ড্র ${formatNumber(resultsSummary.drawn, 'bn')}, হার ${formatNumber(resultsSummary.lost, 'bn')}`
                        : `Won ${resultsSummary.won}, Drawn ${resultsSummary.drawn}, Lost ${resultsSummary.lost}`
                    }
                  >
                    {resultsSummary.won > 0 && (
                      <div
                        className="bg-emerald-500 transition-all duration-300"
                        style={{ width: `${resultsSummary.winPct}%` }}
                      />
                    )}
                    {resultsSummary.drawn > 0 && (
                      <div
                        className="bg-amber-400 transition-all duration-300"
                        style={{ width: `${resultsSummary.drawPct}%` }}
                      />
                    )}
                    {resultsSummary.lost > 0 && (
                      <div
                        className="bg-rose-500 transition-all duration-300"
                        style={{ width: `${resultsSummary.lossPct}%` }}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* TAB 1: LIVE HUB */}
        {hubTab === 'live' && (
          <section aria-label={lang === 'bn' ? 'লাইভ ম্যাচ হাব' : 'Live Match Hub'} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-gray-600 dark:text-slate-400 space-y-0.5 min-w-0">
                <span className="font-semibold text-gray-900 dark:text-slate-100 block sm:inline">
                  {filteredLiveMatches.length > 0
                    ? lang === 'bn'
                      ? `${formatNumber(filteredLiveMatches.length, 'bn')}টি বাংলাদেশ ম্যাচ এখন লাইভ`
                      : `${filteredLiveMatches.length} Bangladesh ${filteredLiveMatches.length === 1 ? 'match' : 'matches'} live`
                    : !liveConfigured
                      ? lang === 'bn'
                        ? 'লাইভ স্কোর ফিড এই মুহূর্তে সংযুক্ত নয়'
                        : 'Live score feed is unavailable right now'
                      : lang === 'bn'
                        ? 'এই মুহূর্তে কোনো বাংলাদেশ ম্যাচ লাইভ নেই'
                        : 'No Bangladesh international match is live right now'}
                </span>
                {liveUpdatedAt && (
                  <span className="sm:ml-2 text-xs text-gray-500 dark:text-slate-400 tabular-nums block sm:inline">
                    <span className="hidden sm:inline">· </span>
                    {formatRelativeUpdateLabel(liveUpdatedAt, nowMs, lang)}
                    {liveStale
                      ? lang === 'bn'
                        ? ' · সর্বশেষ সংরক্ষিত স্কোর'
                        : ' · Last saved update'
                      : ''}
                  </span>
                )}
                {!liveUpdatedAt && liveStale && (
                  <span className="text-xs text-amber-700 dark:text-amber-400 block">
                    {lang === 'bn'
                      ? 'ইন্টারনেট ধীর থাকায় এখন স্কোর আপডেট করা যায়নি'
                      : 'Could not reach live scores right now — please try again shortly'}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => void loadLiveScores(true)}
                disabled={isRefreshingLive}
                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-400 text-xs font-bold text-gray-800 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRefreshingLive ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{lang === 'bn' ? 'রিফ্রেশ করুন' : 'Refresh Scores'}</span>
              </button>
            </div>

            {filteredLiveMatches.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredLiveMatches.map((match) => (
                  <article
                    key={match.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-gray-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1.5 font-bold text-flag-red-600 dark:text-rose-400">
                          <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{lang === 'bn' ? 'লাইভ' : 'Live'}</span>
                          <span className="text-gray-300 dark:text-slate-600">·</span>
                          <span className="text-gray-700 dark:text-slate-300">
                            {translateFormat(inferApiFormat(match), lang)}
                          </span>
                          <span className="text-gray-300 dark:text-slate-600">·</span>
                          <span className="text-gray-700 dark:text-slate-300">
                            {inferApiTeamScope(match) === 'women'
                              ? lang === 'bn'
                                ? 'নারী টাইগ্রেস'
                                : 'Tigresses'
                              : lang === 'bn'
                                ? 'পুরুষ টাইগার্স'
                                : 'Tigers'}
                          </span>
                        </span>
                        <span className="tabular-nums">
                          {formatFixtureDateTime(
                            match.dateTimeGMT || match.date,
                            lang,
                            tzMode,
                            false
                          )}
                        </span>
                      </div>

                      <h3 className="mt-2.5 text-lg font-bold text-gray-900 dark:text-white leading-snug">
                        {match.name}
                      </h3>

                      <div className="mt-3 space-y-1.5">
                        {match.score?.length ? (
                          match.score.map((s, idx) => (
                            <p
                              key={idx}
                              className="text-sm sm:text-base text-gray-800 dark:text-slate-200 tabular-nums"
                            >
                              {s.inning}:{' '}
                              <span className="font-extrabold text-gray-950 dark:text-white">
                                {formatNumber(s.r, lang)}/{formatNumber(s.w, lang)}
                              </span>{' '}
                              <span className="text-xs text-gray-500 dark:text-slate-400">
                                ({formatNumber(s.o, lang)} {lang === 'bn' ? 'ওভার' : 'ov'})
                              </span>
                            </p>
                          ))
                        ) : (
                          <p className="text-sm text-gray-500 dark:text-slate-400">
                            {lang === 'bn' ? 'টস বা প্রথম ইনিংসের অপেক্ষায়' : 'Waiting for innings score'}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-3.5 border-t border-gray-100 dark:border-slate-800 space-y-1.5">
                      <p className="text-sm font-bold text-flag-600 dark:text-emerald-400">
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
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 sm:p-10 text-center space-y-4">
                <Radio className="w-9 h-9 text-gray-300 dark:text-slate-700 mx-auto" aria-hidden="true" />
                <div className="max-w-lg mx-auto space-y-1.5">
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                    {!liveConfigured
                      ? lang === 'bn'
                        ? 'লাইভ স্কোর এখন সংযুক্ত নয়'
                        : 'Live scores are temporarily paused'
                      : lang === 'bn'
                        ? 'কোনো বাংলাদেশ ম্যাচ এখন সরাসরি চলছে না'
                        : 'No live Bangladesh match right now'}
                  </h2>
                  <p className="text-sm text-gray-600 dark:text-slate-400 leading-relaxed">
                    {!liveConfigured
                      ? lang === 'bn'
                        ? 'লাইভ ফিড পুনরায় চালু না হওয়া পর্যন্ত আসন্ন সূচি, রিমাইন্ডার ও সাম্প্রতিক ফলাফল দেখুন।'
                        : 'Explore upcoming Bangladesh fixtures, reminders, and recent results while the live feed reconnects.'
                      : lang === 'bn'
                        ? 'পরবর্তী ম্যাচ শুরু হওয়ার আগে রিমাইন্ডার সেট করে রাখুন অথবা আপনার ক্যালেন্ডারে (.ics / Google Calendar) যোগ করুন।'
                        : 'Set a reminder for the next Bangladesh fixture so you never miss the toss, or export upcoming matches straight to your calendar.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => selectTab('upcoming')}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors whitespace-nowrap"
                  >
                    {lang === 'bn' ? 'আসন্ন সূচি দেখুন' : 'Browse Upcoming Fixtures'}
                  </button>
                  <button
                    type="button"
                    onClick={() => selectTab('reminders')}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 hover:border-flag-500 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 text-xs sm:text-sm font-bold cursor-pointer transition-colors whitespace-nowrap"
                  >
                    {lang === 'bn'
                      ? `আমার রিমাইন্ডার (${formatNumber(savedCount, 'bn')})`
                      : `My Reminders (${savedCount})`}
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* TAB 2: UPCOMING SERIES & LIVE MATCHDAY PREDICTOR */}
        {hubTab === 'upcoming' &&
          (groupedSeries.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-12 text-center">
              <Calendar
                className="w-10 h-10 text-gray-300 dark:text-slate-700 mx-auto mb-3"
                aria-hidden="true"
              />
              <p className="text-base font-bold text-gray-900 dark:text-slate-100">
                {lang === 'bn'
                  ? 'এই ফিল্টারে কোনো আসন্ন সিরিজ নেই'
                  : 'No upcoming fixtures match this filter'}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 min-h-[44px] px-4 py-2 rounded-xl bg-flag-600 text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'bn' ? 'সব সিরিজ দেখুন' : 'Show all series'}
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {groupedSeries.map(({ seriesId, lead, fixtures: seriesFixtures }) => {
                const isWomenSeries = lead.team === 'women';
                const seriesTitle = lang === 'bn' ? lead.seriesBn : lead.seriesEn;
                const seriesIcsKey = `series_${seriesId}`;

                return (
                  <section
                    key={seriesId}
                    aria-labelledby={`series-heading-${seriesId}`}
                    className="space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-gray-200 dark:border-slate-800">
                      <div>
                        <p
                          className={`text-xs font-bold ${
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
                          className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-slate-100 mt-1"
                        >
                          {seriesTitle}
                        </h2>
                      </div>

                      {seriesFixtures.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            handleDownloadSeriesIcs(seriesId, seriesTitle, seriesFixtures)
                          }
                          className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-400 text-xs font-bold text-gray-800 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
                        >
                          {downloadedIcsId === seriesIcsKey ? (
                            <Check
                              className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400 shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <CalendarPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>
                            {downloadedIcsId === seriesIcsKey
                              ? lang === 'bn'
                                ? 'সিরিজ সেভ হয়েছে'
                                : 'Series .ics Saved'
                              : lang === 'bn'
                                ? `সম্পূর্ণ সিরিজ সেভ (${formatNumber(seriesFixtures.length, 'bn')} ম্যাচ)`
                                : `Export Series (${seriesFixtures.length} Matches .ics)`}
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-5">
                      {seriesFixtures.map((fixture) => {
                        const tally = getTally(fixture.id);
                        const myVote = localVotes[fixture.id] || {};
                        const saved = isSaved(fixture.id);
                        const leadMinutes = reminders[fixture.id]?.leadMinutes ?? defaultLead;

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
                            className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden scroll-mt-24"
                          >
                            {/* Match Header & Schedule Meta */}
                            <div className="p-4 sm:p-6 border-b border-gray-100 dark:border-slate-800 space-y-4">
                              <div className="space-y-1.5 min-w-0">
                                <p className="text-xs font-semibold text-gray-500 dark:text-slate-400">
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
                                      : 'ICC FTP Window'}{' '}
                                  ·{' '}
                                  <span className="tabular-nums font-bold text-flag-600 dark:text-emerald-400">
                                    {formatCompactCountdown(fixture.startTimeIso, nowMs, lang)}
                                  </span>
                                </p>
                                <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-slate-100 leading-snug">
                                  {lang === 'bn'
                                    ? fixture.matchLabelBn
                                    : fixture.matchLabelEn}
                                </h3>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-gray-600 dark:text-slate-300">
                                  <span className="inline-flex items-center gap-1.5 font-semibold text-gray-900 dark:text-slate-100 tabular-nums">
                                    <Clock
                                      className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400 shrink-0"
                                      aria-hidden="true"
                                    />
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
                                      <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                      <span>
                                        {lang === 'bn' ? fixture.venueBn : fixture.venueEn}
                                      </span>
                                    </Link>
                                  ) : (
                                    <span className="inline-flex items-center gap-1">
                                      <MapPin
                                        className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500 shrink-0"
                                        aria-hidden="true"
                                      />
                                      <span>
                                        {lang === 'bn' ? fixture.venueBn : fixture.venueEn}
                                      </span>
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Thumb-Friendly Reminder, Calendar & Share Action Row */}
                              <div className="flex flex-wrap items-center gap-2">
                                <FixtureReminderButton
                                  fixtureId={fixture.id}
                                  isSaved={saved}
                                  leadMinutes={leadMinutes}
                                  lang={lang}
                                  onToggle={handleToggleFixtureReminder}
                                  onChangeLead={updateReminderLead}
                                  tone={isWomenSeries ? 'women' : 'default'}
                                />

                                <button
                                  type="button"
                                  onClick={() => handleDownloadFixtureIcs(fixture)}
                                  className="min-h-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-400 text-xs font-bold text-gray-800 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  {downloadedIcsId === fixture.id ? (
                                    <Check
                                      className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400 shrink-0"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <CalendarPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  )}
                                  <span>
                                    {downloadedIcsId === fixture.id
                                      ? lang === 'bn'
                                        ? 'সেভ হয়েছে'
                                        : 'Saved .ics'
                                      : '.ics'}
                                  </span>
                                </button>

                                <a
                                  href={buildGoogleCalendarUrl(fixture, lang)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="min-h-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-400 text-xs font-bold text-gray-800 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
                                >
                                  <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  <span>
                                    {lang === 'bn' ? 'গুগল ক্যালেন্ডার' : 'Google Calendar'}
                                  </span>
                                </a>

                                <FixtureShareButtons
                                  fixture={fixture}
                                  lang={lang}
                                  tzMode={tzMode}
                                />
                              </div>
                            </div>

                            {/* Pitch & Head-to-Head Brief */}
                            {(fixture.pitchNoteEn || fixture.h2hSummaryEn) && (
                              <div className="px-4 sm:px-6 py-3.5 bg-gray-50/70 dark:bg-slate-800/35 border-b border-gray-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
                                <div>
                                  <span className="font-bold text-gray-500 dark:text-slate-400 mr-1.5">
                                    {lang === 'bn' ? 'পিচ ও কন্ডিশন:' : 'Pitch:'}
                                  </span>
                                  <span className="text-gray-700 dark:text-slate-300 leading-relaxed">
                                    {lang === 'bn' ? fixture.pitchNoteBn : fixture.pitchNoteEn}
                                  </span>
                                </div>
                                <div>
                                  <span className="font-bold text-gray-500 dark:text-slate-400 mr-1.5">
                                    {lang === 'bn' ? 'মুখোমুখি প্রেক্ষাপট:' : 'Matchup:'}
                                  </span>
                                  <span className="text-gray-700 dark:text-slate-300 leading-relaxed">
                                    {lang === 'bn'
                                      ? fixture.h2hSummaryBn
                                      : fixture.h2hSummaryEn}
                                  </span>
                                </div>
                              </div>
                            )}

                            {/* Live Firestore Matchday Predictor */}
                            <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
                              {/* Poll 1: Match Winner */}
                              <div className="space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                  <h4 className="text-xs sm:text-sm font-bold text-gray-900 dark:text-slate-100 flex items-center gap-1.5">
                                    <Trophy
                                      className="w-4 h-4 text-flag-600 dark:text-emerald-400"
                                      aria-hidden="true"
                                    />
                                    <span>
                                      {lang === 'bn'
                                        ? 'ম্যাচ বিজয়ী কে হবে?'
                                        : 'Who Wins This Match?'}
                                    </span>
                                  </h4>
                                  <span className="text-xs font-semibold text-gray-500 dark:text-slate-400 tabular-nums">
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
                                        className={`relative w-full min-h-[44px] text-left rounded-xl border px-3.5 py-2.5 overflow-hidden transition-all ${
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
                                            <span className="text-xs font-extrabold tabular-nums text-gray-800 dark:text-slate-200 shrink-0">
                                              {formatNumber(opt.pct, lang)}%
                                            </span>
                                          ) : (
                                            <span className="text-xs font-bold text-flag-600 dark:text-emerald-400 shrink-0">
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
                                  <h4 className="text-xs sm:text-sm font-bold text-gray-900 dark:text-slate-100 flex items-center gap-1.5">
                                    <Users
                                      className="w-4 h-4 text-flag-600 dark:text-emerald-400"
                                      aria-hidden="true"
                                    />
                                    <span>
                                      {lang === 'bn'
                                        ? 'ম্যাচসেরা / নজরে থাকবেন কে?'
                                        : 'Player to Watch Poll'}
                                    </span>
                                  </h4>
                                  <span className="text-xs font-semibold text-gray-500 dark:text-slate-400 tabular-nums">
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
                                        className={`relative rounded-xl border overflow-hidden transition-all flex items-center justify-between gap-2 pr-1.5 ${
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
                                          className={`relative z-10 flex-1 min-h-[48px] flex items-center gap-3 px-3 py-2 text-left min-w-0 ${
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
                                          <span className="text-xs font-extrabold tabular-nums text-gray-800 dark:text-slate-200 shrink-0">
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
                                            className="relative z-10 inline-flex items-center justify-center w-10 h-10 rounded-lg text-gray-400 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors shrink-0"
                                          >
                                            <ExternalLink className="w-4 h-4" aria-hidden="true" />
                                          </Link>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>

                            {/* Fixture Card Footer */}
                            <div className="px-4 sm:px-6 py-3.5 bg-gray-50/80 dark:bg-slate-800/40 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                              <p className="text-xs text-gray-600 dark:text-slate-400">
                                {myVote.winner || myVote.star
                                  ? lang === 'bn'
                                    ? 'আপনার ভোট সংরক্ষিত হয়েছে — এবার বন্ধুদের সাথে PNG কার্ড শেয়ার করুন।'
                                    : 'Your matchday pick is saved — share your bilingual PNG card.'
                                  : lang === 'bn'
                                    ? 'ভোট দিয়ে লাইভ ফ্যান ট্রেন্ড দেখুন ও PNG কার্ড তৈরি করুন।'
                                    : 'Vote above to see live trends and generate a PNG prediction card.'}
                              </p>
                              <button
                                type="button"
                                onClick={() => openMatchdayCard(fixture)}
                                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
          ))}

        {/* TAB 3: MY REMINDERS */}
        {hubTab === 'reminders' && (
          <section
            aria-label={lang === 'bn' ? 'আমার ম্যাচ রিমাইন্ডার' : 'My Saved Match Reminders'}
            className="space-y-5"
          >
            {/* Reminder Settings & Batch Export */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-slate-100">
                  {lang === 'bn' ? 'ব্যক্তিগত ম্যাচ রিমাইন্ডার' : 'Personal Match Reminders'}
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-400">
                  {lang === 'bn'
                    ? 'আপনার ডিভাইসে অফলাইনে সংরক্ষিত—কোনো লগইন লাগবে না। প্রতিটি .ics ফাইলে অ্যালার্ম যুক্ত থাকবে।'
                    : 'Saved locally on this device with zero login required. Every .ics export includes a built-in calendar alarm.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-slate-300">
                  <span>{lang === 'bn' ? 'ডিফল্ট:' : 'Default:'}</span>
                  <select
                    value={defaultLead}
                    onChange={(e) => setDefaultLead(Number(e.target.value) as ReminderLeadMinutes)}
                    className="min-h-[44px] sm:min-h-[38px] px-3 py-1.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-800 dark:text-slate-100 cursor-pointer"
                  >
                    {REMINDER_LEAD_OPTIONS.map((opt) => (
                      <option key={opt.minutes} value={opt.minutes}>
                        {lang === 'bn' ? opt.labelBn : opt.labelEn}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={() => void handleToggleBrowserAlerts()}
                  disabled={browserAlertStatus === 'unsupported' || browserAlertStatus === 'denied'}
                  className={`min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    browserAlertStatus === 'granted' && browserAlertsEnabled
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 text-emerald-800 dark:text-emerald-300 cursor-pointer'
                      : browserAlertStatus === 'unsupported' || browserAlertStatus === 'denied'
                        ? 'bg-gray-100 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-400 dark:text-slate-500 cursor-not-allowed'
                        : 'bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 hover:border-flag-500 cursor-pointer'
                  }`}
                >
                  {browserAlertStatus === 'granted' && browserAlertsEnabled ? (
                    <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <BellOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {browserAlertStatus === 'unsupported'
                      ? lang === 'bn'
                        ? 'ক্যালেন্ডার অ্যালার্ম (.ics)'
                        : 'Alerts via .ics'
                      : browserAlertStatus === 'denied'
                        ? lang === 'bn'
                          ? 'ব্রাউজার অ্যালার্ট ব্লক'
                          : 'Alerts Blocked'
                        : browserAlertStatus === 'granted' && browserAlertsEnabled
                          ? lang === 'bn'
                            ? 'ব্রাউজার অ্যালার্ট চালু'
                            : 'Browser Alerts On'
                          : lang === 'bn'
                            ? 'ব্রাউজার অ্যালার্ট চালু করুন'
                            : 'Enable Browser Alerts'}
                  </span>
                </button>

                {savedReminderFixtures.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportAllReminders}
                    className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {downloadedIcsId === 'all_reminders' ? (
                      <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <CalendarPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {downloadedIcsId === 'all_reminders'
                        ? lang === 'bn'
                          ? 'এক্সপোর্ট হয়েছে'
                          : 'Exported'
                        : lang === 'bn'
                          ? 'সবগুলো সেভ (.ics)'
                          : 'Export All (.ics)'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {savedReminderFixtures.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-8 sm:p-12 text-center space-y-4">
                <Bell className="w-10 h-10 text-gray-300 dark:text-slate-700 mx-auto" aria-hidden="true" />
                <div className="max-w-md mx-auto space-y-1.5">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100">
                    {lang === 'bn'
                      ? 'এখনো কোনো ম্যাচ রিমাইন্ডার সেভ করা হয়নি'
                      : 'No match reminders saved yet'}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-slate-400">
                    {lang === 'bn'
                      ? 'আসন্ন সূচি থেকে যেকোনো ম্যাচে "রিমাইন্ড করুন" বাটনে ট্যাপ করলে এখানে যোগ হবে।'
                      : 'Tap "Remind Me" on any upcoming Bangladesh fixture to track kickoff countdowns and export calendar alarms together.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => selectTab('upcoming')}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors"
                >
                  {lang === 'bn' ? 'আসন্ন ম্যাচ দেখুন' : 'Browse Upcoming Fixtures'}
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                {savedReminderFixtures.map((fixture) => {
                  const rec = reminders[fixture.id];
                  const leadMinutes = rec?.leadMinutes ?? defaultLead;

                  return (
                    <article
                      key={fixture.id}
                      className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs font-semibold text-gray-500 dark:text-slate-400">
                          {fixture.team === 'women'
                            ? lang === 'bn'
                              ? 'নারী টাইগ্রেস'
                              : 'Tigresses'
                            : lang === 'bn'
                              ? 'পুরুষ টাইগার্স'
                              : 'Tigers'}{' '}
                          ·{' '}
                          {fixture.format === 'Multi-Format'
                            ? lang === 'bn'
                              ? 'মাল্টি-ফরম্যাট'
                              : 'Multi-Format'
                            : translateFormat(fixture.format, lang)}{' '}
                          ·{' '}
                          <span className="font-bold text-flag-600 dark:text-emerald-400 tabular-nums">
                            {formatCompactCountdown(fixture.startTimeIso, nowMs, lang)}
                          </span>
                        </p>
                        <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-slate-100 leading-snug">
                          {lang === 'bn' ? fixture.matchLabelBn : fixture.matchLabelEn}
                        </h3>
                        <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-400 tabular-nums">
                          {formatFixtureDateTime(
                            fixture.startTimeIso,
                            lang,
                            tzMode,
                            fixture.confirmedTime
                          )}{' '}
                          · {lang === 'bn' ? fixture.venueBn : fixture.venueEn}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          aria-label={lang === 'bn' ? 'রিমাইন্ডার সময়' : 'Reminder lead time'}
                          value={leadMinutes}
                          onChange={(e) =>
                            updateReminderLead(
                              fixture.id,
                              Number(e.target.value) as ReminderLeadMinutes
                            )
                          }
                          className="min-h-[44px] sm:min-h-[38px] px-3 py-1.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-800 dark:text-slate-200 cursor-pointer"
                        >
                          {REMINDER_LEAD_OPTIONS.map((opt) => (
                            <option key={opt.minutes} value={opt.minutes}>
                              {lang === 'bn' ? opt.labelBn : opt.labelEn}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => handleDownloadFixtureIcs(fixture)}
                          className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-flag-500 text-xs font-bold text-gray-800 dark:text-slate-200 cursor-pointer whitespace-nowrap"
                        >
                          <CalendarPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>.ics</span>
                        </button>

                        <a
                          href={buildGoogleCalendarUrl(fixture, lang)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-flag-500 text-xs font-bold text-gray-800 dark:text-slate-200 whitespace-nowrap"
                        >
                          <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{lang === 'bn' ? 'গুগল' : 'Google'}</span>
                        </a>

                        <FixtureShareButtons fixture={fixture} lang={lang} tzMode={tzMode} />

                        <button
                          type="button"
                          onClick={() => removeReminder(fixture.id)}
                          aria-label={lang === 'bn' ? 'রিমাইন্ডার মুছে ফেলুন' : 'Remove reminder'}
                          className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] inline-flex items-center justify-center rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-rose-400 text-gray-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}

                <div className="flex justify-end pt-2">
                  {confirmClearAll ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-600 dark:text-slate-400">
                        {lang === 'bn' ? 'সব রিমাইন্ডার মুছে ফেলবেন?' : 'Clear all saved reminders?'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          clearAllReminders();
                          setConfirmClearAll(false);
                        }}
                        className="min-h-[40px] px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                      >
                        {lang === 'bn' ? 'হ্যাঁ, মুছুন' : 'Yes, clear'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearAll(false)}
                        className="min-h-[40px] px-3 py-1.5 rounded-lg bg-gray-200 dark:bg-slate-800 text-gray-800 dark:text-slate-200 text-xs font-bold cursor-pointer"
                      >
                        {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(true)}
                      className="min-h-[40px] px-3 py-1.5 text-xs font-bold text-gray-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 cursor-pointer"
                    >
                      {lang === 'bn' ? 'সব রিমাইন্ডার মুছে ফেলুন' : 'Clear all reminders'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {/* TAB 4: RECENT RESULTS LEDGER */}
        {hubTab === 'results' &&
          (filteredResults.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-10 text-center space-y-3">
              <Trophy
                className="w-9 h-9 text-gray-300 dark:text-slate-700 mx-auto"
                aria-hidden="true"
              />
              <p className="text-base font-bold text-gray-900 dark:text-slate-100">
                {lang === 'bn'
                  ? 'এই ফিল্টারে কোনো ফলাফল পাওয়া যায়নি'
                  : 'No recent results match your filters'}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                {lang === 'bn' ? 'ফিল্টার রিসেট করুন' : 'Reset filters'}
              </button>
            </div>
          ) : (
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
                        <span className="font-semibold text-gray-500 dark:text-slate-400">
                          {res.team === 'women'
                            ? lang === 'bn'
                              ? 'নারী টাইগ্রেস'
                              : 'Tigresses'
                            : lang === 'bn'
                              ? 'পুরুষ টাইগার্স'
                              : 'Tigers'}{' '}
                          · {translateFormat(res.format, lang)}
                        </span>
                        <span className={`font-bold ${outcomeClass}`}>{outcomeText}</span>
                      </div>

                      <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-slate-100">
                        {lang === 'bn' ? res.seriesBn : res.seriesEn}
                      </h3>
                      <p className="text-xs font-medium text-gray-600 dark:text-slate-400">
                        {lang === 'bn' ? res.matchLabelBn : res.matchLabelEn}
                        {res.venueEn ? ` · ${lang === 'bn' ? res.venueBn : res.venueEn}` : ''}
                      </p>
                      <p className="text-sm font-bold text-flag-600 dark:text-emerald-400 pt-1">
                        {lang === 'bn' ? res.resultBn : res.resultEn}
                      </p>
                      {(res.summaryEn || res.summaryBn) && (
                        <p className="text-xs text-gray-600 dark:text-slate-400 leading-relaxed tabular-nums">
                          {lang === 'bn' ? res.summaryBn : res.summaryEn}
                        </p>
                      )}
                    </div>

                    {res.dateIso && (
                      <p className="text-xs text-gray-500 dark:text-slate-400 tabular-nums pt-3 border-t border-gray-100 dark:border-slate-800">
                        {formatFixtureDateTime(`${res.dateIso}T00:00:00Z`, lang, tzMode, false)}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          ))}
      </div>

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
