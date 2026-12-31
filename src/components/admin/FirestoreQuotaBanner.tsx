import React, { useEffect, useState, useSyncExternalStore } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  X,
} from 'lucide-react';
import {
  getFirestoreMetricsSnapshot,
  subscribeFirestoreMetrics,
} from '../../services/firestoreMetrics';
import { maybeTriggerQuotaWebhook } from '../../services/quotaAlerts';

interface FirestoreQuotaBannerProps {
  onInspectUsage?: () => void;
  showInspectButton?: boolean;
}

const FREE_DAILY_READ_LIMIT = 50_000;
const FREE_DAILY_WRITE_LIMIT = 40_000;
const WARNING_THRESHOLD_PCT = 80;

const CONSOLE_URL =
  'https://console.firebase.google.com/project/gen-lang-client-0978541199/firestore/databases/ai-studio-cricketerbd-d5d25399-91f8-424d-8952-1332ede87e60/data?openUpgradeDialog=true';

export default function FirestoreQuotaBanner({
  onInspectUsage,
  showInspectButton = true,
}: FirestoreQuotaBannerProps) {
  const snapshot = useSyncExternalStore(
    subscribeFirestoreMetrics,
    getFirestoreMetricsSnapshot,
    getFirestoreMetricsSnapshot
  );

  const [dismissedWarning, setDismissedWarning] = useState(false);

  useEffect(() => {
    void maybeTriggerQuotaWebhook(snapshot);
  }, [snapshot]);

  const readPct = (snapshot.dailyReads / FREE_DAILY_READ_LIMIT) * 100;
  const writePct = (snapshot.dailyWrites / FREE_DAILY_WRITE_LIMIT) * 100;
  const clampedBarPct = Math.min(100, Math.max(0, readPct));
  const remainingReads = Math.max(0, FREE_DAILY_READ_LIMIT - snapshot.dailyReads);

  const level: 'critical' | 'warning' | 'ok' =
    readPct >= 100 ? 'critical' : readPct >= WARNING_THRESHOLD_PCT ? 'warning' : 'ok';

  // Critical alerts (>= 100%) stay visible; 80% warning can be dismissed for this view
  if (level === 'warning' && dismissedWarning) {
    return null;
  }

  const formattedReadPct =
    readPct > 0 && readPct < 0.1 ? '<0.1%' : `${readPct < 10 ? readPct.toFixed(1) : Math.round(readPct)}%`;

  if (level === 'critical' || level === 'warning') {
    const isCritical = level === 'critical';
    return (
      <div
        role="alert"
        className={`rounded-xl border p-4 transition-colors ${
          isCritical
            ? 'bg-red-50 border-red-300 text-red-950'
            : 'bg-amber-50 border-amber-300 text-amber-950'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {isCritical ? (
              <AlertOctagon className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold">
                  {isCritical
                    ? 'Firestore Daily Read Quota Reached'
                    : `Firestore Daily Read Warning (${formattedReadPct} used)`}
                </p>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold border tabular-nums ${
                    isCritical
                      ? 'bg-red-100 text-red-800 border-red-200'
                      : 'bg-amber-100 text-amber-900 border-amber-200'
                  }`}
                >
                  {snapshot.dailyReads.toLocaleString()} / {FREE_DAILY_READ_LIMIT.toLocaleString()} reads
                </span>
              </div>
              <p
                className={`text-xs leading-relaxed ${
                  isCritical ? 'text-red-800' : 'text-amber-900'
                }`}
              >
                {isCritical
                  ? 'Recorded daily reads on this browser reached the 50,000 free-tier read limit. Quotas reset daily at midnight Pacific Time.'
                  : `About ${remainingReads.toLocaleString()} reads remaining before hitting the 50,000 free-tier daily cap (resets midnight Pacific Time).`}{' '}
                Daily writes: {snapshot.dailyWrites.toLocaleString()} / {FREE_DAILY_WRITE_LIMIT.toLocaleString()}.
              </p>

              <div
                className={`h-2 w-full max-w-md rounded-full overflow-hidden mt-2 ${
                  isCritical ? 'bg-red-200/80' : 'bg-amber-200/80'
                }`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isCritical ? 'bg-red-600' : 'bg-amber-600'
                  }`}
                  style={{ width: `${clampedBarPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 lg:pt-0.5">
            {showInspectButton && onInspectUsage && (
              <button
                type="button"
                onClick={onInspectUsage}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  isCritical
                    ? 'bg-white border-red-200 text-red-800 hover:bg-red-100/60'
                    : 'bg-white border-amber-300 text-amber-900 hover:bg-amber-100/60'
                }`}
              >
                Inspect Usage
              </button>
            )}
            <a
              href={CONSOLE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors whitespace-nowrap ${
                isCritical ? 'bg-red-700 hover:bg-red-800' : 'bg-amber-700 hover:bg-amber-800'
              }`}
            >
              <span>Firebase Console</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            {!isCritical && (
              <button
                type="button"
                onClick={() => setDismissedWarning(true)}
                aria-label="Dismiss quota warning"
                className="p-1.5 rounded-lg text-amber-800 hover:bg-amber-200/60 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="font-semibold text-slate-900">
              Firestore Daily Quota
            </span>
            <span className="text-slate-600 tabular-nums">
              Reads: <strong className="text-slate-900">{snapshot.dailyReads.toLocaleString()}</strong> / {FREE_DAILY_READ_LIMIT.toLocaleString()} ({formattedReadPct})
            </span>
            <span className="text-slate-500 tabular-nums hidden sm:inline">
              Writes: {snapshot.dailyWrites.toLocaleString()} / {FREE_DAILY_WRITE_LIMIT.toLocaleString()} ({writePct > 0 && writePct < 0.1 ? '<0.1%' : `${Math.round(writePct)}%`})
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full max-w-sm rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${Math.max(clampedBarPct, snapshot.dailyReads > 0 ? 1.5 : 0)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0 text-[11px]">
        <span className="text-slate-400">
          Browser daily counter · Warns at 80%
        </span>
        {showInspectButton && onInspectUsage && (
          <button
            type="button"
            onClick={onInspectUsage}
            className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold transition-colors cursor-pointer"
          >
            View Breakdown
          </button>
        )}
        <a
          href={CONSOLE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold transition-colors"
        >
          <span>Console</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}
