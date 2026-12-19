import React, { useMemo, useState } from 'react';
import { BarChart3, Radar } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber, translateFormat } from '../i18n/translations';
import { getPlayerRoleCategory } from '../services/players';
import { Player } from '../types/player';
import {
  BreakdownMetric,
  getBreakdownMetricValue,
  getFormatBreakdown,
  VisualFormatScope,
} from '../utils/careerVisuals';
import ImpactRadarChart from './ImpactRadarChart';

interface PlayerCareerChartsProps {
  player: Player;
}

const FORMAT_COLORS: Record<'test' | 'odi' | 't20i', { bar: string; dot: string; label: string }> = {
  test: {
    bar: 'bg-[#006a4e] dark:bg-emerald-500',
    dot: 'bg-[#006a4e] dark:bg-emerald-400',
    label: 'text-[#006a4e] dark:text-emerald-400',
  },
  odi: {
    bar: 'bg-amber-500 dark:bg-amber-400',
    dot: 'bg-amber-500 dark:bg-amber-400',
    label: 'text-amber-600 dark:text-amber-400',
  },
  t20i: {
    bar: 'bg-[#f42a41] dark:bg-rose-500',
    dot: 'bg-[#f42a41] dark:bg-rose-400',
    label: 'text-[#f42a41] dark:text-rose-400',
  },
};

