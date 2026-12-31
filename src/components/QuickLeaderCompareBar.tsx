import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GitCompareArrows, RotateCcw } from 'lucide-react';
import { LeaderStat } from '../types/player';
import {
  getLeaderboardDiscipline,
  LeaderboardCategory,
  parseBestBowling,
  parseHighScore,
} from '../services/players';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatDecimal,
  formatNumber,
  getLocalizedPlayerName,
  localizeStatFigure,
  translateFormat,
} from '../i18n/translations';
import PlayerAvatar from './PlayerAvatar';

interface QuickLeaderCompareBarProps {
  leaders: LeaderStat[];
  rankById: Map<string, number>;
  statType: LeaderboardCategory;
  activeFormat: 'All' | 'Test' | 'ODI' | 'T20I';
  selectedIds: [string, string];
  activeSlotTarget?: 0 | 1;
  onChangeSlotTarget?: (slot: 0 | 1) => void;
  onSelect: (slot: 0 | 1, playerId: string) => void;
  onPreset: (idA: string, idB: string) => void;
  containerRef?: React.RefObject<HTMLDivElement | null>;
}

function getMetricNumeric(entry: LeaderStat, statType: LeaderboardCategory): number {
  switch (statType) {
    case 'runs':
      return entry.runs ?? 0;
    case 'wickets':
      return entry.wickets ?? 0;
    case 'hundreds':
      return entry.hundreds ?? 0;
    case 'fiveWickets':
      return entry.fiveWickets ?? 0;
    case 'battingAvg':
      return entry.battingAvg ?? 0;
    case 'strikeRate':
      return entry.strikeRate ?? 0;
    case 'economy':
      return entry.economy ?? 0;
    case 'matches':
      return entry.matches ?? 0;
    case 'highScore':
      return parseHighScore(entry.highScore)?.runs ?? 0;
    case 'bestBowling': {
      const parsed = parseBestBowling(entry.bestBowling);
      if (!parsed) return 0;
      return parsed.wickets * 1000 - parsed.runs;
    }
  }
}

function formatPrimaryValue(
  entry: LeaderStat,
  statType: LeaderboardCategory,
  lang: 'en' | 'bn'
): string {
  switch (statType) {
    case 'runs':
      return formatNumber(entry.runs ?? 0, lang);
    case 'wickets':
      return formatNumber(entry.wickets ?? 0, lang);
    case 'hundreds':
      return formatNumber(entry.hundreds ?? 0, lang);
    case 'fiveWickets':
      return formatNumber(entry.fiveWickets ?? 0, lang);
    case 'battingAvg':
      return entry.battingAvg !== undefined ? formatDecimal(entry.battingAvg, lang, 2) : '—';
    case 'strikeRate':
      return entry.strikeRate !== undefined ? formatDecimal(entry.strikeRate, lang, 2) : '—';
    case 'economy':
      return entry.economy !== undefined ? formatDecimal(entry.economy, lang, 2) : '—';
    case 'highScore':
      return localizeStatFigure(entry.highScore, lang);
    case 'bestBowling':
      return localizeStatFigure(entry.bestBowling, lang);
    case 'matches':
      return formatNumber(entry.matches, lang);
  }
}

