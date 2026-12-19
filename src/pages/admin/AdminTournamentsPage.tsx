import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Trophy,
  Award,
  Flag,
  Database,
  ExternalLink,
  Users,
} from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import {
  TOURNAMENT_CAMPAIGNS,
  TournamentCampaign,
  TournamentCategory,
  TournamentFormat,
  TournamentTier,
} from '../../data/tournaments';
import {
  removeTournament,
  sanitizeSlugId,
  saveTournament,
  seedMissingTournamentsToFirestore,
} from '../../services/firestoreData';
import { translateCaptainName } from '../../i18n/translations';

const CATEGORY_LABELS: Record<TournamentCategory, string> = {
  'odi-wc': 'ODI World Cup',
  'icc-other': 'ICC Events & Asia Cup',
  'womens-youth': "Women's & U19",
  series: 'Historic Series',
};

const TIER_LABELS: Record<TournamentTier, string> = {
  champion: 'Champion / Sweep',
  knockout: 'Knockout / Finalist',
  landmark: 'Landmark Campaign',
};

function createEmptyCampaign(): TournamentCampaign {
  const currentYear = new Date().getFullYear();
  return {
    id: '',
    year: currentYear,
    dateLabelEn: '',
    dateLabelBn: '',
    titleEn: '',
    titleBn: '',
    category: 'icc-other',
    format: 'ODI',
    tier: 'landmark',
    hostEn: '',
    hostBn: '',
    finishEn: '',
    finishBn: '',
    record: {
      played: 0,
      won: 0,
      lost: 0,
    },
    captainId: '',
    captainNameEn: '',
    captainNameBn: '',
    summaryEn: '',
    summaryBn: '',
    signatureMomentsEn: [],
    signatureMomentsBn: [],
    standoutPlayerIds: [],
  };
}

