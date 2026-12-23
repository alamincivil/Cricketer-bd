import React, { useMemo, useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import {
  CricketDebate,
  DebateCategory,
  DebateSide,
  DEBATE_CATEGORY_META,
} from '../../data/debateArena';
import { Player } from '../../types/player';
import { sanitizeVaultId } from '../../services/firestoreData';

interface VaultDebateModalProps {
  initial: CricketDebate;
  isNew: boolean;
  players: Player[];
  saving: boolean;
  onSave: (debate: CricketDebate) => Promise<void>;
  onClose: () => void;
}

export default function VaultDebateModal({
  initial,
  isNew,
  players,
  saving,
  onSave,
  onClose,
}: VaultDebateModalProps) {
  const [tab, setTab] = useState<'prompt' | 'sideA' | 'sideB'>('prompt');
  const [form, setForm] = useState<CricketDebate>({
    ...initial,
    sideA: { ...initial.sideA, casePointsEn: [...initial.sideA.casePointsEn], casePointsBn: [...initial.sideA.casePointsBn], playerIds: [...initial.sideA.playerIds] },
    sideB: { ...initial.sideB, casePointsEn: [...initial.sideB.casePointsEn], casePointsBn: [...initial.sideB.casePointsBn], playerIds: [...initial.sideB.playerIds] },
  });
  const [pointsAEn, setPointsAEn] = useState(initial.sideA.casePointsEn.join('\n'));
  const [pointsBEn, setPointsBEn] = useState(initial.sideB.casePointsEn.join('\n'));
  const [err, setErr] = useState<string | null>(null);

  const sortedPlayers = useMemo(
    () => [...players].sort((a, b) => a.knownAs.localeCompare(b.knownAs)),
    [players]
  );

  const updateSide = (sideKey: 'sideA' | 'sideB', patch: Partial<DebateSide>) => {
    setForm((prev) => ({
      ...prev,
      [sideKey]: { ...prev[sideKey], ...patch },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const id = sanitizeVaultId(form.id || form.titleEn);
    if (!/^[a-z0-9][a-z0-9-]{2,80}$/.test(id)) {
      setTab('prompt');
      setErr('Slug ID must be 3–81 chars (lowercase letters, numbers, hyphens).');
      return;
    }
    if (!form.titleEn.trim() || !form.questionEn.trim() || !form.sideA.nameEn.trim() || !form.sideB.nameEn.trim()) {
      setErr('Debate title, question, Side A name, and Side B name are required.');
      return;
    }
    const caseA = pointsAEn.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 6);
    const caseB = pointsBEn.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 6);
    try {
      await onSave({
        ...form,
        id,
        sideA: {
          ...form.sideA,
          casePointsEn: caseA,
          casePointsBn: form.sideA.casePointsBn.length > 0 ? form.sideA.casePointsBn : caseA,
        },
        sideB: {
          ...form.sideB,
          casePointsEn: caseB,
          casePointsBn: form.sideB.casePointsBn.length > 0 ? form.sideB.casePointsBn : caseB,
        },
      });
    } catch (submitErr) {
      setErr(submitErr instanceof Error ? submitErr.message : 'Failed to save debate.');
    }
  };

  const renderSideEditor = (sideKey: 'sideA' | 'sideB', pointsText: string, setPointsText: (val: string) => void) => {
    const side = form[sideKey];
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Side Name (En) *</label>
            <input
              type="text"
              required
              value={side.nameEn}
              onChange={(e) => updateSide(sideKey, { nameEn: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Side Name (Bn)</label>
            <input
              type="text"
              value={side.nameBn}
              onChange={(e) => updateSide(sideKey, { nameBn: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tagline (En)</label>
            <input
              type="text"
              value={side.taglineEn}
              onChange={(e) => updateSide(sideKey, { taglineEn: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Division</label>
            <select
              value={side.division}
              onChange={(e) => updateSide(sideKey, { division: e.target.value as 'men' | 'women' })}
              className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-xs bg-white"
            >
              <option value="men">Men&apos;s</option>
              <option value="women">Women&apos;s</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Key Metric Label (En)</label>
            <input
              type="text"
              placeholder="e.g. Series Margin"
              value={side.keyMetricLabelEn}
              onChange={(e) => updateSide(sideKey, { keyMetricLabelEn: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Key Metric Value (En)</label>
            <input
              type="text"
              placeholder="e.g. 2–0 Away Sweep"
              value={side.keyMetricValueEn}
              onChange={(e) => updateSide(sideKey, { keyMetricValueEn: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Featured Avatar Player (first player shown on card)
          </label>
          <select
            value={side.playerIds[0] || ''}
            onChange={(e) => updateSide(sideKey, { playerIds: e.target.value ? [e.target.value] : [] })}
            className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-xs bg-white"
          >
            <option value="">None / Select player...</option>
            {sortedPlayers.map((p) => (
              <option key={p.id} value={p.id}>{p.knownAs}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Key Argument Bullet Points (one per line, max 6)
          </label>
          <textarea
            rows={4}
            placeholder="Write 2–3 crisp points supporting this side..."
            value={pointsText}
            onChange={(e) => setPointsText(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
          />
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isNew ? 'Publish Debate Arena Prompt' : `Edit Debate: ${initial.titleEn}`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              New debate IDs automatically accept live fan votes in /debates.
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
            { id: 'prompt', label: 'Debate Question' },
            { id: 'sideA', label: 'Side A' },
            { id: 'sideB', label: 'Side B' },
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

          {tab === 'prompt' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Slug ID</label>
                  <input
                    type="text"
                    disabled={!isNew}
                    placeholder="e.g. duel-litton-vs-jaker-finisher"
                    value={form.id}
                    onChange={(e) => setForm({ ...form, id: sanitizeVaultId(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-xs disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as DebateCategory })}
                    className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                  >
                    {(Object.keys(DEBATE_CATEGORY_META) as DebateCategory[]).map((cat) => (
                      <option key={cat} value={cat}>{DEBATE_CATEGORY_META[cat].labelEn}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Title (En) *</label>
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Title (Bn)</label>
                  <input
                    type="text"
                    value={form.titleBn}
                    onChange={(e) => setForm({ ...form, titleBn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Question (En) *</label>
                  <textarea
                    rows={2}
                    required
                    value={form.questionEn}
                    onChange={(e) => setForm({ ...form, questionEn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Question (Bn)</label>
                  <textarea
                    rows={2}
                    value={form.questionBn}
                    onChange={(e) => setForm({ ...form, questionBn: e.target.value })}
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
                Feature debate prominently
              </label>
            </div>
          )}

          {tab === 'sideA' && renderSideEditor('sideA', pointsAEn, setPointsAEn)}
          {tab === 'sideB' && renderSideEditor('sideB', pointsBEn, setPointsBEn)}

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
              {isNew ? 'Publish Debate' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
