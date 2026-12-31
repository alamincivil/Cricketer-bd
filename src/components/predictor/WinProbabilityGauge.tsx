import React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { RivalryDossier } from '../../data/rivalries';
import { useLanguage } from '../../contexts/LanguageContext';
import { formatNumber } from '../../i18n/translations';
import { PredictionSummary } from '../../utils/matchSimulator';

interface WinProbabilityGaugeProps {
  prediction: PredictionSummary;
  opponent: RivalryDossier;
}

export default function WinProbabilityGauge({
  prediction,
  opponent,
}: WinProbabilityGaugeProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const oppName = isBn ? opponent.opponentBn : opponent.opponentEn;
  const bdName = isBn ? 'বাংলাদেশ' : 'Bangladesh';
  const edgeLeader =
    prediction.bdWinPct > prediction.oppWinPct
      ? bdName
      : prediction.oppWinPct > prediction.bdWinPct
        ? oppName
        : isBn
          ? 'সমান সমান'
          : 'Even Contest';
  const edgeGap = Math.abs(prediction.bdWinPct - prediction.oppWinPct);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-6">
      {/* Headline Probability Readout */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {isBn ? 'লাইভ জয়ের সম্ভাবনা' : 'Projected Win Probability'}
          </p>
          <h2 className="mt-1 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            {edgeGap === 0
              ? isBn
                ? 'হাড্ডাহাড্ডি সমান লড়াই'
                : 'Dead-Even Matchup'
              : isBn
                ? `${edgeLeader} এগিয়ে (+${formatNumber(edgeGap, 'bn')}%)`
                : `${edgeLeader} favored (+${edgeGap}%)`}
          </h2>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          <span>
            {isBn
              ? `${formatNumber(prediction.effectiveOvers, 'bn')} ওভার`
              : `${prediction.effectiveOvers} overs`}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {isBn
              ? `ঐতিহাসিক ${formatNumber(prediction.h2hWon, 'bn')}–${formatNumber(prediction.h2hLost, 'bn')}`
              : `H2H ${prediction.h2hWon}–${prediction.h2hLost}`}
          </span>
        </div>
      </div>

      {/* Dual-Segment Horizontal Bar */}
      <div className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-4 tabular-nums">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {bdName}
            </p>
            <p className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
              {formatNumber(prediction.bdWinPct, lang)}%
            </p>
          </div>
          {prediction.tieNrPct > 0 && (
            <div className="text-center">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {isBn ? 'টাই/বৃ.' : 'Tie/NR'}
              </p>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {formatNumber(prediction.tieNrPct, lang)}%
              </p>
            </div>
          )}
          <div className="text-right">
            <p className="text-xs font-medium text-rose-700 dark:text-rose-400">
              {oppName}
            </p>
            <p className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
              {formatNumber(prediction.oppWinPct, lang)}%
            </p>
          </div>
        </div>

        <div
          className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800"
          role="img"
          aria-label={
            isBn
              ? `${bdName} ${prediction.bdWinPct}%, টাই বা পরিত্যক্ত ${prediction.tieNrPct}%, ${oppName} ${prediction.oppWinPct}%`
              : `${bdName} ${prediction.bdWinPct}%, Tie or No Result ${prediction.tieNrPct}%, ${oppName} ${prediction.oppWinPct}%`
          }
        >
          <div
            className="h-full bg-flag-500 dark:bg-emerald-500 transition-[width] duration-300 ease-out"
            style={{ width: `${prediction.bdWinPct}%` }}
          />
          {prediction.tieNrPct > 0 && (
            <div
              className="h-full bg-amber-400/90 dark:bg-amber-500/80 transition-[width] duration-300 ease-out"
              style={{ width: `${prediction.tieNrPct}%` }}
            />
          )}
          <div
            className="h-full bg-rose-600 dark:bg-rose-500 transition-[width] duration-300 ease-out"
            style={{ width: `${prediction.oppWinPct}%` }}
          />
        </div>
      </div>

      {/* Factor Attribution Breakdown */}
      <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {isBn ? 'ফলাফলের পেছনের প্রভাবকসমূহ' : 'Why the odds lean this way'}
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isBn ? 'বাংলাদেশের পক্ষে / বিপক্ষে' : 'Impact on Bangladesh'}
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {prediction.factors.map((factor) => {
            const isPos = factor.deltaPct > 0;
            const isNeg = factor.deltaPct < 0;
            const barWidth = Math.min(100, Math.abs(factor.deltaPct) * 3.8);

            return (
              <div
                key={factor.id}
                className="py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 items-center"
              >
                <div className="sm:col-span-5 min-w-0">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {isBn ? factor.labelBn : factor.labelEn}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {isBn ? factor.detailBn : factor.detailEn}
                  </p>
                </div>

                {/* Diverging center-zero bar */}
                <div className="sm:col-span-5 flex items-center h-2.5">
                  <div className="w-1/2 flex justify-end pr-0.5 h-full">
                    {isNeg && (
                      <div
                        className="h-full rounded-l bg-rose-500/85 dark:bg-rose-400/85 transition-[width] duration-200"
                        style={{ width: `${barWidth}%` }}
                      />
                    )}
                  </div>
                  <div className="w-px h-3.5 bg-slate-300 dark:bg-slate-600 shrink-0" />
                  <div className="w-1/2 flex justify-start pl-0.5 h-full">
                    {isPos && (
                      <div
                        className="h-full rounded-r bg-flag-500 dark:bg-emerald-400 transition-[width] duration-200"
                        style={{ width: `${barWidth}%` }}
                      />
                    )}
                  </div>
                </div>

                <div className="sm:col-span-2 flex sm:justify-end items-center gap-1 text-xs font-semibold tabular-nums">
                  {isPos ? (
                    <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400">
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      +{formatNumber(factor.deltaPct, lang)}
                    </span>
                  ) : isNeg ? (
                    <span className="inline-flex items-center gap-0.5 text-rose-700 dark:text-rose-400">
                      <ArrowDownRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {formatNumber(factor.deltaPct, lang)}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 text-slate-500 dark:text-slate-400">
                      <Minus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {formatNumber(0, lang)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
