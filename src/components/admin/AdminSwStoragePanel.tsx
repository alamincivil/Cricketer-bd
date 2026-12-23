import React, { useCallback, useEffect, useState } from 'react';
import {
  HardDrive,
  RefreshCw,
  Trash2,
  Eraser,
  CheckCircle2,
  AlertCircle,
  DownloadCloud,
  ShieldCheck,
  X,
  PowerOff,
} from 'lucide-react';
import {
  CacheBucketInfo,
  SwStorageSnapshot,
  activateWaitingServiceWorker,
  clearServiceWorkerCaches,
  clearSingleCacheBucket,
  formatBytes,
  inspectServiceWorkerStorage,
  triggerServiceWorkerUpdate,
  unregisterServiceWorkers,
} from '../../utils/swStorage';

interface AdminSwStoragePanelProps {
  onCacheCleared?: () => void;
}

interface FeedbackBanner {
  type: 'ok' | 'err';
  text: string;
}

const BUCKET_KIND_LABEL: Record<CacheBucketInfo['kind'], string> = {
  precache: 'Precache',
  portraits: 'Media',
  fonts: 'Fonts',
  runtime: 'Runtime',
  custom: 'Custom',
};

export default function AdminSwStoragePanel({ onCacheCleared }: AdminSwStoragePanelProps) {
  const [snapshot, setSnapshot] = useState<SwStorageSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);

  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [alsoClearCatalog, setAlsoClearCatalog] = useState(false);
  const [confirmUnregister, setConfirmUnregister] = useState(false);
  const [confirmBucketName, setConfirmBucketName] = useState<string | null>(null);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    try {
      const next = await inspectServiceWorkerStorage();
      setSnapshot(next);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  const handleRefresh = async () => {
    setFeedback(null);
    setBusyAction('refresh');
    try {
      await loadSnapshot();
    } finally {
      setBusyAction(null);
    }
  };

  const handleCheckUpdate = async () => {
    setFeedback(null);
    setBusyAction('update');
    try {
      const res = await triggerServiceWorkerUpdate();
      await loadSnapshot();
      if (!res.ok) {
        setFeedback({
          type: 'err',
          text: 'No registered service worker was available to check for updates.',
        });
      } else if (res.foundUpdate) {
        setFeedback({
          type: 'ok',
          text: 'A newer service worker version is waiting or installing. Activate it below when ready.',
        });
      } else {
        setFeedback({
          type: 'ok',
          text: 'Service worker is already up to date.',
        });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleActivateWaiting = async () => {
    setFeedback(null);
    setBusyAction('activate');
    try {
      const ok = await activateWaitingServiceWorker();
      if (ok) {
        setFeedback({
          type: 'ok',
          text: 'Waiting service worker signaled to activate. Reload the page to finish switching.',
        });
        await loadSnapshot();
      } else {
        setFeedback({
          type: 'err',
          text: 'No waiting service worker was found.',
        });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleClearSingleBucket = async (bucket: CacheBucketInfo) => {
    setFeedback(null);
    setBusyAction(`bucket:${bucket.name}`);
    try {
      const deleted = await clearSingleCacheBucket(bucket.name);
      setConfirmBucketName(null);
      await loadSnapshot();
      if (deleted) {
        setFeedback({
          type: 'ok',
          text: `Cleared "${bucket.label}" (${formatBytes(bucket.bytes)} freed). Favorites, pins, and streaks were kept.`,
        });
        onCacheCleared?.();
      } else {
        setFeedback({
          type: 'err',
          text: `Could not delete cache bucket "${bucket.name}".`,
        });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleClearRuntimeCaches = async () => {
    setFeedback(null);
    setBusyAction('clear-runtime');
    try {
      const result = await clearServiceWorkerCaches({
        includePrecache: false,
        clearCatalogCache: false,
      });
      await loadSnapshot();
      if (result.deletedBuckets.length === 0) {
        setFeedback({
          type: 'ok',
          text: 'No runtime cache buckets needed clearing. App shell precache and fan data are intact.',
        });
      } else {
        setFeedback({
          type: 'ok',
          text: `Cleared ${result.deletedBuckets.length} runtime cache bucket${
            result.deletedBuckets.length === 1 ? '' : 's'
          }. App shell precache, favorites, pins, and streaks remain intact.`,
        });
        onCacheCleared?.();
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleClearAllCaches = async () => {
    setFeedback(null);
    setBusyAction('clear-all');
    try {
      const result = await clearServiceWorkerCaches({
        includePrecache: true,
        clearCatalogCache: alsoClearCatalog,
      });
      setConfirmClearAll(false);
      setAlsoClearCatalog(false);
      await loadSnapshot();
      const parts = [
        `Cleared ${result.deletedBuckets.length} cache bucket${
          result.deletedBuckets.length === 1 ? '' : 's'
        }`,
      ];
      if (result.clearedCatalogCache) {
        parts.push('refreshed catalog cache JSON');
      }
      setFeedback({
        type: 'ok',
        text: `${parts.join(' and ')}. Fan favorites, offline pins, and streaks were preserved.`,
      });
      onCacheCleared?.();
    } finally {
      setBusyAction(null);
    }
  };

  const handleUnregisterSw = async () => {
    setFeedback(null);
    setBusyAction('unregister');
    try {
      const count = await unregisterServiceWorkers();
      setConfirmUnregister(false);
      await loadSnapshot();
      setFeedback({
        type: 'ok',
        text:
          count > 0
            ? `Unregistered ${count} service worker${count === 1 ? '' : 's'}. Refresh online to re-register the latest build.`
            : 'No active service workers were registered on this origin.',
      });
      onCacheCleared?.();
    } finally {
      setBusyAction(null);
    }
  };

  const runtimeBucketCount = snapshot
    ? snapshot.buckets.filter((b) => !b.isPrecache).length
    : 0;
  const precacheBucketCount = snapshot
    ? snapshot.buckets.filter((b) => b.isPrecache).length
    : 0;

  const hasRegistrations = Boolean(snapshot && snapshot.registrations.length > 0);
  const waitingReg = snapshot?.registrations.find((reg) => reg.hasWaitingUpdate);
  const activeReg = snapshot?.registrations.find((reg) => reg.state === 'active');

  const swStatusLabel = !snapshot?.swSupported
    ? 'Unsupported'
    : waitingReg
      ? 'Update Waiting'
      : activeReg
        ? 'Active'
        : hasRegistrations
          ? 'Installing'
          : 'Not Registered';

  const usagePct = snapshot?.originUsagePct ?? null;
  const barColorClass =
    usagePct === null
      ? 'bg-slate-400'
      : usagePct >= 85
        ? 'bg-red-500'
        : usagePct >= 65
          ? 'bg-amber-500'
          : 'bg-emerald-500';

  const isBusy = busyAction !== null;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      {/* Header + Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="flex items-start gap-2.5 min-w-0">
          <HardDrive className="w-5 h-5 text-flag-500 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">
              Offline Storage & Service Worker Caches
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Inspect browser Cache Storage buckets and origin quota used for offline mobile assets.
              Clearing caches never removes saved favorites, offline reading pins, or daily streaks.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={isBusy || loading}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap transition-colors"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${busyAction === 'refresh' || loading ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>

          {hasRegistrations && (
            <button
              type="button"
              onClick={() => void handleCheckUpdate()}
              disabled={isBusy || loading}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap transition-colors"
            >
              <DownloadCloud className="w-3.5 h-3.5" />
              {busyAction === 'update' ? 'Checking...' : 'Check SW Update'}
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleClearRuntimeCaches()}
            disabled={isBusy || loading || runtimeBucketCount === 0}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 disabled:opacity-50 whitespace-nowrap transition-colors"
          >
            <Eraser className="w-3.5 h-3.5" />
            {busyAction === 'clear-runtime' ? 'Clearing...' : 'Clear Runtime Caches'}
          </button>

          <button
            type="button"
            onClick={() => {
              setConfirmUnregister(false);
              setConfirmClearAll((prev) => !prev);
            }}
            disabled={isBusy || loading || (!snapshot?.buckets.length && !snapshot?.localStorage.catalogBytes)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50 whitespace-nowrap transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear All Caches
          </button>
        </div>
      </div>

      {/* Inline Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-start justify-between gap-3 p-3 rounded-lg border text-xs ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-start gap-2">
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            )}
            <p>{feedback.text}</p>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notice"
            className="text-current opacity-60 hover:opacity-100 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Inline Clear-All Confirmation */}
      {confirmClearAll && (
        <div className="p-4 rounded-lg border border-red-200 bg-red-50/70 space-y-3">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-red-900">
              Clear all Service Worker caches on this device?
            </p>
            <p className="text-xs text-red-800/90">
              This removes cached portraits, fonts, and the offline app shell precache. Assets will
              re-download on next online visit. Favorites, offline pins, and streaks stay untouched.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-800 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={alsoClearCatalog}
              onChange={(e) => setAlsoClearCatalog(e.target.checked)}
              className="rounded border-slate-300 text-red-600 focus:ring-red-500"
            />
            Also clear cached player catalog JSON ({formatBytes(snapshot?.localStorage.catalogBytes ?? 0)})
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleClearAllCaches()}
              disabled={isBusy}
              className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50"
            >
              {busyAction === 'clear-all' ? 'Clearing All...' : 'Confirm Clear All'}
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmClearAll(false);
                setAlsoClearCatalog(false);
              }}
              disabled={isBusy}
              className="inline-flex items-center justify-center min-h-[38px] px-3.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Waiting SW Update Notice */}
      {waitingReg && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg border border-amber-200 bg-amber-50">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-amber-900">
              Updated Service Worker Ready
            </p>
            <p className="text-xs text-amber-800">
              A new version is waiting in the background. Activate it to update offline assets.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleActivateWaiting()}
            disabled={isBusy}
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 text-xs font-semibold text-amber-950 bg-amber-200 rounded-lg hover:bg-amber-300 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {busyAction === 'activate' ? 'Activating...' : 'Activate Waiting SW'}
          </button>
        </div>
      )}

      {/* KPI Summary Strip */}
      {loading && !snapshot ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-[88px] rounded-lg border border-slate-200 bg-slate-50 animate-pulse"
            />
          ))}
        </div>
      ) : snapshot ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">Origin Storage</p>
              {usagePct !== null && (
                <span className="text-[11px] font-semibold text-slate-700 tabular-nums">
                  {usagePct < 0.1 && usagePct > 0 ? '<0.1%' : `${usagePct.toFixed(1)}%`}
                </span>
              )}
            </div>
            <p className="text-sm font-bold text-slate-900 tabular-nums">
              {snapshot.originUsageBytes !== null
                ? formatBytes(snapshot.originUsageBytes)
                : formatBytes(snapshot.totalMeasuredBytes)}
              {snapshot.originQuotaBytes !== null && (
                <span className="text-xs font-normal text-slate-500">
                  {' '}
                  / {formatBytes(snapshot.originQuotaBytes)}
                </span>
              )}
            </p>
            <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${barColorClass}`}
                style={{
                  width:
                    usagePct !== null
                      ? `${Math.max(usagePct > 0 ? 2 : 0, Math.min(100, usagePct))}%`
                      : snapshot.totalMeasuredBytes > 0
                        ? '6%'
                        : '0%',
                }}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
            <p className="text-xs font-medium text-slate-500">Cache Buckets</p>
            <p className="text-sm font-bold text-slate-900 tabular-nums">
              {snapshot.buckets.length} bucket{snapshot.buckets.length === 1 ? '' : 's'}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {precacheBucketCount} precache · {runtimeBucketCount} runtime
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
            <p className="text-xs font-medium text-slate-500">Cached Assets</p>
            <p className="text-sm font-bold text-slate-900 tabular-nums">
              {snapshot.totalCacheEntries.toLocaleString()} entr
              {snapshot.totalCacheEntries === 1 ? 'y' : 'ies'}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {snapshot.hasEstimatedBuckets ? '~' : ''}
              {formatBytes(snapshot.totalCacheBytes)} in Cache Storage
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
            <p className="text-xs font-medium text-slate-500">Service Worker</p>
            <p className="text-sm font-bold text-slate-900">{swStatusLabel}</p>
            <p className="text-[11px] text-slate-500 truncate tabular-nums">
              {snapshot.registrations.length > 0
                ? `${snapshot.registrations.length} registration · ${snapshot.registrations[0].scope}`
                : 'No active registration'}
            </p>
          </div>
        </div>
      ) : null}

      {/* Per-Bucket Table / Mobile List */}
      {snapshot && snapshot.buckets.length > 0 ? (
        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <div className="hidden md:grid grid-cols-[minmax(0,1.7fr)_90px_90px_110px_100px] gap-3 px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <span>Bucket</span>
            <span>Type</span>
            <span className="text-right">Entries</span>
            <span className="text-right">Size</span>
            <span className="text-right">Action</span>
          </div>

          <div className="divide-y divide-slate-100">
            {snapshot.buckets.map((bucket) => {
              const isConfirming = confirmBucketName === bucket.name;
              const isDeleting = busyAction === `bucket:${bucket.name}`;
              return (
                <div
                  key={bucket.name}
                  className="px-4 py-3 flex flex-col md:grid md:grid-cols-[minmax(0,1.7fr)_90px_90px_110px_100px] md:items-center gap-2 md:gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{bucket.label}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{bucket.description}</p>
                    <p className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                      {bucket.name}
                    </p>
                  </div>

                  <div className="text-xs font-medium text-slate-600 md:block flex items-center gap-2">
                    <span>{BUCKET_KIND_LABEL[bucket.kind]}</span>
                    <span className="md:hidden text-slate-300">·</span>
                    <span className="md:hidden text-slate-700 tabular-nums">
                      {bucket.entryCount} entr{bucket.entryCount === 1 ? 'y' : 'ies'}
                    </span>
                    <span className="md:hidden text-slate-300">·</span>
                    <span className="md:hidden font-semibold text-slate-900 tabular-nums">
                      {bucket.isEstimated ? '~' : ''}
                      {formatBytes(bucket.bytes)}
                    </span>
                  </div>

                  <p className="hidden md:block text-right text-xs font-medium text-slate-700 tabular-nums">
                    {bucket.entryCount.toLocaleString()}
                  </p>

                  <div className="hidden md:block text-right tabular-nums">
                    <p className="text-xs font-semibold text-slate-900">
                      {bucket.isEstimated ? '~' : ''}
                      {formatBytes(bucket.bytes)}
                    </p>
                    {bucket.opaqueCount > 0 ? (
                      <p className="text-[10px] text-slate-400">
                        {bucket.opaqueCount} opaque
                      </p>
                    ) : bucket.isEstimated ? (
                      <p className="text-[10px] text-slate-400">
                        est. ({bucket.sampledEntries} sampled)
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center md:justify-end gap-1.5 pt-1 md:pt-0">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleClearSingleBucket(bucket)}
                          disabled={isBusy}
                          className="min-h-[32px] px-2.5 text-[11px] font-semibold text-white bg-red-600 rounded-md hover:bg-red-700 disabled:opacity-50"
                        >
                          {isDeleting ? '...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmBucketName(null)}
                          disabled={isBusy}
                          className="min-h-[32px] px-2 text-[11px] font-medium text-slate-600 hover:text-slate-900"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (bucket.isPrecache) {
                            setConfirmBucketName(bucket.name);
                          } else {
                            void handleClearSingleBucket(bucket);
                          }
                        }}
                        disabled={isBusy}
                        className="inline-flex items-center justify-center gap-1 min-h-[34px] px-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-red-50 hover:text-red-700 hover:border-red-200 disabled:opacity-50 transition-colors whitespace-nowrap"
                      >
                        <Trash2 className="w-3 h-3" />
                        {isDeleting ? 'Clearing...' : 'Clear'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : snapshot && !loading ? (
        <div className="p-5 rounded-lg border border-dashed border-slate-200 bg-slate-50/60 text-center space-y-1.5">
          <p className="text-sm font-semibold text-slate-800">
            {snapshot.cachesSupported
              ? 'No Cache Storage buckets found yet'
              : 'Cache Storage API unavailable in this browser'}
          </p>
          <p className="text-xs text-slate-500 max-w-xl mx-auto">
            {snapshot.cachesSupported
              ? 'In local development previews the service worker stays disabled for fast reloads. In production builds, precached app assets, player portraits, and font buckets appear here automatically.'
              : 'This browser context does not expose the Cache Storage API. Local storage usage is still measured below.'}
          </p>
        </div>
      ) : null}

      {/* Protected Local Data + Optional Unregister */}
      {snapshot && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Protected local data:{' '}
              <span className="font-semibold text-slate-800 tabular-nums">
                {formatBytes(snapshot.localStorage.totalBytes)}
              </span>{' '}
              across{' '}
              <span className="tabular-nums">{snapshot.localStorage.keyCount}</span> keys · Catalog
              JSON:{' '}
              <span className="font-semibold text-slate-800 tabular-nums">
                {formatBytes(snapshot.localStorage.catalogBytes)}
              </span>
              {snapshot.localStorage.preservedKeyCount > 0 && (
                <>
                  {' '}
                  ·{' '}
                  <span className="tabular-nums">
                    {snapshot.localStorage.preservedKeyCount}
                  </span>{' '}
                  fan preference/progress key
                  {snapshot.localStorage.preservedKeyCount === 1 ? '' : 's'} always preserved
                </>
              )}
              .
            </p>
          </div>

          {hasRegistrations && !confirmUnregister && (
            <button
              type="button"
              onClick={() => {
                setConfirmClearAll(false);
                setConfirmUnregister(true);
              }}
              disabled={isBusy}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-red-700 whitespace-nowrap shrink-0 transition-colors"
            >
              <PowerOff className="w-3.5 h-3.5" />
              Unregister SW
            </button>
          )}
        </div>
      )}

      {confirmUnregister && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg border border-red-200 bg-red-50/70">
          <p className="text-xs text-red-900">
            Unregister all service workers on this origin? Offline support stays paused until the
            next online reload.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleUnregisterSw()}
              disabled={isBusy}
              className="min-h-[34px] px-3 text-xs font-semibold text-white bg-red-600 rounded-md hover:bg-red-700 disabled:opacity-50"
            >
              {busyAction === 'unregister' ? 'Unregistering...' : 'Confirm Unregister'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmUnregister(false)}
              disabled={isBusy}
              className="min-h-[34px] px-3 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
