import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  MessageSquare,
  RefreshCw,
  Search,
  ExternalLink,
  Pencil,
  Trash2,
  CheckCircle2,
  Clock,
  Eye,
  XCircle,
  AlertCircle,
  Save,
} from 'lucide-react';
import {
  CorrectionCategory,
  CorrectionRecord,
  CorrectionStatus,
  fetchCorrections,
  removeCorrection,
  updateCorrectionStatus,
} from '../../services/firestoreData';

const STATUS_TABS: Array<{ key: 'all' | CorrectionStatus; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'reviewed', label: 'Reviewed' },
  { key: 'resolved', label: 'Resolved' },
  { key: 'dismissed', label: 'Dismissed' },
];

const CATEGORY_LABELS: Record<CorrectionCategory, string> = {
  player_stats: 'Stats Correction',
  player_bio: 'Bio / District',
  missing_player: 'Missing Player',
  contributor: 'Contributor',
  other: 'Site Feedback',
};

const STATUS_STYLES: Record<CorrectionStatus, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  reviewed: 'bg-blue-50 text-blue-800 border-blue-200',
  resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  dismissed: 'bg-slate-100 text-slate-600 border-slate-200',
};

function formatCreatedAt(ts?: CorrectionRecord['createdAt']): string {
  if (!ts) return 'Just now';
  try {
    const date =
      typeof (ts as { toDate?: () => Date }).toDate === 'function'
        ? (ts as { toDate: () => Date }).toDate()
        : ts instanceof Date
        ? ts
        : null;
    if (!date) return 'Recently';
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Recently';
  }
}

export default function AdminCorrectionsPage() {
  const [searchParams] = useSearchParams();
  const initialStatusParam = searchParams.get('status');
  const validInitialStatus: 'all' | CorrectionStatus =
    initialStatusParam === 'pending' ||
    initialStatusParam === 'reviewed' ||
    initialStatusParam === 'resolved' ||
    initialStatusParam === 'dismissed'
      ? initialStatusParam
      : 'all';

  const [items, setItems] = useState<CorrectionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | CorrectionStatus>(validInitialStatus);
  const [search, setSearch] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadCorrections = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchCorrections(100);
      setItems(rows);
      const drafts: Record<string, string> = {};
      for (const row of rows) {
        drafts[row.id] = row.adminNote || '';
      }
      setNoteDrafts(drafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load corrections.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCorrections();
  }, [loadCorrections]);

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | CorrectionStatus, number> = {
      all: items.length,
      pending: 0,
      reviewed: 0,
      resolved: 0,
      dismissed: 0,
    };
    for (const item of items) {
      if (item.status in counts) {
        counts[item.status] += 1;
      }
    }
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.message.toLowerCase().includes(q) ||
        (item.playerName || '').toLowerCase().includes(q) ||
        (item.playerId || '').toLowerCase().includes(q) ||
        (item.reporterName || '').toLowerCase().includes(q) ||
        (item.reporterContact || '').toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [items, statusFilter, search]);

  const handleStatusUpdate = async (item: CorrectionRecord, nextStatus: CorrectionStatus) => {
    setBusyId(item.id);
    setToast(null);
    const note = noteDrafts[item.id] ?? item.adminNote ?? '';
    try {
      await updateCorrectionStatus(item.id, nextStatus, note);
      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, status: nextStatus, adminNote: note } : row
        )
      );
      setToast({ type: 'ok', text: `Updated submission to "${nextStatus}".` });
    } catch (err) {
      setToast({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update submission.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setToast(null);
    try {
      await removeCorrection(id);
      setItems((prev) => prev.filter((row) => row.id !== id));
      setConfirmDeleteId(null);
      setToast({ type: 'ok', text: 'Submission deleted.' });
    } catch (err) {
      setToast({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to delete submission.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Feedback Inbox</h1>
          <p className="text-sm text-slate-500 mt-1">
            Review player stat corrections, missing player tips, and contributor requests.
          </p>
        </div>
        <button
          type="button"
          onClick={loadCorrections}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 self-start"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {toast && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm flex items-center gap-2.5 ${
            toast.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          {toast.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                  active
                    ? 'bg-flag-500 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-slate-700'
                  }`}
                >
                  {statusCounts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search player, message, reporter..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500"
          />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
          Loading submissions...
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-sm text-red-800 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
          <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">No submissions match this filter</p>
          <p className="text-xs text-slate-500">
            Community corrections and contributor notes will appear here when submitted.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item) => {
            const isBusy = busyId === item.id;
            return (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 text-slate-700">
                      {CATEGORY_LABELS[item.category] || item.category}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold border capitalize ${
                        STATUS_STYLES[item.status]
                      }`}
                    >
                      {item.status}
                    </span>
                    {item.playerName && (
                      <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-flag-50 text-flag-600">
                        Player: {item.playerName}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{formatCreatedAt(item.createdAt)}</span>
                  </div>
                </div>

                <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                  {item.message}
                </p>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                  {item.reporterName && (
                    <span>
                      <strong className="text-slate-700">From:</strong> {item.reporterName}
                    </span>
                  )}
                  {item.reporterContact && (
                    <span>
                      <strong className="text-slate-700">Contact:</strong> {item.reporterContact}
                    </span>
                  )}
                  {item.pagePath && (
                    <span>
                      <strong className="text-slate-700">Page:</strong>{' '}
                      <code className="text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">
                        {item.pagePath}
                      </code>
                    </span>
                  )}
                  {item.reviewedBy && (
                    <span>
                      <strong className="text-slate-700">Reviewed by:</strong> {item.reviewedBy}
                    </span>
                  )}
                </div>

                {item.playerId && (
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      to={`/players/${item.playerId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-flag-500"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      View Public Profile
                    </Link>
                    <Link
                      to={`/admin/players?edit=${item.playerId}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-flag-500 hover:text-flag-600"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit Player in Admin
                    </Link>
                  </div>
                )}

                <div className="border-t border-slate-100 pt-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex-1 flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={1000}
                      value={noteDrafts[item.id] ?? ''}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Internal admin note (optional)..."
                      className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500"
                    />
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatusUpdate(item, item.status)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50"
                      title="Save note"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save Note
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {item.status !== 'reviewed' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusUpdate(item, 'reviewed')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg transition-colors disabled:opacity-50"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Reviewed
                      </button>
                    )}
                    {item.status !== 'resolved' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusUpdate(item, 'resolved')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg transition-colors disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Resolve
                      </button>
                    )}
                    {item.status !== 'dismissed' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusUpdate(item, 'dismissed')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Dismiss
                      </button>
                    )}

                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(item.id)}
                          className="px-2.5 py-1.5 text-xs font-semibold bg-red-600 text-white hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-xs text-slate-500 hover:text-slate-700"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
                        title="Delete submission"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
