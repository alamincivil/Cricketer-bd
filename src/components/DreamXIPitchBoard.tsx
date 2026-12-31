import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, Crown, ExternalLink, Shield, Trash2, X } from 'lucide-react';
import PlayerAvatar from './PlayerAvatar';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatDecimal,
  formatNumber,
  getLocalizedPlayerName,
  translateRole,
} from '../i18n/translations';
import {
  computeCareerDeeperStats,
  getPlayerDivision,
  getPlayerRoleCategory,
} from '../services/players';
import { Player } from '../types/player';
import { DreamXIMode } from '../utils/dreamXiStorage';

type PitchRoleBucket = 'bat' | 'wk' | 'ar' | 'bowl';

interface PitchNode {
  player: Player;
  slotNumber: number;
  bucket: PitchRoleBucket;
}

interface DreamXIPitchBoardProps {
  players: Player[];
  mode: DreamXIMode;
  captainId: string | null;
  viceCaptainId: string | null;
  onSetCaptain: (playerId: string) => void;
  onSetViceCaptain: (playerId: string) => void;
  onSwapLeadership: () => void;
  onRemovePlayer: (playerId: string) => void;
}

function classifyPitchBucket(player: Player): PitchRoleBucket {
  const cat = getPlayerRoleCategory(player.role);
  if (cat === 'Wicketkeeper Batsman') return 'wk';
  if (cat === 'All-rounder') return 'ar';
  if (cat === 'Bowler') return 'bowl';
  return 'bat';
}

function chunkItems(items: PitchNode[], maxPerRow: number): PitchNode[][] {
  if (items.length === 0) return [];
  if (items.length <= maxPerRow) return [items];
  const rowCount = Math.ceil(items.length / maxPerRow);
  const rows: PitchNode[][] = [];
  let cursor = 0;
  for (let i = 0; i < rowCount; i += 1) {
    const remaining = items.length - cursor;
    const rowsLeft = rowCount - i;
    const take = Math.ceil(remaining / rowsLeft);
    rows.push(items.slice(cursor, cursor + take));
    cursor += take;
  }
  return rows;
}

function buildRows(players: Player[]): { labelKey: 'bat' | 'mid' | 'bowl' | 'all'; nodes: PitchNode[] }[] {
  const annotated: PitchNode[] = players.slice(0, 11).map((player, idx) => ({
    player,
    slotNumber: idx + 1,
    bucket: classifyPitchBucket(player),
  }));

  const batters = annotated.filter((n) => n.bucket === 'bat');
  const wks = annotated.filter((n) => n.bucket === 'wk');
  const ars = annotated.filter((n) => n.bucket === 'ar');
  const bowlers = annotated.filter((n) => n.bucket === 'bowl');
  const middle = [...wks, ...ars];

  const rows: { labelKey: 'bat' | 'mid' | 'bowl' | 'all'; nodes: PitchNode[] }[] = [];

  if (batters.length > 0) {
    chunkItems(batters, 4).forEach((nodes) => rows.push({ labelKey: 'bat', nodes }));
  }
  if (middle.length > 0) {
    chunkItems(middle, 4).forEach((nodes) => rows.push({ labelKey: 'mid', nodes }));
  }
  if (bowlers.length > 0) {
    chunkItems(bowlers, 4).forEach((nodes) => rows.push({ labelKey: 'bowl', nodes }));
  }

  return rows;
}

