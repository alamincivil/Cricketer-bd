import React from 'react';
import { ExternalLink } from 'lucide-react';
import { PlayerDivision, StatsSummary } from '../types/player';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatDecimal,
  formatNumber,
  localizeStatFigure,
  translateFormat,
  translateRole,
} from '../i18n/translations';
import {
  computeCareerDeeperStats,
  getCareerBenchmark,
  getPlayerRoleCategory,
  IntlFormatKey,
} from '../services/players';

interface PlayerStatsTableProps {
  stats: StatsSummary;
  role?: string;
  division?: PlayerDivision;
  formats?: string[];
  sourceUrl?: string;
}

const FORMAT_LABELS: Record<IntlFormatKey, string> = {
  test: 'Test',
  odi: 'ODI',
  t20i: 'T20I',
};

export default function PlayerStatsTable({
  stats,
  role = '',
  division = 'men',
  formats = [],
  sourceUrl,
}: PlayerStatsTableProps) {
  const { lang, t } = useLanguage();
  const intlFormats: IntlFormatKey[] = ['test', 'odi', 't20i'];

  const activeFormats = intlFormats.filter((format) => {
    const data = stats[format];
    return Boolean(data && (data.matches || 0) > 0);
  });

  if (activeFormats.length === 0) {
    const isDomestic = division === 'domestic' || formats.includes('Domestic');
    const displayFormats =
      formats.length > 0
        ? formats.map((f) => translateFormat(f, lang)).join(' · ')
        : translateFormat('Domestic', lang);

    return (
      <div className="space-y-5">
        <div>
          <h3 className="text-base font-bold text-gray-900 dark:text-slate-100">
            {isDomestic
              ? t.playerDetail.domesticCareerTitle
              : t.playerDetail.noIntlStatsTitle}
          </h3>
          <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed mt-1.5">
            {isDomestic
              ? t.playerDetail.domesticCareerDesc
              : t.playerDetail.noIntlStatsDesc}
          </p>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-gray-100 dark:border-slate-800">
          {role && (
            <div>
              <dt className="text-[11px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-wider">
                {t.playerDetail.primaryRole}
              </dt>
              <dd className="text-sm font-bold text-gray-900 dark:text-slate-100 mt-1">
                {translateRole(role, lang)}
              </dd>
            </div>
          )}
          <div>
            <dt className="text-[11px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-wider">
              {t.playerDetail.recordedFormats}
            </dt>
            <dd className="text-sm font-bold text-gray-900 dark:text-slate-100 mt-1">
              {displayFormats}
            </dd>
          </div>
        </dl>

        {sourceUrl && (
          <div className="pt-2">
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 dark:border-slate-700 text-sm font-semibold text-gray-700 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-400 hover:text-flag-500 dark:hover:text-emerald-400 transition-colors"
            >
              <span>{t.playerDetail.viewFullRecords}</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        )}
      </div>
    );
  }

  const roleCategory = getPlayerRoleCategory(role);
  const isBowler = roleCategory === 'Bowler';
  const isAllRounder = roleCategory === 'All-rounder';
  const careerTotals = computeCareerDeeperStats(stats);

  return (
    <div className="space-y-6">
      {/* Career Summary Matrix */}
      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-slate-400 mb-2.5">
          {t.playerDetail.careerMatrixTitle}
        </h3>
        <div className="overflow-x-auto border border-gray-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50/80 dark:bg-slate-800/80 border-b border-gray-200 dark:border-slate-700 text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                <th className="py-2.5 px-3 whitespace-nowrap">{t.playerDetail.formatCol}</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">{t.common.matches}</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">{t.common.runs}</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">{t.common.hsShort}</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">{t.common.avgShort}</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">{t.common.srShort}</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">{t.common.hundredsFifties}</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap border-l border-gray-200 dark:border-slate-700">{t.common.wickets}</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">{t.common.bbiShort}</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">{t.common.econShort}</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">{t.common.fiveWiShort}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800 tabular-nums">
              {activeFormats.map((format) => {
                const d = stats[format]!;
                const hasBat = (d.runs || 0) > 0 || d.battingAvg !== undefined;
                const hasBowl = (d.wickets || 0) > 0 || d.economy !== undefined || Boolean(d.bestBowling);
                return (
                  <tr key={format} className="hover:bg-gray-50/60 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="py-2.5 px-3 font-bold text-flag-600 dark:text-emerald-400 whitespace-nowrap">
                      {translateFormat(FORMAT_LABELS[format], lang)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-semibold text-gray-700 dark:text-slate-200">
                      {formatNumber(d.matches, lang)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-bold text-gray-900 dark:text-slate-100">
                      {formatNumber(d.runs, lang)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right text-gray-700 dark:text-slate-200 font-medium">
                      {hasBat ? localizeStatFigure(d.highScore, lang) : '—'}
                    </td>
                    <td className="py-2.5 px-2.5 text-right text-gray-700 dark:text-slate-200 font-medium">
                      {hasBat && d.battingAvg !== undefined ? formatDecimal(d.battingAvg, lang, 2) : '—'}
                    </td>
                    <td className="py-2.5 px-2.5 text-right text-gray-600 dark:text-slate-300">
                      {hasBat && d.strikeRate !== undefined ? formatDecimal(d.strikeRate, lang, 2) : '—'}
                    </td>
                    <td className="py-2.5 px-2.5 text-right text-gray-600 dark:text-slate-300 whitespace-nowrap">
                      {hasBat
                        ? `${formatNumber(d.hundreds ?? 0, lang)}/${formatNumber(d.fifties ?? 0, lang)}`
                        : '—'}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-bold text-flag-red-500 dark:text-rose-400 border-l border-gray-100 dark:border-slate-800">
                      {formatNumber(d.wickets, lang)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right text-gray-700 dark:text-slate-200 font-medium whitespace-nowrap">
                      {hasBowl ? localizeStatFigure(d.bestBowling, lang) : '—'}
                    </td>
                    <td className="py-2.5 px-2.5 text-right text-gray-600 dark:text-slate-300">
                      {hasBowl && d.economy !== undefined ? formatDecimal(d.economy, lang, 2) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right text-gray-600 dark:text-slate-300">
                      {hasBowl ? formatNumber(d.fiveWickets ?? 0, lang) : '—'}
                    </td>
                  </tr>
                );
              })}

              {activeFormats.length > 1 && (
                <tr className="bg-gray-50/70 dark:bg-slate-800/70 font-semibold border-t border-gray-200 dark:border-slate-700">
                  <td className="py-2.5 px-3 font-bold text-gray-900 dark:text-slate-100 whitespace-nowrap">
                    {translateFormat('All', lang)}
                  </td>
                  <td className="py-2.5 px-2.5 text-right text-gray-900 dark:text-slate-100">
                    {formatNumber(careerTotals.matches, lang)}
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-black text-gray-900 dark:text-slate-100">
                    {formatNumber(careerTotals.runs, lang)}
                  </td>
                  <td className="py-2.5 px-2.5 text-right text-gray-800 dark:text-slate-200">
                    {localizeStatFigure(careerTotals.highScore, lang)}
                  </td>
                  <td className="py-2.5 px-2.5 text-right text-gray-800 dark:text-slate-200">
                    {careerTotals.battingAvg !== undefined ? formatDecimal(careerTotals.battingAvg, lang, 2) : '—'}
                  </td>
                  <td className="py-2.5 px-2.5 text-right text-gray-700 dark:text-slate-300">
                    {careerTotals.strikeRate !== undefined ? formatDecimal(careerTotals.strikeRate, lang, 2) : '—'}
                  </td>
                  <td className="py-2.5 px-2.5 text-right text-gray-700 dark:text-slate-300 whitespace-nowrap">
                    {careerTotals.runs > 0
                      ? `${formatNumber(careerTotals.hundreds, lang)}/${formatNumber(careerTotals.fifties, lang)}`
                      : '—'}
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-black text-flag-red-500 dark:text-rose-400 border-l border-gray-200 dark:border-slate-700">
                    {formatNumber(careerTotals.wickets, lang)}
                  </td>
                  <td className="py-2.5 px-2.5 text-right text-gray-800 dark:text-slate-200 whitespace-nowrap">
                    {localizeStatFigure(careerTotals.bestBowling, lang)}
                  </td>
                  <td className="py-2.5 px-2.5 text-right text-gray-700 dark:text-slate-300">
                    {careerTotals.economy !== undefined ? formatDecimal(careerTotals.economy, lang, 2) : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right text-gray-700 dark:text-slate-300">
                    {careerTotals.wickets > 0 || careerTotals.fiveWickets > 0
                      ? formatNumber(careerTotals.fiveWickets, lang)
                      : '—'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Per-Format Career Breakdown */}
      <div className="space-y-4">
        {activeFormats.map((format) => {
          const data = stats[format]!;
          const runs = data.runs || 0;
          const wickets = data.wickets || 0;

          const runsBenchmark = getCareerBenchmark(format, 'runs', division, runs);
          const wicketsBenchmark = getCareerBenchmark(format, 'wickets', division, wickets);

          const runsPercent = Math.min((runs / runsBenchmark) * 100, 100);
          const wicketsPercent = Math.min((wickets / wicketsBenchmark) * 100, 100);

          const showRunsBar = !isBowler;
          const showWicketsBar = isBowler || (isAllRounder && wickets > 0);
          const hasBattingDeeper =
            runs > 0 ||
            data.battingAvg !== undefined ||
            data.strikeRate !== undefined ||
            Boolean(data.highScore);
          const hasBowlingDeeper =
            wickets > 0 || data.economy !== undefined || Boolean(data.bestBowling);

          return (
            <div
              key={format}
              className="bg-white dark:bg-slate-800/50 rounded-2xl border border-gray-200/80 dark:border-slate-700/80 p-5"
            >
              <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-700/80">
                <span className="bg-flag-500 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                  {translateFormat(FORMAT_LABELS[format], lang)}
                </span>
                <span className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-widest tabular-nums">
                  {formatNumber(data.matches, lang)} {t.common.matches}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-6 py-4">
                <div>
                  <p
                    className={`text-2xl font-black tabular-nums ${
                      runs > 0 ? 'text-gray-900 dark:text-slate-100' : 'text-gray-300 dark:text-slate-600'
                    }`}
                  >
                    {formatNumber(runs, lang)}
                  </p>
                  <p className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-widest">
                    {t.common.runs}
                  </p>
                </div>
                <div>
                  <p
                    className={`text-2xl font-black tabular-nums ${
                      wickets > 0 ? 'text-flag-red-500 dark:text-rose-400' : 'text-gray-300 dark:text-slate-600'
                    }`}
                  >
                    {formatNumber(wickets, lang)}
                  </p>
                  <p className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-widest">
                    {t.common.wickets}
                  </p>
                </div>
              </div>

              {(hasBattingDeeper || hasBowlingDeeper) && (
                <div className="space-y-3 py-3.5 border-t border-gray-100 dark:border-slate-700/80">
                  {hasBattingDeeper && (
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-slate-400 shrink-0">
                        {t.playerDetail.battingTitle}
                      </span>
                      <dl className="grid grid-cols-4 gap-3 sm:gap-5 tabular-nums">
                        <div>
                          <dt className="text-[10px] text-gray-400 dark:text-slate-400 font-semibold uppercase">{t.common.avgShort}</dt>
                          <dd className="text-xs font-bold text-gray-900 dark:text-slate-100">
                            {data.battingAvg !== undefined ? formatDecimal(data.battingAvg, lang, 2) : '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] text-gray-400 dark:text-slate-400 font-semibold uppercase">{t.common.srShort}</dt>
                          <dd className="text-xs font-bold text-gray-900 dark:text-slate-100">
                            {data.strikeRate !== undefined ? formatDecimal(data.strikeRate, lang, 2) : '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] text-gray-400 dark:text-slate-400 font-semibold uppercase">{t.common.hsShort}</dt>
                          <dd className="text-xs font-bold text-gray-900 dark:text-slate-100">
                            {localizeStatFigure(data.highScore, lang)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] text-gray-400 dark:text-slate-400 font-semibold uppercase">{t.common.hundredsFifties}</dt>
                          <dd className="text-xs font-bold text-gray-900 dark:text-slate-100">
                            {formatNumber(data.hundreds ?? 0, lang)}/{formatNumber(data.fifties ?? 0, lang)}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  )}

                  {hasBowlingDeeper && (
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2.5 border-t border-gray-100/80 dark:border-slate-700/70">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-slate-400 shrink-0">
                        {t.playerDetail.bowlingTitle}
                      </span>
                      <dl className="grid grid-cols-3 sm:grid-cols-4 gap-3 sm:gap-5 tabular-nums">
                        <div>
                          <dt className="text-[10px] text-gray-400 dark:text-slate-400 font-semibold uppercase">{t.common.econShort}</dt>
                          <dd className="text-xs font-bold text-gray-900 dark:text-slate-100">
                            {data.economy !== undefined ? formatDecimal(data.economy, lang, 2) : '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] text-gray-400 dark:text-slate-400 font-semibold uppercase">{t.common.bbiShort}</dt>
                          <dd className="text-xs font-bold text-gray-900 dark:text-slate-100">
                            {localizeStatFigure(data.bestBowling, lang)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] text-gray-400 dark:text-slate-400 font-semibold uppercase">{t.common.fiveWiShort}</dt>
                          <dd className="text-xs font-bold text-gray-900 dark:text-slate-100">
                            {formatNumber(data.fiveWickets ?? 0, lang)}
                          </dd>
                        </div>
                        <div className="hidden sm:block" />
                      </dl>
                    </div>
                  )}
                </div>
              )}

              {(showRunsBar || showWicketsBar) && (
                <div className="space-y-3 pt-3.5 border-t border-gray-100 dark:border-slate-700/80">
                  {showRunsBar && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-widest">
                        <span>{t.playerDetail.runsBenchmark}</span>
                        <span className="tabular-nums">
                          {formatNumber(runs, lang)} / {formatNumber(runsBenchmark, lang)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-flag-500 dark:bg-emerald-400 rounded-full transition-all duration-700"
                          style={{ width: `${runsPercent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {showWicketsBar && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-widest">
                        <span>{t.playerDetail.wicketsBenchmark}</span>
                        <span className="tabular-nums">
                          {formatNumber(wickets, lang)} / {formatNumber(wicketsBenchmark, lang)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-flag-red-500 dark:bg-rose-400 rounded-full transition-all duration-700"
                          style={{ width: `${wicketsPercent}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
