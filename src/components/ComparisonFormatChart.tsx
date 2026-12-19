import React, { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber, getLocalizedPlayerName, translateFormat } from '../i18n/translations';
import { IntlFormatKey } from '../services/players';
import { Player } from '../types/player';
import {
  BreakdownMetric,
  getBreakdownMetricValue,
  getFormatBreakdown,
} from '../utils/careerVisuals';

export interface ComparisonSeriesItem {
  slot: 'A' | 'B' | 'C';
  player: Player;
}

interface ComparisonFormatChartProps {
  series: ComparisonSeriesItem[];
}

const SLOT_BAR_COLORS: Record<'A' | 'B' | 'C', { bar: string; swatch: string; text: string }> = {
  A: {
    bar: 'bg-[#006a4e] dark:bg-emerald-400',
    swatch: 'bg-[#006a4e] dark:bg-emerald-400',
    text: 'text-[#006a4e] dark:text-emerald-400',
  },
  B: {
    bar: 'bg-[#f42a41] dark:bg-rose-400',
    swatch: 'bg-[#f42a41] dark:bg-rose-400',
    text: 'text-[#f42a41] dark:text-rose-400',
  },
  C: {
    bar: 'bg-amber-500 dark:bg-amber-400',
    swatch: 'bg-amber-500 dark:bg-amber-400',
    text: 'text-amber-600 dark:text-amber-400',
  },
};

const FORMAT_SPECS: Array<{ key: IntlFormatKey; label: 'Test' | 'ODI' | 'T20I' }> = [
  { key: 'test', label: 'Test' },
  { key: 'odi', label: 'ODI' },
  { key: 't20i', label: 'T20I' },
];

