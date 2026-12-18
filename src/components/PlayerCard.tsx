import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { Player } from '../types/player';
import {
  computeScopedCareerStats,
  getPlayerDivision,
  PlayerSortOption,
} from '../services/players';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatDecimal,
  formatNumber,
  getLocalizedPlayerName,
  translateDivision,
  translateEraTag,
  translateFormat,
  translateRole,
} from '../i18n/translations';
import PlayerAvatar from './PlayerAvatar';
import FavoriteButton from './FavoriteButton';

interface PlayerCardProps {
  player: Player;
  highlightSort?: PlayerSortOption;
  scopedFormats?: string[];
}

export default function PlayerCard({
  player,
  highlightSort = 'default',
  scopedFormats,
}: PlayerCardProps) {
  const { lang, t } = useLanguage();
  const division = getPlayerDivision(player);
  const stats = computeScopedCareerStats(player.statsSummary, scopedFormats);

  const renderStatSummary = () => {
    if (stats.matches === 0) {
      if (division === 'domestic') {
        return t.common.domesticCircuit;
      }
      return t.common.squadMember;
    }

    if (highlightSort === 'battingAvg' && typeof stats.battingAvg === 'number' && stats.battingAvg > 0) {
      return (
        <>
          <span className="font-bold text-flag-600 dark:text-emerald-400">
            {t.playersPage.statAvgShort} {formatDecimal(stats.battingAvg, lang)}
          </span>
          <span aria-hidden="true"> · </span>
          <span>
            {formatNumber(stats.runs, lang)} {t.common.runs}
          </span>
        </>
      );
    }

    if (highlightSort === 'strikeRate' && typeof stats.strikeRate === 'number' && stats.strikeRate > 0) {
      return (
        <>
          <span className="font-bold text-flag-600 dark:text-emerald-400">
            {t.playersPage.statSrShort} {formatDecimal(stats.strikeRate, lang)}
          </span>
          <span aria-hidden="true"> · </span>
          <span>
            {formatNumber(stats.runs, lang)} {t.common.runs}
          </span>
        </>
      );
    }

    if (highlightSort === 'economy' && typeof stats.economy === 'number' && stats.economy > 0) {
      return (
        <>
          <span className="font-bold text-flag-600 dark:text-emerald-400">
            {t.playersPage.statEconShort} {formatDecimal(stats.economy, lang)}
          </span>
          <span aria-hidden="true"> · </span>
          <span>
            {formatNumber(stats.wickets, lang)} {t.common.wickets}
          </span>
        </>
      );
    }

    if (highlightSort === 'matches') {
      return (
        <>
          <span className="font-bold text-flag-600 dark:text-emerald-400">
            {formatNumber(stats.matches, lang)} {t.playersPage.statMatchesShort}
          </span>
          <span aria-hidden="true"> · </span>
          <span>
            {formatNumber(stats.runs, lang)} {t.common.runs}
          </span>
        </>
      );
    }

    return `${formatNumber(stats.runs, lang)} ${t.common.runs} · ${formatNumber(stats.wickets, lang)} ${t.common.wickets}`;
  };

  return (
    <div className="relative group">
      <div className="absolute top-4 right-4 z-10">
        <FavoriteButton player={player} />
      </div>
      <Link
        to={`/players/${player.id}`}
        className="block bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-slate-800 hover:shadow-xl dark:hover:border-emerald-800 transition-all duration-300 transform hover:-translate-y-1"
      >
        <div className="p-6 flex flex-col items-center text-center">
          <PlayerAvatar name={player.fullName} imageUrl={player.imageUrl} division={division} size="md" />

          <h3 className="mt-4 text-xl font-extrabold tracking-tight text-gray-900 dark:text-slate-100 group-hover:text-flag-500 dark:group-hover:text-emerald-400 transition-colors">
            {getLocalizedPlayerName(player, lang, 'short')}
          </h3>
          <p className="text-flag-500 dark:text-emerald-400 font-bold text-xs uppercase tracking-wider mt-0.5 mb-1">
            {translateRole(player.role, lang)}
          </p>
          <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 mb-1">
            {translateDivision(division, lang)}
          </p>
          <div className="text-xs text-gray-600 dark:text-slate-300 font-medium mb-3.5 tabular-nums">
            {renderStatSummary()}
          </div>

          <div className="flex flex-wrap justify-center gap-1.5 mb-4">
            {player.formats.map((format) => (
              <span key={format} className="px-2.5 py-0.5 bg-flag-red-50 dark:bg-rose-950/60 text-flag-red-600 dark:text-rose-300 text-[11px] font-bold rounded-md uppercase tracking-wide">
                {translateFormat(format, lang)}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap justify-center gap-1.5 mb-4">
            {player.eraTags.map((tag) => (
              <span key={tag} className="text-[11px] text-gray-500 dark:text-slate-400 font-medium">
                #{translateEraTag(tag, lang)}
              </span>
            ))}
          </div>

          <div className="w-full pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-between items-center">
            <span className="text-xs font-bold text-gray-500 dark:text-slate-400 group-hover:text-flag-500 dark:group-hover:text-emerald-400 transition-colors">{t.common.viewProfile}</span>
            <ChevronRight className="w-4 h-4 text-flag-500 dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>
      </Link>
    </div>
  );
}
