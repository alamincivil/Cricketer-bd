import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GitCompare } from 'lucide-react';
import { Player } from '../types/player';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalizedPlayerName } from '../i18n/translations';
import {
  computeCareerDeeperStats,
  getPlayerDivision,
  getPlayerRoleCategory,
} from '../services/players';
import { computeRecordOvertakes } from '../utils/recordChase';
import PlayerAvatar from './PlayerAvatar';

interface PlayerRivalCompareCardProps {
  player: Player;
  allPlayers: Player[];
}

interface RivalSuggestion {
  player: Player;
  reasonEn: string;
  reasonBn: string;
  formatParam?: string;
}

function getImpactScore(p: Player): number {
  const agg = computeCareerDeeperStats(p.statsSummary);
  return agg.runs + agg.wickets * 24 + agg.matches * 5;
}

export default function PlayerRivalCompareCard({
  player,
  allPlayers,
}: PlayerRivalCompareCardProps) {
  const { lang, t } = useLanguage();
  const displayName = getLocalizedPlayerName(player, lang, 'short');

  const rivals = useMemo<RivalSuggestion[]>(() => {
    const picked = new Set<string>([player.id]);
    const list: RivalSuggestion[] = [];
    const division = getPlayerDivision(player);
    const roleCat = getPlayerRoleCategory(player.role);
    const myImpact = getImpactScore(player);

    // 1. Prioritize direct leaderboard rivals from active overtakes
    const overtakes = computeRecordOvertakes(allPlayers).filter(
      (o) => o.chaser.id === player.id || o.targetPlayer.id === player.id
    );
    for (const ov of overtakes) {
      if (list.length >= 2) break;
      const other = ov.chaser.id === player.id ? ov.targetPlayer : ov.chaser;
      if (picked.has(other.id)) continue;
      picked.add(other.id);
      list.push({
        player: other,
        reasonEn: ov.chaser.id === player.id ? 'Chasing rank' : 'Close behind',
        reasonBn: ov.chaser.id === player.id ? 'র‍্যাঙ্ক লড়াই' : 'ঘাড়ের কাছে',
        formatParam: ov.format === 'International' ? 'All' : ov.format,
      });
    }

    // 2. Same division & same role peers closest in career impact
    const sameRolePeers = allPlayers
      .filter((p) => !picked.has(p.id) && getPlayerDivision(p) === division && getPlayerRoleCategory(p.role) === roleCat)
      .sort((a, b) => Math.abs(getImpactScore(a) - myImpact) - Math.abs(getImpactScore(b) - myImpact));

    for (const peer of sameRolePeers) {
      if (list.length >= 3) break;
      picked.add(peer.id);
      list.push({
        player: peer,
        reasonEn: 'Same role',
        reasonBn: 'একই ভূমিকা',
      });
    }

    // 3. Fallback: top peers in same division
    if (list.length < 3) {
      const sameDivStars = allPlayers
        .filter((p) => !picked.has(p.id) && getPlayerDivision(p) === division)
        .sort((a, b) => getImpactScore(b) - getImpactScore(a));
      for (const peer of sameDivStars) {
        if (list.length >= 3) break;
        picked.add(peer.id);
        list.push({
          player: peer,
          reasonEn: 'Top peer',
          reasonBn: 'শীর্ষ সতীর্থ',
        });
      }
    }

    return list.slice(0, 3);
  }, [allPlayers, player]);

  return (
    <section className="bg-gradient-to-br from-flag-500 to-flag-600 dark:from-[#043628] dark:to-[#06523C] p-6 sm:p-7 rounded-2xl text-white border border-transparent dark:border-emerald-800/60 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-amber-300 mb-1">
            {t.playerDetail.headToHead}
          </p>
          <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight leading-tight">
            {t.playerDetail.comparePlayer} {displayName}
          </h3>
          <p className="text-white/80 text-sm mt-1">
            {t.playerDetail.compareDescPrefix} {displayName}
            {lang === 'bn' ? '' : ' '}
            {t.playerDetail.compareDescSuffix}
          </p>
        </div>

        <Link
          to={`/compare?a=${player.id}`}
          className="min-h-[44px] flex-shrink-0 bg-white text-flag-600 px-5 py-2.5 rounded-xl font-extrabold text-sm hover:bg-flag-50 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <GitCompare className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.nav.compare}</span>
        </Link>
      </div>

      {rivals.length > 0 && (
        <div className="mt-5 pt-4 border-t border-white/15">
          <p className="text-[11px] font-bold uppercase tracking-wider text-white/70 mb-2.5">
            {lang === 'bn' ? 'জনপ্রিয় তুলনা · এক ট্যাপে শুরু' : 'Quick rival comparisons'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {rivals.map((item) => {
              const rivalName = getLocalizedPlayerName(item.player, lang, 'short');
              const fmtQuery = item.formatParam ? `&f=${item.formatParam}` : '';
              return (
                <Link
                  key={item.player.id}
                  to={`/compare?a=${player.id}&b=${item.player.id}${fmtQuery}`}
                  className="group min-h-[52px] px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 hover:border-white/35 flex items-center gap-2.5 transition-colors"
                >
                  <PlayerAvatar
                    name={rivalName}
                    imageUrl={item.player.imageUrl}
                    division={getPlayerDivision(item.player)}
                    size="xs"
                    className="shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-white truncate">
                      {lang === 'bn' ? `বনাম ${rivalName}` : `vs ${rivalName}`}
                    </p>
                    <p className="text-[11px] text-white/70 truncate">
                      {lang === 'bn' ? item.reasonBn : item.reasonEn}
                    </p>
                  </div>
                  <ArrowRight
                    className="w-3.5 h-3.5 text-white/70 group-hover:text-amber-300 shrink-0 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
