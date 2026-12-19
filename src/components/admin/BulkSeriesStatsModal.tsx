import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  TrendingUp,
  Search,
  Plus,
  Trash2,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Users,
} from 'lucide-react';
import { Player } from '../../types/player';
import {
  SeriesStatDeltaInput,
  bulkApplySeriesStatsDelta,
  computePostSeriesPlayerStats,
} from '../../services/firestoreData';
import { getPlayerDivision } from '../../services/players';
import PlayerAvatar from '../PlayerAvatar';

type SeriesFormat = 'Test' | 'ODI' | 'T20I';

interface RowDeltaState {
  addMatches: number;
  addRuns: number;
  addWickets: number;
  addHundreds: number;
  addFifties: number;
  addFiveWickets: number;
  highScoreCandidate: string;
  bestBowlingCandidate: string;
  updatedBattingAvg: string;
  updatedStrikeRate: string;
  updatedEconomy: string;
}

const EMPTY_DELTA: RowDeltaState = {
  addMatches: 0,
  addRuns: 0,
  addWickets: 0,
  addHundreds: 0,
  addFifties: 0,
  addFiveWickets: 0,
  highScoreCandidate: '',
  bestBowlingCandidate: '',
  updatedBattingAvg: '',
  updatedStrikeRate: '',
  updatedEconomy: '',
};

interface BulkSeriesStatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  players: Player[];
  preselectedIds?: string[];
  onSuccess: (summary: string) => void | Promise<void>;
}

function hasAnyChange(delta: RowDeltaState): boolean {
  return (
    delta.addMatches > 0 ||
    delta.addRuns > 0 ||
    delta.addWickets > 0 ||
    delta.addHundreds > 0 ||
    delta.addFifties > 0 ||
    delta.addFiveWickets > 0 ||
    delta.highScoreCandidate.trim() !== '' ||
    delta.bestBowlingCandidate.trim() !== '' ||
    delta.updatedBattingAvg.trim() !== '' ||
    delta.updatedStrikeRate.trim() !== '' ||
    delta.updatedEconomy.trim() !== ''
  );
}

