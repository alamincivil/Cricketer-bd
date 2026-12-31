import React, { useMemo, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Database,
  ExternalLink,
  Layers,
  ListFilter,
  RotateCcw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  FirestoreComponentCategory,
  FirestoreOpType,
  getFirestoreMetricsSnapshot,
  resetFirestoreMetrics,
  subscribeFirestoreMetrics,
} from '../../services/firestoreMetrics';

interface FirestoreUsageWidgetProps {
  compact?: boolean;
}

const FREE_DAILY_READ_LIMIT = 50_000;
const FREE_DAILY_WRITE_LIMIT = 40_000;

const CONSOLE_URL =
  'https://console.firebase.google.com/project/gen-lang-client-0978541199/firestore/databases/ai-studio-cricketerbd-d5d25399-91f8-424d-8952-1332ede87e60/data?openUpgradeDialog=true';

type SortKey = 'total' | 'reads' | 'writes' | 'saved' | 'recent';
type ViewMode = 'components' | 'log';

const CATEGORIES: Array<'All' | FirestoreComponentCategory> = [
  'All',
  'Catalog',
  'Analytics',
  'Polls',
  'Leaderboards',
  'Admin',
  'System',
];

const CATEGORY_BADGE_CLASS: Record<FirestoreComponentCategory, string> = {
  Catalog: 'bg-blue-50 text-blue-700 border-blue-200',
  Analytics: 'bg-purple-50 text-purple-700 border-purple-200',
  Polls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Leaderboards: 'bg-amber-50 text-amber-800 border-amber-200',
  Admin: 'bg-slate-100 text-slate-700 border-slate-200',
  System: 'bg-stone-100 text-stone-700 border-stone-200',
};

