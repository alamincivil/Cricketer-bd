import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Lock,
  Trash2,
} from 'lucide-react';
import {
  ExpiredLogsPreview,
  RETENTION_WINDOW_OPTIONS,
  RetentionActionMode,
  RetentionWindowDays,
  StoredTelemetryArchive,
  TelemetryRetentionPolicy,
  clearStoredTelemetryArchive,
  downloadStoredTelemetryArchive,
  getCutoffDateId,
  loadStoredTelemetryArchive,
  loadTelemetryRetentionPolicy,
  previewExpiredAnalyticsLogs,
  runTelemetryRetention,
  saveTelemetryRetentionPolicy,
  shouldRunAutoRetention,
} from '../../services/telemetryRetention';

interface AdminTelemetryRetentionPanelProps {
  /** Deleting/reading `analyticsDaily` requires the `view_analytics` permission in Firestore rules. */
  canExecuteFirestore: boolean;
}

function formatDateTime(ts: number | null): string {
  if (!ts) return 'Never run';
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString();
  }
}

function formatError(err: unknown, fallback: string): string {
  let msg = err instanceof Error ? err.message : fallback;
  try {
    const parsed = JSON.parse(msg) as { error?: string };
    if (parsed?.error) msg = parsed.error;
  } catch {
    // keep raw message
  }
  return msg;
}

