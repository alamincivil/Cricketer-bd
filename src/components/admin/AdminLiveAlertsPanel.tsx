import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Library,
  MessageSquareWarning,
  RefreshCw,
  Scale,
  Vote,
} from 'lucide-react';
import { AdminAlertsState, isDebateRelatedCorrection } from '../../hooks/useAdminAlerts';
import { useData } from '../../contexts/DataContext';

interface AdminLiveAlertsPanelProps {
  alerts: AdminAlertsState;
}

const CATEGORY_LABELS: Record<string, string> = {
  player_stats: 'Stats Correction',
  player_bio: 'Bio / District',
  missing_player: 'Missing Player',
  contributor: 'Contributor',
  other: 'Feedback',
};

function formatRelativeTime(ts: unknown): string {
  if (!ts) return 'Just now';
  try {
    const ms =
      typeof ts === 'number'
        ? ts
        : ts instanceof Date
          ? ts.getTime()
          : typeof (ts as { toMillis?: () => number }).toMillis === 'function'
            ? (ts as { toMillis: () => number }).toMillis()
            : 0;
    if (!ms) return 'Recently';
    const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
  } catch {
    return 'Recently';
  }
}

export default function AdminLiveAlertsPanel({ alerts }: AdminLiveAlertsPanelProps) {
  const {
    trophies,
    trophyLiveIds,
    historicMatches,
    historicMatchLiveIds,
    debates,
    debateLiveIds,
    fixturesLiveCount,
  } = useData();

  const { corrections, debates: debateStats, loading, error, lastUpdatedAt } = alerts;
  const hasPendingCorrections = corrections.pendingCount > 0;
  const hasPendingDebateItems = corrections.pendingDebateCount > 0;
  const totalLiveOverrides =
    trophyLiveIds.length + historicMatchLiveIds.length + debateLiveIds.length + fixturesLiveCount;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold text-slate-900">Real-Time Alerts &amp; Community Pulse</h2>
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
              error
                ? 'bg-red-50 text-red-700 border-red-200'
                : loading
                  ? 'bg-slate-100 text-slate-600 border-slate-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                error
                  ? 'bg-red-500'
                  : loading
                    ? 'bg-slate-400'
                    : 'bg-emerald-500 animate-pulse'
              }`}
            />
            {error ? 'Sync Issue' : loading ? 'Refreshing...' : 'Synced'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdatedAt && !error && (
            <span className="text-[11px] text-slate-400 tabular-nums">
              Updated {new Date(lastUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          )}
          <button
            type="button"
            onClick={() => void alerts.refresh()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:border-slate-300 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-xs text-red-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Unable to stream live counters right now: {error}</span>
        </div>
      )}

      {/* 4 Live Alert & Quick-Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Pending Corrections */}
        <Link
          to="/admin/corrections?status=pending"
          className={`rounded-xl border p-4 transition-all group flex flex-col justify-between gap-3 ${
            hasPendingCorrections
              ? 'bg-amber-50/70 border-amber-300 hover:border-amber-400'
              : 'bg-white border-slate-200 hover:border-flag-500'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span
              className={`text-xs font-semibold ${
                hasPendingCorrections ? 'text-amber-900' : 'text-slate-600'
              }`}
            >
              Pending Corrections
            </span>
            {hasPendingCorrections ? (
              <MessageSquareWarning className="w-4 h-4 text-amber-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
          </div>
          <div>
            <p
              className={`text-2xl font-bold tabular-nums ${
                hasPendingCorrections ? 'text-amber-950' : 'text-slate-900'
              }`}
            >
              {loading ? '—' : corrections.pendingCount}
            </p>
            <p
              className={`text-[11px] mt-1 flex items-center justify-between gap-2 ${
                hasPendingCorrections ? 'text-amber-800' : 'text-slate-500'
              }`}
            >
              <span>
                {loading
                  ? 'Checking inbox...'
                  : hasPendingCorrections
                    ? `${corrections.reviewedCount} reviewed · ${corrections.total} total`
                    : `Inbox clear (${corrections.total} total)`}
              </span>
              <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </p>
          </div>
        </Link>

        {/* Pending Debate Items */}
        <Link
          to={hasPendingDebateItems ? '/admin/corrections?status=pending' : '/admin/vault?tab=debates'}
          className={`rounded-xl border p-4 transition-all group flex flex-col justify-between gap-3 ${
            hasPendingDebateItems
              ? 'bg-amber-50/70 border-amber-300 hover:border-amber-400'
              : 'bg-white border-slate-200 hover:border-flag-500'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span
              className={`text-xs font-semibold ${
                hasPendingDebateItems ? 'text-amber-900' : 'text-slate-600'
              }`}
            >
              Pending Debates
            </span>
            <Scale
              className={`w-4 h-4 shrink-0 ${
                hasPendingDebateItems ? 'text-amber-600' : 'text-slate-500'
              }`}
            />
          </div>
          <div>
            <p
              className={`text-2xl font-bold tabular-nums ${
                hasPendingDebateItems ? 'text-amber-950' : 'text-slate-900'
              }`}
            >
              {loading
                ? '—'
                : hasPendingDebateItems
                  ? corrections.pendingDebateCount
                  : debateStats.awaitingVotesCount}
            </p>
            <p
              className={`text-[11px] mt-1 flex items-center justify-between gap-2 ${
                hasPendingDebateItems ? 'text-amber-800' : 'text-slate-500'
              }`}
            >
              <span className="truncate">
                {loading
                  ? 'Checking debates...'
                  : hasPendingDebateItems
                    ? 'Community debate notes to review'
                    : `${debateStats.awaitingVotesCount} of ${debateStats.totalCatalog} awaiting first vote`}
              </span>
              <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </p>
          </div>
        </Link>

        {/* Live Debate Votes */}
        <Link
          to="/admin/community"
          className="bg-white border border-slate-200 rounded-xl p-4 hover:border-flag-500 transition-all group flex flex-col justify-between gap-3"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">Live Debate Votes</span>
            <Vote className="w-4 h-4 text-flag-500 shrink-0" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-bold text-slate-900 tabular-nums">
              {loading ? '—' : debateStats.totalVotes.toLocaleString()}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 flex items-center justify-between gap-2">
              <span className="truncate">
                {loading
                  ? 'Streaming tallies...'
                  : debateStats.topDebate
                    ? `Top: ${debateStats.topDebate.titleEn}`
                    : `${debateStats.activeDebatesCount} active debates`}
              </span>
              <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </p>
          </div>
        </Link>

        {/* Vault & Fixtures Live Snapshot */}
        <Link
          to="/admin/vault"
          className="bg-white border border-slate-200 rounded-xl p-4 hover:border-flag-500 transition-all group flex flex-col justify-between gap-3"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">Vault &amp; Live Overrides</span>
            <Library className="w-4 h-4 text-slate-500 shrink-0" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">
              {totalLiveOverrides}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 flex items-center justify-between gap-2">
              <span className="truncate">
                {trophies.length} trophies · {historicMatches.length} matches · {debates.length} debates
              </span>
              <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </p>
          </div>
        </Link>
      </div>

      {/* Action Needed Queue Preview (only shown when pending items exist) */}
      {corrections.pendingItems.length > 0 && (
        <div className="bg-white border border-amber-200 rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 bg-amber-50/70 border-b border-amber-200 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-900">
              Latest Pending Submissions ({corrections.pendingCount})
            </span>
            <Link
              to="/admin/corrections?status=pending"
              className="text-xs font-semibold text-amber-800 hover:underline whitespace-nowrap"
            >
              Open Inbox
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {corrections.pendingItems.slice(0, 3).map((item) => {
              const debateItem = isDebateRelatedCorrection(item);
              return (
                <Link
                  key={item.id}
                  to="/admin/corrections?status=pending"
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0 flex items-center gap-2.5">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border whitespace-nowrap shrink-0 ${
                        debateItem
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {debateItem ? 'Debate' : CATEGORY_LABELS[item.category] || item.category}
                    </span>
                    <p className="text-xs text-slate-800 truncate">{item.message}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-[11px] text-slate-500">
                    {item.playerName && (
                      <span className="font-medium text-slate-700 truncate max-w-[140px]">
                        {item.playerName}
                      </span>
                    )}
                    <span className="tabular-nums">{formatRelativeTime(item.createdAt)}</span>
                    <span className="font-semibold text-flag-600">Review</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
