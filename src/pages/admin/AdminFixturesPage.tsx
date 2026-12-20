import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import {
  BangladeshFixture,
  FixtureFormat,
  FixtureTeamScope,
  UPCOMING_BANGLADESH_FIXTURES,
  formatFixtureDateTime,
} from '../../data/fixturesSchedule';
import {
  removeFixture,
  saveFixture,
  seedMissingFixturesToFirestore,
} from '../../services/firestoreData';

function toLocalInputValue(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(
    d.getUTCHours()
  )}:${pad(d.getUTCMinutes())}`;
}

function fromUtcInputValue(val: string): string {
  if (!val) return '';
  const normalized = val.endsWith('Z') ? val : `${val}:00Z`;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString();
}

function createEmptyFixture(): BangladeshFixture {
  const inThreeDays = new Date(Date.now() + 3 * 86400000);
  inThreeDays.setUTCHours(9, 0, 0, 0);
  return {
    id: '',
    seriesId: '',
    team: 'men',
    format: 'ODI',
    seriesEn: '',
    seriesBn: '',
    matchLabelEn: '',
    matchLabelBn: '',
    opponentEn: '',
    opponentBn: '',
    venueEn: '',
    venueBn: '',
    startTimeIso: inThreeDays.toISOString(),
    confirmedTime: true,
    homeAway: 'home',
    venueLink: '/venues',
    pitchNoteEn: '',
    pitchNoteBn: '',
    h2hSummaryEn: '',
    h2hSummaryBn: '',
  };
}

export default function AdminFixturesPage() {
  const { fixtures, fixturesLiveCount, allPlayers, refreshCatalog } = useData();

  const [search, setSearch] = useState('');
  const [teamFilter, setTeamFilter] = useState<'all' | FixtureTeamScope>('all');
  const [formatFilter, setFormatFilter] = useState<'all' | FixtureFormat>('all');

  const [editing, setEditing] = useState<BangladeshFixture | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [utcDateInput, setUtcDateInput] = useState('');
  const [modalTab, setModalTab] = useState<'schedule' | 'notes' | 'stars'>('schedule');
  const [starIds, setStarIds] = useState<[string, string, string]>(['', '', '']);

  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BangladeshFixture | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const sortedPlayers = useMemo(
    () => [...allPlayers].sort((a, b) => a.knownAs.localeCompare(b.knownAs)),
    [allPlayers]
  );

  const playerNameMap = useMemo(
    () => new Map(allPlayers.map((p) => [p.id, p.knownAs])),
    [allPlayers]
  );

  const stats = useMemo(() => {
    const men = fixtures.filter((f) => f.team === 'men').length;
    const women = fixtures.filter((f) => f.team === 'women').length;
    const confirmed = fixtures.filter((f) => f.confirmedTime).length;
    return { total: fixtures.length, men, women, confirmed };
  }, [fixtures]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...fixtures]
      .filter((f) => {
        if (teamFilter !== 'all' && f.team !== teamFilter) return false;
        if (formatFilter !== 'all' && f.format !== formatFilter) return false;
        if (q) {
          const hay = [
            f.id,
            f.seriesEn,
            f.seriesBn,
            f.matchLabelEn,
            f.opponentEn,
            f.venueEn,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(a.startTimeIso).getTime() - new Date(b.startTimeIso).getTime());
  }, [fixtures, search, teamFilter, formatFilter]);

  const openCreate = () => {
    const blank = createEmptyFixture();
    setFeedback(null);
    setIsNew(true);
    setModalTab('schedule');
    setEditing(blank);
    setUtcDateInput(toLocalInputValue(blank.startTimeIso));
    setStarIds(['', '', '']);
  };

  const openEdit = (f: BangladeshFixture) => {
    setFeedback(null);
    setIsNew(false);
    setModalTab('schedule');
    setEditing({ ...f });
    setUtcDateInput(toLocalInputValue(f.startTimeIso));
    setStarIds(
      f.spotlightPlayerIds?.length === 3
        ? [f.spotlightPlayerIds[0], f.spotlightPlayerIds[1], f.spotlightPlayerIds[2]]
        : ['', '', '']
    );
  };

  const handleSeedDefaults = async () => {
    setSeeding(true);
    setFeedback(null);
    try {
      const res = await seedMissingFixturesToFirestore();
      await refreshCatalog(true);
      setFeedback({
        type: 'ok',
        text:
          res.created > 0
            ? `Seeded ${res.created} default fixture(s) into Firestore (${res.existing} already existed).`
            : `All ${UPCOMING_BANGLADESH_FIXTURES.length} default fixtures are already in Firestore.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to seed default fixtures.',
      });
    } finally {
      setSeeding(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;

    const cleanSeries = editing.seriesEn.trim();
    const cleanMatch = editing.matchLabelEn.trim();
    const cleanOpponent = editing.opponentEn.trim();
    const cleanVenue = editing.venueEn.trim();
    if (!cleanSeries || !cleanMatch || !cleanOpponent || !cleanVenue) {
      setFeedback({
        type: 'err',
        text: 'Series, match label, opponent, and venue (EN) are required.',
      });
      return;
    }

    const iso = fromUtcInputValue(utcDateInput) || editing.startTimeIso;
    if (!iso || Number.isNaN(new Date(iso).getTime())) {
      setFeedback({ type: 'err', text: 'Enter a valid UTC kickoff date and time.' });
      return;
    }

    const slugSource = editing.id.trim() || `${editing.team}-${cleanOpponent}-${iso.slice(0, 10)}`;
    const cleanId = slugSource
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 81);

    const chosenStars = starIds.map((s) => s.trim()).filter(Boolean);
    if (chosenStars.length > 0 && chosenStars.length !== 3) {
      setFeedback({
        type: 'err',
        text: 'Select either all 3 Player-to-Watch stars or leave all 3 blank.',
      });
      return;
    }
    if (chosenStars.length === 3 && new Set(chosenStars).size !== 3) {
      setFeedback({
        type: 'err',
        text: 'Please choose 3 distinct players for the Predictor Poll.',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const payload: BangladeshFixture = {
        ...editing,
        id: cleanId,
        startTimeIso: iso,
        spotlightPlayerIds:
          chosenStars.length === 3
            ? [chosenStars[0], chosenStars[1], chosenStars[2]]
            : undefined,
      };
      await saveFixture(payload, isNew);
      await refreshCatalog(true);
      setEditing(null);
      setFeedback({
        type: 'ok',
        text: isNew ? `Added fixture "${cleanMatch}".` : `Updated fixture "${cleanMatch}".`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save fixture.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    setFeedback(null);
    try {
      await removeFixture(deleteTarget.id);
      await refreshCatalog(true);
      setFeedback({
        type: 'ok',
        text: `Removed fixture "${deleteTarget.matchLabelEn}".`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete fixture.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Fixtures Manager</h1>
          <p className="text-sm text-slate-600 mt-1">
            Add, reschedule, or remove upcoming Men&apos;s and Women&apos;s matches powering{' '}
            <Link to="/fixtures" className="text-flag-600 font-semibold hover:underline">
              /fixtures
            </Link>{' '}
            and Home Match Center.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeedDefaults()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-60"
          >
            <Database className="w-3.5 h-3.5" />
            <span>{seeding ? 'Seeding...' : 'Seed Missing Defaults'}</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-flag-500 hover:bg-flag-600 text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Fixture</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-start gap-2.5 px-4 py-3 rounded-xl border text-sm ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          )}
          <span className="flex-1">{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Source Notice if not seeded yet */}
      {fixturesLiveCount === 0 && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs sm:text-sm text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            Currently displaying the <strong>{UPCOMING_BANGLADESH_FIXTURES.length} built-in fallback fixtures</strong>.
            Click <strong>Seed Missing Defaults</strong> once to copy them to Firestore so you can edit or delete them live.
          </span>
          <Link
            to="/fixtures"
            className="inline-flex items-center gap-1 font-bold text-amber-950 hover:underline whitespace-nowrap shrink-0"
          >
            <span>Open /fixtures</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Fixtures', value: stats.total, sub: fixturesLiveCount > 0 ? `${fixturesLiveCount} live in Firestore` : 'Fallback seed active' },
          { label: "Men's Matches", value: stats.men, sub: 'Senior Tigers' },
          { label: "Women's Matches", value: stats.women, sub: 'Tigresses' },
          { label: 'Confirmed Times', value: stats.confirmed, sub: `${stats.total - stats.confirmed} FTP windows` },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {kpi.label}
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{kpi.value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Filters & Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value as 'all' | FixtureTeamScope)}
              className="px-3 py-2 text-xs font-semibold border border-slate-200 rounded-lg bg-white"
            >
              <option value="all">All Teams</option>
              <option value="men">Men&apos;s</option>
              <option value="women">Women&apos;s</option>
            </select>
            <select
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value as 'all' | FixtureFormat)}
              className="px-3 py-2 text-xs font-semibold border border-slate-200 rounded-lg bg-white"
            >
              <option value="all">All Formats</option>
              <option value="Test">Test</option>
              <option value="ODI">ODI</option>
              <option value="T20I">T20I</option>
              <option value="Multi-Format">Multi-Format</option>
            </select>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search series, opponent, venue..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-flag-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Match / Series</th>
                <th className="text-left px-4 py-3 font-semibold">Kickoff (BST)</th>
                <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Venue</th>
                <th className="text-left px-4 py-3 font-semibold hidden lg:table-cell">
                  Predictor Stars
                </th>
                <th className="text-right px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase ${
                          f.team === 'women'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {f.team === 'women' ? 'Women' : 'Men'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-bold">
                        {f.format}
                      </span>
                      {f.confirmedTime ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                          <Clock className="w-3 h-3" /> Confirmed
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 text-[11px] font-semibold">
                          FTP Window
                        </span>
                      )}
                    </div>
                    <p className="font-semibold text-slate-900">{f.matchLabelEn}</p>
                    <p className="text-xs text-slate-500">{f.seriesEn}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap tabular-nums">
                    <div className="inline-flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                      <span>{formatFixtureDateTime(f.startTimeIso, 'en', 'bst', f.confirmedTime)}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 hidden md:table-cell">
                    <div className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate max-w-[200px]">{f.venueEn}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 hidden lg:table-cell">
                    {f.spotlightPlayerIds?.length === 3 ? (
                      <div className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-flag-500 shrink-0" />
                        <span className="truncate max-w-[210px]">
                          {f.spotlightPlayerIds
                            .map((pid) => playerNameMap.get(pid) || pid)
                            .join(', ')}
                        </span>
                      </div>
                    ) : (
                      <span className="text-slate-400">Not configured</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(f)}
                        className="p-2 rounded-lg text-slate-600 hover:text-flag-600 hover:bg-flag-50 cursor-pointer"
                        title="Edit fixture"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(f)}
                        className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete fixture"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">
                    No fixtures match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto"
          onClick={() => !saving && setEditing(null)}
        >
          <form
            onSubmit={(e) => void handleSave(e)}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-auto max-h-[90dvh] flex flex-col"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h2 className="text-lg font-bold text-slate-900">
                {isNew ? 'Add New Fixture' : 'Edit Fixture'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="px-6 pt-3 flex items-center gap-2 border-b border-slate-200 bg-slate-50 shrink-0">
              {(
                [
                  { id: 'schedule', label: 'Schedule & Teams' },
                  { id: 'notes', label: 'Venue & Notes' },
                  { id: 'stars', label: 'Predictor Stars (3)' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModalTab(tab.id)}
                  className={`px-3 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                    modalTab === tab.id
                      ? 'border-flag-500 text-flag-600'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              {modalTab === 'schedule' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Fixture ID (slug, auto if blank)
                      </label>
                      <input
                        type="text"
                        disabled={!isNew}
                        value={editing.id}
                        onChange={(e) => setEditing({ ...editing, id: e.target.value })}
                        placeholder="ban-m-sl-2027-odi-1"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Series Group ID (optional)
                      </label>
                      <input
                        type="text"
                        value={editing.seriesId || ''}
                        onChange={(e) => setEditing({ ...editing, seriesId: e.target.value })}
                        placeholder="ban-m-sl-2027"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Team</label>
                      <select
                        value={editing.team}
                        onChange={(e) =>
                          setEditing({ ...editing, team: e.target.value as FixtureTeamScope })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      >
                        <option value="men">Men&apos;s (Tigers)</option>
                        <option value="women">Women&apos;s (Tigresses)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Format</label>
                      <select
                        value={editing.format}
                        onChange={(e) =>
                          setEditing({ ...editing, format: e.target.value as FixtureFormat })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      >
                        <option value="Test">Test</option>
                        <option value="ODI">ODI</option>
                        <option value="T20I">T20I</option>
                        <option value="Multi-Format">Multi-Format</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Location Type
                      </label>
                      <select
                        value={editing.homeAway}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            homeAway: e.target.value as 'home' | 'away' | 'neutral',
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      >
                        <option value="home">Home (Bangladesh)</option>
                        <option value="away">Away</option>
                        <option value="neutral">Neutral / ICC Event</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Series Title (EN) *
                      </label>
                      <input
                        type="text"
                        required
                        value={editing.seriesEn}
                        onChange={(e) => setEditing({ ...editing, seriesEn: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Series Title (BN)
                      </label>
                      <input
                        type="text"
                        value={editing.seriesBn}
                        onChange={(e) => setEditing({ ...editing, seriesBn: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Match Label (EN) *
                      </label>
                      <input
                        type="text"
                        required
                        value={editing.matchLabelEn}
                        onChange={(e) => setEditing({ ...editing, matchLabelEn: e.target.value })}
                        placeholder="1st ODI · Bangladesh vs Sri Lanka"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Match Label (BN)
                      </label>
                      <input
                        type="text"
                        value={editing.matchLabelBn}
                        onChange={(e) => setEditing({ ...editing, matchLabelBn: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Opponent (EN) *
                      </label>
                      <input
                        type="text"
                        required
                        value={editing.opponentEn}
                        onChange={(e) => setEditing({ ...editing, opponentEn: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Opponent (BN)
                      </label>
                      <input
                        type="text"
                        value={editing.opponentBn}
                        onChange={(e) => setEditing({ ...editing, opponentBn: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Kickoff Date &amp; Time (UTC) *
                      </label>
                      <input
                        type="datetime-local"
                        required
                        value={utcDateInput}
                        onChange={(e) => setUtcDateInput(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 pb-2.5 text-sm font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editing.confirmedTime}
                        onChange={(e) =>
                          setEditing({ ...editing, confirmedTime: e.target.checked })
                        }
                        className="w-4 h-4 accent-flag-500"
                      />
                      <span>Exact kickoff time confirmed</span>
                    </label>
                  </div>
                </>
              ) : modalTab === 'notes' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Venue (EN) *
                      </label>
                      <input
                        type="text"
                        required
                        value={editing.venueEn}
                        onChange={(e) => setEditing({ ...editing, venueEn: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Venue (BN)
                      </label>
                      <input
                        type="text"
                        value={editing.venueBn}
                        onChange={(e) => setEditing({ ...editing, venueBn: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Pitch Note (EN)
                      </label>
                      <textarea
                        rows={3}
                        value={editing.pitchNoteEn || ''}
                        onChange={(e) => setEditing({ ...editing, pitchNoteEn: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Pitch Note (BN)
                      </label>
                      <textarea
                        rows={3}
                        value={editing.pitchNoteBn || ''}
                        onChange={(e) => setEditing({ ...editing, pitchNoteBn: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        H2H Summary (EN)
                      </label>
                      <textarea
                        rows={3}
                        value={editing.h2hSummaryEn || ''}
                        onChange={(e) => setEditing({ ...editing, h2hSummaryEn: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        H2H Summary (BN)
                      </label>
                      <textarea
                        rows={3}
                        value={editing.h2hSummaryBn || ''}
                        onChange={(e) => setEditing({ ...editing, h2hSummaryBn: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <p className="text-xs text-slate-600">
                    Pick either <strong>3 distinct players</strong> for the live Player-to-Watch
                    Matchday Predictor poll, or leave all 3 blank.
                  </p>
                  {[0, 1, 2].map((slot) => (
                    <div key={slot}>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Spotlight Player #{slot + 1}
                      </label>
                      <select
                        value={starIds[slot]}
                        onChange={(e) => {
                          const next: [string, string, string] = [...starIds] as [
                            string,
                            string,
                            string,
                          ];
                          next[slot] = e.target.value;
                          setStarIds(next);
                        }}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      >
                        <option value="">— None —</option>
                        {sortedPlayers.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.knownAs} ({p.role})
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg text-sm font-semibold text-white bg-flag-500 hover:bg-flag-600 disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : isNew ? 'Create Fixture' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
          onClick={() => !saving && setDeleteTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900">Delete Fixture</h3>
            <p className="text-sm text-slate-700 font-medium">{deleteTarget.matchLabelEn}</p>
            <p className="text-xs text-slate-500">
              Removes this fixture from the public /fixtures schedule. Existing prediction poll
              tallies can be reset from Community &amp; Polls.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDelete()}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Deleting...' : 'Delete Fixture'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
