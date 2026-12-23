import React, { useMemo, useState } from 'react';
import { X, Loader2, Plus, Trash2 } from 'lucide-react';
import {
  HistoricMatch,
  HistoricMatchCategory,
  HistoricMatchFormat,
  MatchInnings,
} from '../../data/historicMatches';
import { Player } from '../../types/player';
import { sanitizeVaultId } from '../../services/firestoreData';

interface VaultMatchModalProps {
  initial: HistoricMatch;
  isNew: boolean;
  players: Player[];
  saving: boolean;
  onSave: (match: HistoricMatch) => Promise<void>;
  onClose: () => void;
}

const FORMATS: HistoricMatchFormat[] = ['Test', 'ODI', 'T20I', 'Youth ODI', 'ICC Trophy'];

export default function VaultMatchModal({
  initial,
  isNew,
  players,
  saving,
  onSave,
  onClose,
}: VaultMatchModalProps) {
  const [tab, setTab] = useState<'info' | 'scorecard'>('info');
  const [form, setForm] = useState<HistoricMatch>({
    ...initial,
    innings: initial.innings.map((inn) => ({
      ...inn,
      topBatters: inn.topBatters.map((b) => ({ ...b })),
      topBowlers: inn.topBowlers.map((bw) => ({ ...bw })),
    })),
  });
  const [err, setErr] = useState<string | null>(null);

  const sortedPlayers = useMemo(
    () => [...players].sort((a, b) => a.knownAs.localeCompare(b.knownAs)),
    [players]
  );

  const updateInnings = (idx: number, updater: (inn: MatchInnings) => MatchInnings) => {
    setForm((prev) => ({
      ...prev,
      innings: prev.innings.map((item, i) => (i === idx ? updater(item) : item)),
    }));
  };

  const addInnings = () => {
    if (form.innings.length >= 4) return;
    setForm((prev) => ({
      ...prev,
      innings: [
        ...prev.innings,
        {
          teamEn: '',
          teamBn: '',
          isBangladesh: prev.innings.length % 2 === 0,
          score: '',
          overs: '',
          topBatters: [{ nameEn: '', nameBn: '', runs: 0, balls: 0 }],
          topBowlers: [{ nameEn: '', nameBn: '', overs: '0', runs: 0, wickets: 0 }],
        },
      ],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const id = sanitizeVaultId(form.id || form.titleEn);
    if (!/^[a-z0-9][a-z0-9-]{2,80}$/.test(id)) {
      setErr('Slug ID must be 3–81 chars (lowercase letters, numbers, hyphens).');
      return;
    }
    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(form.date)) {
      setErr('Match date must be in YYYY-MM-DD format.');
      return;
    }
    if (!form.titleEn.trim() || !form.resultEn.trim() || !form.summaryScoreEn.trim() || !form.playerOfMatchEn.trim()) {
      setErr('Title, result, summary score, and Player of the Match are required.');
      return;
    }
    const validInnings = form.innings.filter((i) => i.teamEn.trim() && i.score.trim());
    if (validInnings.length === 0) {
      setTab('scorecard');
      setErr('Add at least one innings with a team name and score.');
      return;
    }

    const autoLinked = new Set(form.linkedPlayerIds || []);
    if (form.playerOfMatchId) autoLinked.add(form.playerOfMatchId);
    validInnings.forEach((inn) => {
      inn.topBatters.forEach((b) => {
        if (b.playerId) autoLinked.add(b.playerId);
      });
      inn.topBowlers.forEach((bw) => {
        if (bw.playerId) autoLinked.add(bw.playerId);
      });
    });

    try {
      await onSave({
        ...form,
        id,
        year: Number(form.date.slice(0, 4)) || form.year,
        innings: validInnings,
        linkedPlayerIds: Array.from(autoLinked),
      });
    } catch (submitErr) {
      setErr(submitErr instanceof Error ? submitErr.message : 'Failed to save scorecard.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isNew ? 'Publish Historic Match Scorecard' : `Edit Scorecard: ${initial.titleEn}`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Publishes directly to /matches. Leaving Bengali fields blank falls back to English.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-3 border-b border-slate-200 flex items-center gap-2 shrink-0">
          {([
            { id: 'info', label: 'Match Story & Meta' },
            { id: 'scorecard', label: `Innings Scorecards (${form.innings.length})` },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                tab === t.id
                  ? 'border-flag-500 text-flag-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-sm">
          {err && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {err}
            </div>
          )}

          {tab === 'info' ? (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Slug ID</label>
                  <input
                    type="text"
                    disabled={!isNew}
                    placeholder="e.g. 2026-mirpur-test-win"
                    value={form.id}
                    onChange={(e) => setForm({ ...form, id: sanitizeVaultId(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-xs disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Match Date *</label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Team</label>
                    <select
                      value={form.category}
                      onChange={(e) =>
                        setForm({ ...form, category: e.target.value as HistoricMatchCategory })
                      }
                      className="w-full px-2 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                    >
                      <option value="men">Men</option>
                      <option value="women">Women</option>
                      <option value="u19">U19</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Format</label>
                    <select
                      value={form.format}
                      onChange={(e) =>
                        setForm({ ...form, format: e.target.value as HistoricMatchFormat })
                      }
                      className="w-full px-2 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                    >
                      {FORMATS.map((fmt) => (
                        <option key={fmt} value={fmt}>{fmt}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Headline Title (En) *</label>
                  <input
                    type="text"
                    required
                    value={form.titleEn}
                    onChange={(e) => {
                      const titleEn = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        titleEn,
                        id: isNew && !prev.id ? sanitizeVaultId(titleEn) : prev.id,
                      }));
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Headline Title (Bn)</label>
                  <input
                    type="text"
                    value={form.titleBn}
                    onChange={(e) => setForm({ ...form, titleBn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tournament / Series (En) *</label>
                  <input
                    type="text"
                    required
                    value={form.tournamentEn}
                    onChange={(e) => setForm({ ...form, tournamentEn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Opponent (En) *</label>
                  <input
                    type="text"
                    required
                    value={form.opponentEn}
                    onChange={(e) => setForm({ ...form, opponentEn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Venue (En) *</label>
                  <input
                    type="text"
                    required
                    value={form.venueEn}
                    onChange={(e) => setForm({ ...form, venueEn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Result Line (En) *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Bangladesh won by 6 wickets"
                    value={form.resultEn}
                    onChange={(e) => setForm({ ...form, resultEn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Summary Score Strip (En) *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. WI 245/8 (50 ov) · BAN 249/4 (47.2 ov)"
                    value={form.summaryScoreEn}
                    onChange={(e) => setForm({ ...form, summaryScoreEn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Player of the Match (En) *</label>
                  <input
                    type="text"
                    required
                    value={form.playerOfMatchEn}
                    onChange={(e) => setForm({ ...form, playerOfMatchEn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">POTM Figures (En)</label>
                  <input
                    type="text"
                    placeholder="e.g. 112* (98 balls)"
                    value={form.playerOfMatchFiguresEn}
                    onChange={(e) => setForm({ ...form, playerOfMatchFiguresEn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Link POTM Player Profile</label>
                  <select
                    value={form.playerOfMatchId || ''}
                    onChange={(e) => {
                      const pid = e.target.value;
                      const found = sortedPlayers.find((p) => p.id === pid);
                      setForm((prev) => ({
                        ...prev,
                        playerOfMatchId: pid || undefined,
                        playerOfMatchEn: found ? found.knownAs : prev.playerOfMatchEn,
                      }));
                    }}
                    className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                  >
                    <option value="">None / Custom</option>
                    {sortedPlayers.map((p) => (
                      <option key={p.id} value={p.id}>{p.knownAs}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Toss Line (En)</label>
                  <input
                    type="text"
                    value={form.tossEn}
                    onChange={(e) => setForm({ ...form, tossEn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Turning Point (En)</label>
                  <textarea
                    rows={3}
                    value={form.turningPointEn}
                    onChange={(e) => setForm({ ...form, turningPointEn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Legacy / Why It Matters (En)</label>
                  <textarea
                    rows={3}
                    value={form.legacyEn}
                    onChange={(e) => setForm({ ...form, legacyEn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {form.innings.map((inn, idx) => (
                <div key={idx} className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">Innings #{idx + 1}</span>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={inn.isBangladesh}
                          onChange={(e) =>
                            updateInnings(idx, (old) => ({ ...old, isBangladesh: e.target.checked }))
                          }
                        />
                        Bangladesh Innings
                      </label>
                      {form.innings.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              innings: prev.innings.filter((_, i) => i !== idx),
                            }))
                          }
                          className="text-xs text-red-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Team name (e.g. Bangladesh)"
                      value={inn.teamEn}
                      onChange={(e) => updateInnings(idx, (old) => ({ ...old, teamEn: e.target.value }))}
                      className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Score (e.g. 249/4)"
                      value={inn.score}
                      onChange={(e) => updateInnings(idx, (old) => ({ ...old, score: e.target.value }))}
                      className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white font-mono"
                    />
                    <input
                      type="text"
                      placeholder="Overs (e.g. 47.2)"
                      value={inn.overs}
                      onChange={(e) => updateInnings(idx, (old) => ({ ...old, overs: e.target.value }))}
                      className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white font-mono"
                    />
                  </div>

                  {/* Top Batters */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-600">Top Batters</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateInnings(idx, (old) => ({
                            ...old,
                            topBatters: [...old.topBatters, { nameEn: '', nameBn: '', runs: 0, balls: 0 }],
                          }))
                        }
                        className="text-[11px] font-semibold text-flag-600 hover:underline cursor-pointer"
                      >
                        + Add Batter
                      </button>
                    </div>
                    {inn.topBatters.map((b, bIdx) => (
                      <div key={bIdx} className="grid grid-cols-12 gap-1.5 items-center">
                        <input
                          type="text"
                          placeholder="Batter name"
                          value={b.nameEn}
                          onChange={(e) =>
                            updateInnings(idx, (old) => ({
                              ...old,
                              topBatters: old.topBatters.map((row, ri) =>
                                ri === bIdx ? { ...row, nameEn: e.target.value } : row
                              ),
                            }))
                          }
                          className="col-span-5 px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                        />
                        <input
                          type="number"
                          placeholder="R"
                          value={b.runs}
                          onChange={(e) =>
                            updateInnings(idx, (old) => ({
                              ...old,
                              topBatters: old.topBatters.map((row, ri) =>
                                ri === bIdx ? { ...row, runs: Number(e.target.value) } : row
                              ),
                            }))
                          }
                          className="col-span-2 px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white font-mono"
                        />
                        <input
                          type="number"
                          placeholder="B"
                          value={b.balls}
                          onChange={(e) =>
                            updateInnings(idx, (old) => ({
                              ...old,
                              topBatters: old.topBatters.map((row, ri) =>
                                ri === bIdx ? { ...row, balls: Number(e.target.value) } : row
                              ),
                            }))
                          }
                          className="col-span-2 px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white font-mono"
                        />
                        <label className="col-span-2 text-[11px] flex items-center gap-1 justify-center">
                          <input
                            type="checkbox"
                            checked={Boolean(b.notOut)}
                            onChange={(e) =>
                              updateInnings(idx, (old) => ({
                                ...old,
                                topBatters: old.topBatters.map((row, ri) =>
                                  ri === bIdx ? { ...row, notOut: e.target.checked } : row
                                ),
                              }))
                            }
                          />
                          NO
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            updateInnings(idx, (old) => ({
                              ...old,
                              topBatters: old.topBatters.filter((_, ri) => ri !== bIdx),
                            }))
                          }
                          className="col-span-1 text-slate-400 hover:text-red-600 flex justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Top Bowlers */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-600">Top Bowlers</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateInnings(idx, (old) => ({
                            ...old,
                            topBowlers: [...old.topBowlers, { nameEn: '', nameBn: '', overs: '0', runs: 0, wickets: 0 }],
                          }))
                        }
                        className="text-[11px] font-semibold text-flag-600 hover:underline cursor-pointer"
                      >
                        + Add Bowler
                      </button>
                    </div>
                    {inn.topBowlers.map((bw, bwIdx) => (
                      <div key={bwIdx} className="grid grid-cols-12 gap-1.5 items-center">
                        <input
                          type="text"
                          placeholder="Bowler name"
                          value={bw.nameEn}
                          onChange={(e) =>
                            updateInnings(idx, (old) => ({
                              ...old,
                              topBowlers: old.topBowlers.map((row, ri) =>
                                ri === bwIdx ? { ...row, nameEn: e.target.value } : row
                              ),
                            }))
                          }
                          className="col-span-5 px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                        />
                        <input
                          type="text"
                          placeholder="Ov"
                          value={bw.overs}
                          onChange={(e) =>
                            updateInnings(idx, (old) => ({
                              ...old,
                              topBowlers: old.topBowlers.map((row, ri) =>
                                ri === bwIdx ? { ...row, overs: e.target.value } : row
                              ),
                            }))
                          }
                          className="col-span-2 px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white font-mono"
                        />
                        <input
                          type="number"
                          placeholder="R"
                          value={bw.runs}
                          onChange={(e) =>
                            updateInnings(idx, (old) => ({
                              ...old,
                              topBowlers: old.topBowlers.map((row, ri) =>
                                ri === bwIdx ? { ...row, runs: Number(e.target.value) } : row
                              ),
                            }))
                          }
                          className="col-span-2 px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white font-mono"
                        />
                        <input
                          type="number"
                          placeholder="W"
                          value={bw.wickets}
                          onChange={(e) =>
                            updateInnings(idx, (old) => ({
                              ...old,
                              topBowlers: old.topBowlers.map((row, ri) =>
                                ri === bwIdx ? { ...row, wickets: Number(e.target.value) } : row
                              ),
                            }))
                          }
                          className="col-span-2 px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white font-mono"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateInnings(idx, (old) => ({
                              ...old,
                              topBowlers: old.topBowlers.filter((_, ri) => ri !== bwIdx),
                            }))
                          }
                          className="col-span-1 text-slate-400 hover:text-red-600 flex justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {form.innings.length < 4 && (
                <button
                  type="button"
                  onClick={addInnings}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-flag-600 border border-dashed border-flag-500/50 rounded-lg hover:bg-emerald-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Another Innings (e.g. Test Match)
                </button>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-flag-500 rounded-lg hover:bg-flag-600 disabled:opacity-50 cursor-pointer"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isNew ? 'Publish Scorecard' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
