import React from 'react';
import { RefreshCw, Trophy } from 'lucide-react';
import { RivalryDossier } from '../../data/rivalries';
import { useLanguage } from '../../contexts/LanguageContext';
import { formatNumber } from '../../i18n/translations';
import { SimulatedMatchResult } from '../../utils/matchSimulator';

interface ScenarioScorecardProps {
  match: SimulatedMatchResult;
  opponent: RivalryDossier;
  onSimulateOne: () => void;
}

export default function ScenarioScorecard({
  match,
  opponent,
  onSimulateOne,
}: ScenarioScorecardProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const bdName = isBn ? 'বাংলাদেশ' : 'Bangladesh';
  const oppName = isBn ? opponent.opponentBn : opponent.opponentEn;
  const firstTeamName = match.firstBattingTeam === 'bangladesh' ? bdName : oppName;
  const secondTeamName = match.firstBattingTeam === 'bangladesh' ? oppName : bdName;
  const winnerLabel =
    match.winner === 'bangladesh'
      ? bdName
      : match.winner === 'opponent'
        ? oppName
        : isBn
          ? 'টাই'
          : 'Tie';

  const closenessLabel =
    match.closeness === 'thriller'
      ? isBn
        ? 'শেষ ওভারের রোমাঞ্চ'
        : 'Close finish'
      : match.closeness === 'dominant'
        ? isBn
          ? 'একতরফা আধিপত্য'
          : 'Dominant margin'
        : match.closeness === 'tie'
          ? isBn
            ? 'সুপার ওভার'
            : 'Super Over'
          : isBn
            ? 'স্বাচ্ছন্দ্যের জয়'
            : 'Comfortable win';

  const toBnDigits = (text: string) =>
    isBn
      ? text.replace(/\d/g, (d) => ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'][Number(d)])
      : text;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>{isBn ? 'সর্বশেষ সিমুলেটেড ম্যাচ' : 'Latest simulated match'}</span>
            <span aria-hidden="true">·</span>
            <span>{closenessLabel}</span>
          </div>
          <p className="mt-1 flex items-center gap-2 text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            <Trophy
              className={`w-4 h-4 shrink-0 ${
                match.winner === 'bangladesh'
                  ? 'text-flag-500 dark:text-emerald-400'
                  : match.winner === 'opponent'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-amber-500'
              }`}
              aria-hidden="true"
            />
            <span>
              {match.winner === 'tie'
                ? match.marginTextEn && isBn
                  ? match.marginTextBn
                  : match.marginTextEn
                : `${winnerLabel} ${isBn ? toBnDigits(match.marginTextBn) : match.marginTextEn}`}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onSimulateOne}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{isBn ? 'আরেকটি ম্যাচ খেলুন' : 'Simulate another'}</span>
        </button>
      </div>

      {/* Two Innings Score Lines */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
        <div
          className={`p-4 rounded-xl border ${
            match.winner === match.firstBattingTeam
              ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70'
              : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/80'
          }`}
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {firstTeamName} · {isBn ? '১ম ইনিংস' : '1st Innings'}
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {formatNumber(match.firstScore, lang)}/{formatNumber(match.firstWickets, lang)}
            <span className="ml-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              ({toBnDigits(match.firstOvers)} {isBn ? 'ওভ.' : 'ov'})
            </span>
          </p>
        </div>

        <div
          className={`p-4 rounded-xl border ${
            match.winner !== match.firstBattingTeam && match.winner !== 'tie'
              ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70'
              : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/80'
          }`}
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {secondTeamName} · {isBn ? `লক্ষ্য ${formatNumber(match.target, 'bn')}` : `Target ${match.target}`}
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {formatNumber(match.secondScore, lang)}/{formatNumber(match.secondWickets, lang)}
            <span className="ml-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              ({toBnDigits(match.secondOvers)} {isBn ? 'ওভ.' : 'ov'})
            </span>
          </p>
        </div>
      </div>

      {/* Phase-by-Phase Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs tabular-nums">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              <th className="py-2 pr-3 font-medium">{isBn ? 'পর্ব' : 'Phase'}</th>
              <th className="py-2 px-3 font-medium">{isBn ? 'ওভার' : 'Overs'}</th>
              <th className="py-2 px-3 font-medium text-right">{firstTeamName}</th>
              <th className="py-2 pl-3 font-medium text-right">{secondTeamName}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {match.phaseSplits.map((split) => (
              <tr key={split.phase}>
                <td className="py-2.5 pr-3 font-semibold text-slate-800 dark:text-slate-200">
                  {isBn ? split.labelBn : split.labelEn}
                </td>
                <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400">
                  {toBnDigits(split.oversLabel)}
                </td>
                <td className="py-2.5 px-3 text-right font-semibold text-slate-900 dark:text-slate-100">
                  {formatNumber(split.firstRuns, lang)}/{formatNumber(split.firstWickets, lang)}
                </td>
                <td className="py-2.5 pl-3 text-right font-semibold text-slate-900 dark:text-slate-100">
                  {formatNumber(split.secondRuns, lang)}/{formatNumber(split.secondWickets, lang)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
