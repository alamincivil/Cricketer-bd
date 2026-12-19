import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Calendar, ScrollText } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { getHistoricMatchesForPlayer } from '../data/historicMatches';
import { formatNumber, translateFormat } from '../i18n/translations';
import { Player } from '../types/player';

interface PlayerHistoricMatchesSectionProps {
  player: Player;
}

export default function PlayerHistoricMatchesSection({
  player,
}: PlayerHistoricMatchesSectionProps) {
  const { lang, t } = useLanguage();

  const matches = useMemo(
    () =>
      getHistoricMatchesForPlayer(player.id).sort((a, b) =>
        b.date.localeCompare(a.date)
      ),
    [player.id]
  );

  if (matches.length === 0) return null;

  return (
    <section
      aria-labelledby="player-historic-matches-heading"
      className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-xs"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-flag-600 dark:text-emerald-400 mb-1.5">
            <ScrollText className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.matchesVault.kicker}</span>
          </div>
          <h2
            id="player-historic-matches-heading"
            className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight"
          >
            {t.matchesVault.playerProfileSectionTitle}
          </h2>
          <p className="text-sm text-gray-600 dark:text-slate-400 mt-1">
            {t.matchesVault.playerProfileSectionSubtitle}
          </p>
        </div>

        <Link
          to="/matches"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-flag-600 dark:text-emerald-400 hover:text-flag-700 dark:hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0"
        >
          <span>{t.matchesVault.viewFullVault}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {matches.map((match) => {
          const isPom = match.playerOfMatchId === player.id;
          const title = lang === 'bn' ? match.titleBn : match.titleEn;
          const result = lang === 'bn' ? match.resultBn : match.resultEn;
          const summaryScore = lang === 'bn' ? match.summaryScoreBn : match.summaryScoreEn;
          const formatLabel =
            match.format === 'Test' || match.format === 'ODI' || match.format === 'T20I'
              ? translateFormat(match.format, lang)
              : lang === 'bn'
                ? match.format === 'Youth ODI'
                  ? 'যুব ওয়ানডে'
                  : 'আইসিসি ট্রফি'
                : match.format;

          return (
            <Link
              key={match.id}
              to={`/matches/${match.id}`}
              className="group p-4 sm:p-5 rounded-xl bg-gray-50/75 dark:bg-slate-800/50 border border-gray-200/70 dark:border-slate-700/80 hover:border-flag-500/50 dark:hover:border-emerald-500/50 hover:bg-white dark:hover:bg-slate-800 transition-all flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px] font-black uppercase tracking-widest">
                  <span className="text-flag-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <Calendar className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span className="tabular-nums">{formatNumber(match.year, lang)}</span>
                    <span className="text-gray-300 dark:text-slate-600">·</span>
                    <span>{formatLabel}</span>
                  </span>
                  {isPom && (
                    <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 whitespace-nowrap shrink-0">
                      <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.matchesVault.playerOfMatch}</span>
                    </span>
                  )}
                </div>

                <h3 className="mt-2 text-base font-black text-gray-900 dark:text-white group-hover:text-flag-600 dark:group-hover:text-emerald-400 transition-colors leading-snug">
                  {title}
                </h3>

                <p className="mt-1.5 text-xs font-bold text-flag-700 dark:text-emerald-300">
                  {result}
                </p>
                <p className="mt-0.5 text-xs text-gray-600 dark:text-slate-400 tabular-nums line-clamp-1">
                  {summaryScore}
                </p>
              </div>

              <div className="pt-2.5 border-t border-gray-200/70 dark:border-slate-700/70 flex items-center justify-between gap-2 text-xs font-bold text-flag-600 dark:text-emerald-400">
                <span>{t.matchesVault.viewScorecard}</span>
                <ArrowRight
                  className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
