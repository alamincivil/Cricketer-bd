import React, { useMemo, useState, useSyncExternalStore } from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calculator, DollarSign, TrendingUp, ShieldCheck, AlertTriangle } from 'lucide-react';
import {
  DailyUsageEntry,
  getFirestoreMetricsSnapshot,
  subscribeFirestoreMetrics,
} from '../../services/firestoreMetrics';

type PricingRegionKey = 'asia-southeast1' | 'multi-region';
type ChartViewMode = 'cost' | 'volume';

interface PricingTier {
  label: string;
  readPer100k: number;
  writePer100k: number;
  deletePer100k: number;
  freeReadsPerDay: number;
  freeWritesPerDay: number;
  freeDeletesPerDay: number;
}

const PRICING_TIERS: Record<PricingRegionKey, PricingTier> = {
  'asia-southeast1': {
    label: 'Single-Region (asia-southeast1)',
    readPer100k: 0.03,
    writePer100k: 0.09,
    deletePer100k: 0.01,
    freeReadsPerDay: 50_000,
    freeWritesPerDay: 20_000,
    freeDeletesPerDay: 20_000,
  },
  'multi-region': {
    label: 'Multi-Region (nam5 / eur3)',
    readPer100k: 0.06,
    writePer100k: 0.18,
    deletePer100k: 0.02,
    freeReadsPerDay: 50_000,
    freeWritesPerDay: 20_000,
    freeDeletesPerDay: 20_000,
  },
};

const MULTIPLIER_OPTIONS = [1, 5, 10, 25, 50] as const;
const BILLING_DAYS = 30;

interface ChartPoint {
  dayLabel: string;
  dateId: string;
  isProjected: boolean;
  dailyReads: number;
  dailyWrites: number;
  dailyDeletes: number;
  dailyCost: number;
  cumulativeActualCost: number | null;
  cumulativeProjectedCost: number | null;
}

function formatUsd(amount: number): string {
  if (amount <= 0) return '$0.00';
  if (amount < 0.01) return `$${amount.toFixed(4)}`;
  return `$${amount.toFixed(2)}`;
}

