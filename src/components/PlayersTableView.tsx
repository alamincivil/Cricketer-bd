import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Check, Plus, Star } from 'lucide-react';
import { Player } from '../types/player';
import {
  computeScopedCareerStats,
  getPlayerDivision,
  PlayerSortOption,
} from '../services/players';
import { useLanguage } from '../contexts/LanguageContext';
import { useFavoritesContext } from '../contexts/FavoritesContext';
import {
  formatDecimal,
  formatNumber,
  getLocalizedPlayerName,
  translateDistrict,
  translateRole,
} from '../i18n/translations';
import { useCompareTray } from '../services/compareTray';
import PlayerAvatar from './PlayerAvatar';

interface PlayersTableViewProps {
  players: Player[];
  sortBy: PlayerSortOption;
  onSortChange: (next: PlayerSortOption) => void;
  scopedFormats?: string[];
}

export default function PlayersTableView({
  players,
  sortBy,
  onSortChange,
  scopedFormats,
}: PlayersTableViewProps) {
  const { lang, t } = useLanguage();
  const { isFavorite, toggleFavorite } = useFavoritesContext();
  const { isInTray, toggle: toggleTray } = useCompareTray();

  const renderSortIcon = (key: PlayerSortOption) => {
    if (sortBy !== key) return null;
    if (key === 'economy' || key === 'nameAsc') {
      return <ArrowUp className="w-3 h-3 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />;
    }
    return <ArrowDown className="w-3 h-3 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />;
  };

  const thSortBtn = (key: PlayerSortOption, label: string, align: 'left' | 'right' = 'right') => {
    const active = sortBy === key;
    return (
      <button
        type="button"
        onClick={() => onSortChange(key)}
        className={`inline-flex items-center gap-1 cursor-pointer transition-colors hover:text-flag-700 dark:hover:text-emerald-300 ${
          align === 'right' ? 'justify-end ml-auto' : ''
        } ${active ? 'text-flag-700 dark:text-emerald-400 font-black' : ''}`}
      >
        <span>{label}</span>
        {renderSortIcon(key)}
      </button>
    );
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[760px]">
          <thead>
            <tr className="bg-gray-50/90 dark:bg-slate-800/80 border-b border-gray-200 dark:border-slate-700 text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
              <th className="sticky left-0 z-10 bg-gray-50 dark:bg-slate-800 py-3 px-4 border-r border-gray-100 dark:border-slate-700/80 whitespace-nowrap">
                {thSortBtn('nameAsc', lang === 'bn' ? 'খেলোয়াড়' : 'Player', 'left')}
              </th>
              <th className="py-3 px-3 whitespace-nowrap">{lang === 'bn' ? 'ভূমিকা' : 'Role'}</th>
              <th className="py-3 px-3 text-right whitespace-nowrap">
                {thSortBtn('matches', t.playersPage.statMatchesShort)}
              </th>
              <th className="py-3 px-3 text-right whitespace-nowrap">
                {thSortBtn('runs', t.common.runs)}
              </th>
              <th className="py-3 px-3 text-right whitespace-nowrap">
                {thSortBtn('battingAvg', t.playersPage.statAvgShort)}
              </th>
              <th className="py-3 px-3 text-right whitespace-nowrap">
                {thSortBtn('strikeRate', t.playersPage.statSrShort)}
              </th>
              <th className="py-3 px-3 text-right whitespace-nowrap">
                {thSortBtn('wickets', t.common.wickets)}
              </th>
              <th className="py-3 px-3 text-right whitespace-nowrap">
                {thSortBtn('economy', t.playersPage.statEconShort)}
              </th>
              <th className="py-3 px-3 text-right whitespace-nowrap">
                {lang === 'bn' ? 'অ্যাকশন' : 'Actions'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 tabular-nums">
            {players.map((player) => {
              const division = getPlayerDivision(player);
              const stats = computeScopedCareerStats(player.statsSummary, scopedFormats);
              const fav = isFavorite(player.id);
              const inTray = isInTray(player.id);

              return (
                <tr
                  key={player.id}
                  className="hover:bg-gray-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 py-2.5 px-4 border-r border-gray-100 dark:border-slate-800/80">
                    <Link
                      to={`/players/${player.id}`}
                      className="flex items-center gap-2.5 group min-w-[180px]"
                    >
                      <PlayerAvatar
                        name={player.fullName}
                        imageUrl={player.imageUrl}
                        division={division}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-gray-900 dark:text-slate-100 group-hover:text-flag-600 dark:group-hover:text-emerald-400 truncate">
                          {getLocalizedPlayerName(player, lang, 'short')}
                        </p>
                        {player.district && (
                          <p className="text-[10px] font-medium text-gray-500 dark:text-slate-400 truncate">
                            {translateDistrict(player.district, lang)}
                          </p>
                        )}
                      </div>
                    </Link>
                  </td>
                  <td className="py-2.5 px-3 text-xs font-semibold text-gray-600 dark:text-slate-300 whitespace-nowrap">
                    {translateRole(player.role, lang)}
                  </td>
                  <td className={`py-2.5 px-3 text-right font-semibold ${sortBy === 'matches' ? 'text-flag-700 dark:text-emerald-400 font-black' : 'text-gray-700 dark:text-slate-300'}`}>
                    {stats.matches > 0 ? formatNumber(stats.matches, lang) : '—'}
                  </td>
                  <td className={`py-2.5 px-3 text-right font-bold ${sortBy === 'runs' ? 'text-flag-700 dark:text-emerald-400 font-black' : 'text-gray-900 dark:text-slate-100'}`}>
                    {stats.matches > 0 ? formatNumber(stats.runs, lang) : '—'}
                  </td>
                  <td className={`py-2.5 px-3 text-right ${sortBy === 'battingAvg' ? 'text-flag-700 dark:text-emerald-400 font-black' : 'text-gray-700 dark:text-slate-300'}`}>
                    {typeof stats.battingAvg === 'number' && stats.battingAvg > 0
                      ? formatDecimal(stats.battingAvg, lang, 2)
                      : '—'}
                  </td>
                  <td className={`py-2.5 px-3 text-right ${sortBy === 'strikeRate' ? 'text-flag-700 dark:text-emerald-400 font-black' : 'text-gray-700 dark:text-slate-300'}`}>
                    {typeof stats.strikeRate === 'number' && stats.strikeRate > 0
                      ? formatDecimal(stats.strikeRate, lang, 1)
                      : '—'}
                  </td>
                  <td className={`py-2.5 px-3 text-right font-bold ${sortBy === 'wickets' ? 'text-flag-red-600 dark:text-rose-400 font-black' : 'text-flag-red-600/90 dark:text-rose-400/90'}`}>
                    {stats.matches > 0 ? formatNumber(stats.wickets, lang) : '—'}
                  </td>
                  <td className={`py-2.5 px-3 text-right ${sortBy === 'economy' ? 'text-flag-700 dark:text-emerald-400 font-black' : 'text-gray-700 dark:text-slate-300'}`}>
                    {typeof stats.economy === 'number' && stats.economy > 0
                      ? formatDecimal(stats.economy, lang, 2)
                      : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleTray(player.id)}
                        aria-pressed={inTray}
                        aria-label={
                          inTray
                            ? lang === 'bn'
                              ? 'তুলনা ট্রে থেকে সরান'
                              : 'Remove from compare tray'
                            : lang === 'bn'
                              ? 'তুলনা ট্রেতে যোগ করুন'
                              : 'Add to compare tray'
                        }
                        className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap border ${
                          inTray
                            ? 'bg-flag-600 border-flag-600 text-white'
                            : 'bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-500'
                        }`}
                      >
                        {inTray ? (
                          <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                        ) : (
                          <Plus className="w-3 h-3 shrink-0" aria-hidden="true" />
                        )}
                        <span>{lang === 'bn' ? (inTray ? 'যোগকৃত' : 'তুলনা') : inTray ? 'Added' : 'Compare'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(player.id)}
                        aria-pressed={fav}
                        aria-label={
                          fav
                            ? lang === 'bn'
                              ? 'প্রিয় থেকে সরান'
                              : 'Remove favorite'
                            : lang === 'bn'
                              ? 'প্রিয়তে যোগ করুন'
                              : 'Add favorite'
                        }
                        className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                          fav
                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
                            : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-amber-500'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${fav ? 'fill-current' : ''}`} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
