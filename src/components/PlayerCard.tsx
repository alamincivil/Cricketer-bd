import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronRight, GitCompareArrows, ImageDown, MapPin, RotateCcw } from 'lucide-react';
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
  translateDistrict,
  translateDivision,
  translateEraTag,
  translateFormat,
  translateRole,
} from '../i18n/translations';
import { PlayerCardScope } from '../utils/statCardCanvas';
import { useCompareTray } from '../services/compareTray';
import PlayerAvatar from './PlayerAvatar';
import FavoriteButton from './FavoriteButton';
import StatCardModal from './StatCardModal';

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
  const { isInTray, toggle: toggleTray } = useCompareTray();
  const division = getPlayerDivision(player);
  const [peekFormat, setPeekFormat] = useState<string | null>(null);
  const [statCardOpen, setStatCardOpen] = useState(false);
  const inCompareTray = isInTray(player.id);

  const scopedKey = scopedFormats ? scopedFormats.join(',') : '';
  useEffect(() => {
    setPeekFormat(null);
  }, [scopedKey, player.id]);

  const effectiveFormats = peekFormat ? [peekFormat] : scopedFormats;
  const stats = computeScopedCareerStats(player.statsSummary, effectiveFormats);

  const getFormatKey = (fmt: string): 'test' | 'odi' | 't20i' | null => {
    const normalized = fmt.trim().toLowerCase();
    if (normalized === 'test') return 'test';
    if (normalized === 'odi') return 'odi';
    if (normalized === 't20i' || normalized === 't20') return 't20i';
    return null;
  };

  const peekFormatStats = peekFormat
    ? (() => {
        const key = getFormatKey(peekFormat);
        return key ? player.statsSummary[key] : undefined;
      })()
    : undefined;

  const hasMultipleFormats = player.formats.length > 1;

  const renderStatSummary = () => {
    if (stats.matches === 0) {
      if (peekFormat) {
        return lang === 'bn'
          ? `${translateFormat(peekFormat, lang)} পরিসংখ্যান নেই`
          : `No ${translateFormat(peekFormat, lang)} stats yet`;
      }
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

  const handleToggleFormat = (format: string) => {
    setPeekFormat((prev) => (prev === format ? null : format));
  };

  const peekMetaParts: string[] = [];
  if (peekFormat && stats.matches > 0) {
    peekMetaParts.push(`${formatNumber(stats.matches, lang)} ${t.playersPage.statMatchesShort}`);
    if (typeof stats.battingAvg === 'number' && stats.battingAvg > 0) {
      peekMetaParts.push(`${t.playersPage.statAvgShort} ${formatDecimal(stats.battingAvg, lang)}`);
    }
    if (peekFormatStats?.highScore) {
      peekMetaParts.push(`${lang === 'bn' ? 'সর্বোচ্চ' : 'HS'} ${peekFormatStats.highScore}`);
    } else if (typeof stats.economy === 'number' && stats.economy > 0) {
      peekMetaParts.push(`${t.playersPage.statEconShort} ${formatDecimal(stats.economy, lang)}`);
    }
  }

  const modalInitialScope: PlayerCardScope =
    peekFormat === 'Test' || peekFormat === 'ODI' || peekFormat === 'T20I'
      ? peekFormat
      : 'Career';

  return (
    <>
    <article className="relative group bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-slate-800 hover:shadow-xl dark:hover:border-emerald-800 transition-all duration-300 transform hover:-translate-y-1 flex flex-col">
      <div className="absolute top-4 left-4 z-10">
        <button
          type="button"
          onClick={() => setStatCardOpen(true)}
          aria-label={
            lang === 'bn'
              ? `${getLocalizedPlayerName(player, lang, 'short')} স্ট্যাট কার্ড ডাউনলোড করুন`
              : `Download ${player.knownAs} stat card`
          }
          title={lang === 'bn' ? 'স্ট্যাট কার্ড এক্সপোর্ট' : 'Export stat card'}
          className="w-9 h-9 rounded-full bg-white/90 dark:bg-slate-800/90 border border-gray-200/80 dark:border-slate-700 text-gray-500 dark:text-slate-300 hover:text-flag-600 dark:hover:text-emerald-400 hover:border-flag-500/50 dark:hover:border-emerald-500/60 shadow-xs flex items-center justify-center transition-colors cursor-pointer"
        >
          <ImageDown className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
      <div className="absolute top-4 right-4 z-10">
        <FavoriteButton player={player} />
      </div>

      <div className="p-6 pb-4 flex flex-col items-center text-center flex-1">
        <Link
          to={`/players/${player.id}`}
          className="flex flex-col items-center text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-flag-500 dark:focus-visible:ring-emerald-400 rounded-xl"
        >
          <PlayerAvatar name={player.fullName} imageUrl={player.imageUrl} division={division} size="md" />

          <h3 className="mt-4 text-xl font-extrabold tracking-tight text-gray-900 dark:text-slate-100 group-hover:text-flag-500 dark:group-hover:text-emerald-400 transition-colors">
            {getLocalizedPlayerName(player, lang, 'short')}
          </h3>
          <p className="text-flag-500 dark:text-emerald-400 font-bold text-xs uppercase tracking-wider mt-0.5 mb-1">
            {translateRole(player.role, lang)}
          </p>
        </Link>

        <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 mb-1 inline-flex items-center justify-center gap-1.5 flex-wrap">
          <span>{translateDivision(division, lang)}</span>
          {player.district && (
            <>
              <span aria-hidden="true" className="text-gray-300 dark:text-slate-600">·</span>
              <span className="inline-flex items-center gap-0.5">
                <MapPin className="w-3 h-3 text-gray-400 dark:text-slate-500" aria-hidden="true" />
                {translateDistrict(player.district, lang)}
              </span>
            </>
          )}
        </p>

        <div
          className={`w-full rounded-xl px-3 py-2 mt-1 mb-3 transition-colors tabular-nums ${
            peekFormat
              ? 'bg-flag-50/90 dark:bg-emerald-950/50 border border-flag-500/20 dark:border-emerald-700/50'
              : 'bg-gray-50/70 dark:bg-slate-800/50 border border-transparent'
          }`}
          aria-live="polite"
        >
          <div className="text-xs text-gray-700 dark:text-slate-200 font-semibold">
            {renderStatSummary()}
          </div>
          {peekMetaParts.length > 0 && (
            <div className="mt-0.5 text-[11px] font-medium text-flag-600 dark:text-emerald-300">
              {peekMetaParts.join(' · ')}
            </div>
          )}
        </div>

        {/* Interactive Format Quick-Peek Controls */}
        <div
          className="flex flex-wrap justify-center items-center gap-1.5 mb-3"
          role="group"
          aria-label={lang === 'bn' ? 'ফরম্যাট অনুযায়ী পরিসংখ্যান দেখুন' : 'Quick peek stats by format'}
        >
          {player.formats.map((format) => {
            const isActive = peekFormat === format;
            const canPeek = hasMultipleFormats || getFormatKey(format) !== null;
            return canPeek ? (
              <button
                key={format}
                type="button"
                onClick={() => handleToggleFormat(format)}
                aria-pressed={isActive}
                title={
                  isActive
                    ? lang === 'bn'
                      ? 'সব ফরম্যাটে ফিরুন'
                      : 'Reset to overall stats'
                    : lang === 'bn'
                      ? `${translateFormat(format, lang)} পরিসংখ্যান দেখুন`
                      : `Peek ${translateFormat(format, lang)} stats`
                }
                className={`min-h-[30px] px-2.5 py-1 text-[11px] font-bold rounded-md uppercase tracking-wide transition-all cursor-pointer border ${
                  isActive
                    ? 'bg-flag-red-600 text-white border-flag-red-600 shadow-xs'
                    : 'bg-flag-red-50 dark:bg-rose-950/60 text-flag-red-600 dark:text-rose-300 border-transparent hover:border-flag-red-300 dark:hover:border-rose-700'
                }`}
              >
                {translateFormat(format, lang)}
              </button>
            ) : (
              <span
                key={format}
                className="min-h-[30px] inline-flex items-center px-2.5 py-1 bg-flag-red-50 dark:bg-rose-950/60 text-flag-red-600 dark:text-rose-300 text-[11px] font-bold rounded-md uppercase tracking-wide"
              >
                {translateFormat(format, lang)}
              </span>
            );
          })}
          {peekFormat && (
            <button
              type="button"
              onClick={() => setPeekFormat(null)}
              aria-label={lang === 'bn' ? 'রিসেট' : 'Reset format peek'}
              title={lang === 'bn' ? 'সব ফরম্যাটে ফিরুন' : 'Show overall stats'}
              className="min-h-[30px] px-2 py-1 inline-flex items-center gap-1 rounded-md text-[11px] font-bold text-gray-500 dark:text-slate-400 hover:text-flag-600 dark:hover:text-emerald-400 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>{lang === 'bn' ? 'সব' : 'All'}</span>
            </button>
          )}
        </div>

        {player.eraTags.length > 0 && (
          <div className="flex flex-wrap justify-center gap-1.5">
            {player.eraTags.map((tag) => (
              <span key={tag} className="text-[11px] text-gray-500 dark:text-slate-400 font-medium">
                #{translateEraTag(tag, lang)}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Action Row */}
      <div className="px-4 py-2.5 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-gray-50/40 dark:bg-slate-900/60">
        <button
          type="button"
          onClick={() => toggleTray(player.id)}
          aria-pressed={inCompareTray}
          className={`min-h-[40px] px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
            inCompareTray
              ? 'bg-flag-600 text-white shadow-xs'
              : 'text-gray-500 dark:text-slate-400 hover:text-flag-600 dark:hover:text-emerald-400 hover:bg-flag-50 dark:hover:bg-emerald-950/40'
          }`}
        >
          {inCompareTray ? (
            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <GitCompareArrows className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>
            {inCompareTray
              ? lang === 'bn'
                ? 'তুলনায় যুক্ত'
                : 'In Compare'
              : lang === 'bn'
                ? '+ তুলনা'
                : '+ Compare'}
          </span>
        </button>

        <Link
          to={`/players/${player.id}`}
          className="min-h-[40px] px-2.5 inline-flex items-center gap-1 rounded-lg text-xs font-bold text-flag-600 dark:text-emerald-400 hover:bg-flag-50 dark:hover:bg-emerald-950/40 transition-colors"
        >
          <span>{t.common.viewProfile}</span>
          <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
        </Link>
      </div>
    </article>

    {statCardOpen && (
      <StatCardModal
        isOpen={statCardOpen}
        onClose={() => setStatCardOpen(false)}
        mode="player"
        player={player}
        initialScope={modalInitialScope}
      />
    )}
    </>
  );
}
