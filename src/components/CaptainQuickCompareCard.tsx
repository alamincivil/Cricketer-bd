import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GitCompareArrows, RotateCcw, Trophy } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatDecimal,
  formatNumber,
  translateCaptainName,
  translateCaptainTenure,
  translateFormat,
} from '../i18n/translations';
import { getPlayerDivision } from '../services/players';
import PlayerAvatar from './PlayerAvatar';

export interface CaptainSummaryRow {
  id: string;
  name: string;
  nameBn?: string;
  format: string;
  tenure: string;
  isCurrent?: boolean;
  matches: number;
  won: number;
  lost: number;
  drawn: number;
  winPercentage: number;
}

interface CaptainQuickCompareCardProps {
  captains: CaptainSummaryRow[];
  activeFormat: string;
}

export default function CaptainQuickCompareCard({
  captains,
  activeFormat,
}: CaptainQuickCompareCardProps) {
  const { players } = useData();
  const { lang, t } = useLanguage();

  const playerMap = useMemo(() => {
    const map = new Map<string, (typeof players)[number]>();
    players.forEach((p) => map.set(p.id, p));
    return map;
  }, [players]);

  const sortedByWins = useMemo(
    () => [...captains].sort((a, b) => b.won - a.won || b.matches - a.matches),
    [captains]
  );

  const [idA, setIdA] = useState<string>('');
  const [idB, setIdB] = useState<string>('');

  useEffect(() => {
    if (sortedByWins.length < 2) return;
    const validA = sortedByWins.some((c) => c.id === idA);
    const validB = sortedByWins.some((c) => c.id === idB);
    if (!validA || !validB || idA === idB) {
      setIdA(sortedByWins[0].id);
      setIdB(sortedByWins[1].id);
    }
  }, [sortedByWins, idA, idB]);

  if (sortedByWins.length < 2) return null;

  const captainA = sortedByWins.find((c) => c.id === idA) ?? sortedByWins[0];
  const captainB =
    sortedByWins.find((c) => c.id === idB && c.id !== captainA.id) ??
    sortedByWins.find((c) => c.id !== captainA.id) ??
    sortedByWins[1];

  const playerA = playerMap.get(captainA.id);
  const playerB = playerMap.get(captainB.id);
  const nameA = translateCaptainName(captainA.name, lang, captainA.id, captainA.nameBn);
  const nameB = translateCaptainName(captainB.name, lang, captainB.id, captainB.nameBn);

  const metrics: {
    key: string;
    label: string;
    rawA: number;
    rawB: number;
    displayA: string;
    displayB: string;
    lowerIsBetter?: boolean;
  }[] = [
    {
      key: 'matches',
      label: t.common.matches,
      rawA: captainA.matches,
      rawB: captainB.matches,
      displayA: formatNumber(captainA.matches, lang),
      displayB: formatNumber(captainB.matches, lang),
    },
    {
      key: 'won',
      label: t.captainsPage.won,
      rawA: captainA.won,
      rawB: captainB.won,
      displayA: formatNumber(captainA.won, lang),
      displayB: formatNumber(captainB.won, lang),
    },
    {
      key: 'lost',
      label: t.captainsPage.lost,
      rawA: captainA.lost,
      rawB: captainB.lost,
      displayA: formatNumber(captainA.lost, lang),
      displayB: formatNumber(captainB.lost, lang),
      lowerIsBetter: true,
    },
    {
      key: 'drawn',
      label: lang === 'bn' ? 'ড্র/ফলহীন' : 'Draw / NR',
      rawA: captainA.drawn || 0,
      rawB: captainB.drawn || 0,
      displayA: formatNumber(captainA.drawn || 0, lang),
      displayB: formatNumber(captainB.drawn || 0, lang),
    },
    {
      key: 'winPct',
      label: t.captainsPage.winPct,
      rawA: captainA.winPercentage,
      rawB: captainB.winPercentage,
      displayA: `${formatDecimal(captainA.winPercentage, lang, 1)}%`,
      displayB: `${formatDecimal(captainB.winPercentage, lang, 1)}%`,
    },
  ];

  const winsEdge =
    captainA.won === captainB.won
      ? lang === 'bn'
        ? 'জয়ে সমান'
        : 'Tied on wins'
      : captainA.won > captainB.won
        ? lang === 'bn'
          ? `${nameA} +${formatNumber(captainA.won - captainB.won, lang)} জয়ে এগিয়ে`
          : `${nameA} +${formatNumber(captainA.won - captainB.won, lang)} wins`
        : lang === 'bn'
          ? `${nameB} +${formatNumber(captainB.won - captainA.won, lang)} জয়ে এগিয়ে`
          : `${nameB} +${formatNumber(captainB.won - captainA.won, lang)} wins`;

  const rateDiff = Math.abs(captainA.winPercentage - captainB.winPercentage);
  const rateEdge =
    rateDiff < 0.05
      ? lang === 'bn'
        ? 'জয়ের হারে সমান'
        : 'Equal win %'
      : captainA.winPercentage > captainB.winPercentage
        ? lang === 'bn'
          ? `${nameA} +${formatDecimal(rateDiff, lang, 1)}% হারে এগিয়ে`
          : `${nameA} +${formatDecimal(rateDiff, lang, 1)}% win rate`
        : lang === 'bn'
          ? `${nameB} +${formatDecimal(rateDiff, lang, 1)}% হারে এগিয়ে`
          : `${nameB} +${formatDecimal(rateDiff, lang, 1)}% win rate`;

  const canFullCompare = Boolean(playerA && playerB);
  const compareFmt = activeFormat === 'All' ? 'ODI' : activeFormat;

  return (
    <section
      aria-label={lang === 'bn' ? 'অধিনায়কদের মুখোমুখি তুলনা' : 'Captain head-to-head compare'}
      className="mb-8 rounded-3xl bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 shadow-sm p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-flag-50 dark:bg-emerald-950/60 flex items-center justify-center shrink-0">
            <GitCompareArrows className="w-4.5 h-4.5 text-flag-600 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black text-gray-900 dark:text-white leading-tight">
              {lang === 'bn' ? 'অধিনায়কদের দ্রুত তুলনা' : 'Quick Captain Compare'}
            </h3>
            <p className="text-[11px] font-semibold text-gray-500 dark:text-slate-400">
              {translateFormat(activeFormat, lang)} ·{' '}
              {lang === 'bn' ? 'যেকোনো দুই অধিনায়ক বাছুন' : 'Pick any two skippers side by side'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setIdA(sortedByWins[0].id);
              setIdB(sortedByWins[1].id);
            }}
            className="px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-[11px] font-bold text-gray-700 dark:text-slate-200 transition-colors cursor-pointer min-h-[34px]"
          >
            {lang === 'bn' ? 'শীর্ষ ২ জন' : 'Top 2 by Wins'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIdA(captainB.id);
              setIdB(captainA.id);
            }}
            aria-label={lang === 'bn' ? 'অধিনায়ক অদলবদল করুন' : 'Swap captains'}
            title={lang === 'bn' ? 'অদলবদল করুন' : 'Swap captains'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-600 dark:text-slate-300 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Captain Pickers */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-center mt-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link to={`/players/${captainA.id}`} className="shrink-0">
            <PlayerAvatar
              name={playerA?.fullName || captainA.name}
              imageUrl={playerA?.imageUrl}
              division={playerA ? getPlayerDivision(playerA) : 'men'}
              size="sm"
            />
          </Link>
          <div className="min-w-0 flex-1">
            <select
              value={captainA.id}
              onChange={(e) => setIdA(e.target.value)}
              aria-label={lang === 'bn' ? 'প্রথম অধিনায়ক নির্বাচন করুন' : 'Select first captain'}
              className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-bold text-gray-900 dark:text-slate-100 focus:ring-2 focus:ring-flag-500/20 cursor-pointer min-h-[40px]"
            >
              {sortedByWins.map((c) => (
                <option key={c.id} value={c.id} disabled={c.id === captainB.id}>
                  {translateCaptainName(c.name, lang, c.id, c.nameBn)} ({formatNumber(c.won, lang)}{' '}
                  {lang === 'bn' ? 'জয়' : 'W'})
                </option>
              ))}
            </select>
            <p className="text-[11px] font-medium text-gray-500 dark:text-slate-400 mt-1 truncate">
              {translateCaptainTenure(captainA.tenure, lang)}
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center justify-center px-2">
          <span className="text-xs font-black uppercase tracking-widest text-gray-300 dark:text-slate-600">
            {lang === 'bn' ? 'বনাম' : 'VS'}
          </span>
        </div>

        <div className="flex items-center gap-3 min-w-0 md:flex-row-reverse">
          <Link to={`/players/${captainB.id}`} className="shrink-0">
            <PlayerAvatar
              name={playerB?.fullName || captainB.name}
              imageUrl={playerB?.imageUrl}
              division={playerB ? getPlayerDivision(playerB) : 'men'}
              size="sm"
            />
          </Link>
          <div className="min-w-0 flex-1 md:text-right">
            <select
              value={captainB.id}
              onChange={(e) => setIdB(e.target.value)}
              aria-label={lang === 'bn' ? 'দ্বিতীয় অধিনায়ক নির্বাচন করুন' : 'Select second captain'}
              className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-bold text-gray-900 dark:text-slate-100 focus:ring-2 focus:ring-flag-500/20 cursor-pointer min-h-[40px]"
            >
              {sortedByWins.map((c) => (
                <option key={c.id} value={c.id} disabled={c.id === captainA.id}>
                  {translateCaptainName(c.name, lang, c.id, c.nameBn)} ({formatNumber(c.won, lang)}{' '}
                  {lang === 'bn' ? 'জয়' : 'W'})
                </option>
              ))}
            </select>
            <p className="text-[11px] font-medium text-gray-500 dark:text-slate-400 mt-1 truncate">
              {translateCaptainTenure(captainB.tenure, lang)}
            </p>
          </div>
        </div>
      </div>

      {/* Verdict Pills */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-flag-50 dark:bg-emerald-950/60 text-flag-700 dark:text-emerald-300 text-xs font-bold">
          <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
          {winsEdge}
        </span>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 text-xs font-bold">
          {rateEdge}
        </span>
      </div>

      {/* Side-by-side Metrics */}
      <div className="mt-4 space-y-3 rounded-2xl bg-gray-50/80 dark:bg-slate-950/60 border border-gray-100 dark:border-slate-800/80 p-3.5 sm:p-4">
        {metrics.map((m) => {
          const total = m.rawA + m.rawB;
          const pctA = total > 0 ? Math.round((m.rawA / total) * 100) : 50;
          const aLeads = m.lowerIsBetter ? m.rawA < m.rawB : m.rawA > m.rawB;
          const bLeads = m.lowerIsBetter ? m.rawB < m.rawA : m.rawB > m.rawA;
          return (
            <div key={m.key}>
              <div className="flex items-center justify-between text-xs mb-1 tabular-nums">
                <span
                  className={`font-mono font-black ${
                    aLeads ? 'text-flag-600 dark:text-emerald-400' : 'text-gray-600 dark:text-slate-400'
                  }`}
                >
                  {m.displayA}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                  {m.label}
                </span>
                <span
                  className={`font-mono font-black ${
                    bLeads ? 'text-amber-600 dark:text-amber-400' : 'text-gray-600 dark:text-slate-400'
                  }`}
                >
                  {m.displayB}
                </span>
              </div>
              <div className="h-2 rounded-full bg-gray-200 dark:bg-slate-800 overflow-hidden flex">
                <div
                  className="h-full bg-flag-500 dark:bg-emerald-500 transition-all duration-300"
                  style={{ width: `${pctA}%` }}
                />
                <div
                  className="h-full bg-amber-400 dark:bg-amber-500 transition-all duration-300"
                  style={{ width: `${100 - pctA}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Actions */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 text-xs font-bold">
          <Link
            to={`/players/${captainA.id}`}
            className="text-flag-600 dark:text-emerald-400 hover:underline truncate max-w-[140px]"
          >
            {nameA}
          </Link>
          <span className="text-gray-300 dark:text-slate-600">·</span>
          <Link
            to={`/players/${captainB.id}`}
            className="text-amber-600 dark:text-amber-400 hover:underline truncate max-w-[140px]"
          >
            {nameB}
          </Link>
        </div>

        {canFullCompare && (
          <Link
            to={`/compare?a=${captainA.id}&b=${captainB.id}&f=${compareFmt}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
          >
            <span>{lang === 'bn' ? 'পূর্ণাঙ্গ ক্যারিয়ার তুলনা' : 'Full Career Compare'}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </section>
  );
}
