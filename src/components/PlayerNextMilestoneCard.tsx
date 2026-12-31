import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Crown, GitCompare, Radar } from 'lucide-react';
import { Player } from '../types/player';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber, getLocalizedPlayerName } from '../i18n/translations';
import {
  computeMilestoneChases,
  computeRecordOvertakes,
  formatEstimatedPaceLine,
  getChaseFormatLabel,
  getChaseMetricLabel,
  getUrgencyLabel,
} from '../utils/recordChase';

interface PlayerNextMilestoneCardProps {
  player: Player;
  allPlayers: Player[];
}

export default function PlayerNextMilestoneCard({
  player,
  allPlayers,
}: PlayerNextMilestoneCardProps) {
  const { lang } = useLanguage();

  const { milestones, overtakes } = useMemo(() => {
    const allMilestones = computeMilestoneChases(allPlayers).filter(
      (item) => item.player.id === player.id
    );
    const allOvertakes = computeRecordOvertakes(allPlayers).filter(
      (item) => item.chaser.id === player.id
    );
    return {
      milestones: allMilestones.slice(0, 3),
      overtakes: allOvertakes.slice(0, 2),
    };
  }, [allPlayers, player.id]);

  if (milestones.length === 0 && overtakes.length === 0) {
    return null;
  }

  const displayName = getLocalizedPlayerName(player, lang, 'short');

  return (
    <section
      aria-labelledby="player-next-milestone-heading"
      className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400 mb-1">
            {lang === 'bn' ? 'আসন্ন লক্ষ্য ও মাইলফলক' : 'Next Milestones'}
          </p>
          <h2
            id="player-next-milestone-heading"
            className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-slate-100 flex items-center gap-2"
          >
            <Radar
              className="w-5 h-5 text-flag-500 dark:text-emerald-400 shrink-0"
              aria-hidden="true"
            />
            <span>
              {lang === 'bn'
                ? `${displayName}-এর পরবর্তী অর্জন`
                : `What’s Next for ${displayName}`}
            </span>
          </h2>
        </div>

        <Link
          to="/records"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-flag-500 dark:text-emerald-400 hover:underline shrink-0"
        >
          <span>{lang === 'bn' ? 'সব রেকর্ড চেজ' : 'All Chases'}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Milestone Progress Bars */}
      {milestones.length > 0 && (
        <div className="space-y-3 mb-4">
          {milestones.map((item) => {
            const paceLine = formatEstimatedPaceLine(
              item.metric,
              item.format,
              item.ratePerMatch,
              item.estMatches,
              lang
            );
            const urgencyColor =
              item.urgency === 'imminent'
                ? 'text-amber-700 dark:text-amber-300'
                : 'text-gray-500 dark:text-slate-400';

            return (
              <div
                key={item.id}
                className="rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200/70 dark:border-slate-700/70 p-4"
              >
                <div className="flex items-baseline justify-between gap-3 mb-2">
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-gray-900 dark:text-slate-100 truncate">
                      {getChaseFormatLabel(item.format, lang)} ·{' '}
                      {getChaseMetricLabel(item.metric, lang)}
                    </p>
                    <p className={`text-[11px] font-semibold mt-0.5 ${urgencyColor}`}>
                      {getUrgencyLabel(item.urgency, lang)}
                      {paceLine ? ` · ${paceLine}` : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-base font-black text-flag-600 dark:text-emerald-400">
                      {formatNumber(item.progressPct, lang)}%
                    </p>
                  </div>
                </div>

                <div className="w-full h-2.5 rounded-full bg-gray-200 dark:bg-slate-700 overflow-hidden mb-2">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-flag-500 to-emerald-400 transition-all duration-500"
                    style={{ width: `${Math.max(6, item.progressPct)}%` }}
                  />
                </div>

                <div className="flex items-baseline justify-between gap-2 text-xs tabular-nums">
                  <span className="font-bold text-gray-700 dark:text-slate-200">
                    {formatNumber(item.current, lang)} / {formatNumber(item.target, lang)}
                  </span>
                  <span className="font-extrabold text-amber-700 dark:text-amber-300">
                    {lang === 'bn'
                      ? `আর ${formatNumber(item.remaining, 'bn')} বাকি`
                      : `${formatNumber(item.remaining, 'en')} to go`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Leaderboard Overtakes */}
      {overtakes.length > 0 && (
        <div className="pt-3 border-t border-gray-100 dark:border-slate-800 space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
            {lang === 'bn' ? 'র‍্যাঙ্ক ছাড়ানোর লড়াই' : 'Rank Overtake Radar'}
          </p>
          {overtakes.map((ov) => {
            const targetName = getLocalizedPlayerName(ov.targetPlayer, lang, 'short');
            const compareFmt = ov.format === 'International' ? 'All' : ov.format;

            return (
              <div
                key={ov.id}
                className="rounded-xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Crown
                    className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-900 dark:text-slate-100 truncate">
                      {ov.isChasingCrown
                        ? lang === 'bn'
                          ? `শীর্ষস্থান দখলের লড়াই বনাম ${targetName}`
                          : `Chasing #1 spot vs ${targetName}`
                        : lang === 'bn'
                          ? `#${formatNumber(ov.targetRank, 'bn')} ছাড়ানোর লড়াই বনাম ${targetName}`
                          : `Chasing #${ov.targetRank} vs ${targetName}`}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-slate-400 tabular-nums mt-0.5">
                      {getChaseFormatLabel(ov.format, lang)} ·{' '}
                      {getChaseMetricLabel(ov.metric, lang)} ·{' '}
                      {lang === 'bn'
                        ? `আর ${formatNumber(ov.gapToOvertake, 'bn')} দরকার`
                        : `${formatNumber(ov.gapToOvertake, 'en')} behind`}
                    </p>
                  </div>
                </div>

                <Link
                  to={`/compare?a=${player.id}&b=${ov.targetPlayer.id}&f=${compareFmt}`}
                  className="min-h-[40px] px-3.5 rounded-xl bg-flag-500/10 dark:bg-emerald-500/15 hover:bg-flag-500 hover:text-white dark:hover:bg-emerald-600 text-flag-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shrink-0 whitespace-nowrap"
                >
                  <GitCompare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'তুলনা করুন' : 'Compare'}</span>
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