export default function AdminTelemetryRetentionPanel({
  canExecuteFirestore,
}: AdminTelemetryRetentionPanelProps) {
  const [policy, setPolicy] = useState<TelemetryRetentionPolicy>(() => loadTelemetryRetentionPolicy());
  const [archive, setArchive] = useState<StoredTelemetryArchive | null>(() =>
    loadStoredTelemetryArchive()
  );
  const [preview, setPreview] = useState<ExpiredLogsPreview | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [running, setRunning] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmClearArchive, setConfirmClearArchive] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const autoCheckedRef = useRef(false);

  const cutoffDateId = getCutoffDateId(policy.retentionDays);

  // Trigger safe once-per-Pacific-day automatic retention check when an authorized admin visits Settings
  useEffect(() => {
    if (!canExecuteFirestore || autoCheckedRef.current) return;
    if (!shouldRunAutoRetention(policy)) return;

    autoCheckedRef.current = true;
    let cancelled = false;

    const executeAuto = async () => {
      setRunning(true);
      try {
        const result = await runTelemetryRetention({ policy, trigger: 'auto' });
        if (cancelled) return;
        setPolicy(result.policy);
        setArchive(loadStoredTelemetryArchive());
        if (result.deletedCount > 0) {
          setFeedback({
            type: 'ok',
            text:
              result.archivedCount > 0
                ? `Auto-retention archived and deleted ${result.deletedCount} expired log${result.deletedCount === 1 ? '' : 's'} older than ${policy.retentionDays} days (< ${result.cutoffDateId}).`
                : `Auto-retention deleted ${result.deletedCount} expired log${result.deletedCount === 1 ? '' : 's'} older than ${policy.retentionDays} days (< ${result.cutoffDateId}).`,
          });
        }
      } catch (err) {
        if (cancelled) return;
        setFeedback({
          type: 'err',
          text: `Auto-retention skipped: ${formatError(err, 'Permission or storage error.')}`,
        });
      } finally {
        if (!cancelled) setRunning(false);
      }
    };

    void executeAuto();
    return () => {
      cancelled = true;
    };
  }, [canExecuteFirestore, policy]);

  const updatePolicy = (patch: Partial<TelemetryRetentionPolicy>) => {
    const next = saveTelemetryRetentionPolicy({ ...policy, ...patch });
    setPolicy(next);
    if (patch.retentionDays !== undefined && patch.retentionDays !== policy.retentionDays) {
      setPreview(null);
      setConfirmOpen(false);
    }
    setFeedback(null);
  };

  const handlePreview = async () => {
    if (!canExecuteFirestore || previewing || running) return;
    setPreviewing(true);
    setFeedback(null);
    setConfirmOpen(false);
    try {
      const result = await previewExpiredAnalyticsLogs(policy.retentionDays);
      setPreview(result);
      if (result.logs.length === 0) {
        setFeedback({
          type: 'ok',
          text: `No analyticsDaily logs found older than ${policy.retentionDays} days (< ${result.cutoffDateId}).`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatError(err, 'Could not query expired telemetry logs.'),
      });
    } finally {
      setPreviewing(false);
    }
  };

  const handleConfirmRun = async () => {
    if (!canExecuteFirestore || running) return;
    setRunning(true);
    setConfirmOpen(false);
    setFeedback(null);
    try {
      const result = await runTelemetryRetention({
        policy,
        trigger: 'manual',
        prefetchedPreview: preview,
      });
      setPolicy(result.policy);
      setArchive(loadStoredTelemetryArchive());
      setPreview(null);

      if (result.deletedCount === 0) {
        setFeedback({
          type: 'ok',
          text: `Nothing to prune — no analyticsDaily logs exist older than ${policy.retentionDays} days (< ${result.cutoffDateId}).`,
        });
      } else {
        const parts = [
          result.archivedCount > 0
            ? `Archived & deleted ${result.deletedCount} log${result.deletedCount === 1 ? '' : 's'}`
            : `Deleted ${result.deletedCount} log${result.deletedCount === 1 ? '' : 's'}`,
          `older than ${policy.retentionDays} days (< ${result.cutoffDateId}).`,
        ];
        if (result.downloadedBackup) {
          parts.push('JSON backup download started.');
        }
        if (result.hitLimit) {
          parts.push('Batch cap of 100 reached — run again to prune older remaining logs.');
        }
        setFeedback({ type: 'ok', text: parts.join(' ') });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatError(err, 'Retention cleanup failed.'),
      });
    } finally {
      setRunning(false);
    }
  };

  const handleDownloadArchive = () => {
    if (!archive || archive.records.length === 0) return;
    const ok = downloadStoredTelemetryArchive(archive);
    if (!ok) {
      setFeedback({ type: 'err', text: 'Unable to start archive download in this browser.' });
    }
  };

  const handleClearArchive = () => {
    clearStoredTelemetryArchive();
    setArchive(null);
    setConfirmClearArchive(false);
    setFeedback({ type: 'ok', text: 'Local archived telemetry snapshot cleared from browser storage.' });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-2.5">
          <Archive className="w-5 h-5 text-flag-500 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Firestore Telemetry Retention Policy
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Automatically archive or delete daily <span className="font-mono">analyticsDaily</span>{' '}
              logs older than your retention window. Policy preferences are stored locally in your
              browser (zero extra Firestore writes).
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={policy.enabled}
          aria-label="Enable automatic telemetry retention"
          onClick={() => updatePolicy({ enabled: !policy.enabled })}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors shrink-0 ${
            policy.enabled
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span
            className={`inline-block w-2 h-2 rounded-full ${
              policy.enabled ? 'bg-emerald-500' : 'bg-slate-400'
            }`}
          />
          {policy.enabled ? 'Auto-Retention Enabled' : 'Auto-Retention Paused'}
        </button>
      </div>

      {!canExecuteFirestore && (
        <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            Your role needs the <span className="font-mono font-semibold">view_analytics</span>{' '}
            permission to scan or prune <span className="font-mono">analyticsDaily</span> documents
            in Firestore.
          </span>
        </div>
      )}

      {/* Policy controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700">Retention Window</p>
          <div className="grid grid-cols-4 gap-2">
            {RETENTION_WINDOW_OPTIONS.map((days: RetentionWindowDays) => {
              const active = policy.retentionDays === days;
              return (
                <button
                  key={days}
                  type="button"
                  onClick={() => updatePolicy({ retentionDays: days })}
                  className={`py-2 px-2 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                    active
                      ? 'border-flag-500 bg-emerald-50/50 text-slate-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {days}d
                  {days === 30 && (
                    <span className="block text-[10px] font-medium text-emerald-700">Default</span>
                  )}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-500">
            Logs dated before <span className="font-mono font-medium text-slate-700">{cutoffDateId}</span>{' '}
            are eligible for cleanup.
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700">Action for Expired Logs</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(
              [
                {
                  id: 'archive_and_delete' as RetentionActionMode,
                  title: 'Archive JSON & Delete',
                  badge: 'Recommended',
                  desc: 'Saves a JSON backup before removing Firestore docs.',
                },
                {
                  id: 'delete_only' as RetentionActionMode,
                  title: 'Delete Permanently',
                  badge: 'No Backup',
                  desc: 'Removes expired docs directly without archiving.',
                },
              ]
            ).map((opt) => {
              const active = policy.mode === opt.id;
              const isDanger = opt.id === 'delete_only';
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updatePolicy({ mode: opt.id })}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    active
                      ? isDanger
                        ? 'border-amber-500 bg-amber-50/70'
                        : 'border-flag-500 bg-emerald-50/40'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 mb-0.5">
                    <span className="text-xs font-bold text-slate-900">{opt.title}</span>
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-semibold rounded ${
                        isDanger
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {opt.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Status summary row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60">
          <p className="text-[11px] text-slate-500 flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Last Check
          </p>
          <p className="text-xs font-semibold text-slate-900 mt-1 leading-tight">
            {formatDateTime(policy.lastRunAt)}
          </p>
          {policy.lastRunTrigger && (
            <p className="text-[10px] text-slate-500 uppercase tracking-wide mt-0.5">
              {policy.lastRunTrigger === 'auto' ? 'Auto (daily)' : 'Manual run'}
            </p>
          )}
        </div>
        <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60">
          <p className="text-[11px] text-slate-500">Last Archived</p>
          <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
            {policy.lastArchivedCount}
          </p>
        </div>
        <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60">
          <p className="text-[11px] text-slate-500">Last Deleted</p>
          <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
            {policy.lastDeletedCount}
          </p>
        </div>
        <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60">
          <p className="text-[11px] text-slate-500">Local Archive</p>
          <p className="text-lg font-bold text-emerald-700 tabular-nums mt-0.5">
            {archive?.records.length ?? 0}
          </p>
          {archive && archive.records.length > 0 && (
            <p className="text-[10px] text-slate-500">saved record{archive.records.length === 1 ? '' : 's'}</p>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-lg border flex items-center gap-2 text-xs ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={!canExecuteFirestore || previewing || running}
            onClick={() => void handlePreview()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 disabled:opacity-50"
          >
            <Eye className="w-3.5 h-3.5" />
            {previewing ? 'Scanning...' : 'Preview Expired Logs'}
          </button>
          <button
            type="button"
            disabled={!canExecuteFirestore || running || previewing}
            onClick={() => setConfirmOpen(true)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-white text-xs font-semibold rounded-lg disabled:opacity-50 ${
              policy.mode === 'delete_only'
                ? 'bg-amber-700 hover:bg-amber-800'
                : 'bg-flag-500 hover:bg-flag-600'
            }`}
          >
            {policy.mode === 'archive_and_delete' ? (
              <Archive className="w-3.5 h-3.5" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
            {running
              ? 'Running Cleanup...'
              : policy.mode === 'archive_and_delete'
                ? 'Archive & Prune Now'
                : 'Delete Expired Now'}
          </button>
        </div>

        {archive && archive.records.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadArchive}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-flag-600 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
            >
              <Download className="w-3.5 h-3.5" />
              Download Archive ({archive.records.length})
            </button>
            {confirmClearArchive ? (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleClearArchive}
                  className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearArchive(false)}
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearArchive(true)}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-red-600"
              >
                Clear Local
              </button>
            )}
          </div>
        )}
      </div>

      {/* Inline destructive confirmation */}
      {confirmOpen && (
        <div className="p-4 rounded-lg border border-amber-300 bg-amber-50 space-y-3">
          <div className="flex items-start gap-2 text-xs text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                Confirm retention cleanup for logs older than {policy.retentionDays} days (&lt;{' '}
                <span className="font-mono">{cutoffDateId}</span>)
              </p>
              <p className="text-amber-900 mt-0.5">
                {preview
                  ? `${preview.logs.length} expired log${preview.logs.length === 1 ? '' : 's'} will be `
                  : 'Up to 100 expired logs per run will be '}
                {policy.mode === 'archive_and_delete'
                  ? 'exported to a JSON backup and stored locally before deletion from Firestore.'
                  : 'permanently deleted from Firestore without creating a backup.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={running}
              onClick={() => void handleConfirmRun()}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-lg disabled:opacity-50"
            >
              {policy.mode === 'archive_and_delete'
                ? 'Archive & Delete Expired Logs'
                : 'Yes, Delete Permanently'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Preview results table */}
      {preview && preview.logs.length > 0 && (
        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-900">
              {preview.logs.length} expired log{preview.logs.length === 1 ? '' : 's'} found
              {preview.hitLimit ? ' (showing oldest 100 batch cap)' : ''}
            </span>
            <span className="font-mono text-[11px] text-slate-600">
              {preview.logs[0].date} → {preview.logs[preview.logs.length - 1].date}
            </span>
          </div>
          <div className="max-h-48 overflow-y-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-500">
                  <th className="py-1.5 px-3 text-left font-medium">Date ID</th>
                  <th className="py-1.5 px-3 text-right font-medium">Total Views</th>
                  <th className="py-1.5 px-3 text-right font-medium">Quiz Starts</th>
                  <th className="py-1.5 px-3 text-right font-medium">Comparisons</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {preview.logs.slice(0, 12).map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-1.5 px-3 font-mono text-slate-800">{log.date}</td>
                    <td className="py-1.5 px-3 text-right tabular-nums text-slate-700">
                      {log.totalViews}
                    </td>
                    <td className="py-1.5 px-3 text-right tabular-nums text-slate-700">
                      {log.data.quizStarts ?? 0}
                    </td>
                    <td className="py-1.5 px-3 text-right tabular-nums text-slate-700">
                      {log.data.comparisons ?? 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {preview.logs.length > 12 && (
            <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500">
              Showing oldest 12 of {preview.logs.length} expired logs queued for cleanup.
            </div>
          )}
        </div>
      )}

      <p className="text-[11px] text-slate-500 leading-relaxed">
        Automatic checks run once per Pacific day when an authorized admin opens this panel (no
        cloud scheduler required, keeping background Firestore usage at zero). Use{' '}
        <span className="font-semibold">Archive JSON &amp; Delete</span> to preserve historical
        daily telemetry before pruning.
      </p>
    </div>
  );
}
