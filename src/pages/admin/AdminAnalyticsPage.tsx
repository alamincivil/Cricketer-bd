import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Eye,
  Users,
  Search,
  Brain,
  GitCompare,
  AlertCircle,
  TrendingUp,
  RefreshCw,
  UserPlus,
  Pencil,
  MapPin,
  Share2,
  ImageDown,
  Download,
  ChevronDown,
  Check,
  FileSpreadsheet,
  FileJson,
} from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { AnalyticsDailyRecord, fetchAnalyticsDaily } from '../../services/analytics';
import {
  downloadFirestoreMetricsCsv,
  downloadFirestoreMetricsJson,
} from '../../services/firestoreMetrics';
import FirestoreUsageWidget from '../../components/admin/FirestoreUsageWidget';
import FirestoreQuotaBanner from '../../components/admin/FirestoreQuotaBanner';
import FirestoreCostProjectionChart from '../../components/admin/FirestoreCostProjectionChart';
import FirestoreReadLogTable from '../../components/admin/FirestoreReadLogTable';

function formatQueryAsPlayerName(rawTerm: string): string {
  return rawTerm
    .replace(/[_-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

const PAGE_LABELS: Record<string, string> = {
  home: 'Home Page',
  players: 'Players Directory',
  player_detail: 'Player Profiles',
  captains: 'Captains',
  leaders: 'All-Time Leaders',
  compare: 'Player Comparison',
  milestones: 'Milestones Timeline',
  matches: 'Historic Match Scorecards',
  tournaments: 'Tournaments & Cups',
  domestic: 'Domestic & BPL Heritage',
  venues: 'Iconic Venues Guide',
  districts: 'District Browser',
  era: 'Era Stories',
  games: 'Mini-Games',
  quiz: 'Cricket Quiz',
  fanzone: 'Fan Zone',
  about: 'About Page',
};

export default function AdminAnalyticsPage() {
  const { allPlayers, captains } = useData();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: 'engagement' | 'content' | 'firestore' =
    rawTab === 'content' ? 'content' : rawTab === 'firestore' ? 'firestore' : 'engagement';
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(14);

  const handleTabChange = (tab: 'engagement' | 'content' | 'firestore') => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'content' || tab === 'firestore') {
      next.set('tab', tab);
    } else {
      next.delete('tab');
    }
    setSearchParams(next, { replace: true });
  };
  const [rows, setRows] = useState<AnalyticsDailyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<'csv' | 'json' | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExportMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [exportMenuOpen]);

  const handleExportTelemetry = (format: 'csv' | 'json') => {
    if (format === 'csv') {
      downloadFirestoreMetricsCsv();
    } else {
      downloadFirestoreMetricsJson();
    }
    setExportMenuOpen(false);
    setExportFeedback(format);
    window.setTimeout(() => setExportFeedback(null), 2000);
  };

  const loadAnalytics = async (days: number, force = false) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAnalyticsDaily(days, force);
      setRows(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAnalytics(rangeDays, false);
  }, [rangeDays]);

  const playerMap = useMemo(() => {
    const map: Record<string, { fullName: string; role: string; district: string }> = {};
    allPlayers.forEach((p) => {
      map[p.id.toLowerCase().replace(/[^a-z0-9_-]+/g, '_')] = {
        fullName: p.fullName,
        role: p.role,
        district: p.district,
      };
      map[p.id] = {
        fullName: p.fullName,
        role: p.role,
        district: p.district,
      };
    });
    return map;
  }, [allPlayers]);

  const engagement = useMemo(() => {
    const ordered = [...rows].sort((a, b) => a.date.localeCompare(b.date));
    let totalViews = 0;
    let comparisons = 0;
    let quizStarts = 0;
    let quizCompletes = 0;
    let quizScoreSum = 0;
    let mapClicks = 0;
    let dreamXiShares = 0;
    let statCardDownloads = 0;
    const pageCounts: Record<string, number> = {};
    const playerCounts: Record<string, number> = {};
    const searchCounts: Record<string, number> = {};
    const zeroSearchCounts: Record<string, number> = {};
    const districtClickCounts: Record<string, number> = {};

    ordered.forEach((r) => {
      totalViews += r.totalViews || 0;
      comparisons += r.comparisons || 0;
      quizStarts += r.quizStarts || 0;
      quizCompletes += r.quizCompletes || 0;
      quizScoreSum += r.quizScoreSum || 0;
      mapClicks += r.mapClicks || 0;
      dreamXiShares += r.dreamXiShares || 0;
      statCardDownloads += r.statCardDownloads || 0;

      Object.entries(r.pageViews || {}).forEach(([k, v]) => {
        pageCounts[k] = (pageCounts[k] || 0) + (Number(v) || 0);
      });
      Object.entries(r.playerViews || {}).forEach(([k, v]) => {
        playerCounts[k] = (playerCounts[k] || 0) + (Number(v) || 0);
      });
      Object.entries(r.searches || {}).forEach(([k, v]) => {
        searchCounts[k] = (searchCounts[k] || 0) + (Number(v) || 0);
      });
      Object.entries(r.zeroSearches || {}).forEach(([k, v]) => {
        zeroSearchCounts[k] = (zeroSearchCounts[k] || 0) + (Number(v) || 0);
      });
      Object.entries(r.districtClicks || {}).forEach(([k, v]) => {
        districtClickCounts[k] = (districtClickCounts[k] || 0) + (Number(v) || 0);
      });
    });

    const maxDailyViews = Math.max(1, ...ordered.map((d) => d.totalViews || 0));
    const topPages = Object.entries(pageCounts).sort((a, b) => b[1] - a[1]);
    const topPlayers = Object.entries(playerCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    const topSearches = Object.entries(searchCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    const topZeroSearches = Object.entries(zeroSearchCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    const topMapDistricts = Object.entries(districtClickCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    const totalPlayerViews = Object.values(playerCounts).reduce((a, b) => a + b, 0);
    const avgQuizScore = quizCompletes > 0 ? (quizScoreSum / quizCompletes).toFixed(1) : '0.0';
    const quizCompletionRate =
      quizStarts > 0 ? Math.min(100, Math.round((quizCompletes / quizStarts) * 100)) : 0;

    return {
      ordered,
      maxDailyViews,
      totalViews,
      totalPlayerViews,
      comparisons,
      quizStarts,
      quizCompletes,
      avgQuizScore,
      quizCompletionRate,
      mapClicks,
      dreamXiShares,
      statCardDownloads,
      topPages,
      topPlayers,
      topSearches,
      topZeroSearches,
      topMapDistricts,
    };
  }, [rows]);

  const contentMetrics = useMemo(() => {
    const roles: Record<string, number> = {};
    const formats: Record<string, number> = { Test: 0, ODI: 0, T20I: 0 };
    const eras: Record<string, number> = {};
    const districts: Record<string, number> = {};

    const incompletePlayers = allPlayers
      .map((p) => {
        const issues: string[] = [];
        if (!p.bioBn || p.bioBn.trim().length < 10) issues.push('Missing Bengali bio');
        const trimmedUrl = (p.imageUrl || '').trim();
        if (!trimmedUrl) {
          issues.push('Missing portrait photo');
        } else if (trimmedUrl.includes('picsum.photos') || !trimmedUrl.startsWith('https://')) {
          issues.push('Unsafe or placeholder photo');
        }
        if (!p.awards || p.awards.length === 0) issues.push('No awards');
        if (!p.achievementsEn || p.achievementsEn.length === 0) issues.push('No achievements');
        return { player: p, issues };
      })
      .filter((item) => item.issues.length > 0);

    let totalTestRuns = 0;
    let totalOdiRuns = 0;
    let totalT20Runs = 0;
    let totalTestWickets = 0;
    let totalOdiWickets = 0;
    let totalT20Wickets = 0;

    allPlayers.forEach((p) => {
      roles[p.role] = (roles[p.role] || 0) + 1;
      (p.formats || []).forEach((f) => {
        if (f in formats) formats[f] += 1;
      });
      (p.eraTags || []).forEach((e) => {
        eras[e] = (eras[e] || 0) + 1;
      });
      if (p.district) {
        districts[p.district] = (districts[p.district] || 0) + 1;
      }
      totalTestRuns += p.statsSummary?.test?.runs || 0;
      totalOdiRuns += p.statsSummary?.odi?.runs || 0;
      totalT20Runs += p.statsSummary?.t20i?.runs || 0;
      totalTestWickets += p.statsSummary?.test?.wickets || 0;
      totalOdiWickets += p.statsSummary?.odi?.wickets || 0;
      totalT20Wickets += p.statsSummary?.t20i?.wickets || 0;
    });

    const topDistricts = Object.entries(districts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    const roleList = Object.entries(roles).sort((a, b) => b[1] - a[1]);
    const eraList = Object.entries(eras).sort((a, b) => a[0].localeCompare(b[0]));

    const avgWinRate =
      captains.length > 0
        ? (
            captains.reduce((acc, c) => acc + (c.winPercentage || 0), 0) / captains.length
          ).toFixed(1)
        : '0.0';

    return {
      incompletePlayers,
      roleList,
      formats,
      eraList,
      topDistricts,
      totalTestRuns,
      totalOdiRuns,
      totalT20Runs,
      totalTestWickets,
      totalOdiWickets,
      totalT20Wickets,
      avgWinRate,
    };
  }, [allPlayers, captains]);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Detailed Analytics</h1>
          <p className="text-sm text-slate-500 mt-1">
            Visitor behavior, search gaps, quiz performance, and encyclopedia completeness.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Segmented Tab Switcher */}
          <div className="flex items-center p-1 bg-slate-200/70 rounded-lg">
            <button
              onClick={() => handleTabChange('engagement')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'engagement'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Visitor & Engagement
            </button>
            <button
              onClick={() => handleTabChange('content')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'content'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Content & Cricket Data
            </button>
            <button
              onClick={() => handleTabChange('firestore')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'firestore'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Firestore Usage
            </button>
          </div>

          {activeTab === 'engagement' && (
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              {([7, 14, 30] as const).map((days) => (
                <button
                  key={days}
                  onClick={() => setRangeDays(days)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors tabular-nums ${
                    rangeDays === days
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {days}D
                </button>
              ))}
              <button
                onClick={() => loadAnalytics(rangeDays, true)}
                title="Refresh analytics"
                className="p-1.5 text-slate-600 hover:text-slate-900"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          )}

          {/* Export Firestore Telemetry Dropdown */}
          <div className="relative" ref={exportMenuRef}>
            <button
              type="button"
              onClick={() => setExportMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={exportMenuOpen}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              {exportFeedback ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="text-emerald-700">
                    {exportFeedback.toUpperCase()} Exported
                  </span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>Export Logs</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </>
              )}
            </button>

            {exportMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-48 rounded-xl border border-slate-200 bg-white shadow-lg py-1 z-30"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleExportTelemetry('csv')}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-semibold text-slate-900">Download CSV</p>
                    <p className="text-[10px] text-slate-400">Daily quota &amp; events sheet</p>
                  </div>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleExportTelemetry('json')}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                >
                  <FileJson className="w-4 h-4 text-blue-600 shrink-0" />
                  <div>
                    <p className="font-semibold text-slate-900">Download JSON</p>
                    <p className="text-[10px] text-slate-400">Full structured log snapshot</p>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <FirestoreQuotaBanner
        showInspectButton={activeTab !== 'firestore'}
        onInspectUsage={() => handleTabChange('firestore')}
      />

      {activeTab === 'firestore' ? (
        <div className="space-y-6">
          <FirestoreUsageWidget />
          <FirestoreCostProjectionChart />
          <FirestoreReadLogTable />
        </div>
      ) : activeTab === 'engagement' ? (
        <div className="space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Engagement KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-medium">Page Views ({rangeDays}D)</span>
                <Eye className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums">
                {loading ? '—' : engagement.totalViews.toLocaleString()}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Across {engagement.ordered.length} active days
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-medium">Player Profile Views</span>
                <Users className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums">
                {loading ? '—' : engagement.totalPlayerViews.toLocaleString()}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {engagement.topPlayers.length} distinct players viewed
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-medium">Quiz Performance</span>
                <Brain className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums">
                {loading ? '—' : `${engagement.avgQuizScore} avg`}
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {engagement.quizCompletes} completed ({engagement.quizCompletionRate}% rate)
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-medium">Player Comparisons</span>
                <GitCompare className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums">
                {loading ? '—' : engagement.comparisons.toLocaleString()}
              </p>
              <p className="text-xs text-slate-500 mt-1">Head-to-head matchups</p>
            </div>
          </div>

          {/* Interactive Feature KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-medium">Interactive Map Clicks</span>
                <MapPin className="w-4 h-4 text-flag-500" />
              </div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums">
                {loading ? '—' : engagement.mapClicks.toLocaleString()}
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {engagement.topMapDistricts.length} distinct districts explored
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-medium">Dream XI Shares</span>
                <Share2 className="w-4 h-4 text-flag-500" />
              </div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums">
                {loading ? '—' : engagement.dreamXiShares.toLocaleString()}
              </p>
              <p className="text-xs text-slate-500 mt-1">Shareable squad links copied</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-medium">PNG Stat Card Downloads</span>
                <ImageDown className="w-4 h-4 text-flag-500" />
              </div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums">
                {loading ? '—' : engagement.statCardDownloads.toLocaleString()}
              </p>
              <p className="text-xs text-slate-500 mt-1">Downloads, copies &amp; image shares</p>
            </div>
          </div>

          {/* Daily Traffic Bar Chart */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Daily Traffic Trend</h2>
                <p className="text-xs text-slate-500">Session-deduplicated views per day</p>
              </div>
              <TrendingUp className="w-4 h-4 text-flag-500" />
            </div>

            {loading ? (
              <div className="h-48 bg-slate-100 rounded-lg animate-pulse" />
            ) : engagement.ordered.length === 0 ? (
              <div className="h-48 flex flex-col items-center justify-center text-center border border-dashed border-slate-200 rounded-lg p-6">
                <p className="text-sm font-medium text-slate-700">No traffic recorded yet</p>
                <p className="text-xs text-slate-500 mt-1 max-w-md">
                  Browse the public site pages (Home, Players, Quiz, Compare) to start populating
                  daily Firestore analytics.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="h-48 flex items-end gap-2 pt-4">
                  {engagement.ordered.map((day) => {
                    const pct = Math.max(
                      6,
                      Math.round(((day.totalViews || 0) / engagement.maxDailyViews) * 100)
                    );
                    return (
                      <div
                        key={day.date}
                        className="flex-1 flex flex-col items-center justify-end h-full group"
                      >
                        <span className="text-[11px] font-mono text-slate-600 mb-1 opacity-0 group-hover:opacity-100 transition-opacity tabular-nums">
                          {day.totalViews}
                        </span>
                        <div
                          style={{ height: `${pct}%` }}
                          className="w-full max-w-[36px] bg-flag-500 hover:bg-flag-600 rounded-t-md transition-colors"
                          title={`${day.date}: ${day.totalViews} views`}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center gap-2 border-t border-slate-100 pt-2">
                  {engagement.ordered.map((day) => (
                    <div
                      key={day.date}
                      className="flex-1 text-center text-[10px] font-mono text-slate-500 truncate"
                    >
                      {day.date.slice(5)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Breakdown Grid: Page Distribution + Top Viewed Players */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-4">
                Traffic by Section
              </h2>
              {engagement.topPages.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">No section data yet.</p>
              ) : (
                <div className="space-y-3">
                  {engagement.topPages.map(([key, count]) => {
                    const max = engagement.topPages[0][1] || 1;
                    const width = Math.round((count / max) * 100);
                    return (
                      <div key={key} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700">
                            {PAGE_LABELS[key] || key}
                          </span>
                          <span className="font-mono text-slate-900 tabular-nums">
                            {count.toLocaleString()}
                          </span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            style={{ width: `${width}%` }}
                            className="h-full bg-flag-500 rounded-full"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-4">
                Most Viewed Players
              </h2>
              {engagement.topPlayers.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  No player profile views recorded yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2 text-left font-medium">Player</th>
                        <th className="py-2 text-left font-medium">Role</th>
                        <th className="py-2 text-right font-medium">Views</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {engagement.topPlayers.map(([key, count]) => {
                        const info = playerMap[key];
                        return (
                          <tr key={key} className="hover:bg-slate-50">
                            <td className="py-2.5 font-medium text-slate-900">
                              {info?.fullName || key}
                            </td>
                            <td className="py-2.5 text-xs text-slate-500">
                              {info?.role || '—'}
                            </td>
                            <td className="py-2.5 text-right font-mono text-slate-900 tabular-nums">
                              {count.toLocaleString()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Search Trends & Zero-Result Content Gaps */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900">Top Search Queries</h2>
                <Search className="w-4 h-4 text-slate-400" />
              </div>
              {engagement.topSearches.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">No searches logged yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 text-sm">
                  {engagement.topSearches.map(([term, count]) => (
                    <div key={term} className="py-2.5 flex items-center justify-between">
                      <span className="font-mono text-xs text-slate-700">
                        {term.replace(/_/g, ' ')}
                      </span>
                      <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Zero-Result Searches (Content Gaps)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Queries fans typed that matched 0 players
                  </p>
                </div>
                <AlertCircle className="w-4 h-4 text-amber-600" />
              </div>
              {engagement.topZeroSearches.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  No failed searches recorded.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 text-sm">
                  {engagement.topZeroSearches.map(([term, count]) => {
                    const displayQuery = term.replace(/_/g, ' ').trim();
                    const normalizedQuery = displayQuery.toLowerCase();
                    const suggestedName = formatQueryAsPlayerName(term);
                    const existingPlayer = allPlayers.find(
                      (p) =>
                        p.id.replace(/[-_]+/g, ' ').toLowerCase() === normalizedQuery ||
                        p.fullName.toLowerCase() === normalizedQuery ||
                        p.knownAs.toLowerCase() === normalizedQuery
                    );

                    return (
                      <div
                        key={term}
                        className="py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex items-center gap-2.5">
                          <span className="font-mono text-xs text-amber-900 truncate">
                            {displayQuery}
                          </span>
                          <span className="font-mono text-[11px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded tabular-nums shrink-0">
                            {count} {count === 1 ? 'miss' : 'misses'}
                          </span>
                        </div>
                        {existingPlayer ? (
                          <Link
                            to={`/admin/players?edit=${encodeURIComponent(existingPlayer.id)}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
                            title={`Already added as ${existingPlayer.fullName}`}
                          >
                            <Pencil className="w-3 h-3" />
                            Added · Edit
                          </Link>
                        ) : (
                          <Link
                            to={`/admin/players?create=${encodeURIComponent(suggestedName || displayQuery)}`}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-white bg-flag-500 rounded-md hover:bg-flag-600 transition-colors whitespace-nowrap shrink-0"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            Add Missing Player
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Interactive Map District Clicks Breakdown */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Top Interactive Map Clicks by District
                </h2>
                <p className="text-xs text-slate-500">
                  Most-clicked districts on the interactive Bangladesh cricket map
                </p>
              </div>
              <MapPin className="w-4 h-4 text-flag-500" />
            </div>
            {engagement.topMapDistricts.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No interactive map clicks recorded in this date range yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
                {engagement.topMapDistricts.map(([districtKey, count]) => {
                  const max = engagement.topMapDistricts[0][1] || 1;
                  const width = Math.round((count / max) * 100);
                  return (
                    <div key={districtKey} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">
                          {formatQueryAsPlayerName(districtKey)}
                        </span>
                        <span className="font-mono text-slate-900 tabular-nums">
                          {count.toLocaleString()}
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${width}%` }}
                          className="h-full bg-flag-500 rounded-full"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Format Career Totals */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Test Cricket Output</p>
              <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                {contentMetrics.totalTestRuns.toLocaleString()} runs
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {contentMetrics.totalTestWickets.toLocaleString()} wickets ·{' '}
                {contentMetrics.formats.Test} players
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">ODI Cricket Output</p>
              <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                {contentMetrics.totalOdiRuns.toLocaleString()} runs
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {contentMetrics.totalOdiWickets.toLocaleString()} wickets ·{' '}
                {contentMetrics.formats.ODI} players
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">T20I Cricket Output</p>
              <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                {contentMetrics.totalT20Runs.toLocaleString()} runs
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {contentMetrics.totalT20Wickets.toLocaleString()} wickets ·{' '}
                {contentMetrics.formats.T20I} players
              </p>
            </div>
          </div>

          {/* Roster Distributions */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-4">Players by Role</h2>
              <div className="space-y-3">
                {contentMetrics.roleList.map(([role, count]) => {
                  const pct = Math.round((count / Math.max(1, allPlayers.length)) * 100);
                  return (
                    <div key={role} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700">{role}</span>
                        <span className="font-mono text-slate-900 tabular-nums">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full bg-flag-500 rounded-full"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-4">
                Top 10 Districts by Player Count
              </h2>
              <div className="space-y-3">
                {contentMetrics.topDistricts.map(([district, count]) => {
                  const max = contentMetrics.topDistricts[0]?.[1] || 1;
                  const width = Math.round((count / max) * 100);
                  return (
                    <div key={district} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700">{district}</span>
                        <span className="font-mono text-slate-900 tabular-nums">{count}</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${width}%` }}
                          className="h-full bg-slate-800 rounded-full"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Content Completeness Audit Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Content Health Audit ({contentMetrics.incompletePlayers.length} players need
                  attention)
                </h2>
                <p className="text-xs text-slate-500">
                  Showing first 20 records with missing Bengali bios, missing portraits, or empty
                  awards
                </p>
              </div>
              <Link
                to="/admin/players"
                className="text-xs font-medium text-flag-500 hover:underline whitespace-nowrap"
              >
                Open Players Manager
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 text-left font-medium">Player</th>
                    <th className="py-2 text-left font-medium">District</th>
                    <th className="py-2 text-left font-medium">Missing / Warnings</th>
                    <th className="py-2 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {contentMetrics.incompletePlayers.slice(0, 20).map(({ player, issues }) => (
                    <tr key={player.id} className="hover:bg-slate-50">
                      <td className="py-2.5 font-medium text-slate-900">{player.fullName}</td>
                      <td className="py-2.5 text-xs text-slate-500">{player.district || '—'}</td>
                      <td className="py-2.5 text-xs text-amber-700">{issues.join(' · ')}</td>
                      <td className="py-2.5 text-right">
                        <Link
                          to={`/admin/players?edit=${player.id}`}
                          className="text-xs font-medium text-flag-500 hover:underline"
                        >
                          Edit
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
