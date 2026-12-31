import React from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Calendar, ArrowRight, ScrollText, Bookmark } from 'lucide-react';
import { motion } from 'motion/react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getHistoricMatchByMilestoneId } from '../data/historicMatches';
import {
  getLocalizedMilestone,
  getLocalizedPlayerName,
  translateCaptainName,
  translateEraTag,
} from '../i18n/translations';
import PlayerAvatar from './PlayerAvatar';

interface MilestoneCardProps {
  milestone: {
    id: string;
    date: string;
    title: string;
    titleBn?: string;
    description: string;
    descriptionBn?: string;
    players: string[];
    era: string;
  };
  index: number;
  isSaved?: boolean;
  onToggleSave?: (id: string) => void;
  isHighlighted?: boolean;
}

export default function MilestoneCard({
  milestone,
  index,
  isSaved = false,
  onToggleSave,
  isHighlighted = false,
}: MilestoneCardProps) {
  const { players } = useData();
  const { lang, t } = useLanguage();
  const parsedMatch = milestone.date.match(/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?/);
  const year = parsedMatch ? Number(parsedMatch[1]) : new Date(milestone.date).getUTCFullYear();
  const utcDate = parsedMatch
    ? new Date(
        Date.UTC(
          year,
          Math.max(0, (Number(parsedMatch[2]) || 1) - 1),
          Number(parsedMatch[3]) || 1
        )
      )
    : new Date(milestone.date);
  const formattedDate = utcDate.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const localized = getLocalizedMilestone(milestone, lang);
  const matchedScorecard = getHistoricMatchByMilestoneId(milestone.id);

  return (
    <motion.div
      initial={{ opacity: 0, x: index % 2 === 0 ? -20 : 20 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      className={`relative flex items-center justify-between mb-12 md:mb-24 ${
        index % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'
      }`}
    >
      {/* Date Indicator (Center Line) */}
      <div className="absolute left-0 md:left-1/2 transform md:-translate-x-1/2 flex flex-col items-center z-10">
        <div className="w-12 h-12 bg-flag-500 rounded-full border-4 border-white dark:border-slate-900 shadow-lg flex items-center justify-center text-white font-black text-xs tabular-nums">
          {lang === 'bn' ? year.toLocaleString('bn-BD', { useGrouping: false }) : year}
        </div>
        <div className="w-1 h-full bg-gray-100 dark:bg-slate-800 absolute top-12 -z-10" />
      </div>

      {/* Content Card */}
      <div
        id={`milestone-card-${milestone.id}`}
        className="w-full md:w-[45%] ml-16 md:ml-0 group scroll-mt-28"
      >
        <div
          className={`bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl shadow-sm border transition-all duration-300 relative overflow-hidden ${
            isHighlighted
              ? 'border-flag-500 ring-2 ring-flag-500/40 dark:ring-emerald-400/40 shadow-xl shadow-flag-500/15'
              : 'border-gray-100 dark:border-slate-800 hover:shadow-xl hover:shadow-flag-500/10 hover:border-flag-200 dark:hover:border-emerald-800'
          }`}
        >
          {/* Background Accent */}
          <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none group-hover:scale-110 transition-transform duration-700">
            <Trophy className="w-28 h-28 text-flag-500 dark:text-emerald-400" />
          </div>

          <div className="relative z-10">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-3 py-1 bg-flag-50 dark:bg-emerald-950/60 text-flag-600 dark:text-emerald-300 rounded-full text-[11px] font-bold uppercase tracking-wider flex items-center">
                  <Calendar className="w-3 h-3 mr-1.5" />
                  {formattedDate}
                </span>
                <span className="px-3 py-1 bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 rounded-full text-[11px] font-bold uppercase tracking-wider">
                  {translateEraTag(milestone.era, lang)}
                </span>
              </div>

              {onToggleSave && (
                <button
                  type="button"
                  onClick={() => onToggleSave(milestone.id)}
                  aria-pressed={isSaved}
                  aria-label={
                    isSaved
                      ? lang === 'bn'
                        ? 'সংরক্ষিত মাইলফলক থেকে সরান'
                        : 'Remove saved milestone'
                      : lang === 'bn'
                        ? 'মাইলফলক সংরক্ষণ করুন'
                        : 'Save milestone'
                  }
                  className={`min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-xl border transition-colors cursor-pointer shrink-0 ${
                    isSaved
                      ? 'bg-flag-gold-400 border-flag-gold-400 text-gray-950'
                      : 'bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-400 hover:text-flag-600 dark:hover:text-emerald-400 hover:border-flag-500/50'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>

            <h3 className="text-xl md:text-2xl font-extrabold text-gray-900 dark:text-slate-100 mb-3 uppercase tracking-tight leading-snug group-hover:text-flag-500 dark:group-hover:text-emerald-400 transition-colors">
              {localized.title}
            </h3>

            <p className="text-sm sm:text-base text-gray-600 dark:text-slate-300 font-medium leading-relaxed mb-6">
              {localized.description}
            </p>

            {milestone.players.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-gray-100 dark:border-slate-800">
                <p className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">{t.milestonesPage.keyFigures}</p>
                <div className="flex flex-wrap gap-2.5">
                  {milestone.players.map((playerId) => {
                    const matched = players.find((p) => p.id === playerId);
                    const fallbackEn = playerId.replace(/-/g, ' ');
                    const displayName = matched
                      ? getLocalizedPlayerName(matched, lang, 'short')
                      : translateCaptainName(fallbackEn, lang, playerId);
                    return (
                      <Link
                        key={playerId}
                        to={`/players/${playerId}`}
                        className="flex items-center space-x-2 bg-gray-50 dark:bg-slate-800 hover:bg-flag-50 dark:hover:bg-emerald-950/60 px-3.5 py-2 rounded-xl border border-gray-100 dark:border-slate-700 hover:border-flag-200 dark:hover:border-emerald-700 transition-all group/player"
                      >
                        <PlayerAvatar
                          name={matched?.fullName || fallbackEn}
                          imageUrl={matched?.imageUrl}
                          size="xs"
                          className="grayscale group-hover/player:grayscale-0 transition-all"
                        />
                        <span className="text-xs font-bold text-gray-700 dark:text-slate-200 group-hover/player:text-flag-500 dark:group-hover/player:text-emerald-400 capitalize">
                          {displayName}
                        </span>
                        <ArrowRight className="w-3 h-3 text-gray-400 dark:text-slate-500 group-hover/player:text-flag-500 dark:group-hover/player:text-emerald-400 transform group-hover/player:translate-x-0.5 transition-all" />
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            {matchedScorecard && (
              <div className="mt-5 pt-4 border-t border-gray-100 dark:border-slate-800">
                <Link
                  to={`/matches/${matchedScorecard.id}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-flag-50 dark:bg-emerald-950/60 hover:bg-flag-500 dark:hover:bg-emerald-600 text-flag-700 dark:text-emerald-300 hover:text-white border border-flag-200/80 dark:border-emerald-800/80 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0"
                >
                  <ScrollText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.matchesVault.milestoneCardCta}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Spacer for the other side on desktop */}
      <div className="hidden md:block md:w-[45%]" />
    </motion.div>
  );
}