function getShortStat(player: Player, mode: DreamXIMode, lang: 'en' | 'bn'): string {
  const format = mode === 'odi' ? 'ODI' : mode === 't20i' ? 'T20I' : undefined;
  const agg = computeCareerDeeperStats(player.statsSummary, format);
  const bucket = classifyPitchBucket(player);

  if (bucket === 'bowl') {
    return agg.wickets > 0
      ? `${formatNumber(agg.wickets, lang)} ${lang === 'bn' ? 'উই.' : 'wkts'}`
      : agg.economy !== undefined
        ? `${lang === 'bn' ? 'ইকো.' : 'Econ'} ${formatDecimal(agg.economy, lang, 1)}`
        : `${formatNumber(agg.matches, lang)} ${lang === 'bn' ? 'ম্যাচ' : 'mat'}`;
  }
  if (bucket === 'ar') {
    return `${formatNumber(agg.runs, lang)} · ${formatNumber(agg.wickets, lang)}W`;
  }
  return agg.runs > 0
    ? `${formatNumber(agg.runs, lang)} ${lang === 'bn' ? 'রান' : 'runs'}`
    : `${formatNumber(agg.matches, lang)} ${lang === 'bn' ? 'ম্যাচ' : 'mat'}`;
}

export default function DreamXIPitchBoard({
  players,
  mode,
  captainId,
  viceCaptainId,
  onSetCaptain,
  onSetViceCaptain,
  onSwapLeadership,
  onRemovePlayer,
}: DreamXIPitchBoardProps) {
  const { lang, t } = useLanguage();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const rows = useMemo(() => buildRows(players), [players]);

  const captain = useMemo(
    () => players.find((p) => p.id === captainId) || null,
    [players, captainId]
  );
  const viceCaptain = useMemo(
    () => players.find((p) => p.id === viceCaptainId) || null,
    [players, viceCaptainId]
  );
  const selectedPlayer = useMemo(
    () => players.find((p) => p.id === selectedId) || null,
    [players, selectedId]
  );

  const getTierLabel = (key: 'bat' | 'mid' | 'bowl' | 'all'): string => {
    if (key === 'bat') return lang === 'bn' ? 'ব্যাটিং লাইনআপ' : 'Top Order';
    if (key === 'mid') return lang === 'bn' ? 'উইকেটরক্ষক ও অলরাউন্ডার' : 'Keeper & All-Rounders';
    if (key === 'bowl') return lang === 'bn' ? 'বোলিং আক্রমণ' : 'Bowling Attack';
    return '';
  };

  if (players.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 dark:border-slate-700 bg-gradient-to-b from-emerald-950/90 to-[#063222] text-white p-8 sm:p-10 text-center space-y-2">
        <p className="text-sm font-bold text-amber-300">
          {lang === 'bn' ? 'মাঠ প্রস্তুত!' : 'The Pitch Is Ready'}
        </p>
        <p className="text-xs text-emerald-100/80 max-w-md mx-auto leading-relaxed">
          {lang === 'bn'
            ? 'বাম দিকের তালিকা থেকে খেলোয়াড় বেছে নিন বা উপরের যেকোনো প্রিসেট / অটো-পিক বাটনে চাপুন।'
            : 'Draft players from the pool, use Auto-Pick, or load a curated legend XI preset above to see your stadium formation.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Compact Leadership Strip */}
      <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-800/50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
            <span className="font-bold text-gray-500 dark:text-slate-400">
              {t.dreamXI.captainShort}:
            </span>
            <span className="font-extrabold text-gray-900 dark:text-white truncate">
              {captain
                ? getLocalizedPlayerName(captain, lang, 'short')
                : lang === 'bn'
                  ? 'নির্ধারিত নয়'
                  : 'Unassigned'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 min-w-0">
            <Shield className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span className="font-bold text-gray-500 dark:text-slate-400">
              {t.dreamXI.viceCaptainShort}:
            </span>
            <span className="font-extrabold text-gray-900 dark:text-white truncate">
              {viceCaptain
                ? getLocalizedPlayerName(viceCaptain, lang, 'short')
                : lang === 'bn'
                  ? 'নির্ধারিত নয়'
                  : 'Unassigned'}
            </span>
          </div>
        </div>

        {captain && viceCaptain && (
          <button
            type="button"
            onClick={onSwapLeadership}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-[11px] font-bold text-gray-700 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-400 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeftRight className="w-3 h-3" aria-hidden="true" />
            <span>{lang === 'bn' ? 'C/VC অদলবদল' : 'Swap C/VC'}</span>
          </button>
        )}
      </div>

      {/* Interactive Mowed-Grass Cricket Stadium Oval */}
      <div
        className="relative rounded-[28px] overflow-hidden border border-emerald-700/60 shadow-inner px-3 sm:px-5 py-6 sm:py-8"
        style={{
          background:
            'radial-gradient(ellipse at center, #0e7452 0%, #095238 56%, #052e20 100%)',
        }}
      >
        {/* Subtle vertical mowed grass stripes */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-[0.07]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, #ffffff 0px, #ffffff 28px, transparent 28px, transparent 56px)',
          }}
        />

        {/* Inner 30-yard dashed circle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[78%] h-[68%] rounded-full border border-dashed border-white/25"
        />

        {/* Central 22-yard clay pitch strip */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 sm:w-11 h-28 sm:h-36 rounded-md border border-white/25 bg-[#e6d3a5]/20 flex flex-col justify-between py-3 px-1.5"
        >
          <div className="h-px w-full bg-white/45" />
          <div className="h-px w-full bg-white/45" />
        </div>

        {/* Player Formation Rows */}
        <div className="relative z-10 flex flex-col gap-5 sm:gap-6">
          {rows.map((row, rowIdx) => {
            const showTierLabel = rowIdx === 0 || rows[rowIdx - 1].labelKey !== row.labelKey;
            return (
              <div key={`${row.labelKey}-${rowIdx}`} className="space-y-2">
                {showTierLabel && (
                  <p className="text-center text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-100/75 drop-shadow-xs">
                    {getTierLabel(row.labelKey)}
                  </p>
                )}

                <div className="flex flex-wrap items-start justify-center gap-x-2.5 gap-y-3 sm:gap-x-4">
                  {row.nodes.map((node) => {
                    const isCap = node.player.id === captainId;
                    const isVc = node.player.id === viceCaptainId;
                    const isSelected = node.player.id === selectedId;
                    const shortName = getLocalizedPlayerName(node.player, lang, 'short');
                    const div = getPlayerDivision(node.player);

                    return (
                      <button
                        key={node.player.id}
                        type="button"
                        onClick={() =>
                          setSelectedId((prev) =>
                            prev === node.player.id ? null : node.player.id
                          )
                        }
                        aria-pressed={isSelected}
                        className={`group flex flex-col items-center w-[76px] sm:w-[98px] focus:outline-none cursor-pointer transition-transform ${
                          isSelected ? 'scale-105' : 'hover:scale-[1.03]'
                        }`}
                      >
                        <div className="relative">
                          <div
                            className={`rounded-full p-[3px] transition-colors ${
                              isCap
                                ? 'bg-amber-400 shadow-md shadow-amber-500/40'
                                : isVc
                                  ? 'bg-emerald-300 shadow-md shadow-emerald-400/30'
                                  : isSelected
                                    ? 'bg-white shadow-md'
                                    : 'bg-white/40 group-hover:bg-white/80'
                            }`}
                          >
                            <PlayerAvatar
                              name={node.player.fullName}
                              imageUrl={node.player.imageUrl}
                              division={div}
                              size="sm"
                            />
                          </div>

                          {/* Batting order number */}
                          <span className="absolute -left-1 -top-1 min-w-[18px] h-[18px] px-1 rounded-full bg-slate-950/90 text-white border border-white/30 text-[9px] font-black flex items-center justify-center tabular-nums">
                            {formatNumber(node.slotNumber, lang)}
                          </span>

                          {/* Captain / Vice-Captain badge */}
                          {(isCap || isVc) && (
                            <span
                              className={`absolute -right-1 -bottom-0.5 min-w-[20px] h-[18px] px-1 rounded-full text-[9px] font-black flex items-center justify-center shadow-xs border ${
                                isCap
                                  ? 'bg-amber-400 text-slate-950 border-white'
                                  : 'bg-emerald-300 text-slate-950 border-white'
                              }`}
                            >
                              {isCap ? 'C' : 'VC'}
                            </span>
                          )}
                        </div>

                        <div
                          className={`mt-1.5 w-full rounded-lg px-1.5 py-1 text-center backdrop-blur-xs border transition-colors ${
                            isSelected
                              ? 'bg-slate-950/95 border-amber-400/80'
                              : 'bg-slate-950/75 border-white/15 group-hover:border-white/40'
                          }`}
                        >
                          <p className="text-[10px] sm:text-[11px] font-extrabold text-white leading-tight truncate">
                            {shortName}
                          </p>
                          <p className="text-[9px] font-semibold text-emerald-200/90 leading-tight truncate tabular-nums mt-0.5">
                            {getShortStat(node.player, mode, lang)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <p className="relative z-10 mt-5 text-center text-[10px] font-semibold text-emerald-100/70">
          {lang === 'bn'
            ? 'অধিনায়ক (C) বা সহ-অধিনায়ক (VC) নির্বাচন করতে যেকোনো খেলোয়াড়ের ওপর ট্যাপ করুন'
            : 'Tap any player on the pitch to assign Captain (C), Vice-Captain (VC), or inspect profile'}
        </p>
      </div>

      {/* Inline Selected Player Action Bar */}
      {selectedPlayer && (
        <div className="rounded-2xl border border-flag-200 dark:border-emerald-800/80 bg-flag-50/70 dark:bg-emerald-950/40 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <PlayerAvatar
              name={selectedPlayer.fullName}
              imageUrl={selectedPlayer.imageUrl}
              division={getPlayerDivision(selectedPlayer)}
              size="sm"
            />
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-gray-900 dark:text-white truncate">
                {getLocalizedPlayerName(selectedPlayer, lang)}
              </p>
              <p className="text-[11px] text-gray-600 dark:text-slate-300 truncate">
                {translateRole(selectedPlayer.role, lang)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onSetCaptain(selectedPlayer.id)}
              aria-pressed={captainId === selectedPlayer.id}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-black transition-colors cursor-pointer whitespace-nowrap ${
                captainId === selectedPlayer.id
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-100 hover:border-amber-400'
              }`}
            >
              {captainId === selectedPlayer.id
                ? lang === 'bn'
                  ? '✓ অধিনায়ক (C)'
                  : '✓ Captain (C)'
                : lang === 'bn'
                  ? 'অধিনায়ক করুন (C)'
                  : 'Make Captain'}
            </button>

            <button
              type="button"
              onClick={() => onSetViceCaptain(selectedPlayer.id)}
              aria-pressed={viceCaptainId === selectedPlayer.id}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-black transition-colors cursor-pointer whitespace-nowrap ${
                viceCaptainId === selectedPlayer.id
                  ? 'bg-flag-500 text-white'
                  : 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-100 hover:border-flag-500'
              }`}
            >
              {viceCaptainId === selectedPlayer.id
                ? lang === 'bn'
                  ? '✓ সহ-অধিনায়ক (VC)'
                  : '✓ Vice-Captain'
                : lang === 'bn'
                  ? 'সহ-অধিনায়ক (VC)'
                  : 'Make VC'}
            </button>

            <Link
              to={`/players/${selectedPlayer.id}`}
              className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-700 dark:text-slate-200 hover:border-flag-500 whitespace-nowrap"
            >
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
              <span>{lang === 'bn' ? 'প্রোফাইল' : 'Profile'}</span>
            </Link>

            <button
              type="button"
              onClick={() => {
                onRemovePlayer(selectedPlayer.id);
                setSelectedId(null);
              }}
              aria-label={t.dreamXI.removeFromXiAria}
              className="inline-flex items-center justify-center min-h-[36px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label={lang === 'bn' ? 'বন্ধ করুন' : 'Close selection'}
              className="inline-flex items-center justify-center min-h-[36px] px-2 rounded-lg text-gray-500 hover:text-gray-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
