import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Landmark, Trophy } from 'lucide-react';
import { Player } from '../types/player';
import { useLanguage } from '../contexts/LanguageContext';
import { getPlayerDivision } from '../services/players';
import { localizeStatFigure } from '../i18n/translations';
import { DomesticCompetitionId, getPlayerDomesticContext } from '../data/domesticHeritage';

interface PlayerDomesticHeritageSectionProps {
  player: Player;
}

export default function PlayerDomesticHeritageSection({
  player,
}: PlayerDomesticHeritageSectionProps) {
  const { lang, t } = useLanguage();
  const division = getPlayerDivision(player);
  const { spotlight, bplSeasons, powerhouses } = getPlayerDomesticContext(player.id);

  const hasContent =
    Boolean(spotlight) || bplSeasons.length > 0 || powerhouses.length > 0 || division === 'domestic';

  if (!hasContent) return null;

  const getCompLabel = (id: DomesticCompetitionId): string => {
    if (lang === 'en') return id.toUpperCase();
    if (id === 'bpl') return 'বিপিএল';
    if (id === 'dpl') return 'ডিপিএল';
    if (id === 'ncl') return 'এনসিএল';
    return 'বিসিএল';
  };

  return (
    <section
      aria-label={t.domesticHub.profileSectionTitle}
      className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-flag-600 dark:text-emerald-400 flex items-center gap-1.5">
            <Landmark className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.domesticHub.profileSectionKicker}</span>
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-slate-100 mt-1">
            {t.domesticHub.profileSectionTitle}
          </h2>
        </div>

        <Link
          to={
            spotlight && spotlight.competitions.length > 0
              ? `/domestic?league=${spotlight.competitions[0]}`
              : bplSeasons.length > 0
                ? '/domestic?league=bpl'
                : '/domestic'
          }
          className="inline-flex items-center gap-1.5 text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
        >
          <span>{t.domesticHub.exploreHubLink}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {spotlight ? (
        <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-slate-800">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base sm:text-lg font-black text-gray-900 dark:text-slate-100">
              {lang === 'bn' ? spotlight.titleBn : spotlight.titleEn}
            </h3>
            <span className="text-xs sm:text-sm font-black text-amber-700 dark:text-amber-400 tabular-nums">
              {lang === 'bn' ? spotlight.headlineStatBn : spotlight.headlineStatEn}
            </span>
          </div>
          <p className="text-xs font-semibold text-gray-500 dark:text-slate-400">
            {spotlight.competitions.map((c) => getCompLabel(c)).join(' · ')} —{' '}
            {lang === 'bn' ? spotlight.teamsBn : spotlight.teamsEn}
          </p>
          <p className="text-sm text-gray-700 dark:text-slate-300 leading-relaxed">
            {lang === 'bn' ? spotlight.storyBn : spotlight.storyEn}
          </p>
        </div>
      ) : division === 'domestic' ? (
        <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-gray-100 dark:border-slate-800">
          {t.domesticHub.profileDomesticCircuitFallback}
        </p>
      ) : null}

      {/* BPL Championship Honours */}
      {bplSeasons.length > 0 && (
        <div className="pt-4 border-t border-gray-100 dark:border-slate-800 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            <span>{t.domesticHub.profileBplHonours}</span>
          </h3>
          <div className="divide-y divide-gray-100 dark:divide-slate-800 border border-gray-100 dark:border-slate-800 rounded-xl overflow-hidden">
            {bplSeasons.slice(0, 6).map((season) => {
              const roles: string[] = [];
              if (season.captainId === player.id) roles.push(t.domesticHub.profileCaptainBadge);
              if (season.pottId === player.id) roles.push(t.domesticHub.profilePottBadge);
              if (roles.length === 0) roles.push(t.domesticHub.profileFinalistBadge);
              return (
                <div
                  key={season.edition}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 bg-gray-50/50 dark:bg-slate-800/40 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-black text-flag-600 dark:text-emerald-400 tabular-nums">
                      {lang === 'bn'
                        ? `বিপিএল ${localizeStatFigure(season.seasonLabel, lang)}`
                        : `BPL ${season.seasonLabel}`}
                    </span>
                    <span className="text-gray-400 dark:text-slate-500 mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-bold text-gray-900 dark:text-slate-100">
                      {lang === 'bn' ? season.championBn : season.championEn}
                    </span>
                  </div>
                  <span className="font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                    {roles.join(' · ')}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Linked DPL / NCL / BCL Dynasties */}
      {powerhouses.length > 0 && (
        <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
          <span className="font-semibold text-gray-500 dark:text-slate-400">
            {t.domesticHub.teamsPlayedLabel}:
          </span>
          {powerhouses.map((club, idx) => (
            <React.Fragment key={club.id}>
              {idx > 0 && (
                <span className="text-gray-300 dark:text-slate-700" aria-hidden="true">
                  ·
                </span>
              )}
              <Link
                to={`/domestic?league=${club.competition}`}
                className="font-bold text-gray-800 dark:text-slate-200 hover:text-flag-600 dark:hover:text-emerald-400 hover:underline"
              >
                {lang === 'bn' ? club.nameBn : club.nameEn} ({getCompLabel(club.competition)})
              </Link>
            </React.Fragment>
          ))}
        </div>
      )}
    </section>
  );
}
