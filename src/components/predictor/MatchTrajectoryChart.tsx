import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RivalryDossier } from '../../data/rivalries';
import { useLanguage } from '../../contexts/LanguageContext';
import { useTheme } from '../../contexts/ThemeContext';
import { formatNumber } from '../../i18n/translations';
import {
  MonteCarloSummary,
  PredictionSummary,
  SimulatedMatchResult,
} from '../../utils/matchSimulator';

type ChartTab = 'trajectory' | 'distribution' | 'toss';

interface MatchTrajectoryChartProps {
  prediction: PredictionSummary;
  monteCarlo: MonteCarloSummary;
  latestMatch: SimulatedMatchResult;
  opponent: RivalryDossier;
}

export default function MatchTrajectoryChart({
  prediction,
  monteCarlo,
  latestMatch,
  opponent,
}: MatchTrajectoryChartProps) {
  const [activeTab, setActiveTab] = useState<ChartTab>('trajectory');
  const { lang } = useLanguage();
  const { resolvedTheme } = useTheme();
  const isBn = lang === 'bn';
  const isDark = resolvedTheme === 'dark';

  const bdName = isBn ? 'বাংলাদেশ' : 'Bangladesh';
  const oppName = isBn ? opponent.opponentBn : opponent.opponentEn;
  const firstLabel = latestMatch.firstBattingTeam === 'bangladesh' ? bdName : oppName;
  const secondLabel = latestMatch.firstBattingTeam === 'bangladesh' ? oppName : bdName;

  const gridStroke = isDark ? '#1e293b' : '#e2e8f0';
  const tickFill = isDark ? '#94a3b8' : '#64748b';
  const tooltipBg = isDark ? '#0f172a' : '#ffffff';
  const tooltipBorder = isDark ? '#334155' : '#cbd5e1';
  const tooltipText = isDark ? '#f1f5f9' : '#0f172a';

  const tossMatrixData = [
    {
      name: isBn ? 'আগে ব্যাটিং' : 'BD Bat First',
      bdWin: prediction.batFirstBdWinPct,
      oppWin: 100 - prediction.batFirstBdWinPct,
      isRecommended: prediction.recommendedToss === 'bat',
    },
    {
      name: isBn ? 'আগে বোলিং' : 'BD Bowl First',
      bdWin: prediction.bowlFirstBdWinPct,
      oppWin: 100 - prediction.bowlFirstBdWinPct,
      isRecommended: prediction.recommendedToss === 'bowl',
    },
  ];

  const tabs: Array<{ id: ChartTab; label: string }> = [
    {
      id: 'trajectory',
      label: isBn ? 'ম্যাচ প্রবাহ' : 'Run & Win Curve',
    },
    {
      id: 'distribution',
      label: isBn ? 'স্কোর বিতরণ' : 'Score Distribution',
    },
    {
      id: 'toss',
      label: isBn ? 'টস বিশ্লেষণ' : 'Toss Advantage',
    },
  ];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {activeTab === 'trajectory'
              ? isBn
                ? 'ওভার-বাই-ওভার রান ও জয়ের সম্ভাবনা'
                : 'Over-by-Over Trajectory & Momentum'
              : activeTab === 'distribution'
                ? isBn
                  ? `${formatNumber(monteCarlo.iterations, 'bn')}টি সিমুলেশনে প্রথম ইনিংসের স্কোর`
                  : `1st Innings Scores (${monteCarlo.iterations.toLocaleString()} Runs)`
                : isBn
                  ? 'বর্তমান কন্ডিশনে টস সিদ্ধান্তের তুলনা'
                  : 'Bat First vs Bowl First Under Current Conditions'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {activeTab === 'trajectory'
              ? isBn
                ? 'সর্বশেষ সিমুলেটেড ম্যাচের ওভারভিত্তিক অগ্রগতি'
                : 'Cumulative scoring pace and win probability shift'
              : activeTab === 'distribution'
                ? isBn
                  ? `গড় পার স্কোর: ${formatNumber(latestMatch.firstBattingTeam === 'bangladesh' ? prediction.expectedBdPar : prediction.expectedOppPar, 'bn')} রান`
                  : `Projected par: ${latestMatch.firstBattingTeam === 'bangladesh' ? prediction.expectedBdPar : prediction.expectedOppPar} runs`
                : isBn
                  ? `প্রস্তাবিত টস: ${prediction.recommendedToss === 'bowl' ? 'আগে বোলিং' : 'আগে ব্যাটিং'} (+${formatNumber(prediction.tossEdgePct, 'bn')}% সুবিধা)`
                  : `Optimal call: ${prediction.recommendedToss === 'bowl' ? 'Bowl first' : 'Bat first'} (+${prediction.tossEdgePct}% edge)`}
          </p>
        </div>

        {/* Segmented Chart Switcher */}
        <div
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 self-start sm:self-auto max-w-full overflow-x-auto"
          role="tablist"
          aria-label={isBn ? 'চার্ট ধরন' : 'Chart view'}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Chart Canvas */}
      {activeTab === 'trajectory' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 rounded bg-flag-500 dark:bg-emerald-400 inline-block" aria-hidden="true" />
              {firstLabel} ({isBn ? '১ম ইনিংস' : '1st'})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 rounded bg-rose-600 dark:bg-rose-400 inline-block" aria-hidden="true" />
              {secondLabel} ({isBn ? 'রান তাড়া' : '2nd'})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 rounded bg-amber-500 inline-block" aria-hidden="true" />
              {isBn ? 'বাংলাদেশের জয়ের সম্ভাবনা (%)' : 'BD Win % (lower chart)'}
            </span>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={latestMatch.overSeries} margin={{ top: 6, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="over"
                  stroke={tickFill}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatNumber(v, lang)}
                />
                <YAxis
                  stroke={tickFill}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatNumber(v, lang)}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    border: `1px solid ${tooltipBorder}`,
                    borderRadius: '12px',
                    color: tooltipText,
                    fontSize: '12px',
                  }}
                  labelFormatter={(label) =>
                    isBn ? `ওভার ${formatNumber(Number(label), 'bn')}` : `Over ${label}`
                  }
                  formatter={(value: unknown, name: unknown) => {
                    const num = Number(value ?? 0);
                    const key = String(name);
                    if (key === 'firstRuns') return [`${formatNumber(num, lang)}`, firstLabel];
                    if (key === 'secondRuns') return [`${formatNumber(num, lang)}`, secondLabel];
                    return [formatNumber(num, lang), key];
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="firstRuns"
                  stroke={isDark ? '#34d399' : '#006a4e'}
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="secondRuns"
                  stroke={isDark ? '#fb7185' : '#e11d48'}
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="h-[135px] w-full pt-2 border-t border-slate-100 dark:border-slate-800">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={latestMatch.overSeries} margin={{ top: 6, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="bdProbFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="over"
                  stroke={tickFill}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatNumber(v, lang)}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 50, 100]}
                  stroke={tickFill}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `${formatNumber(v, lang)}%`}
                />
                <ReferenceLine y={50} stroke={isDark ? '#475569' : '#94a3b8'} strokeDasharray="4 4" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    border: `1px solid ${tooltipBorder}`,
                    borderRadius: '12px',
                    color: tooltipText,
                    fontSize: '12px',
                  }}
                  labelFormatter={(label) =>
                    isBn ? `ওভার ${formatNumber(Number(label), 'bn')}` : `Over ${label}`
                  }
                  formatter={(value: unknown) => [
                    `${formatNumber(Number(value ?? 0), lang)}%`,
                    isBn ? 'বাংলাদেশের সম্ভাবনা' : 'Bangladesh Win %',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="bdWinProb"
                  stroke="#d97706"
                  strokeWidth={2}
                  fill="url(#bdProbFill)"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {activeTab === 'distribution' && (
        <div className="space-y-4">
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monteCarlo.scoreBins} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="range"
                  stroke={tickFill}
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke={tickFill}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatNumber(v, lang)}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    border: `1px solid ${tooltipBorder}`,
                    borderRadius: '12px',
                    color: tooltipText,
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown, name: unknown) => {
                    const num = Number(value ?? 0);
                    return [
                      `${formatNumber(num, lang)} ${isBn ? 'ম্যাচ' : 'matches'}`,
                      name === 'bdWinsInBin'
                        ? isBn
                          ? 'বাংলাদেশের জয়'
                          : 'BD Wins'
                        : isBn
                          ? 'মোট সিমুলেশন'
                          : 'Total Matches',
                    ];
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} fill={isDark ? '#334155' : '#cbd5e1'} />
                <Bar dataKey="bdWinsInBin" radius={[6, 6, 0, 0]} fill={isDark ? '#10b981' : '#006a4e'} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-center tabular-nums">
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isBn ? 'রোমাঞ্চকর শেষ' : 'Close Thrillers'}
              </p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {formatNumber(Math.round((monteCarlo.thrillerCount / monteCarlo.iterations) * 100), lang)}%
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isBn ? 'স্বাচ্ছন্দ্যের জয়' : 'Comfortable'}
              </p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {formatNumber(Math.round((monteCarlo.comfortableCount / monteCarlo.iterations) * 100), lang)}%
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isBn ? 'বড় ব্যবধান' : 'Dominant'}
              </p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {formatNumber(Math.round((monteCarlo.dominantCount / monteCarlo.iterations) * 100), lang)}%
              </p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'toss' && (
        <div className="space-y-4">
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={tossMatrixData}
                layout="vertical"
                margin={{ top: 10, right: 20, left: 20, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  stroke={tickFill}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `${formatNumber(v, lang)}%`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke={tickFill}
                  fontSize={12}
                  width={100}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    border: `1px solid ${tooltipBorder}`,
                    borderRadius: '12px',
                    color: tooltipText,
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown) => [
                    `${formatNumber(Number(value ?? 0), lang)}%`,
                    isBn ? 'বাংলাদেশের জয়ের হার' : 'BD Win %',
                  ]}
                />
                <ReferenceLine x={50} stroke={isDark ? '#475569' : '#94a3b8'} strokeDasharray="4 4" />
                <Bar dataKey="bdWin" radius={[0, 8, 8, 0]} barSize={36}>
                  {tossMatrixData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={
                        entry.isRecommended
                          ? isDark
                            ? '#10b981'
                            : '#006a4e'
                          : isDark
                            ? '#475569'
                            : '#94a3b8'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            {isBn
              ? `এই পিচ ও শিশিরের কন্ডিশনে বাংলাদেশের জন্য টসে জিতে ${prediction.recommendedToss === 'bowl' ? 'আগে বোলিং' : 'আগে ব্যাটিং'} নেওয়া গড়ে ${formatNumber(prediction.tossEdgePct, 'bn')}% বেশি সুবিধাজনক।`
              : `Under these pitch and dew conditions, choosing to ${prediction.recommendedToss === 'bowl' ? 'bowl first' : 'bat first'} gives Bangladesh a ${prediction.tossEdgePct}% stronger win projection.`}
          </p>
        </div>
      )}
    </div>
  );
}
