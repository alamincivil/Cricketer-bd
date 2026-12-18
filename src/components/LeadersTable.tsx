import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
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
  translateRole,
} from '../i18n/translations';
import PlayerAvatar from './PlayerAvatar';

interface LeadersTableProps {
  leaders: LeaderStat[];
  statType: LeaderboardCategory;
  showFormatTag?: boolean;
}

function getNumericMetricForBar(leader: LeaderStat, statType: LeaderboardCategory): number {
  switch (statType) {
    case 'runs':
      return leader.runs || 0;
    case 'wickets':
      return leader.wickets || 0;
    case 'hundreds':
      return leader.hundreds || 0;
    case 'fiveWickets':
      return leader.fiveWickets || 0;
    case 'battingAvg':
      return leader.battingAvg || 0;
    case 'strikeRate':
      return leader.strikeRate || 0;
    case 'economy':
      return leader.economy || 0;
    case 'matches':
      return leader.matches || 0;
    case 'highScore':
      return parseHighScore(leader.highScore)?.runs || 0;
    case 'bestBowling':
      return parseBestBowling(leader.bestBowling)?.wickets || 0;
    default:
      return 0;
  }
}

export default function LeadersTable({
  leaders,
  statType,
  showFormatTag = false,
}: LeadersTableProps) {
  const { lang, t } = useLanguage();
  const discipline = getLeaderboardDiscipline(statType);
  const isBowling = discipline === 'bowling';

  const topNumeric = leaders.length > 0 ? getNumericMetricForBar(leaders[0], statType) : 0;

  const getBarPct = (leader: LeaderStat): number => {
    const val = getNumericMetricForBar(leader, statType);
    if (val <= 0 || topNumeric <= 0) return 0;
    if (statType === 'economy') {
      // Lower economy is better; #1 (lowest) gets 100%
      return Math.min(100, Math.max(12, (topNumeric / val) * 100));
    }
    return Math.min(100, (val / topNumeric) * 100);
  };

  const getPrimaryHeaderLabel = (): string => {
    switch (statType) {
      case 'runs':
        return t.common.runs;
      case 'wickets':
        return t.common.wickets;
      case 'hundreds':
        return t.common.hundreds;
      case 'highScore':
        return t.common.hsShort;
      case 'bestBowling':
        return t.common.bbiShort;
      case 'battingAvg':
        return t.common.avgShort;
      case 'strikeRate':
        return t.common.srShort;
      case 'economy':
        return t.common.econShort;
      case 'fiveWickets':
        return t.common.fiveWiShort;
      case 'matches':
        return t.common.matches;
      default:
        return t.common.runs;
    }
  };

  const renderPrimaryValue = (leader: LeaderStat): string => {
    switch (statType) {
      case 'runs':
        return formatNumber(leader.runs || 0, lang);
      case 'wickets':
        return formatNumber(leader.wickets || 0, lang);
      case 'hundreds':
        return formatNumber(leader.hundreds || 0, lang);
      case 'fiveWickets':
        return formatNumber(leader.fiveWickets || 0, lang);
      case 'battingAvg':
        return leader.battingAvg !== undefined ? formatDecimal(leader.battingAvg, lang, 2) : '—';
      case 'strikeRate':
        return leader.strikeRate !== undefined ? formatDecimal(leader.strikeRate, lang, 2) : '—';
      case 'economy':
        return leader.economy !== undefined ? formatDecimal(leader.economy, lang, 2) : '—';
      case 'highScore':
        return localizeStatFigure(leader.highScore, lang);
      case 'bestBowling':
        return localizeStatFigure(leader.bestBowling, lang);
      case 'matches':
        return formatNumber(leader.matches, lang);
      default:
        return '—';
    }
  };

  const getFigureFormatTag = (leader: LeaderStat): string | null => {
    if (!showFormatTag) return null;
    if (statType === 'highScore' && leader.highScoreFormat) {
      return translateFormat(leader.highScoreFormat, lang);
    }
    if (statType === 'bestBowling' && leader.bestBowlingFormat) {
      return translateFormat(leader.bestBowlingFormat, lang);
    }
    return null;
  };

  interface SecondaryCol {
    key: string;
    label: string;
    render: (leader: LeaderStat) => React.ReactNode;
    emphasized?: boolean;
  }

  const secondaryCols: SecondaryCol[] = (() => {
    if (statType === 'matches') {
      return [
        {
          key: 'runs',
          label: t.common.runs,
          emphasized: true,
          render: (l) => formatNumber(l.runs || 0, lang),
        },
        {
          key: 'wickets',
          label: t.common.wickets,
          emphasized: true,
          render: (l) => formatNumber(l.wickets || 0, lang),
        },
        {
          key: 'avg',
          label: t.common.avgShort,
          render: (l) => (l.battingAvg !== undefined ? formatDecimal(l.battingAvg, lang, 2) : '—'),
        },
        {
          key: 'formats',
          label: t.common.formats,
          render: (l) => (
            <span className="inline-flex items-center justify-center gap-1 flex-wrap">
              {l.player.formats
                .filter((f) => f !== 'Domestic')
                .map((f) => (
                  <span
                    key={f}
                    className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-slate-800 text-[10px] font-bold text-gray-600 dark:text-slate-300"
                  >
                    {translateFormat(f, lang)}
                  </span>
                ))}
            </span>
          ),
        },
      ];
    }

    if (isBowling) {
      const cols: SecondaryCol[] = [];
      if (statType !== 'wickets') {
        cols.push({
          key: 'wickets',
          label: t.common.wickets,
          emphasized: true,
          render: (l) => formatNumber(l.wickets || 0, lang),
        });
      }
      if (statType !== 'economy') {
        cols.push({
          key: 'econ',
          label: t.common.econShort,
          emphasized: statType === 'wickets',
          render: (l) => (l.economy !== undefined ? formatDecimal(l.economy, lang, 2) : '—'),
        });
      }
      if (statType !== 'fiveWickets') {
        cols.push({
          key: 'fiveW',
          label: t.common.fiveWiShort,
          render: (l) => formatNumber(l.fiveWickets ?? 0, lang),
        });
      }
      if (statType !== 'bestBowling') {
        cols.push({
          key: 'bbi',
          label: t.common.bbiShort,
          emphasized: true,
          render: (l) => localizeStatFigure(l.bestBowling, lang),
        });
      }
      cols.push({
        key: 'wpm',
        label: t.leadersPage.wicketsPerMatch,
        render: (l) => formatDecimal(l.perMatch, lang, 2),
      });
      return cols;
    }

    // Batting discipline
    const cols: SecondaryCol[] = [];
    if (statType !== 'runs') {
      cols.push({
        key: 'runs',
        label: t.common.runs,
        emphasized: true,
        render: (l) => formatNumber(l.runs || 0, lang),
      });
    }
    if (statType !== 'battingAvg') {
      cols.push({
        key: 'avg',
        label: t.common.avgShort,
        emphasized: statType === 'runs',
        render: (l) => (l.battingAvg !== undefined ? formatDecimal(l.battingAvg, lang, 2) : '—'),
      });
    }
    if (statType !== 'strikeRate') {
      cols.push({
        key: 'sr',
        label: t.common.srShort,
        render: (l) => (l.strikeRate !== undefined ? formatDecimal(l.strikeRate, lang, 2) : '—'),
      });
    }
    if (statType !== 'highScore') {
      cols.push({
        key: 'hs',
        label: t.common.hsShort,
        emphasized: true,
        render: (l) => localizeStatFigure(l.highScore, lang),
      });
    }
    if (statType === 'hundreds') {
      cols.push({
        key: 'fifties',
        label: t.common.fifties,
        render: (l) => formatNumber(l.fifties ?? 0, lang),
      });
    } else {
      cols.push({
        key: 'milestones',
        label: t.common.hundredsFifties,
        render: (l) => `${formatNumber(l.hundreds ?? 0, lang)} / ${formatNumber(l.fifties ?? 0, lang)}`,
      });
    }
    return cols;
  })();

  const primaryAccentClass = isBowling
    ? 'text-flag-red-500 dark:text-rose-400'
    : 'text-gray-900 dark:text-slate-100';
  const barAccentClass = isBowling
    ? 'bg-flag-red-500 dark:bg-rose-400'
    : 'bg-flag-500 dark:bg-emerald-400';

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 dark:bg-slate-800/80 border-b border-gray-100 dark:border-slate-800">
              <th className="px-5 py-4 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400">
                {t.leadersPage.rank}
              </th>
              <th className="px-5 py-4 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400">
                {t.leadersPage.player}
              </th>
              {statType !== 'matches' && (
                <th className="px-4 py-4 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400 text-center whitespace-nowrap">
                  {t.common.matches}
                </th>
              )}
              <th className="px-4 py-4 text-xs font-bold uppercase tracking-widest text-flag-600 dark:text-emerald-400 text-center whitespace-nowrap">
                {getPrimaryHeaderLabel()}
              </th>
              {secondaryCols.map((col) => (
                <th
                  key={col.key}
                  className="px-4 py-4 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400 text-center whitespace-nowrap"
                >
                  {col.label}
                </th>
              ))}
              <th className="px-5 py-4 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400 text-right">
                {t.leadersPage.profile}
              </th>
            </tr>
          </thead>
          <tbody>
            {leaders.map((leader, index) => {
              const displayName = getLocalizedPlayerName(leader.player, lang, 'short');
              const figureFormat = getFigureFormatTag(leader);
              const barPct = getBarPct(leader);

              return (
                <tr
                  key={leader.player.id}
                  className={`border-b border-gray-50 dark:border-slate-800 last:border-0 transition-colors hover:bg-gray-50/50 dark:hover:bg-slate-800/50 ${
                    index === 0
                      ? 'bg-flag-gold-50/30 dark:bg-amber-950/20'
                      : index < 5
                        ? 'bg-flag-red-50/10 dark:bg-rose-950/15'
                        : ''
                  }`}
                >
                  <td className="px-5 py-4">
                    <span
                      className={`font-black tabular-nums ${
                        index === 0
                          ? 'text-flag-gold-500 dark:text-amber-400 text-lg'
                          : 'text-gray-300 dark:text-slate-600'
                      }`}
                    >
                      #{formatNumber(index + 1, lang)}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <Link to={`/players/${leader.player.id}`} className="flex items-center group">
                      <PlayerAvatar
                        name={leader.player.fullName}
                        imageUrl={leader.player.imageUrl}
                        size="sm"
                      />
                      <div className="ml-3">
                        <p className="font-bold text-gray-900 dark:text-slate-100 group-hover:text-flag-500 dark:group-hover:text-emerald-400 transition-colors">
                          {displayName}
                        </p>
                        <p className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-widest">
                          {translateRole(leader.player.role, lang)}
                        </p>
                      </div>
                    </Link>
                  </td>
                  {statType !== 'matches' && (
                    <td className="px-4 py-4 text-center font-mono font-medium text-gray-600 dark:text-slate-300 tabular-nums">
                      {formatNumber(leader.matches, lang)}
                    </td>
                  )}
                  <td className="px-4 py-4 text-center">
                    <div className="inline-flex items-center justify-center gap-1.5">
                      <span className={`font-mono font-black text-lg tabular-nums ${primaryAccentClass}`}>
                        {renderPrimaryValue(leader)}
                      </span>
                      {figureFormat && (
                        <span className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-slate-800 text-[10px] font-bold text-gray-500 dark:text-slate-300">
                          {figureFormat}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 w-20 bg-gray-100 dark:bg-slate-800 rounded-full h-1 mx-auto">
                      <div
                        className={`h-1 rounded-full ${barAccentClass}`}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  </td>
                  {secondaryCols.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-4 text-center font-mono text-sm tabular-nums whitespace-nowrap ${
                        col.emphasized
                          ? 'font-semibold text-gray-800 dark:text-slate-100'
                          : 'text-gray-600 dark:text-slate-300'
                      }`}
                    >
                      {col.render(leader)}
                    </td>
                  ))}
                  <td className="px-5 py-4 text-right">
                    <Link
                      to={`/players/${leader.player.id}`}
                      aria-label={`${t.a11y.viewPlayerProfile} ${displayName}`}
                      className="inline-flex items-center text-flag-500 dark:text-emerald-400 hover:text-flag-600 dark:hover:text-emerald-300 transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile View */}
      <div className="md:hidden divide-y divide-gray-50 dark:divide-slate-800">
        {leaders.map((leader, index) => {
          const displayName = getLocalizedPlayerName(leader.player, lang, 'short');
          const figureFormat = getFigureFormatTag(leader);
          const barPct = getBarPct(leader);
          const mobileSecondary = secondaryCols.slice(0, 3);

          return (
            <div
              key={`${leader.player.id}-mobile`}
              className={`p-5 ${
                index === 0
                  ? 'bg-flag-gold-50/30 dark:bg-amber-950/20'
                  : index < 5
                    ? 'bg-flag-red-50/10 dark:bg-rose-950/15'
                    : ''
              }`}
            >
              <div className="flex justify-between items-start mb-4">
                <Link to={`/players/${leader.player.id}`} className="flex items-center min-w-0">
                  <PlayerAvatar
                    name={leader.player.fullName}
                    imageUrl={leader.player.imageUrl}
                    size="sm"
                  />
                  <div className="ml-3 min-w-0">
                    <p className="font-bold text-gray-900 dark:text-slate-100 truncate">
                      {displayName}
                    </p>
                    <p className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-widest truncate">
                      {translateRole(leader.player.role, lang)}
                    </p>
                  </div>
                </Link>
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs tabular-nums shrink-0 ${
                    index === 0
                      ? 'bg-flag-gold-500 text-white'
                      : 'bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-400'
                  }`}
                >
                  #{formatNumber(index + 1, lang)}
                </div>
              </div>

              <div className="bg-white/60 dark:bg-slate-800/70 rounded-2xl p-3.5 border border-gray-100 dark:border-slate-700/80 space-y-3">
                <div className="grid grid-cols-2 gap-3 items-center">
                  <div className="text-center">
                    <p className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-1">
                      {getPrimaryHeaderLabel()}
                    </p>
                    <div className="inline-flex items-center justify-center gap-1">
                      <p className={`font-mono font-black text-lg tabular-nums ${primaryAccentClass}`}>
                        {renderPrimaryValue(leader)}
                      </p>
                      {figureFormat && (
                        <span className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-slate-700 text-[9px] font-bold text-gray-500 dark:text-slate-300">
                          {figureFormat}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 w-full bg-gray-100 dark:bg-slate-700 rounded-full h-1">
                      <div
                        className={`h-1 rounded-full ${barAccentClass}`}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-1">
                      {t.common.matches}
                    </p>
                    <p className="font-mono font-bold text-gray-700 dark:text-slate-200 tabular-nums">
                      {formatNumber(leader.matches, lang)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-gray-100 dark:border-slate-700/80 tabular-nums text-center">
                  {mobileSecondary.map((col) => (
                    <div key={col.key}>
                      <p className="text-[9px] font-bold text-gray-400 dark:text-slate-400 uppercase truncate">
                        {col.label}
                      </p>
                      <p className="font-mono text-xs font-semibold text-gray-700 dark:text-slate-200 mt-0.5 truncate">
                        {col.render(leader)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <Link
                to={`/players/${leader.player.id}`}
                className="mt-4 w-full py-3 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl text-center text-xs font-bold text-gray-600 dark:text-slate-200 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
              >
                {t.common.viewProfile} <ChevronRight className="w-4 h-4 ml-1" />
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
