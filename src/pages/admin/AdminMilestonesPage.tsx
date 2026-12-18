import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import {
  MilestoneRecord,
  removeMilestone,
  sanitizeSlugId,
  saveMilestone,
} from '../../services/firestoreData';
import { getDefaultMilestoneBn } from '../../i18n/translations';

export default function AdminMilestonesPage() {
  const { milestones, allPlayers, refreshCatalog } = useData();
  const [eraFilter, setEraFilter] = useState<'all' | 'pioneers' | 'golden-era' | 'modern-stars'>(
    'all'
  );
  const [editing, setEditing] = useState<MilestoneRecord | null>(null);
  const [playerQuery, setPlayerQuery] = useState('');
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const playerLookup = useMemo(() => {
    const map = new Map<string, string>();
    allPlayers.forEach((p) => map.set(p.id, p.fullName));
    return map;
  }, [allPlayers]);

  const sortedPlayers = useMemo(
    () => [...allPlayers].sort((a, b) => a.fullName.localeCompare(b.fullName)),
    [allPlayers]
  );

  const playerSuggestions = useMemo(() => {
    if (!editing) return [];
    const q = playerQuery.trim().toLowerCase();
    const linked = new Set(editing.players);
    return sortedPlayers
      .filter((p) => !linked.has(p.id))
      .filter(
        (p) =>
          !q ||
          p.fullName.toLowerCase().includes(q) ||
          p.knownAs.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q)
      );
  }, [sortedPlayers, editing, playerQuery]);

  const filtered = useMemo(() => {
    const sorted = [...milestones].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    if (eraFilter === 'all') return sorted;
    return sorted.filter((m) => m.era === eraFilter);
  }, [milestones, eraFilter]);

  const openCreate = () => {
    setEditing({
      id: '',
      date: '',
      title: '',
      titleBn: '',
      description: '',
      descriptionBn: '',
      players: [],
      era: 'modern-stars',
    });
    setPlayerQuery('');
    setIsNew(true);
    setFeedback(null);
  };

  const openEdit = (m: MilestoneRecord) => {
    setEditing({
      ...m,
      titleBn: m.titleBn || '',
      descriptionBn: m.descriptionBn || '',
      players: [...(m.players || [])],
    });
    setPlayerQuery('');
    setIsNew(false);
    setFeedback(null);
  };

  const builtInBn = editing ? getDefaultMilestoneBn(editing.id) : undefined;

  const addLinkedPlayer = (rawId: string) => {
    const slug = sanitizeSlugId(rawId);
    if (!slug || !editing || editing.players.includes(slug)) return;
    setEditing({ ...editing, players: [...editing.players, slug] });
    setPlayerQuery('');
  };

  const removeLinkedPlayer = (id: string) => {
    if (!editing) return;
    setEditing({ ...editing, players: editing.players.filter((p) => p !== id) });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const id = sanitizeSlugId(editing.id || editing.title);
    if (!id || !editing.title.trim() || !editing.date.trim()) {
      setFeedback({ type: 'err', text: 'Title, date, and valid ID are required.' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await saveMilestone({ ...editing, id }, isNew);
      await refreshCatalog(true);
      setEditing(null);
      setFeedback({ type: 'ok', text: `Saved milestone "${editing.title}".` });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save milestone.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (m: MilestoneRecord) => {
    setSaving(true);
    try {
      await removeMilestone(m.id);
      await refreshCatalog(true);
      setFeedback({ type: 'ok', text: `Deleted "${m.title}".` });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to delete milestone.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Milestones Manager</h1>
          <p className="text-sm text-slate-500 mt-1">
            {milestones.length} historic Bangladesh cricket moments
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-flag-500 text-white text-sm font-medium rounded-lg hover:bg-flag-600 self-start"
        >
          <Plus className="w-4 h-4" />
          Add Milestone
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

      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        {[
          { key: 'all', label: 'All Eras' },
          { key: 'pioneers', label: '1990s Pioneers' },
          { key: 'golden-era', label: 'Golden Era' },
          { key: 'modern-stars', label: 'Modern Stars' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setEraFilter(tab.key as any)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              eraFilter === tab.key
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <th className="py-3 px-4 text-left font-medium">Date</th>
                <th className="py-3 px-4 text-left font-medium">Title</th>
                <th className="py-3 px-4 text-left font-medium">Era</th>
                <th className="py-3 px-4 text-left font-medium">Linked Players</th>
                <th className="py-3 px-4 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((m) => {
                const hasCustomBn = Boolean(m.titleBn?.trim() || m.descriptionBn?.trim());
                const hasDefaultBn = Boolean(getDefaultMilestoneBn(m.id));
                return (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {m.date}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-slate-900">{m.title}</p>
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
                      {m.titleBn && <p className="text-xs text-slate-600 mt-0.5">{m.titleBn}</p>}
                      <p className="text-xs text-slate-500 line-clamp-1">{m.description}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">{m.era}</td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-500">
                      {m.players?.length ? m.players.join(', ') : '—'}
                    </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      onClick={() => openEdit(m)}
                      className="p-1.5 text-slate-500 hover:text-flag-500"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(m)}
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
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {isNew ? 'Add Milestone' : 'Edit Milestone'}
              </h2>
              <button onClick={() => setEditing(null)} className="text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Date *</label>
                  <input
                    type="text"
                    required
                    placeholder="YYYY-MM-DD"
                    value={editing.date}
                    onChange={(e) => setEditing({ ...editing, date: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Era *</label>
                  <select
                    value={editing.era}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        era: e.target.value as 'pioneers' | 'golden-era' | 'modern-stars',
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  >
                    <option value="pioneers">1990s Pioneers</option>
                    <option value="golden-era">Golden Era</option>
                    <option value="modern-stars">Modern Stars</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Title (English) *</label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={editing.title}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      title: e.target.value,
                      id: isNew ? sanitizeSlugId(`${editing.date}-${e.target.value}`) : editing.id,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Slug ID *</label>
                <input
                  type="text"
                  required
                  disabled={!isNew}
                  value={editing.id}
                  onChange={(e) => setEditing({ ...editing, id: sanitizeSlugId(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description (English) *
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={2000}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/60 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-800">
                    Bangla Translation (Optional)
                  </p>
                  {builtInBn && (!editing.titleBn?.trim() || !editing.descriptionBn?.trim()) && (
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          titleBn: editing.titleBn?.trim() ? editing.titleBn : builtInBn.title,
                          descriptionBn: editing.descriptionBn?.trim()
                            ? editing.descriptionBn
                            : builtInBn.description,
                        })
                      }
                      className="text-xs font-medium text-flag-500 hover:underline"
                    >
                      Load built-in Bangla
                    </button>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Title (Bangla)
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    placeholder={
                      builtInBn?.title || 'বাংলায় শিরোনাম লিখুন (ঐচ্ছিক)...'
                    }
                    value={editing.titleBn || ''}
                    onChange={(e) => setEditing({ ...editing, titleBn: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Description (Bangla)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={2000}
                    placeholder={
                      builtInBn?.description || 'বাংলায় মাইলফলকের বিবরণ লিখুন (ঐচ্ছিক)...'
                    }
                    value={editing.descriptionBn || ''}
                    onChange={(e) => setEditing({ ...editing, descriptionBn: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Linked Players ({editing.players.length})
                </label>

                {editing.players.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {editing.players.map((pid) => (
                      <span
                        key={pid}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 text-xs font-medium"
                      >
                        <span>{playerLookup.get(pid) || pid}</span>
                        <code className="text-[10px] text-slate-500">{pid}</code>
                        <button
                          type="button"
                          onClick={() => removeLinkedPlayer(pid)}
                          className="text-slate-400 hover:text-red-600"
                          aria-label={`Remove ${pid}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder={`Search all ${allPlayers.length} players by name or slug...`}
                    value={playerQuery}
                    onChange={(e) => setPlayerQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (playerSuggestions.length > 0) {
                          addLinkedPlayer(playerSuggestions[0].id);
                        } else if (playerQuery.trim()) {
                          addLinkedPlayer(playerQuery);
                        }
                      }
                    }}
                    list="player-slug-suggestions"
                    className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                  <button
                    type="button"
                    disabled={!playerQuery.trim()}
                    onClick={() => {
                      const exact = playerSuggestions.find(
                        (p) =>
                          p.id.toLowerCase() === playerQuery.trim().toLowerCase() ||
                          p.fullName.toLowerCase() === playerQuery.trim().toLowerCase()
                      );
                      addLinkedPlayer(exact ? exact.id : playerQuery);
                    }}
                    className="px-3 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg disabled:opacity-40"
                  >
                    Add
                  </button>
                </div>

                <datalist id="player-slug-suggestions">
                  {sortedPlayers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName}
                    </option>
                  ))}
                </datalist>

                {playerQuery.trim() && playerSuggestions.length > 0 && (
                  <div className="mt-1.5 max-h-36 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 bg-white">
                    {playerSuggestions.slice(0, 12).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => addLinkedPlayer(p.id)}
                        className="w-full px-3 py-1.5 text-left text-xs hover:bg-slate-50 flex items-center justify-between gap-2"
                      >
                        <span className="font-medium text-slate-800">{p.fullName}</span>
                        <span className="font-mono text-[11px] text-slate-400">{p.id}</span>
                      </button>
                    ))}
                  </div>
                )}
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
                  {saving ? 'Saving...' : 'Save Milestone'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