export default function QuickLeaderCompareBar({
  leaders,
  rankById,
  statType,
  activeFormat,
  selectedIds,
  activeSlotTarget = 1,
  onChangeSlotTarget,
  onSelect,
  onPreset,
  containerRef,
}: QuickLeaderCompareBarProps) {
  const { lang, t } = useLanguage();
  const isBowling = getLeaderboardDiscipline(statType) === 'bowling';
  const lowerIsBetter = statType === 'economy';

  const { entryA, entryB } = useMemo(() => {
    const a = leaders.find((l) => l.player.id === selectedIds[0]) ?? leaders[0];
    const b =
      leaders.find((l) => l.player.id === selectedIds[1] && l.player.id !== a?.player.id) ??
      leaders.find((l) => l.player.id !== a?.player.id) ??
      leaders[1];
    return { entryA: a, entryB: b };
  }, [leaders, selectedIds]);

  if (leaders.length < 2 || !entryA || !entryB) return null;

  const valA = getMetricNumeric(entryA, statType);
  const valB = getMetricNumeric(entryB, statType);

  let winner: 'a' | 'b' | 'tie' = 'tie';
  if (valA !== valB) {
    if (lowerIsBetter) {
      if (valA > 0 && valB > 0) winner = valA < valB ? 'a' : 'b';
    } else {
      winner = valA > valB ? 'a' : 'b';
    }
  }

  const getPrimaryLabel = (): string => {
    switch (statType) {
      case 'runs':
        return t.common.runs;
      case 'wickets':
        return t.common.wickets;
      case 'hundreds':
        return t.common.hundreds;
      case 'fiveWickets':
        return t.common.fiveWiShort;
      case 'battingAvg':
        return t.common.avgShort;
      case 'strikeRate':
        return t.common.srShort;
      case 'economy':
        return t.common.econShort;
      case 'highScore':
        return t.common.hsShort;
      case 'bestBowling':
        return t.common.bbiShort;
      case 'matches':
        return t.common.matches;
    }
  };

  const getEdgeText = (): string => {
    if (winner === 'tie') {
      return lang === 'bn' ? 'সমান সমান' : 'All square';
    }
    const leadEntry = winner === 'a' ? entryA : entryB;
    const leadName = getLocalizedPlayerName(leadEntry.player, lang, 'short');
    const diff = Math.abs(valA - valB);

    if (statType === 'battingAvg' || statType === 'strikeRate' || statType === 'economy') {
      return lang === 'bn'
        ? `${leadName} এগিয়ে (${formatDecimal(diff, lang, 2)})`
        : `${leadName} leads by ${formatDecimal(diff, lang, 2)}`;
    }
    if (statType === 'bestBowling') {
      const pA = parseBestBowling(entryA.bestBowling);
      const pB = parseBestBowling(entryB.bestBowling);
      const wDiff = pA && pB ? Math.abs(pA.wickets - pB.wickets) : 0;
      if (wDiff > 0) {
        return lang === 'bn'
          ? `${leadName} এগিয়ে (+${formatNumber(wDiff, lang)} উইকেট)`
          : `${leadName} leads (+${formatNumber(wDiff, lang)} wkts)`;
      }
      return lang === 'bn' ? `${leadName} এগিয়ে (কম রানে)` : `${leadName} leads (fewer runs)`;
    }
    return lang === 'bn'
      ? `${leadName} এগিয়ে (+${formatNumber(diff, lang)})`
      : `${leadName} leads (+${formatNumber(diff, lang)})`;
  };

  const totalBar =
    statType === 'bestBowling'
      ? (parseBestBowling(entryA.bestBowling)?.wickets ?? 0) +
        (parseBestBowling(entryB.bestBowling)?.wickets ?? 0)
      : lowerIsBetter
        ? valA > 0 && valB > 0
          ? 1 / valA + 1 / valB
          : 0
        : Math.max(0, valA) + Math.max(0, valB);

  const shareA =
    totalBar > 0
      ? statType === 'bestBowling'
        ? Math.round(((parseBestBowling(entryA.bestBowling)?.wickets ?? 0) / totalBar) * 100)
        : lowerIsBetter
          ? Math.round(((1 / valA) / totalBar) * 100)
          : Math.round((Math.max(0, valA) / totalBar) * 100)
      : 50;

  const compareFmt = activeFormat === 'All' ? 'ODI' : activeFormat;
  const rankA = rankById.get(entryA.player.id) ?? 1;
  const rankB = rankById.get(entryB.player.id) ?? 2;
  const isTopTwo =
    entryA.player.id === leaders[0]?.player.id && entryB.player.id === leaders[1]?.player.id;

  const secondaryRows = isBowling
    ? [
        {
          label: t.common.matches,
          a: formatNumber(entryA.matches, lang),
          b: formatNumber(entryB.matches, lang),
        },
        {
          label: t.common.econShort,
          a: entryA.economy !== undefined ? formatDecimal(entryA.economy, lang, 2) : '—',
          b: entryB.economy !== undefined ? formatDecimal(entryB.economy, lang, 2) : '—',
        },
        {
          label: t.common.bbiShort,
          a: localizeStatFigure(entryA.bestBowling, lang),
          b: localizeStatFigure(entryB.bestBowling, lang),
        },
      ]
    : [
        {
          label: t.common.matches,
          a: formatNumber(entryA.matches, lang),
          b: formatNumber(entryB.matches, lang),
        },
        {
          label: t.common.avgShort,
          a: entryA.battingAvg !== undefined ? formatDecimal(entryA.battingAvg, lang, 2) : '—',
          b: entryB.battingAvg !== undefined ? formatDecimal(entryB.battingAvg, lang, 2) : '—',
        },
        {
          label: t.common.hsShort,
          a: localizeStatFigure(entryA.highScore, lang),
          b: localizeStatFigure(entryB.highScore, lang),
        },
      ];

  return (
    <section
      ref={containerRef}
      aria-label={lang === 'bn' ? 'দ্রুত তুলনা' : 'Quick head-to-head compare'}
      className="mb-6 rounded-3xl bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 shadow-sm p-4 sm:p-6 scroll-mt-24"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-flag-50 dark:bg-emerald-950/60 flex items-center justify-center shrink-0">
            <GitCompareArrows className="w-4.5 h-4.5 text-flag-600 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black text-gray-900 dark:text-white leading-tight">
              {lang === 'bn' ? 'দ্রুত তুলনা' : 'Quick Compare'}
            </h3>
            <p className="text-[11px] font-semibold text-gray-500 dark:text-slate-400">
              {translateFormat(activeFormat, lang)} · {getPrimaryLabel()}
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onPreset(leaders[0].player.id, leaders[1].player.id)}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer min-h-[34px] ${
              isTopTwo
                ? 'bg-flag-500 text-white shadow-xs'
                : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
            }`}
          >
            #{formatNumber(1, lang)} vs #{formatNumber(2, lang)}
          </button>
          {leaders.length >= 3 && (
            <button
              type="button"
              onClick={() => onPreset(leaders[0].player.id, leaders[2].player.id)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer min-h-[34px] ${
                entryA.player.id === leaders[0].player.id &&
                entryB.player.id === leaders[2].player.id
                  ? 'bg-flag-500 text-white shadow-xs'
                  : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
              }`}
            >
              #{formatNumber(1, lang)} vs #{formatNumber(3, lang)}
            </button>
          )}
          <button
            type="button"
            onClick={() => onPreset(entryB.player.id, entryA.player.id)}
            title={lang === 'bn' ? 'অদলবদল করুন' : 'Swap players'}
            aria-label={lang === 'bn' ? 'খেলোয়াড় অদলবদল করুন' : 'Swap players'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Selector Row */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-center mt-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link to={`/players/${entryA.player.id}`} className="shrink-0">
            <PlayerAvatar
              name={entryA.player.fullName}
              imageUrl={entryA.player.imageUrl}
              size="sm"
            />
          </Link>
          <select
            value={entryA.player.id}
            onChange={(e) => onSelect(0, e.target.value)}
            aria-label={lang === 'bn' ? 'প্রথম খেলোয়াড় নির্বাচন করুন' : 'Select first player'}
            className="flex-1 min-w-0 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm font-bold text-gray-900 dark:text-slate-100 focus:ring-2 focus:ring-flag-500/20 cursor-pointer min-h-[42px]"
          >
            {leaders.map((l) => (
              <option key={l.player.id} value={l.player.id} disabled={l.player.id === entryB.player.id}>
                #{formatNumber(rankById.get(l.player.id) ?? 1, lang)}{' '}
                {getLocalizedPlayerName(l.player, lang, 'short')} ({formatPrimaryValue(l, statType, lang)})
              </option>
            ))}
          </select>
        </div>

        <div className="hidden md:flex items-center justify-center px-2">
          <span className="text-xs font-black uppercase tracking-widest text-gray-300 dark:text-slate-600">
            {lang === 'bn' ? 'বনাম' : 'VS'}
          </span>
        </div>

        <div className="flex items-center gap-2.5 min-w-0 md:flex-row-reverse">
          <Link to={`/players/${entryB.player.id}`} className="shrink-0">
            <PlayerAvatar
              name={entryB.player.fullName}
              imageUrl={entryB.player.imageUrl}
              size="sm"
            />
          </Link>
          <select
            value={entryB.player.id}
            onChange={(e) => onSelect(1, e.target.value)}
            aria-label={lang === 'bn' ? 'দ্বিতীয় খেলোয়াড় নির্বাচন করুন' : 'Select second player'}
            className="flex-1 min-w-0 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm font-bold text-gray-900 dark:text-slate-100 focus:ring-2 focus:ring-flag-500/20 cursor-pointer min-h-[42px]"
          >
            {leaders.map((l) => (
              <option key={l.player.id} value={l.player.id} disabled={l.player.id === entryA.player.id}>
                #{formatNumber(rankById.get(l.player.id) ?? 1, lang)}{' '}
                {getLocalizedPlayerName(l.player, lang, 'short')} ({formatPrimaryValue(l, statType, lang)})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Primary Stat Duel Bar */}
      <div className="mt-4 rounded-2xl bg-gray-50/80 dark:bg-slate-950/60 border border-gray-100 dark:border-slate-800/80 p-3.5 sm:p-4">
        <div className="flex items-end justify-between gap-3 mb-2">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-slate-400 tabular-nums">
              #{formatNumber(rankA, lang)} · {getLocalizedPlayerName(entryA.player, lang, 'short')}
            </p>
            <p
              className={`font-mono text-2xl sm:text-3xl font-black tabular-nums leading-tight ${
                winner === 'a'
                  ? 'text-flag-600 dark:text-emerald-400'
                  : 'text-gray-700 dark:text-slate-300'
              }`}
            >
              {formatPrimaryValue(entryA, statType, lang)}
            </p>
          </div>

          <div className="text-center shrink-0 pb-1 hidden sm:block">
            <span className="inline-block px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-[11px] font-bold text-gray-700 dark:text-slate-200">
              {getEdgeText()}
            </span>
          </div>

          <div className="text-right min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-slate-400 tabular-nums">
              #{formatNumber(rankB, lang)} · {getLocalizedPlayerName(entryB.player, lang, 'short')}
            </p>
            <p
              className={`font-mono text-2xl sm:text-3xl font-black tabular-nums leading-tight ${
                winner === 'b'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-gray-700 dark:text-slate-300'
              }`}
            >
              {formatPrimaryValue(entryB, statType, lang)}
            </p>
          </div>
        </div>

        <div className="h-2.5 rounded-full bg-gray-200 dark:bg-slate-800 overflow-hidden flex">
          <div
            className="h-full bg-flag-500 dark:bg-emerald-500 transition-all duration-300"
            style={{ width: `${shareA}%` }}
          />
          <div
            className="h-full bg-amber-400 dark:bg-amber-500 transition-all duration-300"
            style={{ width: `${100 - shareA}%` }}
          />
        </div>

        <p className="sm:hidden text-center text-[11px] font-bold text-gray-600 dark:text-slate-300 mt-2">
          {getEdgeText()}
        </p>

        {/* Secondary Snapshot */}
        <div className="grid grid-cols-3 gap-2 mt-3.5 pt-3 border-t border-gray-200/70 dark:border-slate-800 text-center">
          {secondaryRows.map((row) => (
            <div key={row.label} className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500 truncate">
                {row.label}
              </p>
              <p className="font-mono text-xs sm:text-sm font-bold text-gray-800 dark:text-slate-200 mt-0.5 tabular-nums truncate">
                <span className="text-flag-600 dark:text-emerald-400">{row.a}</span>
                <span className="text-gray-300 dark:text-slate-600 mx-1.5">|</span>
                <span className="text-amber-600 dark:text-amber-400">{row.b}</span>
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Footer CTA */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-gray-500 dark:text-slate-400">
          {onChangeSlotTarget && (
            <span className="inline-flex items-center gap-1 bg-gray-100 dark:bg-slate-800 p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => onChangeSlotTarget(0)}
                className={`px-2 py-0.5 rounded-md font-extrabold cursor-pointer transition-colors ${
                  activeSlotTarget === 0
                    ? 'bg-flag-500 text-white'
                    : 'text-gray-600 dark:text-slate-300'
                }`}
              >
                {lang === 'bn' ? 'স্লট A' : 'Slot A'}
              </button>
              <button
                type="button"
                onClick={() => onChangeSlotTarget(1)}
                className={`px-2 py-0.5 rounded-md font-extrabold cursor-pointer transition-colors ${
                  activeSlotTarget === 1
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-gray-600 dark:text-slate-300'
                }`}
              >
                {lang === 'bn' ? 'স্লট B' : 'Slot B'}
              </button>
            </span>
          )}
          <span>
            {lang === 'bn'
              ? 'তালিকার তুলনা বাটনে ট্যাপ করলে নির্বাচিত স্লটে বসবে।'
              : 'Row compare button replaces the selected slot.'}
          </span>
        </div>
        <Link
          to={`/compare?a=${entryA.player.id}&b=${entryB.player.id}&f=${compareFmt}`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
        >
          <span>{lang === 'bn' ? 'পূর্ণাঙ্গ তুলনা দেখুন' : 'Full Tale of the Tape'}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