function parseOptionalNumber(val: string): number | undefined {
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function toDeltaInput(
  player: Player,
  format: SeriesFormat,
  delta: RowDeltaState
): SeriesStatDeltaInput {
  return {
    player,
    format,
    addMatches: delta.addMatches,
    addRuns: delta.addRuns,
    addWickets: delta.addWickets,
    addHundreds: delta.addHundreds,
    addFifties: delta.addFifties,
    addFiveWickets: delta.addFiveWickets,
    highScoreCandidate: delta.highScoreCandidate.trim() || undefined,
    bestBowlingCandidate: delta.bestBowlingCandidate.trim() || undefined,
    updatedBattingAvg: parseOptionalNumber(delta.updatedBattingAvg),
    updatedStrikeRate: parseOptionalNumber(delta.updatedStrikeRate),
    updatedEconomy: parseOptionalNumber(delta.updatedEconomy),
  };
}

export default function BulkSeriesStatsModal({
  isOpen,
  onClose,
  players,
  preselectedIds = [],
  onSuccess,
}: BulkSeriesStatsModalProps) {
  const [format, setFormat] = useState<SeriesFormat>('ODI');
  const [seriesNote, setSeriesNote] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [squadIds, setSquadIds] = useState<string[]>([]);
  const [deltas, setDeltas] = useState<Record<string, RowDeltaState>>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const playerMap = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setSearchQuery('');
    if (preselectedIds.length > 0) {
      const validIds = preselectedIds.filter((id) => playerMap.has(id));
      setSquadIds(validIds);
      const init: Record<string, RowDeltaState> = {};
      validIds.forEach((id) => {
        init[id] = { ...EMPTY_DELTA };
      });
      setDeltas(init);
    }
  }, [isOpen, preselectedIds, playerMap]);

  const squadPlayers = useMemo(
    () => squadIds.map((id) => playerMap.get(id)).filter((p): p is Player => Boolean(p)),
    [squadIds, playerMap]
  );

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const inSquad = new Set(squadIds);
    return players
      .filter((p) => {
        if (inSquad.has(p.id)) return false;
        return (
          p.knownAs.toLowerCase().includes(q) ||
          p.fullName.toLowerCase().includes(q) ||
          p.role.toLowerCase().includes(q)
        );
      })
      .slice(0, 8);
  }, [players, searchQuery, squadIds]);

  const addPlayerToSquad = (playerId: string) => {
    if (squadIds.includes(playerId)) return;
    setSquadIds((prev) => [...prev, playerId]);
    setDeltas((prev) => ({ ...prev, [playerId]: { ...EMPTY_DELTA } }));
    setSearchQuery('');
  };

  const removePlayerFromSquad = (playerId: string) => {
    setSquadIds((prev) => prev.filter((id) => id !== playerId));
    setDeltas((prev) => {
      const next = { ...prev };
      delete next[playerId];
      return next;
    });
  };

  const loadActivePreset = (division: 'men' | 'women') => {
    const candidates = players
      .filter((p) => {
        if (getPlayerDivision(p) !== division) return false;
        const is2020s = Array.isArray(p.eraTags) && p.eraTags.includes('2020s');
        const hasFormat = Array.isArray(p.formats) && p.formats.includes(format);
        return is2020s && (hasFormat || division === 'women');
      })
      .sort((a, b) => {
        const key = format.toLowerCase() as 'test' | 'odi' | 't20i';
        const mA = a.statsSummary?.[key]?.matches || 0;
        const mB = b.statsSummary?.[key]?.matches || 0;
        return mB - mA;
      })
      .slice(0, 15);

    const ids = candidates.map((p) => p.id);
    setSquadIds(ids);
    const nextDeltas: Record<string, RowDeltaState> = {};
    ids.forEach((id) => {
      nextDeltas[id] = { ...EMPTY_DELTA };
    });
    setDeltas(nextDeltas);
    setErrorMsg(null);
  };

  const updateRowField = <K extends keyof RowDeltaState>(
    playerId: string,
    field: K,
    value: RowDeltaState[K]
  ) => {
    setDeltas((prev) => ({
      ...prev,
      [playerId]: {
        ...(prev[playerId] || EMPTY_DELTA),
        [field]: value,
      },
    }));
  };

  const incrementMatchesAll = (by: number) => {
    setDeltas((prev) => {
      const next = { ...prev };
      squadIds.forEach((id) => {
        const cur = next[id] || { ...EMPTY_DELTA };
        next[id] = { ...cur, addMatches: Math.max(0, cur.addMatches + by) };
      });
      return next;
    });
  };

  const resetAllDeltas = () => {
    const next: Record<string, RowDeltaState> = {};
    squadIds.forEach((id) => {
      next[id] = { ...EMPTY_DELTA };
    });
    setDeltas(next);
    setErrorMsg(null);
  };

  const pendingInputs = useMemo(() => {
    const list: SeriesStatDeltaInput[] = [];
    for (const player of squadPlayers) {
      const delta = deltas[player.id] || EMPTY_DELTA;
      if (hasAnyChange(delta)) {
        list.push(toDeltaInput(player, format, delta));
      }
    }
    return list;
  }, [squadPlayers, deltas, format]);

  const handleCommit = async () => {
    setErrorMsg(null);
    if (pendingInputs.length === 0) {
      setErrorMsg('Enter at least one stat increment before committing.');
      return;
    }

    for (const item of pendingInputs) {
      if (item.highScoreCandidate && !/^[0-9]{1,3}\*?$/.test(item.highScoreCandidate)) {
        setErrorMsg(
          `Invalid High Score "${item.highScoreCandidate}" for ${item.player.knownAs}. Use format like 112 or 84*.`
        );
        return;
      }
      if (
        item.bestBowlingCandidate &&
        !/^[0-9]{1,2}\/[0-9]{1,3}$/.test(item.bestBowlingCandidate)
      ) {
        setErrorMsg(
          `Invalid Best Bowling "${item.bestBowlingCandidate}" for ${item.player.knownAs}. Use format like 5/43.`
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await bulkApplySeriesStatsDelta(pendingInputs);
      const total = res.updated + res.created;
      const noteSuffix = seriesNote.trim() ? ` (${seriesNote.trim()})` : '';
      await onSuccess(
        `Applied ${format} post-series stats${noteSuffix} to ${total} player${total === 1 ? '' : 's'} in Firestore.`
      );
      setSquadIds([]);
      setDeltas({});
      setSeriesNote('');
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to commit post-series stats update.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-flag-500">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Quick Post-Series Stats Updater
              </h2>
              <p className="text-xs text-slate-500">
                Increment career totals across a squad in one atomic Firestore batch without full
                re-imports.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-6 py-3.5 border-b border-slate-200 bg-slate-50/70 space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {/* Format Toggle */}
              <div className="inline-flex items-center p-0.5 bg-white border border-slate-200 rounded-lg">
                {(['Test', 'ODI', 'T20I'] as SeriesFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      format === fmt
                        ? 'bg-flag-500 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>

              {/* Optional Series Label */}
              <input
                type="text"
                value={seriesNote}
                onChange={(e) => setSeriesNote(e.target.value)}
                placeholder="Series note (e.g. vs SL · 3 ODIs)"
                className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white w-52 focus:outline-none focus:border-flag-500"
              />

              {/* Advanced Fields Toggle */}
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showAdvanced}
                  onChange={(e) => setShowAdvanced(e.target.checked)}
                  className="rounded border-slate-300 text-flag-500 focus:ring-flag-500"
                />
                <span>HS / BBI / Avg / SR / Econ</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => loadActivePreset('men')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Users className="w-3.5 h-3.5" />
                Load Active Men&apos;s {format} XV
              </button>
              <button
                type="button"
                onClick={() => loadActivePreset('women')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Users className="w-3.5 h-3.5" />
                Load Active Women&apos;s XV
              </button>
            </div>
          </div>

          {/* Search & Quick Squad Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Add player to series update table..."
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-flag-500"
              />
              {searchMatches.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-20 divide-y divide-slate-100 max-h-60 overflow-y-auto">
                  {searchMatches.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => addPlayerToSquad(p.id)}
                      className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-emerald-50/60 transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <PlayerAvatar
                          name={p.knownAs}
                          imageUrl={p.imageUrl}
                          division={getPlayerDivision(p)}
                          size="xs"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {p.knownAs}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">{p.role}</p>
                        </div>
                      </div>
                      <Plus className="w-3.5 h-3.5 text-flag-500 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {squadPlayers.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => incrementMatchesAll(1)}
                  className="px-2.5 py-1.5 text-xs font-semibold text-flag-500 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 whitespace-nowrap shrink-0"
                >
                  +1 Match to All ({squadPlayers.length})
                </button>
                <button
                  type="button"
                  onClick={resetAllDeltas}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Deltas
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2 shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Squad Delta Table */}
        <div className="flex-1 overflow-auto p-6">
          {squadPlayers.length === 0 ? (
            <div className="border-2 border-dashed border-slate-200 rounded-xl p-10 text-center space-y-3">
              <TrendingUp className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">
                Build your post-series squad list
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Search and add players above, check rows in the Players table before opening this
                tool, or click a quick preset to load the active {format} squad.
              </p>
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 px-3 text-left font-semibold min-w-[180px]">
                      Player ({format} Current)
                    </th>
                    <th className="py-2.5 px-2 text-center font-semibold w-16">+Mat</th>
                    <th className="py-2.5 px-2 text-center font-semibold w-20">+Runs</th>
                    <th className="py-2.5 px-2 text-center font-semibold w-16">+Wkts</th>
                    <th className="py-2.5 px-2 text-center font-semibold w-14">+100</th>
                    <th className="py-2.5 px-2 text-center font-semibold w-14">+50</th>
                    <th className="py-2.5 px-2 text-center font-semibold w-14">+5W</th>
                    {showAdvanced && (
                      <>
                        <th className="py-2.5 px-2 text-center font-semibold w-20">New HS</th>
                        <th className="py-2.5 px-2 text-center font-semibold w-20">New BBI</th>
                        <th className="py-2.5 px-2 text-center font-semibold w-16">Avg</th>
                        <th className="py-2.5 px-2 text-center font-semibold w-16">SR</th>
                        <th className="py-2.5 px-2 text-center font-semibold w-16">Econ</th>
                      </>
                    )}
                    <th className="py-2.5 px-3 text-left font-semibold min-w-[165px]">
                      After Preview
                    </th>
                    <th className="py-2.5 px-2 text-right font-semibold w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {squadPlayers.map((player) => {
                    const row = deltas[player.id] || EMPTY_DELTA;
                    const changed = hasAnyChange(row);
                    const preview = computePostSeriesPlayerStats(
                      toDeltaInput(player, format, row)
                    );
                    const prev = preview.prevFormatStats;
                    const next = preview.nextFormatStats;

                    return (
                      <tr
                        key={player.id}
                        className={changed ? 'bg-emerald-50/35' : 'hover:bg-slate-50/70'}
                      >
                        <td className="py-2.5 px-3 align-middle">
                          <div className="flex items-center gap-2">
                            <PlayerAvatar
                              name={player.knownAs}
                              imageUrl={player.imageUrl}
                              division={getPlayerDivision(player)}
                              size="xs"
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">
                                {player.knownAs}
                              </p>
                              <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                                M:{prev.matches} · R:{prev.runs} · W:{prev.wickets}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2 px-1.5">
                          <input
                            type="number"
                            min={0}
                            max={50}
                            value={row.addMatches || ''}
                            placeholder="0"
                            onChange={(e) =>
                              updateRowField(
                                player.id,
                                'addMatches',
                                Math.max(0, Number(e.target.value) || 0)
                              )
                            }
                            className="w-full px-1.5 py-1 text-center font-mono tabular-nums border border-slate-200 rounded bg-white"
                          />
                        </td>
                        <td className="py-2 px-1.5">
                          <input
                            type="number"
                            min={0}
                            max={2000}
                            value={row.addRuns || ''}
                            placeholder="0"
                            onChange={(e) =>
                              updateRowField(
                                player.id,
                                'addRuns',
                                Math.max(0, Number(e.target.value) || 0)
                              )
                            }
                            className="w-full px-1.5 py-1 text-center font-mono tabular-nums border border-slate-200 rounded bg-white"
                          />
                        </td>
                        <td className="py-2 px-1.5">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={row.addWickets || ''}
                            placeholder="0"
                            onChange={(e) =>
                              updateRowField(
                                player.id,
                                'addWickets',
                                Math.max(0, Number(e.target.value) || 0)
                              )
                            }
                            className="w-full px-1.5 py-1 text-center font-mono tabular-nums border border-slate-200 rounded bg-white"
                          />
                        </td>
                        <td className="py-2 px-1.5">
                          <input
                            type="number"
                            min={0}
                            max={20}
                            value={row.addHundreds || ''}
                            placeholder="0"
                            onChange={(e) =>
                              updateRowField(
                                player.id,
                                'addHundreds',
                                Math.max(0, Number(e.target.value) || 0)
                              )
                            }
                            className="w-full px-1.5 py-1 text-center font-mono tabular-nums border border-slate-200 rounded bg-white"
                          />
                        </td>
                        <td className="py-2 px-1.5">
                          <input
                            type="number"
                            min={0}
                            max={20}
                            value={row.addFifties || ''}
                            placeholder="0"
                            onChange={(e) =>
                              updateRowField(
                                player.id,
                                'addFifties',
                                Math.max(0, Number(e.target.value) || 0)
                              )
                            }
                            className="w-full px-1.5 py-1 text-center font-mono tabular-nums border border-slate-200 rounded bg-white"
                          />
                        </td>
                        <td className="py-2 px-1.5">
                          <input
                            type="number"
                            min={0}
                            max={10}
                            value={row.addFiveWickets || ''}
                            placeholder="0"
                            onChange={(e) =>
                              updateRowField(
                                player.id,
                                'addFiveWickets',
                                Math.max(0, Number(e.target.value) || 0)
                              )
                            }
                            className="w-full px-1.5 py-1 text-center font-mono tabular-nums border border-slate-200 rounded bg-white"
                          />
                        </td>
                        {showAdvanced && (
                          <>
                            <td className="py-2 px-1.5">
                              <input
                                type="text"
                                value={row.highScoreCandidate}
                                placeholder={prev.highScore || 'e.g. 112*'}
                                onChange={(e) =>
                                  updateRowField(player.id, 'highScoreCandidate', e.target.value)
                                }
                                className="w-full px-1.5 py-1 text-center font-mono border border-slate-200 rounded bg-white"
                              />
                            </td>
                            <td className="py-2 px-1.5">
                              <input
                                type="text"
                                value={row.bestBowlingCandidate}
                                placeholder={prev.bestBowling || 'e.g. 5/43'}
                                onChange={(e) =>
                                  updateRowField(player.id, 'bestBowlingCandidate', e.target.value)
                                }
                                className="w-full px-1.5 py-1 text-center font-mono border border-slate-200 rounded bg-white"
                              />
                            </td>
                            <td className="py-2 px-1.5">
                              <input
                                type="number"
                                step="0.01"
                                min={0}
                                value={row.updatedBattingAvg}
                                placeholder={
                                  prev.battingAvg !== undefined ? String(prev.battingAvg) : '—'
                                }
                                onChange={(e) =>
                                  updateRowField(player.id, 'updatedBattingAvg', e.target.value)
                                }
                                className="w-full px-1.5 py-1 text-center font-mono tabular-nums border border-slate-200 rounded bg-white"
                              />
                            </td>
                            <td className="py-2 px-1.5">
                              <input
                                type="number"
                                step="0.01"
                                min={0}
                                value={row.updatedStrikeRate}
                                placeholder={
                                  prev.strikeRate !== undefined ? String(prev.strikeRate) : '—'
                                }
                                onChange={(e) =>
                                  updateRowField(player.id, 'updatedStrikeRate', e.target.value)
                                }
                                className="w-full px-1.5 py-1 text-center font-mono tabular-nums border border-slate-200 rounded bg-white"
                              />
                            </td>
                            <td className="py-2 px-1.5">
                              <input
                                type="number"
                                step="0.01"
                                min={0}
                                value={row.updatedEconomy}
                                placeholder={
                                  prev.economy !== undefined ? String(prev.economy) : '—'
                                }
                                onChange={(e) =>
                                  updateRowField(player.id, 'updatedEconomy', e.target.value)
                                }
                                className="w-full px-1.5 py-1 text-center font-mono tabular-nums border border-slate-200 rounded bg-white"
                              />
                            </td>
                          </>
                        )}
                        <td className="py-2.5 px-3 align-middle">
                          {changed ? (
                            <div className="font-mono text-[11px] tabular-nums text-emerald-800 font-semibold space-y-0.5">
                              <p>
                                M:{next.matches} · R:{next.runs} · W:{next.wickets}
                              </p>
                              {(next.highScore !== prev.highScore ||
                                next.bestBowling !== prev.bestBowling ||
                                next.hundreds !== prev.hundreds ||
                                next.fifties !== prev.fifties ||
                                next.fiveWickets !== prev.fiveWickets) && (
                                <p className="text-[10px] text-emerald-700 font-normal">
                                  {[
                                    next.hundreds !== prev.hundreds
                                      ? `100s:${next.hundreds}`
                                      : null,
                                    next.fifties !== prev.fifties ? `50s:${next.fifties}` : null,
                                    next.fiveWickets !== prev.fiveWickets
                                      ? `5W:${next.fiveWickets}`
                                      : null,
                                    next.highScore !== prev.highScore
                                      ? `HS:${next.highScore}`
                                      : null,
                                    next.bestBowling !== prev.bestBowling
                                      ? `BBI:${next.bestBowling}`
                                      : null,
                                  ]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400">No changes</span>
                          )}
                        </td>
                        <td className="py-2 px-2 text-right">
                          <button
                            type="button"
                            onClick={() => removePlayerFromSquad(player.id)}
                            className="p-1 text-slate-400 hover:text-red-600 rounded"
                            title="Remove player from batch"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600 flex items-center gap-2">
            <CheckCircle2
              className={`w-4 h-4 ${pendingInputs.length > 0 ? 'text-emerald-600' : 'text-slate-300'}`}
            />
            <span>
              <strong className="text-slate-900 tabular-nums">{pendingInputs.length}</strong> of{' '}
              <span className="tabular-nums">{squadPlayers.length}</span> player
              {squadPlayers.length === 1 ? '' : 's'} queued for{' '}
              <strong className="text-slate-900">{format}</strong> batch increment
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting || pendingInputs.length === 0}
              onClick={handleCommit}
              className="px-5 py-2 text-sm font-medium text-white bg-flag-500 rounded-lg hover:bg-flag-600 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {submitting
                ? 'Committing...'
                : `Commit ${pendingInputs.length} Update${pendingInputs.length === 1 ? '' : 's'}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