export default function PlayerCareerCharts({ player }: PlayerCareerChartsProps) {
  const { lang, t } = useLanguage();
  const breakdown = useMemo(() => getFormatBreakdown(player), [player]);
  const playedFormats = useMemo(() => breakdown.filter((b) => b.hasPlayed), [breakdown]);

  const defaultMetric: BreakdownMetric = useMemo(() => {
    const roleCat = getPlayerRoleCategory(player.role);
    const totalWickets = breakdown.reduce((sum, b) => sum + b.wickets, 0);
    const totalRuns = breakdown.reduce((sum, b) => sum + b.runs, 0);
    if (roleCat === 'Bowler' && totalWickets > 0) return 'wickets';
    if (totalRuns === 0 && totalWickets > 0) return 'wickets';
    if (totalRuns === 0 && totalWickets === 0) return 'matches';
    return 'runs';
  }, [player.role, breakdown]);

  const [metric, setMetric] = useState<BreakdownMetric>(defaultMetric);
  const [radarScope, setRadarScope] = useState<VisualFormatScope>('All');

  const availableRadarScopes = useMemo<VisualFormatScope[]>(() => {
    const list: VisualFormatScope[] = [];
    if (playedFormats.length > 1) list.push('All');
    playedFormats.forEach((f) => list.push(f.format));
    return list;
  }, [playedFormats]);

  const effectiveRadarScope: VisualFormatScope = availableRadarScopes.includes(radarScope)
    ? radarScope
    : availableRadarScopes[0] || 'All';

  if (playedFormats.length === 0) {
    return null;
  }

  const metricTabs: Array<{ key: BreakdownMetric; label: string }> = [
    { key: 'runs', label: t.charts.metricRuns },
    { key: 'wickets', label: t.charts.metricWickets },
    { key: 'matches', label: t.charts.metricMatches },
    { key: 'milestones', label: t.charts.metricMilestones },
  ];

  const values = breakdown.map((entry) => ({
    ...entry,
    val: getBreakdownMetricValue(entry, metric),
  }));
  const totalForMetric = values.reduce((sum, item) => sum + item.val, 0);
  const maxForMetric = Math.max(...values.map((item) => item.val), 1);

  return (
    <section
      aria-labelledby="player-career-charts-heading"
      className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800"
    >
      <div className="mb-6">
        <h2
          id="player-career-charts-heading"
          className="text-2xl font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2.5"
        >
          <BarChart3 className="w-6 h-6 text-flag-500 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{t.charts.careerAnalyticsTitle}</span>
        </h2>
        <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
          {t.charts.careerAnalyticsSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 items-stretch">
        {/* Left: Format Breakdown Chart */}
        <div className="flex flex-col justify-between border border-gray-100 dark:border-slate-800 rounded-2xl p-5 bg-gray-50/40 dark:bg-slate-800/30">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-slate-100">
                  {t.charts.formatBreakdownTitle}
                </h3>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                  {t.charts.formatBreakdownSubtitle}
                </p>
              </div>
            </div>

            {/* Metric Switcher */}
            <div
              role="tablist"
              aria-label={t.charts.formatBreakdownTitle}
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-gray-100 dark:bg-slate-800 mb-6"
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

            {/* Vertical Column Breakdown */}
            {totalForMetric > 0 ? (
              <div className="space-y-5">
                <div className="grid grid-cols-3 gap-4 items-end h-44 pt-6 pb-1 px-2 border-b border-gray-200 dark:border-slate-700/80">
                  {values.map((item) => {
                    const heightPct = item.val > 0 ? Math.max(8, (item.val / maxForMetric) * 100) : 0;
                    const sharePct = totalForMetric > 0 ? Math.round((item.val / totalForMetric) * 100) : 0;
                    const colors = FORMAT_COLORS[item.key];

                    return (
                      <div key={item.key} className="flex flex-col items-center justify-end h-full">
                        <span
                          className={`text-xs sm:text-sm font-black tabular-nums mb-1.5 ${
                            item.val > 0
                              ? 'text-gray-900 dark:text-slate-100'
                              : 'text-gray-300 dark:text-slate-600'
                          }`}
                        >
                          {item.val > 0 ? formatNumber(item.val, lang) : '—'}
                        </span>
                        <div className="w-full max-w-[68px] h-28 bg-gray-100/90 dark:bg-slate-800 rounded-t-lg flex items-end overflow-hidden">
                          <div
                            className={`w-full rounded-t-lg transition-all duration-300 ${colors.bar}`}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <div className="mt-2 text-center">
                          <p className={`text-xs font-bold ${item.hasPlayed ? colors.label : 'text-gray-400 dark:text-slate-500'}`}>
                            {translateFormat(item.format, lang)}
                          </p>
                          <p className="text-[11px] font-medium text-gray-500 dark:text-slate-400 tabular-nums">
                            {formatNumber(sharePct, lang)}%
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Stacked Proportional Format Share Strip */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-gray-500 dark:text-slate-400">
                      {t.charts.formatShareLabel}
                    </span>
                    <span className="font-bold text-gray-900 dark:text-slate-100 tabular-nums">
                      {formatNumber(totalForMetric, lang)}{' '}
                      {metricTabs.find((m) => m.key === metric)?.label}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full overflow-hidden bg-gray-200 dark:bg-slate-800 flex">
                    {values.map((item) => {
                      if (item.val <= 0) return null;
                      const pct = (item.val / totalForMetric) * 100;
                      return (
                        <div
                          key={item.key}
                          className={`h-full transition-all duration-300 ${FORMAT_COLORS[item.key].bar}`}
                          style={{ width: `${pct}%` }}
                          title={`${translateFormat(item.format, lang)}: ${formatNumber(item.val, lang)}`}
                        />
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-slate-400 tabular-nums">
                    {values
                      .filter((v) => v.hasPlayed)
                      .map((v) => (
                        <span key={v.key} className="inline-flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-xs ${FORMAT_COLORS[v.key].dot}`} aria-hidden="true" />
                          <span>
                            {translateFormat(v.format, lang)}: {formatNumber(v.val, lang)}
                          </span>
                        </span>
                      ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-44 flex items-center justify-center text-sm text-gray-400 dark:text-slate-500">
                {t.charts.noFormatData}
              </div>
            )}
          </div>
        </div>

        {/* Right: Career Impact Radar */}
        <div className="flex flex-col border border-gray-100 dark:border-slate-800 rounded-2xl p-5 bg-gray-50/40 dark:bg-slate-800/30">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2">
                <Radar className="w-4 h-4 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
                <span>{t.charts.impactRadarTitle}</span>
              </h3>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                {t.charts.impactRadarSubtitle}
              </p>
            </div>

            {availableRadarScopes.length > 1 && (
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-gray-100 dark:bg-slate-800">
                {availableRadarScopes.map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setRadarScope(sc)}
                    aria-pressed={effectiveRadarScope === sc}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      effectiveRadarScope === sc
                        ? 'bg-flag-500 text-white'
                        : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {translateFormat(sc, lang)}
                  </button>
                ))}
              </div>
            )}
          </div>

          <ImpactRadarChart
            series={[{ slot: 'A', player }]}
            scope={effectiveRadarScope}
            compact
          />
        </div>
      </div>
    </section>
  );
}
