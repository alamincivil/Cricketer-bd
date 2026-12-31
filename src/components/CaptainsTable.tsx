import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpDown, ChevronRight, ChevronUp, ChevronDown, Trophy, Scale, Check } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatDecimal,
  formatNumber,
  translateCaptainName,
  translateCaptainTenure,
  translateDivisionShort,
} from '../i18n/translations';
import { getPlayerDivision } from '../services/players';
import { useCompareTray } from '../services/compareTray';
import PlayerAvatar from './PlayerAvatar';

interface Captain {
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

export type CaptainSortKey = 'name' | 'matches' | 'won' | 'lost' | 'winPercentage';
type SortKey = CaptainSortKey;

interface CaptainsTableProps {
  captains: Captain[];
  showDivisionTag?: boolean;
  sortKey?: CaptainSortKey;
  sortOrder?: 'asc' | 'desc';
  onSortChange?: (key: CaptainSortKey, order: 'asc' | 'desc') => void;
}

export default function CaptainsTable({
  captains,
  showDivisionTag = false,
  sortKey: controlledSortKey,
  sortOrder: controlledSortOrder,
  onSortChange,
}: CaptainsTableProps) {
  const { players } = useData();
  const { lang, t } = useLanguage();
  const { isInTray, toggle: toggleTray } = useCompareTray();
  const [internalSortKey, setInternalSortKey] = useState<SortKey>('matches');
  const [internalSortOrder, setInternalSortOrder] = useState<'asc' | 'desc'>('desc');

  const sortKey = controlledSortKey ?? internalSortKey;
  const sortOrder = controlledSortOrder ?? internalSortOrder;

  const playerMap = useMemo(() => {
    const map = new Map<string, (typeof players)[number]>();
    players.forEach((p) => map.set(p.id, p));
    return map;
  }, [players]);

  const handleSort = (key: SortKey) => {
    const nextOrder: 'asc' | 'desc' =
      sortKey === key ? (sortOrder === 'asc' ? 'desc' : 'asc') : key === 'name' ? 'asc' : 'desc';
    if (onSortChange) {
      onSortChange(key, nextOrder);
    } else {
      setInternalSortKey(key);
      setInternalSortOrder(nextOrder);
    }
  };

  const sortedCaptains = useMemo(() => {
    return [...captains].sort((a, b) => {
      if (sortKey === 'name') {
        const aName = translateCaptainName(a.name, lang, a.id, a.nameBn);
        const bName = translateCaptainName(b.name, lang, b.id, b.nameBn);
        const cmp = aName.localeCompare(bName, lang === 'bn' ? 'bn' : 'en');
        if (cmp !== 0) return sortOrder === 'asc' ? cmp : -cmp;
        return b.matches - a.matches;
      }

      const aValue = a[sortKey];
      const bValue = b[sortKey];
      if (aValue !== bValue) {
        return sortOrder === 'asc' ? aValue - bValue : bValue - aValue;
      }

      if (b.matches !== a.matches) return b.matches - a.matches;
      return b.won - a.won;
    });
  }, [captains, sortKey, sortOrder, lang]);

  const maxWins = captains.length > 0 ? Math.max(...captains.map((c) => c.won)) : 0;

  if (sortedCaptains.length === 0) {
    return (
      <div className="py-12 px-6 text-center text-sm text-gray-500 dark:text-slate-400">
        {t.captainsPage.noCaptainsForFilter}
      </div>
    );
  }

  const renderSortIcon = (key: SortKey) => {
    if (sortKey === key) {
      return (
        <span className="ml-1 inline-flex text-flag-500 dark:text-emerald-400" aria-hidden="true">
          {sortOrder === 'asc' ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </span>
      );
    }
    return (
      <span className="ml-1 inline-flex text-gray-300 dark:text-slate-600 group-hover/sort:text-gray-500 dark:group-hover/sort:text-slate-300 transition-colors" aria-hidden="true">
        <ArrowUpDown className="w-3 h-3" />
      </span>
    );
  };

  const mobileSortOptions: { key: SortKey; label: string }[] = [
    { key: 'matches', label: t.common.matches },
    { key: 'won', label: t.captainsPage.won },
    { key: 'lost', label: t.captainsPage.lost },
    { key: 'winPercentage', label: t.captainsPage.winPct },
    { key: 'name', label: t.captainsPage.captain },
  ];

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 dark:bg-slate-800/80 border-b border-gray-100 dark:border-slate-800">
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400">
                {t.captainsPage.rank}
              </th>
              <th
                aria-sort={sortKey === 'name' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400"
              >
                <button
                  type="button"
                  onClick={() => handleSort('name')}
                  className={`group/sort flex items-center uppercase tracking-widest transition-colors cursor-pointer ${
                    sortKey === 'name' ? 'text-flag-500 dark:text-emerald-400' : 'hover:text-flag-500 dark:hover:text-emerald-400'
                  }`}
                >
                  {t.captainsPage.captain}
                  {renderSortIcon('name')}
                </button>
              </th>
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400">
                {t.captainsPage.tenure}
              </th>
              <th
                aria-sort={sortKey === 'matches' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400 text-center"
              >
                <button
                  type="button"
                  onClick={() => handleSort('matches')}
                  className={`group/sort flex items-center justify-center w-full uppercase tracking-widest transition-colors cursor-pointer ${
                    sortKey === 'matches' ? 'text-flag-500 dark:text-emerald-400' : 'hover:text-flag-500 dark:hover:text-emerald-400'
                  }`}
                >
                  {t.common.matches}
                  {renderSortIcon('matches')}
                </button>
              </th>
              <th
                aria-sort={sortKey === 'won' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400 text-center"
              >
                <button
                  type="button"
                  onClick={() => handleSort('won')}
                  className={`group/sort flex items-center justify-center w-full uppercase tracking-widest transition-colors cursor-pointer ${
                    sortKey === 'won' ? 'text-flag-500 dark:text-emerald-400' : 'hover:text-flag-500 dark:hover:text-emerald-400'
                  }`}
                >
                  {t.captainsPage.won}
                  {renderSortIcon('won')}
                </button>
              </th>
              <th
                aria-sort={sortKey === 'lost' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400 text-center"
              >
                <button
                  type="button"
                  onClick={() => handleSort('lost')}
                  className={`group/sort flex items-center justify-center w-full uppercase tracking-widest transition-colors cursor-pointer ${
                    sortKey === 'lost' ? 'text-flag-500 dark:text-emerald-400' : 'hover:text-flag-500 dark:hover:text-emerald-400'
                  }`}
                >
                  {t.captainsPage.lost}
                  {renderSortIcon('lost')}
                </button>
              </th>
              <th
                aria-sort={sortKey === 'winPercentage' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400 text-center"
              >
                <button
                  type="button"
                  onClick={() => handleSort('winPercentage')}
                  className={`group/sort flex items-center justify-center w-full uppercase tracking-widest transition-colors cursor-pointer ${
                    sortKey === 'winPercentage' ? 'text-flag-500 dark:text-emerald-400' : 'hover:text-flag-500 dark:hover:text-emerald-400'
                  }`}
                >
                  {t.captainsPage.winPct}
                  {renderSortIcon('winPercentage')}
                </button>
              </th>
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400 text-right">
                {t.captainsPage.profile}
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedCaptains.map((captain, index) => {
              const matched = playerMap.get(captain.id);
              const isWomen = matched ? getPlayerDivision(matched) === 'women' : false;
              const displayName = translateCaptainName(captain.name, lang, captain.id, captain.nameBn);
              const displayTenure = translateCaptainTenure(captain.tenure, lang);
              const isCurrentCaptain = captain.isCurrent ?? captain.tenure.includes('Present');

              return (
                <tr
                  key={`${captain.id}-${captain.format}`}
                  className={`border-b border-gray-50 dark:border-slate-800 last:border-0 transition-colors hover:bg-gray-50/50 dark:hover:bg-slate-800/50 ${
                    isCurrentCaptain ? 'bg-flag-gold-50/30 dark:bg-amber-950/20' : ''
                  }`}
                >
                  <td className="px-6 py-4 text-sm font-black text-gray-300 dark:text-slate-600 tabular-nums">
                    #{formatNumber(index + 1, lang)}
                  </td>
                  <td className="px-6 py-4">
                    <Link to={`/players/${captain.id}`} className="flex items-center gap-3 group">
                      <PlayerAvatar
                        name={matched?.fullName || captain.name}
                        imageUrl={matched?.imageUrl}
                        division={matched ? getPlayerDivision(matched) : 'men'}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <span className="font-bold text-gray-900 dark:text-slate-100 hover:text-flag-500 dark:hover:text-emerald-400 transition-colors group-hover:text-flag-500 dark:group-hover:text-emerald-400 block truncate">
                          {displayName}
                        </span>
                        {showDivisionTag && isWomen && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-flag-500 dark:text-emerald-400">
                            {translateDivisionShort('women', lang)}
                          </span>
                        )}
                      </div>
                    </Link>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 dark:text-slate-400 font-medium">{displayTenure}</td>
                  <td className="px-6 py-4 text-center font-mono font-bold text-gray-700 dark:text-slate-200 tabular-nums">
                    {formatNumber(captain.matches, lang)}
                  </td>
                  <td
                    className={`px-6 py-4 text-center font-mono font-bold tabular-nums ${
                      captain.won === maxWins && maxWins > 0 ? 'text-flag-red-500 dark:text-rose-400' : 'text-green-600 dark:text-emerald-400'
                    }`}
                  >
                    {formatNumber(captain.won, lang)}
                  </td>
                  <td className="px-6 py-4 text-center font-mono font-bold text-gray-400 dark:text-slate-400 tabular-nums">
                    {formatNumber(captain.lost, lang)}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-100 dark:bg-slate-800 rounded-full h-1.5 w-16">
                        <div
                          className="bg-flag-500 dark:bg-emerald-400 h-1.5 rounded-full"
                          style={{ width: `${Math.min(captain.winPercentage, 100)}%` }}
                        />
                      </div>
                      <span className="font-mono font-black text-flag-500 dark:text-emerald-400 text-sm whitespace-nowrap tabular-nums">
                        {formatDecimal(captain.winPercentage, lang, 1)}%
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      {matched && (
                        <button
                          type="button"
                          onClick={() => toggleTray(captain.id)}
                          aria-pressed={isInTray(captain.id)}
                          title={
                            isInTray(captain.id)
                              ? lang === 'bn'
                                ? 'তুলনা ট্রে থেকে সরান'
                                : 'Remove from Compare Tray'
                              : lang === 'bn'
                                ? 'তুলনা ট্রেতে যোগ করুন'
                                : 'Add to Compare Tray'
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                            isInTray(captain.id)
                              ? 'bg-flag-600 text-white border-flag-600'
                              : 'bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-flag-500 hover:text-flag-600 dark:hover:text-emerald-400'
                          }`}
                        >
                          {isInTray(captain.id) ? (
                            <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                          ) : (
                            <Scale className="w-3 h-3 shrink-0" aria-hidden="true" />
                          )}
                          <span>{isInTray(captain.id) ? (lang === 'bn' ? 'যোগ হয়েছে' : 'In Tray') : (lang === 'bn' ? 'তুলনা' : 'Compare')}</span>
                        </button>
                      )}
                      <Link
                        to={`/players/${captain.id}`}
                        aria-label={`${t.a11y.viewPlayerProfile} ${displayName}`}
                        className="inline-flex items-center text-flag-500 dark:text-emerald-400 hover:text-flag-600 dark:hover:text-emerald-300 transition-colors"
                      >
                        <ChevronRight className="w-5 h-5" aria-hidden="true" />
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Sort Controls */}
      <div className="md:hidden px-4 py-3 bg-gray-50 dark:bg-slate-800/70 border-b border-gray-100 dark:border-slate-800 flex items-center gap-2 overflow-x-auto">
        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-slate-400 whitespace-nowrap shrink-0">
          {t.playersPage.sortBy}
        </span>
        <div className="flex items-center gap-1.5">
          {mobileSortOptions.map((opt) => {
            const active = sortKey === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => handleSort(opt.key)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors border cursor-pointer ${
                  active
                    ? 'bg-flag-500 text-white border-flag-500 shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600'
                }`}
              >
                <span>{opt.label}</span>
                {active &&
                  (sortOrder === 'asc' ? (
                    <ChevronUp className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-3 h-3" aria-hidden="true" />
                  ))}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile View Card List */}
      <div className="md:hidden divide-y divide-gray-100 dark:divide-slate-800">
        {sortedCaptains.map((captain, index) => {
          const matched = playerMap.get(captain.id);
          const isWomen = matched ? getPlayerDivision(matched) === 'women' : false;
          const displayName = translateCaptainName(captain.name, lang, captain.id, captain.nameBn);
          const displayTenure = translateCaptainTenure(captain.tenure, lang);
          const isCurrentCaptain = captain.isCurrent ?? captain.tenure.includes('Present');

          return (
            <div
              key={`${captain.id}-${captain.format}-mobile`}
              className={`p-5 ${isCurrentCaptain ? 'bg-flag-gold-50/30 dark:bg-amber-950/20' : ''}`}
            >
              <div className="flex justify-between items-start gap-3 mb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <PlayerAvatar
                    name={matched?.fullName || captain.name}
                    imageUrl={matched?.imageUrl}
                    division={matched ? getPlayerDivision(matched) : 'men'}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <span className="text-[10px] font-black text-gray-400 dark:text-slate-400 uppercase tracking-widest block mb-0.5 tabular-nums">
                      {t.captainsPage.rank} #{formatNumber(index + 1, lang)}
                    </span>
                    <Link
                      to={`/players/${captain.id}`}
                      className="text-base font-black text-gray-900 dark:text-slate-100 leading-tight hover:text-flag-500 dark:hover:text-emerald-400 transition-colors block truncate"
                    >
                      {displayName}
                    </Link>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <p className="text-xs text-gray-500 dark:text-slate-400 font-bold tracking-wide">{displayTenure}</p>
                      {showDivisionTag && isWomen && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-flag-500 dark:text-emerald-300 bg-flag-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded">
                          {translateDivisionShort('women', lang)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="bg-flag-50 dark:bg-emerald-950/60 p-2 rounded-xl shrink-0">
                  <Trophy className="w-4 h-4 text-flag-500 dark:text-emerald-400" />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 bg-gray-50 dark:bg-slate-800/70 rounded-2xl p-3">
                <div className="text-center">
                  <p className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-1">{t.common.matches}</p>
                  <p className="font-mono font-black text-sm text-gray-900 dark:text-slate-100 tabular-nums">
                    {formatNumber(captain.matches, lang)}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-1">{t.captainsPage.won}</p>
                  <p
                    className={`font-mono font-black text-sm tabular-nums ${
                      captain.won === maxWins && maxWins > 0 ? 'text-flag-red-500 dark:text-rose-400' : 'text-green-600 dark:text-emerald-400'
                    }`}
                  >
                    {formatNumber(captain.won, lang)}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-1">{t.captainsPage.lost}</p>
                  <p className="font-mono font-black text-sm text-gray-500 dark:text-slate-400 tabular-nums">
                    {formatNumber(captain.lost, lang)}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-1">{t.captainsPage.winPct}</p>
                  <p className="font-mono font-black text-sm text-flag-500 dark:text-emerald-400 tabular-nums">
                    {formatDecimal(captain.winPercentage, lang, 1)}%
                  </p>
                </div>
              </div>

              <div className="mt-3.5 flex items-center gap-2">
                {matched && (
                  <button
                    type="button"
                    onClick={() => toggleTray(captain.id)}
                    aria-pressed={isInTray(captain.id)}
                    className={`min-h-[38px] px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isInTray(captain.id)
                        ? 'bg-flag-600 text-white border-flag-600'
                        : 'bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700'
                    }`}
                  >
                    {isInTray(captain.id) ? (
                      <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{isInTray(captain.id) ? (lang === 'bn' ? 'যোগ হয়েছে' : 'In Tray') : (lang === 'bn' ? '+ তুলনা' : '+ Compare')}</span>
                  </button>
                )}
                <Link
                  to={`/players/${captain.id}`}
                  aria-label={`${t.a11y.viewPlayerProfile} ${displayName}`}
                  className="flex-1 min-h-[38px] py-2 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl text-center text-xs font-bold text-gray-600 dark:text-slate-200 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
                >
                  {t.common.viewFullProfile} <ChevronRight className="w-4 h-4 ml-1" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
