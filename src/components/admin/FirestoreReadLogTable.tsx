import React, { useMemo, useState, useSyncExternalStore } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Filter,
  Search,
  X,
} from 'lucide-react';
import {
  FirestoreActivityEvent,
  FirestoreComponentCategory,
  FirestoreOpType,
  getFirestoreMetricsSnapshot,
  subscribeFirestoreMetrics,
} from '../../services/firestoreMetrics';

type OpFilterKey = 'reads' | 'all' | 'writes' | 'saved';
type SortField = 'timestamp' | 'component' | 'op' | 'count';
type SortDirection = 'asc' | 'desc';

const FREE_DAILY_READ_LIMIT = 50_000;
const PAGE_SIZE = 25;

const CATEGORIES: Array<'All' | FirestoreComponentCategory> = [
  'All',
  'Catalog',
  'Analytics',
  'Polls',
  'Leaderboards',
  'Admin',
  'System',
];

const OP_FILTER_OPTIONS: Array<{ id: OpFilterKey; label: string }> = [
  { id: 'reads', label: 'Reads Only' },
  { id: 'all', label: 'All Ops' },
  { id: 'writes', label: 'Writes & Deletes' },
  { id: 'saved', label: 'Cache & Saved' },
];

const OP_META: Record<FirestoreOpType, { label: string; badgeClass: string }> = {
  read: { label: 'READ', badgeClass: 'bg-blue-50 text-blue-700 border-blue-200' },
  write: { label: 'WRITE', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  delete: { label: 'DELETE', badgeClass: 'bg-red-50 text-red-700 border-red-200' },
  cache_hit: { label: 'CACHE', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  dedupe_hit: { label: 'DEDUPE', badgeClass: 'bg-teal-50 text-teal-700 border-teal-200' },
  saved_read: { label: 'SAVED', badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
};

const CATEGORY_BADGE_CLASS: Record<FirestoreComponentCategory, string> = {
  Catalog: 'bg-blue-50 text-blue-700 border-blue-200',
  Analytics: 'bg-purple-50 text-purple-700 border-purple-200',
  Polls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Leaderboards: 'bg-amber-50 text-amber-800 border-amber-200',
  Admin: 'bg-slate-100 text-slate-700 border-slate-200',
  System: 'bg-stone-100 text-stone-700 border-stone-200',
};

function formatClockTime(ts: number): string {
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

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 5) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

function formatPacificTimestamp(ts: number): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Los_Angeles',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString();
  }
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadFilteredCsv(events: FirestoreActivityEvent[], dateId: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const header = ['event_id', 'timestamp_iso', 'component_origin', 'category', 'operation', 'doc_count', 'detail'];
  const rows = events.map((ev) =>
    [
      ev.id,
      new Date(ev.timestamp).toISOString(),
      ev.component,
      ev.category,
      ev.op,
      ev.count,
      ev.detail || '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  const csv = [header.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `cricketerbd-firestore-op-log-${dateId}.csv`;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function FirestoreReadLogTable() {
  const snapshot = useSyncExternalStore(
    subscribeFirestoreMetrics,
    getFirestoreMetricsSnapshot,
    getFirestoreMetricsSnapshot
  );

  const [opFilter, setOpFilter] = useState<OpFilterKey>('reads');
  const [categoryFilter, setCategoryFilter] = useState<'All' | FirestoreComponentCategory>('All');
  const [componentFilter, setComponentFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('timestamp');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const availableComponents = useMemo(() => {
    const names = new Set<string>();
    for (const ev of snapshot.recentEvents) {
      names.add(ev.component);
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [snapshot.recentEvents]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = snapshot.recentEvents.filter((ev) => {
      if (opFilter === 'reads' && ev.op !== 'read') return false;
      if (opFilter === 'writes' && ev.op !== 'write' && ev.op !== 'delete') return false;
      if (
        opFilter === 'saved' &&
        ev.op !== 'cache_hit' &&
        ev.op !== 'dedupe_hit' &&
        ev.op !== 'saved_read'
      ) {
        return false;
      }
      if (categoryFilter !== 'All' && ev.category !== categoryFilter) return false;
      if (componentFilter !== 'All' && ev.component !== componentFilter) return false;
      if (q) {
        const haystack = `${ev.component} ${ev.category} ${ev.op} ${ev.detail} ${formatClockTime(ev.timestamp)}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const mult = sortDir === 'asc' ? 1 : -1;
    return list.slice().sort((a, b) => {
      if (sortField === 'component') {
        return a.component.localeCompare(b.component) * mult || b.timestamp - a.timestamp;
      }
      if (sortField === 'op') {
        return a.op.localeCompare(b.op) * mult || b.timestamp - a.timestamp;
      }
      if (sortField === 'count') {
        return (a.count - b.count) * mult || b.timestamp - a.timestamp;
      }
      return (a.timestamp - b.timestamp) * mult || (a.id - b.id) * mult;
    });
  }, [snapshot.recentEvents, opFilter, categoryFilter, componentFilter, searchQuery, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pageEvents = filteredEvents.slice(pageStart, pageStart + PAGE_SIZE);

  const summary = useMemo(() => {
    let totalDocs = 0;
    let maxDocs = 0;
    let maxOrigin = '';
    for (const ev of filteredEvents) {
      totalDocs += ev.count;
      if (ev.count > maxDocs) {
        maxDocs = ev.count;
        maxOrigin = ev.component;
      }
    }
    return {
      opCount: filteredEvents.length,
      totalDocs,
      maxDocs,
      maxOrigin,
      avgDocs: filteredEvents.length > 0 ? totalDocs / filteredEvents.length : 0,
    };
  }, [filteredEvents]);

  const hasActiveFilters =
    opFilter !== 'reads' ||
    categoryFilter !== 'All' ||
    componentFilter !== 'All' ||
    searchQuery.trim().length > 0;

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortField(field);
      setSortDir(field === 'component' || field === 'op' ? 'asc' : 'desc');
    }
    setPage(1);
  };

  const handleResetFilters = () => {
    setOpFilter('reads');
    setCategoryFilter('All');
    setComponentFilter('All');
    setSearchQuery('');
    setPage(1);
  };

  const handleCopyEventJson = async (ev: FirestoreActivityEvent) => {
    try {
      const payload = {
        id: ev.id,
        timestampIso: new Date(ev.timestamp).toISOString(),
        timestampPacific: formatPacificTimestamp(ev.timestamp),
        component: ev.component,
        category: ev.category,
        op: ev.op,
        docCount: ev.count,
        detail: ev.detail,
      };
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopiedId(ev.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === ev.id ? null : prev)), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 text-slate-400" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-slate-900" />
    ) : (
      <ArrowDown className="w-3 h-3 text-slate-900" />
    );
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <FileText className="w-5 h-5 text-flag-600 shrink-0" />
            <h2 className="text-base font-bold text-slate-900">
              Detailed Firestore Operations Log Viewer
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 tabular-nums">
              {snapshot.recentEvents.length} buffered (max 250)
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Inspect recent Firestore read operations with timestamps, component origins, document
            counts, and expandable query metadata. Click any row for full details.
          </p>
        </div>

        <button
          type="button"
          disabled={filteredEvents.length === 0}
          onClick={() => downloadFilteredCsv(filteredEvents, snapshot.dailyDateId)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-50 cursor-pointer shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Export Filtered CSV ({filteredEvents.length})
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 bg-slate-50/70 border-b border-slate-200 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Op Type Toggle Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {OP_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setOpFilter(opt.id);
                  setPage(1);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  opFilter === opt.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Search + Dropdown Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px] sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search origin, detail, time..."
                aria-label="Search Firestore operations log"
                className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-flag-500/30 focus:border-flag-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white">
              <Filter className="w-3 h-3 text-slate-400 shrink-0" />
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value as 'All' | FirestoreComponentCategory);
                  setPage(1);
                }}
                aria-label="Filter by category"
                className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'All' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={componentFilter}
              onChange={(e) => {
                setComponentFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by component origin"
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer max-w-[200px]"
            >
              <option value="All">All Components</option>
              {availableComponents.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-semibold text-flag-600 hover:underline px-1 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Summary KPI Strip for Filtered Set */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="bg-white border border-slate-200 rounded-lg px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Matching Ops
            </p>
            <p className="text-sm font-bold text-slate-900 tabular-nums">
              {summary.opCount.toLocaleString()}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Total Docs
            </p>
            <p className="text-sm font-bold text-blue-700 tabular-nums">
              {summary.totalDocs.toLocaleString()}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Avg Docs / Op
            </p>
            <p className="text-sm font-bold text-slate-900 tabular-nums">
              {summary.avgDocs.toFixed(1)}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Largest Single Op
            </p>
            <p className="text-sm font-bold text-slate-900 tabular-nums truncate">
              {summary.maxDocs > 0 ? `${summary.maxDocs.toLocaleString()} docs` : '—'}
              {summary.maxOrigin && (
                <span className="text-[11px] font-normal text-slate-500 ml-1.5">
                  ({summary.maxOrigin})
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Table */}
      {filteredEvents.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700">
            No matching Firestore operations recorded in this session.
          </p>
          <p className="text-xs text-slate-500">
            {opFilter === 'reads'
              ? 'Switch to "All Ops" or browse pages that query Firestore to populate live read entries.'
              : 'Try broadening your search or resetting active filters.'}
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('timestamp')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer uppercase tracking-wider"
                    >
                      Timestamp {renderSortIcon('timestamp')}
                    </button>
                  </th>
                  <th className="py-2.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('component')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer uppercase tracking-wider"
                    >
                      Component Origin {renderSortIcon('component')}
                    </button>
                  </th>
                  <th className="py-2.5 px-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('op')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer uppercase tracking-wider"
                    >
                      Type {renderSortIcon('op')}
                    </button>
                  </th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('count')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer uppercase tracking-wider ml-auto"
                    >
                      Docs {renderSortIcon('count')}
                    </button>
                  </th>
                  <th className="py-2.5 px-4 hidden md:table-cell">Details / Query</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {pageEvents.map((ev) => {
                  const meta = OP_META[ev.op];
                  const isExpanded = expandedId === ev.id;
                  const isHeavyRead = ev.op === 'read' && ev.count >= 10;
                  const quotaSharePct =
                    ev.op === 'read' ? (ev.count / FREE_DAILY_READ_LIMIT) * 100 : 0;

                  return (
                    <React.Fragment key={ev.id}>
                      <tr
                        onClick={() => setExpandedId(isExpanded ? null : ev.id)}
                        className={`transition-colors cursor-pointer ${
                          isExpanded ? 'bg-slate-50' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="py-2.5 px-4 whitespace-nowrap tabular-nums">
                          <span className="font-mono font-medium text-slate-900">
                            {formatClockTime(ev.timestamp)}
                          </span>
                          <span className="block text-[10px] text-slate-400">
                            {formatRelativeTime(ev.timestamp)}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 min-w-[190px]">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-slate-900">{ev.component}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${CATEGORY_BADGE_CLASS[ev.category]}`}
                            >
                              {ev.category}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[10px] font-bold tracking-wide ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap tabular-nums">
                          <span
                            className={`font-bold ${
                              isHeavyRead
                                ? 'text-amber-700'
                                : ev.op === 'read'
                                  ? 'text-blue-700'
                                  : ev.op === 'delete'
                                    ? 'text-red-700'
                                    : ev.op === 'write'
                                      ? 'text-amber-700'
                                      : 'text-emerald-700'
                            }`}
                          >
                            {ev.count.toLocaleString()}
                          </span>
                          {isHeavyRead && (
                            <span className="block text-[9px] font-semibold text-amber-600 uppercase">
                              Batch
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 hidden md:table-cell text-slate-600 max-w-md truncate">
                          {ev.detail || '—'}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/90">
                          <td colSpan={5} className="px-4 py-3.5 border-t border-slate-200/70">
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs">
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
                                <div>
                                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                    Event ID
                                  </p>
                                  <p className="font-mono text-slate-800 mt-0.5">#{ev.id}</p>
                                </div>
                                <div>
                                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                    Pacific Time (Quota Clock)
                                  </p>
                                  <p className="font-mono text-slate-800 mt-0.5">
                                    {formatPacificTimestamp(ev.timestamp)}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                    ISO Timestamp (UTC)
                                  </p>
                                  <p className="font-mono text-slate-800 mt-0.5">
                                    {new Date(ev.timestamp).toISOString()}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                    Share of 50k Read Cap
                                  </p>
                                  <p className="tabular-nums font-semibold text-slate-800 mt-0.5">
                                    {ev.op === 'read'
                                      ? `${quotaSharePct < 0.01 ? '<0.01%' : `${quotaSharePct.toFixed(2)}%`}`
                                      : 'N/A (non-read op)'}
                                  </p>
                                </div>
                                <div className="sm:col-span-2 lg:col-span-4">
                                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                    Full Query / Operation Detail
                                  </p>
                                  <p className="font-mono text-[11px] text-slate-700 bg-white border border-slate-200 rounded-md px-2.5 py-1.5 mt-1 break-all">
                                    {ev.detail || 'No extra detail recorded.'}
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleCopyEventJson(ev);
                                }}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 shrink-0 self-start cursor-pointer"
                              >
                                {copiedId === ev.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    Copy JSON
                                  </>
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span className="tabular-nums">
              Showing <strong className="text-slate-900">{pageStart + 1}</strong>–
              <strong className="text-slate-900">
                {Math.min(pageStart + PAGE_SIZE, filteredEvents.length)}
              </strong>{' '}
              of <strong className="text-slate-900">{filteredEvents.length}</strong> operations
            </span>

            {totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Prev
                </button>
                <span className="px-2 tabular-nums font-medium">
                  Page {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
