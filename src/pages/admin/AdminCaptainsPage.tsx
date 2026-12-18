import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { getPlayerDivision } from '../../services/players';
import {
  CaptainRecord,
  getCaptainDocId,
  removeCaptain,
  sanitizeSlugId,
  saveCaptain,
} from '../../services/firestoreData';

export default function AdminCaptainsPage() {
  const { captains, allPlayers, refreshCatalog } = useData();
  const [formatFilter, setFormatFilter] = useState<'All' | 'Test' | 'ODI' | 'T20I'>('All');
  const [divisionFilter, setDivisionFilter] = useState<'all' | 'men' | 'women'>('all');
  const [editing, setEditing] = useState<CaptainRecord | null>(null);
  const [existingDocId, setExistingDocId] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const playerDivisionMap = useMemo(() => {
    const map = new Map<string, string>();
    allPlayers.forEach((p) => map.set(p.id, getPlayerDivision(p)));
    return map;
  }, [allPlayers]);

  const filtered = useMemo(() => {
    return captains.filter((c) => {
      if (formatFilter !== 'All' && c.format !== formatFilter) return false;
      if (divisionFilter !== 'all') {
        const div = playerDivisionMap.get(c.id) || 'men';
        if (div !== divisionFilter) return false;
      }
      return true;
    });
  }, [captains, formatFilter, divisionFilter, playerDivisionMap]);

  const openCreate = () => {
    setEditing({
      id: '',
      name: '',
      format: 'ODI',
      tenure: '',
      matches: 0,
      won: 0,
      lost: 0,
      drawn: 0,
      winPercentage: 0,
    });
    setExistingDocId(undefined);
    setFeedback(null);
  };

  const openEdit = (c: CaptainRecord) => {
    setEditing({ ...c });
    setExistingDocId(c.docId || getCaptainDocId(c.id, c.format));
    setFeedback(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const id = sanitizeSlugId(editing.id || editing.name);
    if (!id || !editing.name.trim() || !editing.tenure.trim()) {
      setFeedback({ type: 'err', text: 'Captain name, player slug ID, and tenure are required.' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await saveCaptain({ ...editing, id }, existingDocId);
      await refreshCatalog(true);
      setEditing(null);
      setFeedback({ type: 'ok', text: `Saved ${editing.name} (${editing.format}).` });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save captain.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: CaptainRecord) => {
    const docId = c.docId || getCaptainDocId(c.id, c.format);
    setSaving(true);
    try {
      await removeCaptain(docId);
      await refreshCatalog(true);
      setFeedback({ type: 'ok', text: `Deleted ${c.name} (${c.format}).` });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to delete captain.',
      });
    } finally {
      setSaving(false);
    }
  };

  const computedWinPct =
    editing && editing.matches > 0
      ? ((editing.won / editing.matches) * 100).toFixed(2)
      : '0.00';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Captains Manager</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage Test, ODI, and T20I captaincy tenures with auto-calculated win percentages.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-flag-500 text-white text-sm font-medium rounded-lg hover:bg-flag-600 self-start"
        >
          <Plus className="w-4 h-4" />
          Add Captain Record
        </button>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border flex items-center gap-2.5 text-sm ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          {(['All', 'Test', 'ODI', 'T20I'] as const).map((fmt) => (
            <button
              key={fmt}
              onClick={() => setFormatFilter(fmt)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                formatFilter === fmt
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          {(
            [
              { key: 'all', label: 'All Divisions' },
              { key: 'men', label: "Men's" },
              { key: 'women', label: "Women's" },
            ] as const
          ).map((div) => (
            <button
              key={div.key}
              onClick={() => setDivisionFilter(div.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                divisionFilter === div.key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {div.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <th className="py-3 px-4 text-left font-medium">Captain</th>
                <th className="py-3 px-4 text-left font-medium">Format</th>
                <th className="py-3 px-4 text-left font-medium">Tenure</th>
                <th className="py-3 px-4 text-right font-medium">Matches</th>
                <th className="py-3 px-4 text-right font-medium">Won</th>
                <th className="py-3 px-4 text-right font-medium">Lost</th>
                <th className="py-3 px-4 text-right font-medium">Win %</th>
                <th className="py-3 px-4 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c) => {
                const isWomen = playerDivisionMap.get(c.id) === 'women';
                return (
                <tr key={c.docId || `${c.id}-${c.format}`} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    <span>{c.name}</span>
                    {isWomen && (
                      <span className="ml-2 text-[10px] font-semibold uppercase tracking-wider text-flag-600 bg-flag-50 px-1.5 py-0.5 rounded">
                        Women&apos;s
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">{c.format}</td>
                  <td className="py-3 px-4 text-xs font-mono text-slate-600">{c.tenure}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{c.matches}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                    {c.won}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-red-600">
                    {c.lost}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {(c.winPercentage || 0).toFixed(1)}%
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      onClick={() => openEdit(c)}
                      className="p-1.5 text-slate-500 hover:text-flag-500"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(c)}
                      className="p-1.5 text-slate-500 hover:text-red-600 ml-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {existingDocId ? 'Edit Captaincy Record' : 'Add Captaincy Record'}
              </h2>
              <button onClick={() => setEditing(null)} className="text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Captain Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.name}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        name: e.target.value,
                        id: existingDocId ? editing.id : sanitizeSlugId(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Player Slug ID *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(existingDocId)}
                    value={editing.id}
                    onChange={(e) => setEditing({ ...editing, id: sanitizeSlugId(e.target.value) })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Format *</label>
                  <select
                    disabled={Boolean(existingDocId)}
                    value={editing.format}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        format: e.target.value as 'Test' | 'ODI' | 'T20I',
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg disabled:bg-slate-100"
                  >
                    <option value="Test">Test</option>
                    <option value="ODI">ODI</option>
                    <option value="T20I">T20I</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tenure *</label>
                  <input
                    type="text"
                    required
                    placeholder="2014-2020"
                    value={editing.tenure}
                    onChange={(e) => setEditing({ ...editing, tenure: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                {(['matches', 'won', 'lost', 'drawn'] as const).map((field) => (
                  <div key={field}>
                    <label className="block text-xs font-medium text-slate-700 capitalize mb-1">
                      {field}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editing[field]}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          [field]: Math.max(0, parseInt(e.target.value || '0', 10) || 0),
                        })
                      }
                      className="w-full px-2.5 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                    />
                  </div>
                ))}
              </div>

              <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex justify-between">
                <span>Auto-calculated Win Percentage</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {computedWinPct}%
                </span>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-flag-500 rounded-lg hover:bg-flag-600 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
