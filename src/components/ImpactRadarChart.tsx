import React, { useMemo, useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { formatDecimal, formatNumber, getLocalizedPlayerName } from '../i18n/translations';
import { Player } from '../types/player';
import {
  computeImpactRadar,
  PlayerRadarProfile,
  RadarAxisKey,
  RadarAxisPoint,
  VisualFormatScope,
} from '../utils/careerVisuals';

export interface RadarSeriesInput {
  slot: 'A' | 'B' | 'C';
  player: Player;
}

interface ImpactRadarChartProps {
  series: RadarSeriesInput[];
  scope: VisualFormatScope;
  compact?: boolean;
}

const SLOT_STYLES: Record<
  'A' | 'B' | 'C',
  {
    polygon: string;
    dot: string;
    swatch: string;
    text: string;
    dashArray?: string;
  }
> = {
  A: {
    polygon:
      'fill-[#006a4e]/20 dark:fill-emerald-400/20 stroke-[#006a4e] dark:stroke-emerald-400',
    dot: 'fill-[#006a4e] dark:fill-emerald-400 stroke-white dark:stroke-slate-900',
    swatch: 'bg-[#006a4e] dark:bg-emerald-400',
    text: 'text-[#006a4e] dark:text-emerald-400',
  },
  B: {
    polygon: 'fill-[#f42a41]/18 dark:fill-rose-400/20 stroke-[#f42a41] dark:stroke-rose-400',
    dot: 'fill-[#f42a41] dark:fill-rose-400 stroke-white dark:stroke-slate-900',
    swatch: 'bg-[#f42a41] dark:bg-rose-400',
    text: 'text-[#f42a41] dark:text-rose-400',
    dashArray: '5 3',
  },
  C: {
    polygon: 'fill-amber-500/20 dark:fill-amber-400/20 stroke-amber-600 dark:stroke-amber-400',
    dot: 'fill-amber-600 dark:fill-amber-400 stroke-white dark:stroke-slate-900',
    swatch: 'bg-amber-600 dark:bg-amber-400',
    text: 'text-amber-600 dark:text-amber-400',
    dashArray: '2 2',
  },
};

const AXIS_ORDER: RadarAxisKey[] = [
  'longevity',
  'runOutput',
  'consistency',
  'scoringPace',
  'milestones',
  'bowling',
];

const CX = 180;
const CY = 152;
const MAX_R = 96;
const RING_LEVELS = [25, 50, 75, 100];

function polarToCartesian(index: number, radius: number): { x: number; y: number } {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / AXIS_ORDER.length;
  return {
    x: CX + radius * Math.cos(angle),
    y: CY + radius * Math.sin(angle),
  };
}

function buildPolygonPoints(scores: number[]): string {
  return scores
    .map((score, i) => {
      const r = (Math.max(0, Math.min(100, score)) / 100) * MAX_R;
      const pt = polarToCartesian(i, r);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');
}

export default function ImpactRadarChart({
  series,
  scope,
  compact = false,
}: ImpactRadarChartProps) {
  const { lang, t } = useLanguage();
  const [activeAxis, setActiveAxis] = useState<RadarAxisKey>('runOutput');

  const axisLabels: Record<RadarAxisKey, string> = {
    longevity: t.charts.axisLongevity,
    runOutput: t.charts.axisRunOutput,
    consistency: t.charts.axisConsistency,
    scoringPace: t.charts.axisScoringPace,
    milestones: t.charts.axisMilestones,
    bowling: t.charts.axisBowling,
  };

  // When comparing players across divisions, keep a consistent benchmark tier (men unless all are women)
  const sharedDivision = useMemo(() => {
    if (series.length <= 1) return undefined;
    const allWomen = series.every((s) => s.player.division === 'women');
    return allWomen ? 'women' : 'men';
  }, [series]);

  const profiles = useMemo<Array<{ slot: 'A' | 'B' | 'C'; player: Player; profile: PlayerRadarProfile }>>(
    () =>
      series.map((item) => ({
        slot: item.slot,
        player: item.player,
        profile: computeImpactRadar(item.player, scope, sharedDivision),
      })),
    [series, scope, sharedDivision]
  );

  const formatRawAxis = (point: RadarAxisPoint): string => {
    switch (point.key) {
      case 'longevity':
        return point.rawPrimary && point.rawPrimary > 0
          ? `${formatNumber(point.rawPrimary, lang)} ${t.charts.matchesUnit}`
          : '—';
      case 'runOutput':
        return point.rawPrimary && point.rawPrimary > 0
          ? `${formatNumber(point.rawPrimary, lang)} ${t.charts.runsUnit}`
          : '—';
      case 'consistency':
        return typeof point.rawPrimary === 'number' && point.rawPrimary > 0
          ? `${formatDecimal(point.rawPrimary, lang, 2)} ${t.charts.avgUnit}`
          : '—';
      case 'scoringPace':
        return typeof point.rawPrimary === 'number' && point.rawPrimary > 0
          ? `${formatDecimal(point.rawPrimary, lang, 1)} ${t.charts.srUnit}`
          : '—';
      case 'milestones': {
        const hundreds = point.rawPrimary || 0;
        const secondary = point.rawSecondary || 0;
        if (hundreds === 0 && secondary === 0) return '—';
        return `${formatNumber(hundreds, lang)} ${t.charts.centuriesLabel} · ${formatNumber(secondary, lang)} ${t.charts.fiftiesPlusFiveW}`;
      }
      case 'bowling': {
        const wickets = point.rawPrimary || 0;
        if (wickets === 0) return '—';
        const econ =
          typeof point.rawSecondary === 'number' && point.rawSecondary > 0
            ? ` · ${formatDecimal(point.rawSecondary, lang, 2)} ${t.charts.econUnit}`
            : '';
        return `${formatNumber(wickets, lang)} ${t.charts.wicketsUnit}${econ}`;
      }
    }
  };

  const activeAxisIndex = AXIS_ORDER.indexOf(activeAxis);

  return (
    <div className="flex flex-col h-full">
      {/* Legend (shown for multi-player comparisons) */}
      {profiles.length > 1 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mb-2 text-xs">
          {profiles.map(({ slot, player }) => {
            const style = SLOT_STYLES[slot];
            return (
              <div key={player.id} className="inline-flex items-center gap-1.5 min-w-0">
                <span className={`w-2.5 h-2.5 rounded-xs shrink-0 ${style.swatch}`} aria-hidden="true" />
                <span className="font-bold text-gray-800 dark:text-slate-200 truncate">
                  {getLocalizedPlayerName(player, lang, 'short')}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Hexagonal SVG Radar */}
      <div className="w-full flex items-center justify-center">
        <svg
          viewBox="0 0 360 304"
          className={`w-full ${compact ? 'max-w-[330px]' : 'max-w-[360px]'} h-auto select-none`}
          role="img"
          aria-label={t.charts.impactRadarTitle}
        >
          <title>{t.charts.impactRadarTitle}</title>

          {/* Concentric Hexagonal Rings */}
          {RING_LEVELS.map((level) => {
            const r = (level / 100) * MAX_R;
            const ringPts = AXIS_ORDER.map((_, idx) => {
              const p = polarToCartesian(idx, r);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            }).join(' ');
            return (
              <polygon
                key={level}
                points={ringPts}
                className="fill-none stroke-gray-200 dark:stroke-slate-700/80"
                strokeWidth={level === 100 ? 1.2 : 0.85}
                strokeDasharray={level === 50 ? '2 2' : undefined}
              />
            );
          })}

          {/* Axis Spokes */}
          {AXIS_ORDER.map((axisKey, idx) => {
            const outer = polarToCartesian(idx, MAX_R);
            const isSelected = idx === activeAxisIndex;
            return (
              <line
                key={axisKey}
                x1={CX}
                y1={CY}
                x2={outer.x}
                y2={outer.y}
                className={
                  isSelected
                    ? 'stroke-flag-500 dark:stroke-emerald-400'
                    : 'stroke-gray-200 dark:stroke-slate-700/80'
                }
                strokeWidth={isSelected ? 1.5 : 0.9}
              />
            );
          })}

          {/* Ring scale marker (50 / 100) */}
          <text
            x={CX + 4}
            y={CY - MAX_R * 0.5 + 3}
            className="fill-gray-400 dark:fill-slate-500 text-[8px] font-semibold tabular-nums"
          >
            {formatNumber(50, lang)}
          </text>
          <text
            x={CX + 4}
            y={CY - MAX_R + 9}
            className="fill-gray-400 dark:fill-slate-500 text-[8px] font-semibold tabular-nums"
          >
            {formatNumber(100, lang)}
          </text>

          {/* Player Polygons */}
          {profiles.map(({ slot, player, profile }) => {
            if (!profile.hasStats) return null;
            const style = SLOT_STYLES[slot];
            const scores = AXIS_ORDER.map(
              (k) => profile.axes.find((a) => a.key === k)?.score ?? 0
            );
            const pointsStr = buildPolygonPoints(scores);

            return (
              <g key={player.id}>
                <polygon
                  points={pointsStr}
                  className={`${style.polygon} transition-all duration-300`}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeDasharray={style.dashArray}
                />
                {scores.map((score, idx) => {
                  const axisKey = AXIS_ORDER[idx];
                  const r = (score / 100) * MAX_R;
                  const pt = polarToCartesian(idx, r);
                  const isFocused = axisKey === activeAxis;
                  const radius = isFocused ? 4.8 : 3.4;

                  if (slot === 'B') {
                    // Diamond marker for Player B (distinct shape for color-blind accessibility)
                    const d = radius + 0.8;
                    return (
                      <polygon
                        key={axisKey}
                        points={`${pt.x},${pt.y - d} ${pt.x + d},${pt.y} ${pt.x},${pt.y + d} ${pt.x - d},${pt.y}`}
                        className={`${style.dot} cursor-pointer transition-all duration-200`}
                        strokeWidth={1.5}
                        onMouseEnter={() => setActiveAxis(axisKey)}
                        onClick={() => setActiveAxis(axisKey)}
                      />
                    );
                  }

                  if (slot === 'C') {
                    // Square marker for Player C
                    const half = radius;
                    return (
                      <rect
                        key={axisKey}
                        x={pt.x - half}
                        y={pt.y - half}
                        width={half * 2}
                        height={half * 2}
                        rx={1}
                        className={`${style.dot} cursor-pointer transition-all duration-200`}
                        strokeWidth={1.5}
                        onMouseEnter={() => setActiveAxis(axisKey)}
                        onClick={() => setActiveAxis(axisKey)}
                      />
                    );
                  }

                  return (
                    <circle
                      key={axisKey}
                      cx={pt.x}
                      cy={pt.y}
                      r={radius}
                      className={`${style.dot} cursor-pointer transition-all duration-200`}
                      strokeWidth={1.5}
                      onMouseEnter={() => setActiveAxis(axisKey)}
                      onClick={() => setActiveAxis(axisKey)}
                    />
                  );
                })}
              </g>
            );
          })}

          {/* Interactive Axis Labels */}
          {AXIS_ORDER.map((axisKey, idx) => {
            const labelPt = polarToCartesian(idx, MAX_R + 24);
            const isSelected = axisKey === activeAxis;
            let textAnchor: 'middle' | 'start' | 'end' = 'middle';
            let dx = 0;
            let dy = 4;
            if (idx === 0) {
              dy = -2;
            } else if (idx === 3) {
              dy = 10;
            } else if (idx === 1 || idx === 2) {
              textAnchor = 'start';
              dx = -2;
            } else {
              textAnchor = 'end';
              dx = 2;
            }

            return (
              <g
                key={axisKey}
                onMouseEnter={() => setActiveAxis(axisKey)}
                onClick={() => setActiveAxis(axisKey)}
                className="cursor-pointer"
              >
                <text
                  x={labelPt.x + dx}
                  y={labelPt.y + dy}
                  textAnchor={textAnchor}
                  className={`text-[10.5px] font-bold transition-colors ${
                    isSelected
                      ? 'fill-[#006a4e] dark:fill-emerald-400'
                      : 'fill-gray-600 dark:fill-slate-300 hover:fill-gray-900 dark:hover:fill-white'
                  }`}
                >
                  {axisLabels[axisKey]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive Axis Inspector (Real Numbers Readout) */}
      <div className="mt-auto pt-3 border-t border-gray-100 dark:border-slate-800 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {AXIS_ORDER.map((axisKey) => (
              <button
                key={axisKey}
                type="button"
                onClick={() => setActiveAxis(axisKey)}
                aria-pressed={activeAxis === axisKey}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeAxis === axisKey
                    ? 'bg-flag-500 text-white'
                    : 'text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-slate-100'
                }`}
              >
                {axisLabels[axisKey]}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-gray-50/90 dark:bg-slate-800/60 rounded-xl px-3.5 py-2.5 border border-gray-100 dark:border-slate-700/70">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-bold text-gray-500 dark:text-slate-400">
              {axisLabels[activeAxis]}
            </span>
            <span className="text-[10px] text-gray-400 dark:text-slate-500">
              {t.charts.benchmarkNote}
            </span>
          </div>

          <div className="space-y-1.5">
            {profiles.map(({ slot, player, profile }) => {
              const point = profile.axes.find((a) => a.key === activeAxis);
              if (!point) return null;
              const style = SLOT_STYLES[slot];

              return (
                <div
                  key={player.id}
                  className="flex items-center justify-between gap-3 text-xs tabular-nums"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2 h-2 rounded-xs shrink-0 ${style.swatch}`} aria-hidden="true" />
                    <span className="font-semibold text-gray-800 dark:text-slate-200 truncate">
                      {getLocalizedPlayerName(player, lang, 'short')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-bold text-gray-900 dark:text-slate-100">
                      {formatRawAxis(point)}
                    </span>
                    <span className={`text-[11px] font-black w-11 text-right ${style.text}`}>
                      {formatNumber(point.score, lang)}/100
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
