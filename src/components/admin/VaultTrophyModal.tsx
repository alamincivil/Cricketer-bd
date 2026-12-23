import React, { useMemo, useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import {
  TrophyCategory,
  TrophyEntry,
  TrophyMetal,
  TrophyPollGroup,
  TrophyShape,
} from '../../data/trophyCabinet';
import { Player } from '../../types/player';
import { sanitizeVaultId } from '../../services/firestoreData';

interface VaultTrophyModalProps {
  initial: TrophyEntry;
  isNew: boolean;
  players: Player[];
  saving: boolean;
  onSave: (entry: TrophyEntry) => Promise<void>;
  onClose: () => void;
}

const CATEGORIES: Array<{ value: TrophyCategory; label: string }> = [
  { value: 'global-titles', label: 'Global & Continental Title' },
  { value: 'banglawash', label: 'Banglawash / ODI Series' },
  { value: 'test-wins', label: 'Landmark Test Win / Sweep' },
];

const SHAPES: TrophyShape[] = [
  'world-cup',
  'asia-cup',
  'cup',
  'goblet',
  'shield',
  'urn',
  'plate',
];

const METALS: TrophyMetal[] = ['gold', 'silver', 'emerald-gold', 'rose-gold'];

export default function VaultTrophyModal({
  initial,
  isNew,
  players,
  saving,
  onSave,
  onClose,
}: VaultTrophyModalProps) {
  const [form, setForm] = useState<TrophyEntry>({ ...initial });
  const [err, setErr] = useState<string | null>(null);

  const sortedPlayers = useMemo(
    () => [...players].sort((a, b) => a.knownAs.localeCompare(b.knownAs)),
    [players]
  );

  const handleCaptainSelect = (pid: string) => {
    const found = sortedPlayers.find((p) => p.id === pid);
    setForm((prev) => ({
      ...prev,
      captainId: pid,
      captainEn: found ? found.knownAs : prev.captainEn,
      captainBn: prev.captainBn || (found ? found.knownAs : ''),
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
    if (!form.titleEn.trim() || !form.opponentEn.trim() || !form.scorelineEn.trim() || !form.summaryEn.trim()) {
      setErr('Title, opponent, scoreline, and summary (English) are required.');
      return;
    }
    try {
      await onSave({ ...form, id });
    } catch (submitErr) {
      setErr(submitErr instanceof Error ? submitErr.message : 'Failed to save trophy.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isNew ? 'Publish Trophy / Banglawash Sweep' : `Edit Trophy: ${initial.titleEn}`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              New IDs automatically work with live Trophy Cabinet fan polls (/cabinet). Leaving Bengali fields blank falls back to English.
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

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-sm">
          {err && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {err}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Slug ID (lowercase, hyphens)
              </label>
              <input
                type="text"
                disabled={!isNew}
                placeholder="e.g. 2026-wi-odi-banglawash"
                value={form.id}
                onChange={(e) => setForm({ ...form, id: sanitizeVaultId(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-xs disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Year</label>
              <input
                type="number"
                min={1970}
                max={2100}
                value={form.year}
                onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Title (English) *</label>
              <input
                type="text"
                required
                placeholder="e.g. 2026 West Indies ODI Banglawash"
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Title (Bangla)</label>
              <input
                type="text"
                value={form.titleBn}
                onChange={(e) => setForm({ ...form, titleBn: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Shelf Category</label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as TrophyCategory })
                }
                className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-xs bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Fan Poll Group</label>
              <select
                value={form.pollGroup}
                onChange={(e) =>
                  setForm({ ...form, pollGroup: e.target.value as TrophyPollGroup })
                }
                className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-xs bg-white"
              >
                <option value="trophy">Greatest Trophy</option>
                <option value="banglawash">Greatest Banglawash</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Trophy Shape</label>
              <select
                value={form.shape}
                onChange={(e) => setForm({ ...form, shape: e.target.value as TrophyShape })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-xs bg-white"
              >
                {SHAPES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Metal Finish</label>
              <select
                value={form.metal}
                onChange={(e) => setForm({ ...form, metal: e.target.value as TrophyMetal })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-xs bg-white"
              >
                {METALS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Scoreline / Result (En) *</label>
              <input
                type="text"
                required
                placeholder="e.g. 3–0 ODI Whitewash"
                value={form.scorelineEn}
                onChange={(e) => setForm({ ...form, scorelineEn: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Scoreline (Bn)</label>
              <input
                type="text"
                value={form.scorelineBn}
                onChange={(e) => setForm({ ...form, scorelineBn: e.target.value })}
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Opponent (Bn)</label>
              <input
                type="text"
                value={form.opponentBn}
                onChange={(e) => setForm({ ...form, opponentBn: e.target.value })}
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Venue (Bn)</label>
              <input
                type="text"
                value={form.venueBn}
                onChange={(e) => setForm({ ...form, venueBn: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Format Label (En) *</label>
              <input
                type="text"
                required
                placeholder="e.g. ODI Series"
                value={form.formatLabelEn}
                onChange={(e) => setForm({ ...form, formatLabelEn: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Format Label (Bn)</label>
              <input
                type="text"
                value={form.formatLabelBn}
                onChange={(e) => setForm({ ...form, formatLabelBn: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Captain Profile (optional link)</label>
              <select
                value={form.captainId}
                onChange={(e) => handleCaptainSelect(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-xs bg-white"
              >
                <option value="">Custom / Select captain...</option>
                {sortedPlayers.map((p) => (
                  <option key={p.id} value={p.id}>{p.knownAs}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Captain Display Name (En) *</label>
              <input
                type="text"
                required
                value={form.captainEn}
                onChange={(e) => setForm({ ...form, captainEn: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">MVP / Hero Line (En) *</label>
              <input
                type="text"
                required
                placeholder="e.g. Mehidy Miraz (210 runs & 8 wkts)"
                value={form.mvpEn}
                onChange={(e) => setForm({ ...form, mvpEn: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Linked Match Scorecard ID (optional)</label>
              <input
                type="text"
                placeholder="e.g. 2024-rawalpindi-pakistan-sweep"
                value={form.matchId || ''}
                onChange={(e) => setForm({ ...form, matchId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Summary (En) *</label>
              <textarea
                rows={3}
                required
                value={form.summaryEn}
                onChange={(e) => setForm({ ...form, summaryEn: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Summary (Bn)</label>
              <textarea
                rows={3}
                value={form.summaryBn}
                onChange={(e) => setForm({ ...form, summaryBn: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Key Highlight (En) *</label>
              <input
                type="text"
                required
                value={form.highlightEn}
                onChange={(e) => setForm({ ...form, highlightEn: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Key Highlight (Bn)</label>
              <input
                type="text"
                value={form.highlightBn}
                onChange={(e) => setForm({ ...form, highlightBn: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.featured)}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              className="rounded border-slate-300 text-flag-500 focus:ring-flag-500"
            />
            Mark as Featured trophy highlight
          </label>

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
              {isNew ? 'Publish Trophy' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