function formatCompactCount(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}k`;
  return Math.round(num).toLocaleString();
}

function addDaysToDateId(dateId: string, daysToAdd: number): string {
  const parts = dateId.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return dateId;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + daysToAdd));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function shortDateLabel(dateId: string): string {
  const parts = dateId.split('-');
  if (parts.length !== 3) return dateId;
  return `${parts[1]}/${parts[2]}`;
}

function calcDailyOverageCost(
  reads: number,
  writes: number,
  deletes: number,
  tier: PricingTier
): number {
  const billableReads = Math.max(0, reads - tier.freeReadsPerDay);
  const billableWrites = Math.max(0, writes - tier.freeWritesPerDay);
  const billableDeletes = Math.max(0, deletes - tier.freeDeletesPerDay);

  return (
    (billableReads / 100_000) * tier.readPer100k +
    (billableWrites / 100_000) * tier.writePer100k +
    (billableDeletes / 100_000) * tier.deletePer100k
  );
}

export default function FirestoreCostProjectionChart() {
  const snapshot = useSyncExternalStore(
    subscribeFirestoreMetrics,
    getFirestoreMetricsSnapshot,
    getFirestoreMetricsSnapshot
  );

  const [region, setRegion] = useState<PricingRegionKey>('asia-southeast1');
  const [multiplier, setMultiplier] = useState<number>(1);
  const [viewMode, setViewMode] = useState<ChartViewMode>('cost');

  const tier = PRICING_TIERS[region];

  const projection = useMemo(() => {
    const history: DailyUsageEntry[] =
      snapshot.dailyHistory.length > 0
        ? snapshot.dailyHistory
        : [
            {
              dateId: snapshot.dailyDateId,
              reads: snapshot.dailyReads,
              writes: Math.max(0, snapshot.dailyWrites - snapshot.totalDeletes),
              deletes: snapshot.totalDeletes,
            },
          ];

    // Weight recent days slightly more when we have multiple days of real history
    let weightedReadsSum = 0;
    let weightedWritesSum = 0;
    let weightedDeletesSum = 0;
    let totalWeight = 0;

    history.forEach((entry, idx) => {
      const weight = idx + 1;
      const pureWrites = Math.max(0, entry.writes - entry.deletes);
      weightedReadsSum += entry.reads * weight;
      weightedWritesSum += pureWrites * weight;
      weightedDeletesSum += entry.deletes * weight;
      totalWeight += weight;
    });

    const avgDailyReads = totalWeight > 0 ? weightedReadsSum / totalWeight : 0;
    const avgDailyWrites = totalWeight > 0 ? weightedWritesSum / totalWeight : 0;
    const avgDailyDeletes = totalWeight > 0 ? weightedDeletesSum / totalWeight : 0;

    const scaledAvgReads = Math.round(avgDailyReads * multiplier);
    const scaledAvgWrites = Math.round(avgDailyWrites * multiplier);
    const scaledAvgDeletes = Math.round(avgDailyDeletes * multiplier);

    const points: ChartPoint[] = [];
    let runningCost = 0;
    let firstBillableDayIndex: number | null = null;
    const observedCount = Math.min(history.length, BILLING_DAYS);
    const recentHistory = history.slice(-observedCount);

    recentHistory.forEach((entry, idx) => {
      const pureWrites = Math.max(0, entry.writes - entry.deletes);
      const reads = Math.round(entry.reads * multiplier);
      const writes = Math.round(pureWrites * multiplier);
      const deletes = Math.round(entry.deletes * multiplier);
      const dayCost = calcDailyOverageCost(reads, writes, deletes, tier);
      runningCost += dayCost;
      if (dayCost > 0 && firstBillableDayIndex === null) {
        firstBillableDayIndex = idx + 1;
      }

      const isLastActual = idx === recentHistory.length - 1;
      points.push({
        dayLabel: shortDateLabel(entry.dateId),
        dateId: entry.dateId,
        isProjected: false,
        dailyReads: reads,
        dailyWrites: writes + deletes,
        dailyDeletes: deletes,
        dailyCost: dayCost,
        cumulativeActualCost: Number(runningCost.toFixed(4)),
        // Anchor dashed projection line smoothly at the last actual data point
        cumulativeProjectedCost: isLastActual ? Number(runningCost.toFixed(4)) : null,
      });
    });

    const lastDateId =
      recentHistory[recentHistory.length - 1]?.dateId || snapshot.dailyDateId;
    const remainingDays = Math.max(0, BILLING_DAYS - recentHistory.length);
    const projectedDailyCost = calcDailyOverageCost(
      scaledAvgReads,
      scaledAvgWrites,
      scaledAvgDeletes,
      tier
    );

    for (let i = 1; i <= remainingDays; i++) {
      const nextDateId = addDaysToDateId(lastDateId, i);
      runningCost += projectedDailyCost;
      const dayNum = recentHistory.length + i;
      if (projectedDailyCost > 0 && firstBillableDayIndex === null) {
        firstBillableDayIndex = dayNum;
      }

      points.push({
        dayLabel: shortDateLabel(nextDateId),
        dateId: nextDateId,
        isProjected: true,
        dailyReads: scaledAvgReads,
        dailyWrites: scaledAvgWrites + scaledAvgDeletes,
        dailyDeletes: scaledAvgDeletes,
        dailyCost: projectedDailyCost,
        cumulativeActualCost: null,
        cumulativeProjectedCost: Number(runningCost.toFixed(4)),
      });
    }

    const monthlyReads = scaledAvgReads * BILLING_DAYS;
    const monthlyWrites = (scaledAvgWrites + scaledAvgDeletes) * BILLING_DAYS;
    const freeMonthlyReads = tier.freeReadsPerDay * BILLING_DAYS;
    const freeMonthlyWrites = tier.freeWritesPerDay * BILLING_DAYS;
    const readQuotaPct = (monthlyReads / freeMonthlyReads) * 100;
    const writeQuotaPct = (monthlyWrites / freeMonthlyWrites) * 100;

    // Also find what multiplier would exceed the daily free read or write cap
    const maxSafeMultiplier = (() => {
      const readRoom = avgDailyReads > 0 ? tier.freeReadsPerDay / avgDailyReads : Infinity;
      const writeTotal = avgDailyWrites + avgDailyDeletes;
      const writeRoom = writeTotal > 0 ? tier.freeWritesPerDay / writeTotal : Infinity;
      const minRoom = Math.min(readRoom, writeRoom);
      return Number.isFinite(minRoom) ? minRoom : null;
    })();

    return {
      observedDays: recentHistory.length,
      avgDailyReads: scaledAvgReads,
      avgDailyWrites: scaledAvgWrites + scaledAvgDeletes,
      monthlyReads,
      monthlyWrites,
      readQuotaPct,
      writeQuotaPct,
      estimatedMonthlyCost: runningCost,
      projectedDailyCost,
      firstBillableDayIndex,
      maxSafeMultiplier,
      points,
    };
  }, [snapshot, multiplier, tier]);

  const isFreeTier = projection.estimatedMonthlyCost <= 0;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Calculator className="w-5 h-5 text-flag-600 shrink-0" />
            <h2 className="text-base font-bold text-slate-900">
              Projected Monthly Firestore Cost Estimator
            </h2>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                isFreeTier
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {isFreeTier ? 'Within Free Tier' : 'Billable Overage'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            30-day projection based on {projection.observedDays} recorded day
            {projection.observedDays === 1 ? '' : 's'} of browser read/write telemetry (weighted toward
            recent days) using Firestore Standard Edition pricing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Region Preset */}
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value as PricingRegionKey)}
            aria-label="Firestore pricing region"
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
          >
            <option value="asia-southeast1">{PRICING_TIERS['asia-southeast1'].label}</option>
            <option value="multi-region">{PRICING_TIERS['multi-region'].label}</option>
          </select>

          {/* Chart Mode Switch */}
          <div className="flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('cost')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'cost'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Est. Cost ($)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('volume')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'volume'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daily Volume
            </button>
          </div>
        </div>
      </div>

      {/* Traffic Scale Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-700">Traffic Scale Simulation:</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {MULTIPLIER_OPTIONS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMultiplier(m)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold border tabular-nums transition-colors cursor-pointer ${
                  multiplier === m
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {m}×{m === 1 ? ' Actual' : ''}
              </button>
            ))}
          </div>
        </div>
        <p className="text-[11px] text-slate-500 tabular-nums">
          Free daily cap: {tier.freeReadsPerDay.toLocaleString()} R ·{' '}
          {tier.freeWritesPerDay.toLocaleString()} W · {tier.freeDeletesPerDay.toLocaleString()} D
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">Projected 30-Day Cost</span>
            <DollarSign
              className={`w-4 h-4 ${isFreeTier ? 'text-emerald-600' : 'text-amber-600'}`}
            />
          </div>
          <p
            className={`text-2xl font-bold tabular-nums ${
              isFreeTier ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {formatUsd(projection.estimatedMonthlyCost)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {isFreeTier
              ? 'Covered by daily Always Free allowance'
              : `~${formatUsd(projection.projectedDailyCost)}/day overage rate`}
          </p>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">Projected Monthly Reads</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {formatCompactCount(projection.monthlyReads)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            ~{formatCompactCount(projection.avgDailyReads)}/day ·{' '}
            {projection.readQuotaPct < 0.1 && projection.readQuotaPct > 0
              ? '<0.1%'
              : `${projection.readQuotaPct.toFixed(projection.readQuotaPct < 10 ? 1 : 0)}%`}{' '}
            of 1.5M free
          </p>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">Projected Monthly Writes</span>
            <TrendingUp className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {formatCompactCount(projection.monthlyWrites)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            ~{formatCompactCount(projection.avgDailyWrites)}/day ·{' '}
            {projection.writeQuotaPct < 0.1 && projection.writeQuotaPct > 0
              ? '<0.1%'
              : `${projection.writeQuotaPct.toFixed(projection.writeQuotaPct < 10 ? 1 : 0)}%`}{' '}
            of 600k free
          </p>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">Free-Tier Headroom</span>
            {isFreeTier ? (
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-600" />
            )}
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {projection.maxSafeMultiplier === null
              ? '∞'
              : projection.maxSafeMultiplier >= 100
                ? `${Math.round(projection.maxSafeMultiplier)}×`
                : `${projection.maxSafeMultiplier.toFixed(1)}×`}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {projection.firstBillableDayIndex !== null
              ? `Overage starts Day ${projection.firstBillableDayIndex} at ${multiplier}×`
              : projection.maxSafeMultiplier === null
                ? 'No reads/writes recorded yet'
                : 'Traffic headroom before daily overage'}
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          {viewMode === 'cost' ? (
            <ComposedChart
              data={projection.points}
              margin={{ top: 12, right: 16, left: 4, bottom: 4 }}
            >
              <defs>
                <linearGradient id="costActualGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="costProjectedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#d97706" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="#d97706" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="dayLabel"
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickLine={false}
                axisLine={{ stroke: '#e2e8f0' }}
                minTickGap={24}
              />
              <YAxis
                tickFormatter={(v: number) => formatUsd(v)}
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickLine={false}
                axisLine={false}
                width={58}
                domain={[0, (max: number) => (max <= 0 ? 1 : Number((max * 1.15).toFixed(2)))]}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const pt = payload[0].payload as ChartPoint;
                  return (
                    <div className="bg-slate-900 text-white rounded-lg p-3 shadow-lg text-xs space-y-1 border border-slate-700">
                      <p className="font-bold flex items-center justify-between gap-4">
                        <span className="font-mono">{pt.dateId}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                            pt.isProjected
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-emerald-500/20 text-emerald-300'
                          }`}
                        >
                          {pt.isProjected ? 'Projected' : 'Recorded'}
                        </span>
                      </p>
                      <div className="pt-1 space-y-0.5 tabular-nums text-slate-200">
                        <p className="flex justify-between gap-4">
                          <span className="text-slate-400">Cumulative Est.:</span>
                          <span className="font-semibold text-white">
                            {formatUsd(
                              pt.cumulativeActualCost ?? pt.cumulativeProjectedCost ?? 0
                            )}
                          </span>
                        </p>
                        <p className="flex justify-between gap-4">
                          <span className="text-slate-400">Day Overage:</span>
                          <span>{formatUsd(pt.dailyCost)}</span>
                        </p>
                        <p className="flex justify-between gap-4">
                          <span className="text-slate-400">Reads:</span>
                          <span className="text-blue-300">{pt.dailyReads.toLocaleString()}</span>
                        </p>
                        <p className="flex justify-between gap-4">
                          <span className="text-slate-400">Writes &amp; Deletes:</span>
                          <span className="text-amber-300">{pt.dailyWrites.toLocaleString()}</span>
                        </p>
                      </div>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="cumulativeActualCost"
                name="Recorded Cost"
                stroke="#059669"
                strokeWidth={2.5}
                fill="url(#costActualGrad)"
                connectNulls={false}
                dot={{ r: 3, fill: '#059669', strokeWidth: 0 }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="cumulativeProjectedCost"
                name="Projected Cost"
                stroke="#d97706"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                connectNulls={false}
                dot={false}
                activeDot={{ r: 5, fill: '#d97706' }}
              />
            </ComposedChart>
          ) : (
            <ComposedChart
              data={projection.points}
              margin={{ top: 12, right: 16, left: 4, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="dayLabel"
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickLine={false}
                axisLine={{ stroke: '#e2e8f0' }}
                minTickGap={24}
              />
              <YAxis
                tickFormatter={(v: number) => formatCompactCount(v)}
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickLine={false}
                axisLine={false}
                width={52}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const pt = payload[0].payload as ChartPoint;
                  return (
                    <div className="bg-slate-900 text-white rounded-lg p-3 shadow-lg text-xs space-y-1 border border-slate-700">
                      <p className="font-bold flex items-center justify-between gap-4">
                        <span className="font-mono">{pt.dateId}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                            pt.isProjected
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-blue-500/20 text-blue-300'
                          }`}
                        >
                          {pt.isProjected ? 'Projected' : 'Recorded'}
                        </span>
                      </p>
                      <div className="pt-1 space-y-0.5 tabular-nums">
                        <p className="flex justify-between gap-4">
                          <span className="text-slate-400">Reads:</span>
                          <span className="text-blue-300 font-semibold">
                            {pt.dailyReads.toLocaleString()}
                          </span>
                        </p>
                        <p className="flex justify-between gap-4">
                          <span className="text-slate-400">Writes &amp; Deletes:</span>
                          <span className="text-amber-300 font-semibold">
                            {pt.dailyWrites.toLocaleString()}
                          </span>
                        </p>
                        <p className="flex justify-between gap-4">
                          <span className="text-slate-400">Est. Day Cost:</span>
                          <span className="text-white font-semibold">
                            {formatUsd(pt.dailyCost)}
                          </span>
                        </p>
                      </div>
                    </div>
                  );
                }}
              />
              <ReferenceLine
                y={tier.freeReadsPerDay}
                stroke="#dc2626"
                strokeDasharray="4 4"
                label={{
                  value: '50k Free Read Cap',
                  position: 'insideTopRight',
                  fill: '#dc2626',
                  fontSize: 10,
                  fontWeight: 600,
                }}
              />
              <Bar
                dataKey="dailyReads"
                name="Reads"
                fill="#3b82f6"
                radius={[3, 3, 0, 0]}
                maxBarSize={18}
              />
              <Bar
                dataKey="dailyWrites"
                name="Writes & Deletes"
                fill="#f59e0b"
                radius={[3, 3, 0, 0]}
                maxBarSize={18}
              />
            </ComposedChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Legend + Honest Scope Note */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-100 text-[11px] text-slate-500">
        <div className="flex flex-wrap items-center gap-4">
          {viewMode === 'cost' ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-emerald-600 rounded-full" /> Recorded Cumulative Cost
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-amber-600" /> Projected
                30-Day Trend
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-blue-500" /> Daily Reads
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" /> Daily Writes &amp; Deletes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-red-600" /> 50k Free
                Read Cap
              </span>
            </>
          )}
        </div>
        <span>
          Rates: {formatUsd(tier.readPer100k)}/100k R · {formatUsd(tier.writePer100k)}/100k W ·{' '}
          {formatUsd(tier.deletePer100k)}/100k D (excludes storage &amp; egress)
        </span>
      </div>
    </div>
  );
}
