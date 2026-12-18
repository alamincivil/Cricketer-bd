import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, MapPin, ArrowRight, GitCompare, Sparkles, History } from 'lucide-react';
import { Player } from '../types/player';
import {
  computeCareerDeeperStats,
  ConnectedPlayerItem,
  ConnectedPlayersBundle,
  getCanonicalDistrictDisplay,
  getPlayerDivision,
  PlayerConnectionReason,
} from '../services/players';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  getLocalizedPlayerName,
  translateDistrict,
  translateRole,
} from '../i18n/translations';
import PlayerAvatar from './PlayerAvatar';

interface ConnectedTigersSectionProps {
  currentPlayer: Player;
  bundle: ConnectedPlayersBundle;
}

type ConnectedTab = 'all' | 'district' | 'teammates';

export default function ConnectedTigersSection({
  currentPlayer,
  bundle,
}: ConnectedTigersSectionProps) {
  const { lang, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<ConnectedTab>('all');

  useEffect(() => {
    setActiveTab('all');
  }, [currentPlayer.id]);

  if (bundle.combined.length === 0) return null;

  const hasDistrictPeers = bundle.sameDistrict.length > 0;
  const canonicalDistrict = getCanonicalDistrictDisplay(currentPlayer.district);

  const items: ConnectedPlayerItem[] =
    activeTab === 'district' && hasDistrictPeers
      ? bundle.sameDistrict
      : activeTab === 'teammates'
        ? bundle.teammatesAndSimilar
        : bundle.combined;

  const getReasonLabel = (reason: PlayerConnectionReason, tab: ConnectedTab): string => {
    if (tab === 'district') return t.playerDetail.reasonDistrict;
    switch (reason) {
      case 'milestone':
        return t.playerDetail.reasonMilestone;
      case 'district':
        return t.playerDetail.reasonDistrict;
      case 'eraRole':
        return t.playerDetail.reasonEraRole;
      case 'era':
        return t.playerDetail.reasonEra;
      default:
        return t.playerDetail.reasonSimilar;
    }
  };

  return (
    <section
      aria-labelledby="connected-tigers-heading"
      className="mt-10 bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h2
            id="connected-tigers-heading"
            className="text-2xl font-bold text-gray-900 dark:text-slate-100 flex items-center"
          >
            <Users className="w-6 h-6 mr-2.5 text-flag-500 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            {t.playerDetail.connectedTigersTitle}
          </h2>
          <p className="text-xs font-medium text-gray-500 dark:text-slate-400 mt-1">
            {t.playerDetail.connectedTigersSubtitle}
          </p>
        </div>

        {canonicalDistrict && (
          <Link
            to={`/districts/${encodeURIComponent(canonicalDistrict)}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-flag-500 dark:text-emerald-400 hover:text-flag-600 dark:hover:text-emerald-300 transition-colors shrink-0"
          >
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {t.playerDetail.exploreDistrictLink} · {translateDistrict(canonicalDistrict, lang)}
            </span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>

      {/* Filter Tabs */}
      <div
        role="tablist"
        aria-label={t.playerDetail.connectedTigersTitle}
        className="flex items-center gap-2 overflow-x-auto pb-1 mb-6"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'all'}
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'all'
              ? 'bg-flag-500 text-white shadow-xs'
              : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
          }`}
        >
          {t.playerDetail.tabAllConnected} ({formatNumber(bundle.combined.length, lang)})
        </button>

        {hasDistrictPeers && (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'district'}
            onClick={() => setActiveTab('district')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'district'
                ? 'bg-flag-500 text-white shadow-xs'
                : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
            }`}
          >
            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {t.playerDetail.tabSameDistrict} ({formatNumber(bundle.totalSameDistrictCount, lang)})
            </span>
          </button>
        )}

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'teammates'}
          onClick={() => setActiveTab('teammates')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'teammates'
              ? 'bg-flag-500 text-white shadow-xs'
              : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {t.playerDetail.tabTeammates} ({formatNumber(bundle.teammatesAndSimilar.length, lang)})
          </span>
        </button>
      </div>

      {/* Connected Player Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => {
          const peer = item.player;
          const peerName = getLocalizedPlayerName(peer, lang, 'short');
          const peerDivision = getPlayerDivision(peer);
          const peerStats = computeCareerDeeperStats(peer.statsSummary);
          const reasonLabel = getReasonLabel(item.primaryReason, activeTab);
          const isMilestoneLink = activeTab !== 'district' && item.primaryReason === 'milestone';
          const isDistrictLink = activeTab === 'district' || item.primaryReason === 'district';

          const statLine =
            peerStats.matches > 0
              ? `${formatNumber(peerStats.runs, lang)} ${t.common.runs} · ${formatNumber(peerStats.wickets, lang)} ${t.common.wickets}`
              : peerDivision === 'domestic'
                ? t.common.domesticCircuit
                : t.common.squadMember;

          return (
            <div
              key={peer.id}
              className="group relative rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-700/80 hover:border-flag-400 dark:hover:border-emerald-600 hover:bg-white dark:hover:bg-slate-800 transition-all p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <Link to={`/players/${peer.id}`} className="shrink-0">
                  <PlayerAvatar
                    name={peer.fullName}
                    imageUrl={peer.imageUrl}
                    division={peerDivision}
                    size="sm"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/players/${peer.id}`}
                    className="block font-bold text-gray-900 dark:text-slate-100 group-hover:text-flag-500 dark:group-hover:text-emerald-400 transition-colors truncate"
                  >
                    {peerName}
                  </Link>
                  <p className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 truncate">
                    {translateRole(peer.role, lang)}
                    {peer.district ? ` · ${translateDistrict(peer.district, lang)}` : ''}
                  </p>
                  <p className="text-[11px] font-medium text-gray-400 dark:text-slate-400 mt-1 tabular-nums truncate">
                    {statLine}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-gray-200/60 dark:border-slate-700/60">
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                    isMilestoneLink
                      ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70'
                      : isDistrictLink
                        ? 'bg-flag-50 dark:bg-emerald-950/60 text-flag-600 dark:text-emerald-300 border border-flag-200/70 dark:border-emerald-800/70'
                        : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border border-gray-200 dark:border-slate-700'
                  }`}
                >
                  {isMilestoneLink && <History className="w-3 h-3 shrink-0" aria-hidden="true" />}
                  {isDistrictLink && <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />}
                  <span className="truncate">{reasonLabel}</span>
                </span>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    to={`/compare?a=${currentPlayer.id}&b=${peer.id}`}
                    aria-label={`${t.playerDetail.quickCompareAria} ${peerName}`}
                    title={`${t.playerDetail.quickCompareAria} ${peerName}`}
                    className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-500 dark:text-slate-300 hover:border-flag-500 dark:hover:border-emerald-500 hover:text-flag-500 dark:hover:text-emerald-400 transition-colors"
                  >
                    <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    to={`/players/${peer.id}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-[11px] font-bold text-gray-700 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-500 hover:text-flag-500 dark:hover:text-emerald-400 transition-colors"
                  >
                    <span>{t.common.viewProfile}</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