export default function ComparisonFormatChart({ series }: ComparisonFormatChartProps) {
  const { lang, t } = useLanguage();
  const [metric, setMetric] = useState<BreakdownMetric>('runs');
  const [focusedFormat, setFocusedFormat] = useState<IntlFormatKey>('odi');

  const metricTabs: Array<{ key: BreakdownMetric; label: string }> = [
    { key: 'runs', label: t.charts.metricRuns },
    { key: 'wickets', label: t.charts.metricWickets },
    { key: 'matches', label: t.charts.metricMatches },
    { key: 'milestones', label: t.charts.metricMilestones },
  ];

  const seriesBreakdowns = useMemo(
    () =>
      series.map((item) => ({
        ...item,
        entries: getFormatBreakdown(item.player),
      })),
    [series]
  );

  // Only show formats where at least one selected player has appearances (or all 3 if none)
  const visibleFormats = useMemo(() => {
    const active = FORMAT_SPECS.filter((spec) =>
      seriesBreakdowns.some(
        (sb) => sb.entries.find((e) => e.key === spec.key)?.hasPlayed
      )
    );
    return active.length > 0 ? active : FORMAT_SPECS;
  }, [seriesBreakdowns]);

  const effectiveFocusedFormat: IntlFormatKey = visibleFormats.some((f) => f.key === focusedFormat)
    ? focusedFormat
    : visibleFormats[0].key;

  const { maxVal, hasAnyData } = useMemo(() => {
    let max = 0;
    seriesBreakdowns.forEach((sb) => {
      visibleFormats.forEach((fmt) => {
        const entry = sb.entries.find((e) => e.key === fmt.key);
        if (entry) {
          const val = getBreakdownMetricValue(entry, metric);
          if (val > max) max = val;
        }
      });
    });
    return { maxVal: Math.max(max, 1), hasAnyData: max > 0 };
  }, [seriesBreakdowns, visibleFormats, metric]);

  return (
    <div className="flex flex-col h-full justify-between">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
              <span>{t.charts.formatBreakdownTitle}</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
              {t.charts.formatBreakdownSubtitle}
            </p>
          </div>
        </div>

        {/* Metric Tabs */}
        <div
          role="tablist"
          aria-label={t.charts.formatBreakdownTitle}
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-gray-100 dark:bg-slate-800 mb-4"
        >
          {metricTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={metric === tab.key}
              onClick={() => setMetric(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                metric === tab.key
                  ? 'bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 shadow-xs'
                  : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mb-5 text-xs">
          {seriesBreakdowns.map(({ slot, player }) => (
            <div key={player.id} className="inline-flex items-center gap-1.5 min-w-0">
              <span
                className={`w-2.5 h-2.5 rounded-xs shrink-0 ${SLOT_BAR_COLORS[slot].swatch}`}
                aria-hidden="true"
              />
              <span className="font-bold text-gray-800 dark:text-slate-200 truncate">
                {getLocalizedPlayerName(player, lang, 'short')}
              </span>
            </div>
          ))}
        </div>

        {/* Grouped Column Chart */}
        {hasAnyData ? (
          <div className="relative pt-4 pb-2">
            {/* Subtle horizontal reference lines */}
            <div className="relative h-48 flex items-end justify-around gap-3 sm:gap-6 px-2 border-b border-gray-200 dark:border-slate-700/80">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-gray-200/80 dark:border-slate-700/60"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-gray-200/80 dark:border-slate-700/60"
              />

              {visibleFormats.map((fmt) => {
                const isSelected = effectiveFocusedFormat === fmt.key;
                return (
                  <button
                    key={fmt.key}
                    type="button"
                    onMouseEnter={() => setFocusedFormat(fmt.key)}
                    onClick={() => setFocusedFormat(fmt.key)}
                    className={`flex-1 max-w-[160px] h-full flex flex-col justify-end items-center rounded-t-xl px-1.5 pt-2 transition-colors cursor-pointer ${
                      isSelected ? 'bg-gray-100/70 dark:bg-slate-800/50' : 'hover:bg-gray-50 dark:hover:bg-slate-800/30'
                    }`}
                  >
                    <div className="w-full h-36 flex items-end justify-center gap-1.5 sm:gap-2">
                      {seriesBreakdowns.map(({ slot, player, entries }) => {
                        const entry = entries.find((e) => e.key === fmt.key);
                        const val = entry ? getBreakdownMetricValue(entry, metric) : 0;
                        const heightPct = val > 0 ? Math.max(6, (val / maxVal) * 100) : 0;
                        const colors = SLOT_BAR_COLORS[slot];
                        return (
                          <div
                            key={player.id}
                            className="flex-1 max-w-[34px] h-full flex flex-col justify-end items-center"
                          >
                            <span className="text-[10px] font-bold text-gray-600 dark:text-slate-300 tabular-nums mb-1 leading-none">
                              {val > 0 ? formatNumber(val, lang) : ''}
                            </span>
                            <div className="w-full h-28 flex items-end bg-gray-200/50 dark:bg-slate-800/80 rounded-t-md overflow-hidden">
                              <div
                                className={`w-full rounded-t-md transition-all duration-300 ${colors.bar}`}
                                style={{ height: `${heightPct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Format Axis Labels */}
            <div className="flex items-center justify-around gap-3 sm:gap-6 px-2 mt-2">
              {visibleFormats.map((fmt) => {
                const isSelected = effectiveFocusedFormat === fmt.key;
                return (
                  <button
                    key={fmt.key}
                    type="button"
                    onClick={() => setFocusedFormat(fmt.key)}
                    className={`flex-1 max-w-[160px] text-center text-xs font-bold py-1 rounded-md transition-colors cursor-pointer ${
                      isSelected
                        ? 'text-flag-500 dark:text-emerald-400'
                        : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {translateFormat(fmt.label, lang)}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="h-48 flex items-center justify-center text-sm text-gray-400 dark:text-slate-500">
            {t.charts.noFormatData}
          </div>
        )}
      </div>

      {/* Focused Format Breakdown Strip */}
      <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800">
        <div className="bg-gray-50/90 dark:bg-slate-800/60 rounded-xl px-3.5 py-2.5 border border-gray-100 dark:border-slate-700/70">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-bold text-gray-500 dark:text-slate-400">
              {translateFormat(
                visibleFormats.find((f) => f.key === effectiveFocusedFormat)?.label || 'ODI',
                lang
              )}{' '}
              · {metricTabs.find((m) => m.key === metric)?.label}
            </span>
          </div>
          <div className="space-y-1.5">
            {seriesBreakdowns.map(({ slot, player, entries }) => {
              const entry = entries.find((e) => e.key === effectiveFocusedFormat);
              const val = entry ? getBreakdownMetricValue(entry, metric) : 0;
              const matches = entry?.matches || 0;
              const colors = SLOT_BAR_COLORS[slot];
              return (
                <div
                  key={player.id}
                  className="flex items-center justify-between gap-3 text-xs tabular-nums"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2 h-2 rounded-xs shrink-0 ${colors.swatch}`} aria-hidden="true" />
                    <span className="font-semibold text-gray-800 dark:text-slate-200 truncate">
                      {getLocalizedPlayerName(player, lang, 'short')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-[11px] text-gray-400 dark:text-slate-500">
                      {matches > 0 ? `${formatNumber(matches, lang)} ${t.charts.matchesUnit}` : '—'}
                    </span>
                    <span className={`font-black w-16 text-right ${colors.text}`}>
                      {val > 0 ? formatNumber(val, lang) : '—'}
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
