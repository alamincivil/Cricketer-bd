import React from 'react';
import { Link } from 'react-router-dom';
import { History, Calendar, ArrowRight } from 'lucide-react';
import { EraRecord, MilestoneRecord } from '../services/firestoreData';
import { Player } from '../types/player';
import { resolveEraTagRoute } from '../services/players';
import { useLanguage } from '../contexts/LanguageContext';
import {
  getLocalizedMilestone,
  getLocalizedPlayerName,
  translateCaptainName,
  translateEraTag,
} from '../i18n/translations';
import PlayerAvatar from './PlayerAvatar';

interface PlayerMilestonesSectionProps {
  milestones: MilestoneRecord[];
  currentPlayerId: string;
  allPlayers: Player[];
  eras: EraRecord[];
}

function formatMilestoneDate(dateStr: string, lang: 'en' | 'bn'): { year: string; fullDate: string } {
  const parsedMatch = dateStr.match(/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?/);
  const yearNum = parsedMatch ? Number(parsedMatch[1]) : new Date(dateStr).getUTCFullYear();
  const utcDate = parsedMatch
    ? new Date(
        Date.UTC(
          yearNum,
          Math.max(0, (Number(parsedMatch[2]) || 1) - 1),
          Number(parsedMatch[3]) || 1
        )
      )
    : new Date(dateStr);

  const year =
    lang === 'bn'
      ? yearNum.toLocaleString('bn-BD', { useGrouping: false })
      : String(yearNum);
  const fullDate = utcDate.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return { year, fullDate };
}

export default function PlayerMilestonesSection({
  milestones,
  currentPlayerId,
  allPlayers,
  eras,
}: PlayerMilestonesSectionProps) {
  const { lang, t } = useLanguage();

  if (milestones.length === 0) return null;

  const sorted = [...milestones].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <section
      aria-labelledby="player-milestones-heading"
      className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h2
            id="player-milestones-heading"
            className="text-2xl font-bold text-gray-900 dark:text-slate-100 flex items-center"
          >
            <History className="w-6 h-6 mr-2.5 text-flag-500 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            {t.playerDetail.historicMomentsTitle}
          </h2>
          <p className="text-xs font-medium text-gray-500 dark:text-slate-400 mt-1">
            {t.playerDetail.historicMomentsSubtitle}
          </p>
        </div>

        <Link
          to="/milestones"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-flag-500 dark:text-emerald-400 hover:text-flag-600 dark:hover:text-emerald-300 transition-colors shrink-0"
        >
          <span>{t.playerDetail.fullTimelineLink}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="relative pl-6 sm:pl-8 space-y-5 before:content-[''] before:absolute before:left-[11px] sm:before:left-[13px] before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-200 dark:before:bg-slate-800">
        {sorted.map((milestone) => {
          const localized = getLocalizedMilestone(milestone, lang);
          const { year, fullDate } = formatMilestoneDate(milestone.date, lang);
          const coStars = (milestone.players || []).filter((pid) => pid !== currentPlayerId);

          return (
            <div key={milestone.id} className="relative">
              <div
                aria-hidden="true"
                className="absolute -left-6 sm:-left-8 top-4 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-flag-500 dark:bg-emerald-600 ring-4 ring-white dark:ring-slate-900 flex items-center justify-center"
              >
                <span className="w-2 h-2 rounded-full bg-flag-gold-400" />
              </div>

              <div className="p-5 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-700/80 hover:border-flag-200 dark:hover:border-emerald-700/80 transition-colors">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-flag-500 text-white text-[11px] font-black tabular-nums">
                    {year}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 dark:text-slate-400 tabular-nums">
                    <Calendar className="w-3 h-3" aria-hidden="true" />
                    {fullDate}
                  </span>
                  {milestone.era && (
                    <Link
                      to={resolveEraTagRoute(milestone.era, eras)}
                      className="ml-auto text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 hover:border-flag-500 dark:hover:border-emerald-500 hover:text-flag-500 dark:hover:text-emerald-400 transition-colors"
                    >
                      {translateEraTag(milestone.era, lang)}
                    </Link>
                  )}
                </div>

                <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-slate-100 leading-snug">
                  {localized.title}
                </h3>
                <p
                  className={`text-sm text-gray-600 dark:text-slate-300 leading-relaxed mt-1.5 ${
                    lang === 'bn' ? 'font-medium' : ''
                  }`}
                >
                  {localized.description}
                </p>

                {coStars.length > 0 && (
                  <div className="mt-3.5 pt-3 border-t border-gray-200/70 dark:border-slate-700/70 flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-400 mr-1">
                      {t.playerDetail.alongsideLabel}:
                    </span>
                    {coStars.map((pid) => {
                      const matched = allPlayers.find((p) => p.id === pid);
                      const fallbackEn = pid.replace(/-/g, ' ');
                      const name = matched
                        ? getLocalizedPlayerName(matched, lang, 'short')
                        : translateCaptainName(fallbackEn, lang, pid);
                      return (
                        <Link
                          key={pid}
                          to={`/players/${pid}`}
                          className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-500 text-xs font-bold text-gray-700 dark:text-slate-200 hover:text-flag-500 dark:hover:text-emerald-400 transition-colors"
                        >
                          <PlayerAvatar
                            name={matched?.fullName || fallbackEn}
                            imageUrl={matched?.imageUrl}
                            size="xs"
                          />
                          <span>{name}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