export default function AdminTournamentsPage() {
  const { tournaments, tournamentsLiveCount, allPlayers, refreshCatalog } = useData();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | TournamentCategory>('all');
  const [formatFilter, setFormatFilter] = useState<'all' | TournamentFormat>('all');

  const [editing, setEditing] = useState<TournamentCampaign | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [modalTab, setModalTab] = useState<'overview' | 'story' | 'standouts'>('overview');
  const [momentsEnText, setMomentsEnText] = useState('');
  const [momentsBnText, setMomentsBnText] = useState('');
  const [playerPickerQuery, setPlayerPickerQuery] = useState('');

  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TournamentCampaign | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const playerMap = useMemo(() => {
    const map = new Map(allPlayers.map((p) => [p.id, p]));
    return map;
  }, [allPlayers]);

  const sortedPlayers = useMemo(
    () => [...allPlayers].sort((a, b) => a.knownAs.localeCompare(b.knownAs)),
    [allPlayers]
  );

  const stats = useMemo(() => {
    const champions = tournaments.filter((c) => c.tier === 'champion').length;
    const knockouts = tournaments.filter((c) => c.tier === 'knockout').length;
    const totalWins = tournaments.reduce((sum, c) => sum + (c.record?.won || 0), 0);
    return {
      total: tournaments.length,
      champions,
      knockouts,
      totalWins,
    };
  }, [tournaments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...tournaments]
      .filter((c) => {
        if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
        if (formatFilter !== 'all' && c.format !== formatFilter) return false;
        if (q) {
          const hay = [
            String(c.year),
            c.id,
            c.titleEn,
            c.titleBn,
            c.hostEn,
            c.finishEn,
            c.captainNameEn,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.year - a.year || a.id.localeCompare(b.id));
  }, [tournaments, search, categoryFilter, formatFilter]);

  const pickerMatches = useMemo(() => {
    const q = playerPickerQuery.trim().toLowerCase();
    const selectedSet = new Set(editing?.standoutPlayerIds || []);
    return sortedPlayers
      .filter((p) => {
        if (selectedSet.has(p.id)) return false;
        if (!q) return true;
        return (
          p.knownAs.toLowerCase().includes(q) ||
          p.fullName.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q)
        );
      })
      .slice(0, 12);
  }, [sortedPlayers, playerPickerQuery, editing?.standoutPlayerIds]);

  const openCreate = () => {
    setFeedback(null);
    setIsNew(true);
    setModalTab('overview');
    setEditing(createEmptyCampaign());
    setMomentsEnText('');
    setMomentsBnText('');
    setPlayerPickerQuery('');
  };

  const openEdit = (campaign: TournamentCampaign) => {
    setFeedback(null);
    setIsNew(false);
    setModalTab('overview');
    setEditing({
      ...campaign,
      record: { ...campaign.record },
      signatureMomentsEn: [...(campaign.signatureMomentsEn || [])],
      signatureMomentsBn: [...(campaign.signatureMomentsBn || [])],
      standoutPlayerIds: [...(campaign.standoutPlayerIds || [])],
    });
    setMomentsEnText((campaign.signatureMomentsEn || []).join('\n'));
    setMomentsBnText((campaign.signatureMomentsBn || []).join('\n'));
    setPlayerPickerQuery('');
  };

  const handleCaptainSelect = (playerId: string) => {
    if (!editing) return;
    if (!playerId) {
      setEditing({ ...editing, captainId: '' });
      return;
    }
    const found = playerMap.get(playerId);
    if (!found) {
      setEditing({ ...editing, captainId: playerId });
      return;
    }
    setEditing({
      ...editing,
      captainId: found.id,
      captainNameEn: found.knownAs,
      captainNameBn: translateCaptainName(found.knownAs, 'bn', found.id),
    });
  };

  const toggleStandoutPlayer = (playerId: string) => {
    if (!editing) return;
    const exists = editing.standoutPlayerIds.includes(playerId);
    if (exists) {
      setEditing({
        ...editing,
        standoutPlayerIds: editing.standoutPlayerIds.filter((id) => id !== playerId),
      });
    } else if (editing.standoutPlayerIds.length < 15) {
      setEditing({
        ...editing,
        standoutPlayerIds: [...editing.standoutPlayerIds, playerId],
      });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;

    const cleanTitleEn = editing.titleEn.trim();
    const cleanId = sanitizeSlugId(editing.id || `${editing.year}-${cleanTitleEn}`);
    if (!cleanTitleEn) {
      setFeedback({ type: 'err', text: 'English tournament title is required.' });
      return;
    }
    if (!cleanId) {
      setFeedback({ type: 'err', text: 'A valid URL slug ID is required.' });
      return;
    }
    if (
      !editing.dateLabelEn.trim() ||
      !editing.hostEn.trim() ||
      !editing.finishEn.trim() ||
      !editing.captainNameEn.trim() ||
      !editing.summaryEn.trim()
    ) {
      setFeedback({
        type: 'err',
        text: 'Date label, host, finish, captain name, and English summary are required.',
      });
      return;
    }

    const parsedMomentsEn = momentsEnText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 15);
    const parsedMomentsBn = momentsBnText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 15);

    const payload: TournamentCampaign = {
      ...editing,
      id: cleanId,
      signatureMomentsEn: parsedMomentsEn,
      signatureMomentsBn: parsedMomentsBn.length > 0 ? parsedMomentsBn : parsedMomentsEn,
    };

    setSaving(true);
    setFeedback(null);
    try {
      await saveTournament(payload, isNew);
      await refreshCatalog(true);
      setEditing(null);
      setFeedback({
        type: 'ok',
        text: `${isNew ? 'Added' : 'Updated'} "${payload.titleEn}" in Firestore.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save tournament campaign.',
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
      await removeTournament(deleteTarget.id);
      await refreshCatalog(true);
      setFeedback({
        type: 'ok',
        text: `Removed "${deleteTarget.titleEn}" from Firestore.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to delete tournament campaign.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSeedMissing = async () => {
    setSeeding(true);
    setFeedback(null);
    try {
      const res = await seedMissingTournamentsToFirestore();
      await refreshCatalog(true);
      if (res.created === 0) {
        setFeedback({
          type: 'ok',
          text: `All ${TOURNAMENT_CAMPAIGNS.length} default tournament campaigns are already synced in Firestore (${res.existing} live).`,
        });
      } else {
        setFeedback({
          type: 'ok',
          text: `Seeded ${res.created} missing tournament campaign${res.created === 1 ? '' : 's'} into Firestore.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to seed tournament campaigns.',
      });
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            ICC Tournaments &amp; Series Manager
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {tournamentsLiveCount > 0
              ? `Firestore live (${tournamentsLiveCount} synced campaigns). Changes publish directly to the public Tournaments Hub.`
              : `Serving ${tournaments.length} bundled campaigns until seeded into Firestore.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={handleSeedMissing}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Database className="w-4 h-4" />
            {seeding ? 'Seeding...' : 'Seed Missing to Firestore'}
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 bg-flag-500 text-white text-sm font-medium rounded-lg hover:bg-flag-600 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Campaign
          </button>
        </div>
      </div>

      {tournamentsLiveCount === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-amber-900">
            <Database className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              The <span className="font-mono font-semibold">tournaments</span> Firestore collection
              is empty. Seed the {TOURNAMENT_CAMPAIGNS.length} historic campaigns once to manage all
              records live.
            </span>
          </div>
          <button
            type="button"
            onClick={handleSeedMissing}
            disabled={seeding}
            className="px-3.5 py-1.5 bg-amber-700 text-white text-xs font-medium rounded-lg hover:bg-amber-800 disabled:opacity-50 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            {seeding ? 'Seeding...' : `Seed ${TOURNAMENT_CAMPAIGNS.length} Campaigns`}
          </button>
        </div>
      )}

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

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-medium">Total Campaigns</span>
            <Flag className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{stats.total}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-medium">Titles &amp; Sweeps</span>
            <Trophy className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{stats.champions}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-medium">Knockouts &amp; Finals</span>
            <Award className="w-4 h-4 text-flag-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{stats.knockouts}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-medium">Total Campaign Wins</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{stats.totalWins}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by year, tournament, host, or captain..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-flag-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | TournamentCategory)}
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-flag-500"
          >
            <option value="all">All Categories</option>
            <option value="odi-wc">ODI World Cup</option>
            <option value="icc-other">ICC Events &amp; Asia Cup</option>
            <option value="womens-youth">Women&apos;s &amp; U19</option>
            <option value="series">Historic Series</option>
          </select>
          <select
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value as 'all' | TournamentFormat)}
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-flag-500"
          >
            <option value="all">All Formats</option>
            <option value="ODI">ODI</option>
            <option value="T20I">T20I</option>
            <option value="Test">Test</option>
          </select>
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4 text-left font-semibold">Year</th>
                <th className="py-3 px-4 text-left font-semibold">Campaign</th>
                <th className="py-3 px-4 text-left font-semibold">Format / Category</th>
                <th className="py-3 px-4 text-left font-semibold">Finish</th>
                <th className="py-3 px-4 text-right font-semibold">Record (P-W-L)</th>
                <th className="py-3 px-4 text-left font-semibold">Captain</th>
                <th className="py-3 px-4 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                    No tournament campaigns match your current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((campaign) => (
                  <tr key={campaign.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap align-top">
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        {campaign.year}
                      </span>
                      <p className="text-[11px] text-slate-500 mt-0.5">{campaign.dateLabelEn}</p>
                    </td>
                    <td className="py-3.5 px-4 align-top max-w-xs">
                      <p className="font-semibold text-slate-900">{campaign.titleEn}</p>
                      <p className="text-xs text-slate-500 truncate">{campaign.titleBn}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {campaign.hostEn} · {campaign.standoutPlayerIds.length} standout Tigers
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap align-top">
                      <span className="text-xs font-semibold text-slate-800">{campaign.format}</span>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {CATEGORY_LABELS[campaign.category]}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap align-top">
                      <span
                        className={`text-xs font-semibold ${
                          campaign.tier === 'champion'
                            ? 'text-amber-700'
                            : campaign.tier === 'knockout'
                              ? 'text-flag-500'
                              : 'text-slate-700'
                        }`}
                      >
                        {campaign.finishEn}
                      </span>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {TIER_LABELS[campaign.tier]}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right align-top font-mono text-xs tabular-nums text-slate-800">
                      <span className="font-semibold">{campaign.record.played}</span>-
                      <span className="text-emerald-700 font-semibold">{campaign.record.won}</span>-
                      <span className="text-slate-500">{campaign.record.lost}</span>
                      {campaign.record.other ? (
                        <span className="text-slate-400">
                          {' '}
                          ({campaign.record.other} {campaign.record.otherLabelEn || 'Other'})
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap align-top">
                      <p className="text-xs font-medium text-slate-800">{campaign.captainNameEn}</p>
                      <p className="text-[11px] text-slate-400 font-mono">
                        {campaign.captainId || '—'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right align-top">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/tournaments?campaign=${campaign.id}`}
                          className="p-1.5 text-slate-500 hover:text-flag-500 rounded-lg hover:bg-slate-100"
                          title="View on public Tournaments Hub"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEdit(campaign)}
                          className="p-1.5 text-slate-600 hover:text-flag-500 rounded-lg hover:bg-slate-100"
                          title="Edit campaign"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(campaign)}
                          className="p-1.5 text-slate-500 hover:text-red-600 rounded-lg hover:bg-red-50"
                          title="Delete campaign"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {isNew ? 'Add Tournament Campaign' : `Edit: ${editing.titleEn}`}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Bilingual fields power both English and Bengali views on the Tournaments Hub.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="px-6 pt-3 border-b border-slate-200 flex items-center gap-1 shrink-0 bg-slate-50/70">
              {(
                [
                  { id: 'overview', label: 'Overview & Record' },
                  { id: 'story', label: 'Story & Moments' },
                  {
                    id: 'standouts',
                    label: `Standout Tigers (${editing.standoutPlayerIds.length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModalTab(tab.id)}
                  className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    modalTab === tab.id
                      ? 'border-flag-500 text-flag-500'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto flex flex-col">
              <div className="p-6 space-y-5 flex-1">
                {modalTab === 'overview' && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                      <div className="sm:col-span-3">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Year *
                        </label>
                        <input
                          type="number"
                          min={1970}
                          max={2050}
                          required
                          value={editing.year}
                          onChange={(e) =>
                            setEditing({ ...editing, year: Number(e.target.value) || 2026 })
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono tabular-nums"
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Slug ID {isNew ? '(auto-generated if blank)' : '(read-only)'}
                        </label>
                        <input
                          type="text"
                          disabled={!isNew}
                          value={editing.id}
                          onChange={(e) => setEditing({ ...editing, id: e.target.value })}
                          placeholder="e.g. 2026-t20-wc"
                          className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg disabled:bg-slate-50 disabled:text-slate-500"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Format *
                        </label>
                        <select
                          value={editing.format}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              format: e.target.value as TournamentFormat,
                            })
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                        >
                          <option value="ODI">ODI</option>
                          <option value="T20I">T20I</option>
                          <option value="Test">Test</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Category *
                        </label>
                        <select
                          value={editing.category}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              category: e.target.value as TournamentCategory,
                            })
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                        >
                          <option value="odi-wc">ODI World Cup</option>
                          <option value="icc-other">ICC Events &amp; Asia Cup</option>
                          <option value="womens-youth">Women&apos;s &amp; U19</option>
                          <option value="series">Historic Series</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Tier *
                        </label>
                        <select
                          value={editing.tier}
                          onChange={(e) =>
                            setEditing({ ...editing, tier: e.target.value as TournamentTier })
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                        >
                          <option value="champion">Champion / Historic Sweep</option>
                          <option value="knockout">Knockout / Finalist</option>
                          <option value="landmark">Landmark Campaign</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Title (English) *
                        </label>
                        <input
                          type="text"
                          required
                          value={editing.titleEn}
                          onChange={(e) => {
                            const titleEn = e.target.value;
                            setEditing({
                              ...editing,
                              titleEn,
                              id:
                                isNew && !editing.id
                                  ? sanitizeSlugId(`${editing.year}-${titleEn}`)
                                  : editing.id,
                            });
                          }}
                          placeholder="e.g. 2025 ICC Champions Trophy"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Title (Bengali)
                        </label>
                        <input
                          type="text"
                          value={editing.titleBn}
                          onChange={(e) => setEditing({ ...editing, titleBn: e.target.value })}
                          placeholder="বাংলা শিরোনাম (optional, falls back to EN)"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Date Label (English) *
                        </label>
                        <input
                          type="text"
                          required
                          value={editing.dateLabelEn}
                          onChange={(e) => setEditing({ ...editing, dateLabelEn: e.target.value })}
                          placeholder="e.g. Feb – Mar 2025"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Date Label (Bengali)
                        </label>
                        <input
                          type="text"
                          value={editing.dateLabelBn}
                          onChange={(e) => setEditing({ ...editing, dateLabelBn: e.target.value })}
                          placeholder="যেমন: ফেব্রুয়ারি – মার্চ ২০২৫"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Host Venue / Country (English) *
                        </label>
                        <input
                          type="text"
                          required
                          value={editing.hostEn}
                          onChange={(e) => setEditing({ ...editing, hostEn: e.target.value })}
                          placeholder="e.g. Pakistan & UAE"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Host Venue / Country (Bengali)
                        </label>
                        <input
                          type="text"
                          value={editing.hostBn}
                          onChange={(e) => setEditing({ ...editing, hostBn: e.target.value })}
                          placeholder="স্বাগতিক দেশ"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Finish / Outcome (English) *
                        </label>
                        <input
                          type="text"
                          required
                          value={editing.finishEn}
                          onChange={(e) => setEditing({ ...editing, finishEn: e.target.value })}
                          placeholder="e.g. Semi-Finalists"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Finish / Outcome (Bengali)
                        </label>
                        <input
                          type="text"
                          value={editing.finishBn}
                          onChange={(e) => setEditing({ ...editing, finishBn: e.target.value })}
                          placeholder="যেমন: সেমিফাইনালিস্ট"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>

                    {/* Match Record */}
                    <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/60 space-y-3">
                      <h3 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
                        Campaign Record
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Played
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={500}
                            value={editing.record.played}
                            onChange={(e) =>
                              setEditing({
                                ...editing,
                                record: {
                                  ...editing.record,
                                  played: Math.max(0, Number(e.target.value) || 0),
                                },
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white font-mono tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Won
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={500}
                            value={editing.record.won}
                            onChange={(e) =>
                              setEditing({
                                ...editing,
                                record: {
                                  ...editing.record,
                                  won: Math.max(0, Number(e.target.value) || 0),
                                },
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white font-mono tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Lost
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={500}
                            value={editing.record.lost}
                            onChange={(e) =>
                              setEditing({
                                ...editing,
                                record: {
                                  ...editing.record,
                                  lost: Math.max(0, Number(e.target.value) || 0),
                                },
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white font-mono tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            NR / Draw
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={500}
                            value={editing.record.other || 0}
                            onChange={(e) => {
                              const val = Math.max(0, Number(e.target.value) || 0);
                              setEditing({
                                ...editing,
                                record: {
                                  ...editing.record,
                                  other: val > 0 ? val : undefined,
                                },
                              });
                            }}
                            className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white font-mono tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Other Label EN
                          </label>
                          <input
                            type="text"
                            value={editing.record.otherLabelEn || ''}
                            onChange={(e) =>
                              setEditing({
                                ...editing,
                                record: { ...editing.record, otherLabelEn: e.target.value },
                              })
                            }
                            placeholder="NR / Drawn"
                            className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Other Label BN
                          </label>
                          <input
                            type="text"
                            value={editing.record.otherLabelBn || ''}
                            onChange={(e) =>
                              setEditing({
                                ...editing,
                                record: { ...editing.record, otherLabelBn: e.target.value },
                              })
                            }
                            placeholder="পরিত্যক্ত / ড্র"
                            className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Captain */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Link Captain Profile
                        </label>
                        <select
                          value={editing.captainId}
                          onChange={(e) => handleCaptainSelect(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                        >
                          <option value="">-- Select Player (Optional) --</option>
                          {sortedPlayers.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.knownAs} ({p.id})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Captain Name (English) *
                        </label>
                        <input
                          type="text"
                          required
                          value={editing.captainNameEn}
                          onChange={(e) =>
                            setEditing({ ...editing, captainNameEn: e.target.value })
                          }
                          placeholder="e.g. Najmul Hossain Shanto"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Captain Name (Bengali)
                        </label>
                        <input
                          type="text"
                          value={editing.captainNameBn}
                          onChange={(e) =>
                            setEditing({ ...editing, captainNameBn: e.target.value })
                          }
                          placeholder="অধিনায়কের নাম"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>
                  </>
                )}

                {modalTab === 'story' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Campaign Summary (English) *
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={editing.summaryEn}
                        onChange={(e) => setEditing({ ...editing, summaryEn: e.target.value })}
                        placeholder="Concise editorial summary of Bangladesh's campaign..."
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Campaign Summary (Bengali)
                      </label>
                      <textarea
                        rows={3}
                        value={editing.summaryBn}
                        onChange={(e) => setEditing({ ...editing, summaryBn: e.target.value })}
                        placeholder="বাংলা সারসংক্ষেপ (খালি রাখলে ইংরেজি ব্যবহার হবে)"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Signature Moments (English — one per line, max 15)
                        </label>
                        <textarea
                          rows={5}
                          value={momentsEnText}
                          onChange={(e) => setMomentsEnText(e.target.value)}
                          placeholder="Mahmudullah's maiden World Cup century vs England&#10;Rubel Hossain's decisive final spell in Adelaide"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Signature Moments (Bengali — one per line, max 15)
                        </label>
                        <textarea
                          rows={5}
                          value={momentsBnText}
                          onChange={(e) => setMomentsBnText(e.target.value)}
                          placeholder="ইংল্যান্ডের বিপক্ষে মাহমুদউল্লাহর প্রথম বিশ্বকাপ সেঞ্চুরি"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {modalTab === 'standouts' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Selected Standout Tigers ({editing.standoutPlayerIds.length}/15)
                      </label>
                      {editing.standoutPlayerIds.length === 0 ? (
                        <p className="text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg p-3">
                          No standout players selected yet. Search below to link player profiles.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {editing.standoutPlayerIds.map((pid) => {
                            const p = playerMap.get(pid);
                            return (
                              <button
                                key={pid}
                                type="button"
                                onClick={() => toggleStandoutPlayer(pid)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900 hover:bg-red-50 hover:border-red-200 hover:text-red-800 transition-colors"
                              >
                                <Users className="w-3 h-3" />
                                <span>{p ? p.knownAs : pid}</span>
                                <X className="w-3 h-3" />
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-slate-700">
                        Add Player from Database
                      </label>
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={playerPickerQuery}
                          onChange={(e) => setPlayerPickerQuery(e.target.value)}
                          placeholder="Search player name to add..."
                          className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pt-1">
                        {pickerMatches.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            disabled={editing.standoutPlayerIds.length >= 15}
                            onClick={() => toggleStandoutPlayer(p.id)}
                            className="flex items-center justify-between px-3 py-2 text-left text-xs border border-slate-200 rounded-lg hover:border-flag-500 hover:bg-emerald-50/40 disabled:opacity-40 transition-colors"
                          >
                            <div>
                              <p className="font-semibold text-slate-900">{p.knownAs}</p>
                              <p className="text-[11px] text-slate-500">{p.role}</p>
                            </div>
                            <Plus className="w-3.5 h-3.5 text-flag-500 shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 bg-white rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium text-white bg-flag-500 rounded-lg hover:bg-flag-600 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : isNew ? 'Create Campaign' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Delete Campaign</h3>
            <p className="text-sm text-slate-600">
              Are you sure you want to delete <strong>{deleteTarget.titleEn}</strong>? This removes
              the document from Firestore immediately.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {saving ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
