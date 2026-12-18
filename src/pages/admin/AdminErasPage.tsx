import React, { useState } from 'react';
import { Pencil, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { EraRecord, saveEra } from '../../services/firestoreData';
import { getDefaultEraBn } from '../../i18n/translations';

export default function AdminErasPage() {
  const { eras, players, refreshCatalog } = useData();
  const [editing, setEditing] = useState<EraRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setFeedback(null);
    try {
      await saveEra(editing);
      await refreshCatalog(true);
      setEditing(null);
      setFeedback({ type: 'ok', text: `Updated "${editing.title}".` });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save era.',
      });
    } finally {
      setSaving(false);
    }
  };

  const builtInBnStory = editing ? getDefaultEraBn(editing.slug) : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Eras Manager</h1>
        <p className="text-sm text-slate-500 mt-1">
          Edit historical narratives (English &amp; Bangla), decade labels, and highlight players for each era.
        </p>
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

      <div className="grid grid-cols-1 gap-4">
        {eras.map((era) => {
          const hasCustomBn = Boolean(era.storyBn?.trim());
          const hasDefaultBn = Boolean(getDefaultEraBn(era.slug));
          return (
            <div
              key={era.slug}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-start justify-between gap-4"
            >
              <div className="space-y-2 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono">{era.slug}</span>
                  <span aria-hidden="true">·</span>
                  <span>{era.decade}</span>
                  <span aria-hidden="true">·</span>
                  <span>Highlight: {era.highlightPlayer}</span>
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded ${
                      hasCustomBn
                        ? 'bg-emerald-100 text-emerald-800'
                        : hasDefaultBn
                        ? 'bg-slate-100 text-slate-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {hasCustomBn ? 'Custom BN' : hasDefaultBn ? 'Built-in BN' : 'EN only'}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900">{era.title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">{era.storyEn}</p>
                {hasCustomBn && (
                  <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                    {era.storyBn}
                  </p>
                )}
              </div>
              <button
                onClick={() =>
                  setEditing({
                    ...era,
                    storyBn: era.storyBn || '',
                    eraTags: [...era.eraTags],
                  })
                }
                className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:border-flag-500 hover:text-flag-500 shrink-0 self-start"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Era
              </button>
            </div>
          );
        })}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Edit {editing.title}</h2>
              <button onClick={() => setEditing(null)} className="text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Title *</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Decade *</label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={editing.decade}
                    onChange={(e) => setEditing({ ...editing, decade: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Highlight Player
                </label>
                <select
                  value={editing.highlightPlayer}
                  onChange={(e) => setEditing({ ...editing, highlightPlayer: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                >
                  {players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Era Narrative Story (English) *
                </label>
                <textarea
                  rows={5}
                  required
                  maxLength={10000}
                  value={editing.storyEn}
                  onChange={(e) => setEditing({ ...editing, storyEn: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-medium text-slate-700">
                    Era Narrative Story (Bangla — Optional)
                  </label>
                  {builtInBnStory && !editing.storyBn?.trim() && (
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, storyBn: builtInBnStory })}
                      className="text-xs font-medium text-flag-500 hover:underline"
                    >
                      Load built-in Bangla
                    </button>
                  )}
                </div>
                <textarea
                  rows={5}
                  maxLength={10000}
                  placeholder={
                    builtInBnStory
                      ? 'Leave blank to keep the built-in Bangla narrative, or enter custom Bangla text...'
                      : 'বাংলায় এই যুগের ইতিহাস লিখুন...'
                  }
                  value={editing.storyBn || ''}
                  onChange={(e) => setEditing({ ...editing, storyBn: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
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
                  {saving ? 'Saving...' : 'Save Era'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