const OP_BADGE_META: Record<FirestoreOpType, { label: string; className: string }> = {
  read: { label: 'READ', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  write: { label: 'WRITE', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  delete: { label: 'DELETE', className: 'bg-red-50 text-red-700 border-red-200' },
  cache_hit: { label: 'CACHE', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  dedupe_hit: { label: 'DEDUPE', className: 'bg-teal-50 text-teal-700 border-teal-200' },
  saved_read: { label: 'SAVED', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
};

function formatTimeShort(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '—';
  }
}

function formatPct(num: number, denom: number): string {
  if (denom <= 0) return '0%';
  const pct = (num / denom) * 100;
  if (pct > 0 && pct < 0.1) return '<0.1%';
  if (pct < 10) return `${pct.toFixed(1)}%`;
  return `${Math.round(pct)}%`;
}

export default function FirestoreUsageWidget({ compact = false }: FirestoreUsageWidgetProps) {
  const snapshot = useSyncExternalStore(
    subscribeFirestoreMetrics,
    getFirestoreMetricsSnapshot,
    getFirestoreMetricsSnapshot
  );

  const [categoryFilter, setCategoryFilter] = useState<'All' | FirestoreComponentCategory>('All');
  const [sortBy, setSortBy] = useState<SortKey>('total');
  const [viewMode, setViewMode] = useState<ViewMode>('components');

  const totalWritesAndDeletes = snapshot.totalWrites + snapshot.totalDeletes;
  const totalCacheAndDedupe = snapshot.totalCacheHits + snapshot.totalDedupeHits;
  const totalReadPotential = snapshot.totalReads + snapshot.totalSavedReads;
  const readSavingsPct =
    totalReadPotential > 0
      ? Math.round((snapshot.totalSavedReads / totalReadPotential) * 100)
      : 0;

  const filteredComponents = useMemo(() => {
    const base =
      categoryFilter === 'All'
        ? snapshot.components
        : snapshot.components.filter((c) => c.category === categoryFilter);

    return base.slice().sort((a, b) => {
      if (sortBy === 'reads') return b.reads - a.reads || b.lastOpAt - a.lastOpAt;
      if (sortBy === 'writes') {
        return b.writes + b.deletes - (a.writes + a.deletes) || b.lastOpAt - a.lastOpAt;
      }
      if (sortBy === 'saved') return b.savedReads - a.savedReads || b.lastOpAt - a.lastOpAt;
      if (sortBy === 'recent') return b.lastOpAt - a.lastOpAt;
      return (
        b.reads + b.writes + b.deletes + b.savedReads -
          (a.reads + a.writes + a.deletes + a.savedReads) ||
        b.lastOpAt - a.lastOpAt
      );
    });
  }, [snapshot.components, categoryFilter, sortBy]);

  const maxBarVolume = useMemo(() => {
    let max = 1;
    for (const c of filteredComponents) {
      const vol = c.reads + c.writes + c.deletes + c.savedReads;
      if (vol > max) max = vol;
    }
    return max;
  }, [filteredComponents]);

  const filteredEvents = useMemo(() => {
    if (categoryFilter === 'All') return snapshot.recentEvents;
    return snapshot.recentEvents.filter((e) => e.category === categoryFilter);
  }, [snapshot.recentEvents, categoryFilter]);

  const topConsumer = snapshot.components[0] ?? null;

  if (compact) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Database className="w-4 h-4 text-flag-600 shrink-0" />
            <h2 className="text-sm font-semibold text-slate-900">
              Firestore Quota Monitor (This Session)
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live · 0 DB Cost
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {topConsumer
              ? `Top component: ${topConsumer.component} (${topConsumer.reads}R / ${topConsumer.writes + topConsumer.deletes}W)`
              : 'Tracking reads, writes, and cache hits as you browse this session.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <div className="text-left">
            <p className="text-[11px] font-medium text-slate-500">Reads</p>
            <p className="text-lg font-bold text-blue-700 tabular-nums">
              {snapshot.totalReads.toLocaleString()}
            </p>
          </div>
          <div className="text-left">
            <p className="text-[11px] font-medium text-slate-500">Writes</p>
            <p className="text-lg font-bold text-amber-700 tabular-nums">
              {totalWritesAndDeletes.toLocaleString()}
            </p>
          </div>
          <div className="text-left">
            <p className="text-[11px] font-medium text-slate-500">Cache Hits</p>
            <p className="text-lg font-bold text-emerald-700 tabular-nums">
              {totalCacheAndDedupe.toLocaleString()}
            </p>
          </div>
          <div className="text-left">
            <p className="text-[11px] font-medium text-slate-500">Reads Saved</p>
            <p className="text-lg font-bold text-slate-900 tabular-nums">
              {snapshot.totalSavedReads.toLocaleString()}
              <span className="text-xs font-medium text-emerald-600 ml-1">
                ({readSavingsPct}%)
              </span>
            </p>
          </div>

          <Link
            to="/admin/analytics?tab=firestore"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <span>Inspect</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <section className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <Database className="w-5 h-5 text-flag-600 shrink-0" />
            <h2 className="text-base font-bold text-slate-900">
              Real-Time Firestore Read &amp; Write Monitor
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Session Tracker
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            Tracks live Firestore reads, writes, deletes, cache hits, and skipped pre-reads per component inside this browser session (zero extra Firestore usage). Started {formatTimeShort(snapshot.startedAt)}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => resetFirestoreMetrics()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Counters</span>
          </button>
          <a
            href={CONSOLE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
          >
            <span>Firebase Console</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Docs Read (Session)</span>
            <Activity className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {snapshot.totalReads.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {formatPct(snapshot.totalReads, FREE_DAILY_READ_LIMIT)} of 50k free daily cap
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Writes &amp; Deletes</span>
            <Layers className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {totalWritesAndDeletes.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {snapshot.totalWrites} writes · {snapshot.totalDeletes} deletes ({formatPct(totalWritesAndDeletes, FREE_DAILY_WRITE_LIMIT)} of 40k cap)
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Cache &amp; Dedupe Hits</span>
            <Zap className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 tabular-nums">
            {totalCacheAndDedupe.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {snapshot.totalCacheHits} cache hits · {snapshot.totalDedupeHits} deduped
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Est. Reads Saved</span>
            <ShieldCheck className="w-4 h-4 text-flag-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {snapshot.totalSavedReads.toLocaleString()}
          </p>
          <p className="text-[11px] text-emerald-700 font-medium mt-1 tabular-nums">
            {readSavingsPct}% avoided across session reads
          </p>
        </div>
      </div>

      {/* Main Card: Filters + Component Table / Live Activity Log */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Category Filters */}
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Sort Select (Component View) */}
            {viewMode === 'components' && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50">
                <ListFilter className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  aria-label="Sort components"
                  className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="total">Sort: Highest Volume</option>
                  <option value="reads">Sort: Most Reads</option>
                  <option value="writes">Sort: Most Writes</option>
                  <option value="saved">Sort: Most Saved</option>
                  <option value="recent">Sort: Most Recent</option>
                </select>
              </div>
            )}

            {/* View Toggle */}
            <div className="flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('components')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  viewMode === 'components'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Component ({filteredComponents.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('log')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  viewMode === 'log'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Live Log ({filteredEvents.length})
              </button>
            </div>
          </div>
        </div>

        {/* Legend */}
        {viewMode === 'components' && (
          <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-500" /> Reads
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" /> Writes / Deletes
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" /> Est. Reads Saved (Cache / Dedupe / Skipped Pre-read)
            </span>
          </div>
        )}

        {viewMode === 'components' ? (
          filteredComponents.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No Firestore activity recorded for this filter yet. Navigate across pages or refresh data to inspect live usage.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-4">Component / Service</th>
                    <th className="py-2.5 px-4 hidden md:table-cell w-52">Distribution</th>
                    <th className="py-2.5 px-3 text-right">Reads</th>
                    <th className="py-2.5 px-3 text-right">Writes</th>
                    <th className="py-2.5 px-3 text-right hidden sm:table-cell">Hits</th>
                    <th className="py-2.5 px-3 text-right">Saved</th>
                    <th className="py-2.5 px-4 text-right hidden lg:table-cell">Last Activity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredComponents.map((row) => {
                    const writesTotal = row.writes + row.deletes;
                    const readPct = (row.reads / maxBarVolume) * 100;
                    const writePct = (writesTotal / maxBarVolume) * 100;
                    const savedPct = (row.savedReads / maxBarVolume) * 100;
                    const hitsTotal = row.cacheHits + row.dedupeHits;

                    return (
                      <tr key={row.component} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 min-w-[200px]">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-slate-900">
                              {row.component}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${CATEGORY_BADGE_CLASS[row.category]}`}
                            >
                              {row.category}
                            </span>
                          </div>
                          {row.lastDetail && (
                            <p className="text-[11px] text-slate-400 truncate max-w-[300px] mt-0.5">
                              {row.lastDetail}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 hidden md:table-cell">
                          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                            {readPct > 0 && (
                              <div
                                className="h-full bg-blue-500 transition-all duration-300"
                                style={{ width: `${Math.max(readPct, 2)}%` }}
                              />
                            )}
                            {writePct > 0 && (
                              <div
                                className="h-full bg-amber-500 transition-all duration-300"
                                style={{ width: `${Math.max(writePct, 2)}%` }}
                              />
                            )}
                            {savedPct > 0 && (
                              <div
                                className="h-full bg-emerald-500 transition-all duration-300"
                                style={{ width: `${Math.max(savedPct, 2)}%` }}
                              />
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-semibold text-blue-700 tabular-nums">
                          {row.reads.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold text-amber-700 tabular-nums">
                          {writesTotal.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right text-slate-600 tabular-nums hidden sm:table-cell">
                          {hitsTotal.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold text-emerald-700 tabular-nums">
                          {row.savedReads.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right text-slate-400 tabular-nums hidden lg:table-cell whitespace-nowrap">
                          {formatTimeShort(row.lastOpAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : filteredEvents.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No live events recorded for this category yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
            {filteredEvents.map((ev) => {
              const meta = OP_BADGE_META[ev.op];
              return (
                <div
                  key={ev.id}
                  className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-bold tracking-wide shrink-0 ${meta.className}`}
                    >
                      {meta.label}
                    </span>
                    <span className="font-semibold text-slate-900 shrink-0">
                      {ev.component}
                    </span>
                    {ev.detail && (
                      <span className="text-slate-500 truncate max-w-[340px]">
                        {ev.detail}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0 tabular-nums">
                    <span className="font-semibold text-slate-700">
                      {ev.op === 'cache_hit' || ev.op === 'dedupe_hit' || ev.op === 'saved_read'
                        ? `~${ev.count} saved`
                        : `${ev.count} doc${ev.count === 1 ? '' : 's'}`}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {formatTimeShort(ev.timestamp)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Honest Scope Note */}
      <p className="text-[11px] text-slate-500 leading-relaxed">
        Note: Counts above reflect real-time operations observed in this browser session only (not all visitors globally). For project-wide billing totals across all users and devices, open the Firebase Console link above. Enterprise Edition free-tier quotas (50k read units/day @ 4 KiB, 40k write units/day @ 1 KiB) reset daily at midnight Pacific Time.
      </p>
    </section>
  );
}
