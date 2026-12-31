import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import {
  getFirestoreMetricsSnapshot,
  subscribeFirestoreMetrics,
} from '../../services/firestoreMetrics';
import {
  FREE_DAILY_READ_LIMIT,
  loadQuotaAlertConfig,
} from '../../services/quotaAlerts';

interface AdminHeaderQuotaBadgeProps {
  /** Only link to /admin/analytics?tab=firestore when the user's role permits it. */
  canOpenAnalytics: boolean;
}

function formatPct(pct: number): string {
  if (pct <= 0) return '0%';
  if (pct < 0.1) return '<0.1%';
  if (pct < 10) return `${pct.toFixed(1)}%`;
  return `${Math.round(pct)}%`;
}

export default function AdminHeaderQuotaBadge({
  canOpenAnalytics,
}: AdminHeaderQuotaBadgeProps) {
  const snapshot = useSyncExternalStore(
    subscribeFirestoreMetrics,
    getFirestoreMetricsSnapshot,
    getFirestoreMetricsSnapshot
  );

  const [warningThresholdPct, setWarningThresholdPct] = useState<number>(
    () => loadQuotaAlertConfig().warningThresholdPct
  );

  useEffect(() => {
    const syncThreshold = () => {
      setWarningThresholdPct(loadQuotaAlertConfig().warningThresholdPct);
    };
    window.addEventListener('cbd:quota-config-updated', syncThreshold);
    window.addEventListener('storage', syncThreshold);
    return () => {
      window.removeEventListener('cbd:quota-config-updated', syncThreshold);
      window.removeEventListener('storage', syncThreshold);
    };
  }, []);

  const readPct = (snapshot.dailyReads / FREE_DAILY_READ_LIMIT) * 100;
  const isCritical = readPct >= 100;
  const isExceeded = readPct >= warningThresholdPct;
  const pctLabel = formatPct(readPct);

  const tooltip = `Firestore daily reads: ${snapshot.dailyReads.toLocaleString()} / ${FREE_DAILY_READ_LIMIT.toLocaleString()} (${pctLabel}) · Threshold: ${warningThresholdPct}% · Writes: ${snapshot.dailyWrites.toLocaleString()} · Resets midnight PT`;

  const containerClass = isCritical
    ? 'bg-red-600 border-red-700 text-white hover:bg-red-700'
    : isExceeded
      ? 'bg-red-50 border-red-300 text-red-700 hover:bg-red-100'
      : 'bg-emerald-50/80 border-emerald-200 text-emerald-800 hover:bg-emerald-100/80';

  const pingColorClass = isCritical
    ? 'bg-red-200'
    : isExceeded
      ? 'bg-red-400'
      : 'bg-emerald-400';

  const dotColorClass = isCritical
    ? 'bg-white'
    : isExceeded
      ? 'bg-red-600'
      : 'bg-emerald-500';

  const innerContent = (
    <>
      <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
        <span
          className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${pingColorClass}`}
        />
        <span className={`relative inline-flex rounded-full h-2 w-2 ${dotColorClass}`} />
      </span>
      <span className="tabular-nums font-semibold">
        <span className="hidden sm:inline">
          {isCritical ? 'Quota Cap ' : isExceeded ? 'Quota Alert ' : 'Live Quota '}
        </span>
        <span>{pctLabel}</span>
      </span>
      <span
        className={`hidden md:inline tabular-nums font-medium ${
          isCritical ? 'text-red-100' : isExceeded ? 'text-red-600' : 'text-emerald-700/80'
        }`}
      >
        ({snapshot.dailyReads.toLocaleString()} R)
      </span>
    </>
  );

  if (canOpenAnalytics) {
    return (
      <Link
        to="/admin/analytics?tab=firestore"
        title={tooltip}
        aria-label={tooltip}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-[11px] transition-colors whitespace-nowrap shrink-0 ${containerClass}`}
      >
        {innerContent}
      </Link>
    );
  }

  return (
    <div
      title={tooltip}
      aria-label={tooltip}
      role="status"
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-[11px] whitespace-nowrap shrink-0 ${containerClass}`}
    >
      {innerContent}
    </div>
  );
}
