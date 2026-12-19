import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Star,
  Eye,
  EyeOff,
  Upload,
  Download,
  TrendingUp,
} from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { Player, PlayerDivision, Award, FormatStats } from '../../types/player';
import { DIVISION_LABELS, getPlayerDivision } from '../../services/players';
import {
  bulkUpdatePlayerFlags,
  removePlayer,
  sanitizeSlugId,
  savePlayer,
  updatePlayerFlags,
} from '../../services/firestoreData';
import BulkImportPlayersModal from '../../components/admin/BulkImportPlayersModal';
import BulkSeriesStatsModal from '../../components/admin/BulkSeriesStatsModal';
import PlayerAvatar from '../../components/PlayerAvatar';
import { validateSafeImageUrl } from '../../utils/mediaValidation';
import { translateBirthPlace } from '../../i18n/translations';
import { downloadPlayersCsv } from '../../utils/csvExport';

const ALL_FORMATS = ['Test', 'ODI', 'T20I', 'Domestic'];
const ALL_ERAS = ['1990s', '2000s', '2010s', '2020s'];
const COMMON_ROLES = [
  'Batsman',
  'Opening Batsman',
  'Top-order Batsman',
  'Middle-order Batsman',
  'All-rounder',
  'Wicketkeeper Batsman',
  'Wicketkeeper',
  'Bowler',
  'Fast Bowler',
  'Spin Bowler',
  'Spinner',
];

function createEmptyPlayer(): Player {
  return {
    id: '',
    fullName: '',
    knownAs: '',
    dob: '',
    birthPlace: '',
    district: '',
    role: 'All-rounder',
    division: 'men',
    formats: ['ODI'],
    eraTags: ['2020s'],
    statsSummary: {
      test: { matches: 0, runs: 0, wickets: 0 },
      odi: { matches: 0, runs: 0, wickets: 0 },
      t20i: { matches: 0, runs: 0, wickets: 0 },
    },
    bioEn: '',
    bioBn: '',
    achievementsEn: [],
    achievementsBn: [],
    awards: [],
    sourceUrls: [],
    imageUrl: '',
    featured: false,
    status: 'published',
  };
}

export default function AdminPlayersPage() {
  const { allPlayers, dataSource, refreshCatalog } = useData();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [divisionFilter, setDivisionFilter] = useState<'all' | PlayerDivision>('all');
  const [formatFilter, setFormatFilter] = useState<string>('All');
  const validFilters = ['all', 'published', 'draft', 'featured', 'no_photo'] as const;
  type StateFilter = (typeof validFilters)[number];
  const paramFilter = searchParams.get('filter') as StateFilter | null;
  const [stateFilter, setStateFilter] = useState<StateFilter>(
    paramFilter && validFilters.includes(paramFilter) ? paramFilter : 'all'
  );
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;

  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [customRoleMode, setCustomRoleMode] = useState(false);
  const [modalTab, setModalTab] = useState<'basic' | 'stats' | 'bio'>('basic');
  const [saving, setSaving] = useState(false);
  const [flagBusyId, setFlagBusyId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [seriesUpdaterOpen, setSeriesUpdaterOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Player | null>(null);
  const [previewStatus, setPreviewStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [previewMessage, setPreviewMessage] = useState<string | null>(null);
  const selectAllCheckboxRef = useRef<HTMLInputElement | null>(null);
  const handledCreateParamRef = useRef<string | null>(null);

  useEffect(() => {
    const check = validateSafeImageUrl(editingPlayer?.imageUrl);
    if (check.reason === 'empty') {
      setPreviewStatus('idle');
      setPreviewMessage(null);
      return;
    }
    if (!check.valid) {
      setPreviewStatus('error');
      setPreviewMessage(check.message || 'Invalid HTTPS image URL.');
      return;
    }

    let cancelled = false;
    setPreviewStatus('loading');
    setPreviewMessage(null);
    const img = new window.Image();
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      if (!cancelled) {
        setPreviewStatus('ok');
        setPreviewMessage(null);
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setPreviewStatus('error');
        setPreviewMessage('Could not load image URL — initials fallback will show');
      }
    };
    img.src = check.normalized;

    return () => {
      cancelled = true;
    };
  }, [editingPlayer?.imageUrl]);

  useEffect(() => {
    const f = searchParams.get('filter') as StateFilter | null;
    if (f && validFilters.includes(f) && f !== stateFilter) {
      setStateFilter(f);
      setPage(1);
    }
  }, [searchParams]);

  useEffect(() => {
    const editId = searchParams.get('edit');
    if (editId) {
      const found = allPlayers.find((p) => p.id === editId);
      if (found) {
        setEditingPlayer(JSON.parse(JSON.stringify(found)));
        setIsNew(false);
        setCustomRoleMode(!COMMON_ROLES.includes(found.role));
        setModalTab('basic');
      }
      return;
    }

    const createName = searchParams.get('create')?.trim();
    if (createName && handledCreateParamRef.current !== createName) {
      handledCreateParamRef.current = createName;
      const base = createEmptyPlayer();
      setEditingPlayer({
        ...base,
        fullName: createName,
        knownAs: createName,
        id: sanitizeSlugId(createName),
      });
      setIsNew(true);
      setCustomRoleMode(false);
      setModalTab('basic');
      setFeedback(null);
    }
  }, [searchParams, allPlayers]);

  const existingIds = useMemo(() => new Set(allPlayers.map((p) => p.id)), [allPlayers]);

  useEffect(() => {
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev;
      let changed = false;
      const next = new Set<string>();
      prev.forEach((id) => {
        if (existingIds.has(id)) {
          next.add(id);
        } else {
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [existingIds]);

  const stateCounts = useMemo(
    () => ({
      all: allPlayers.length,
      published: allPlayers.filter((p) => p.status !== 'draft').length,
      draft: allPlayers.filter((p) => p.status === 'draft').length,
      featured: allPlayers.filter((p) => Boolean(p.featured)).length,
      no_photo: allPlayers.filter((p) => validateSafeImageUrl(p.imageUrl).reason !== 'ok').length,
    }),
    [allPlayers]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return allPlayers.filter((p) => {
      if (stateFilter === 'published' && p.status === 'draft') return false;
      if (stateFilter === 'draft' && p.status !== 'draft') return false;
      if (stateFilter === 'featured' && !p.featured) return false;
      if (stateFilter === 'no_photo' && validateSafeImageUrl(p.imageUrl).reason === 'ok') return false;
      if (divisionFilter !== 'all' && getPlayerDivision(p) !== divisionFilter) return false;
      if (formatFilter !== 'All' && !p.formats?.includes(formatFilter)) return false;
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.knownAs.toLowerCase().includes(q) ||
        (p.district || '').toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q)
      );
    });
  }, [allPlayers, search, divisionFilter, formatFilter, stateFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const pageSelectedCount = useMemo(
    () => paginated.filter((p) => selectedIds.has(p.id)).length,
    [paginated, selectedIds]
  );
  const allOnPageSelected = paginated.length > 0 && pageSelectedCount === paginated.length;
  const someOnPageSelected = pageSelectedCount > 0 && !allOnPageSelected;

  useEffect(() => {
    if (selectAllCheckboxRef.current) {
      selectAllCheckboxRef.current.indeterminate = someOnPageSelected;
    }
  }, [someOnPageSelected]);

  const selectedPlayers = useMemo(
    () => allPlayers.filter((p) => selectedIds.has(p.id)),
    [allPlayers, selectedIds]
  );

  const openCreate = () => {
    setEditingPlayer(createEmptyPlayer());
    setIsNew(true);
    setCustomRoleMode(false);
    setModalTab('basic');
    setFeedback(null);
  };

  const openEdit = (p: Player) => {
    const cloned = JSON.parse(JSON.stringify(p)) as Player;
    if (!cloned.statsSummary) cloned.statsSummary = {};
    setEditingPlayer(cloned);
    setIsNew(false);
    setCustomRoleMode(!COMMON_ROLES.includes(cloned.role));
    setModalTab('basic');
    setFeedback(null);
  };

  const closeModal = () => {
    setEditingPlayer(null);
    setCustomRoleMode(false);
    handledCreateParamRef.current = null;
    if (searchParams.has('edit') || searchParams.has('create')) {
      const next = new URLSearchParams(searchParams);
      next.delete('edit');
      next.delete('create');
      setSearchParams(next, { replace: true });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlayer) return;
    const slug = sanitizeSlugId(editingPlayer.id || editingPlayer.fullName);
    if (
      !slug ||
      !editingPlayer.fullName.trim() ||
      !editingPlayer.knownAs.trim() ||
      !editingPlayer.role.trim()
    ) {
      setModalTab('basic');
      setFeedback({
        type: 'err',
        text: 'Full Name, Known As, Role, and valid Slug ID are required.',
      });
      return;
    }

    const imgCheck = validateSafeImageUrl(editingPlayer.imageUrl);
    if (!imgCheck.valid) {
      setModalTab('basic');
      setFeedback({ type: 'err', text: imgCheck.message || 'Invalid player portrait URL.' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await savePlayer({ ...editingPlayer, id: slug, role: editingPlayer.role.trim() }, isNew);
      await refreshCatalog(true);
      setFeedback({ type: 'ok', text: `Saved ${editingPlayer.fullName} to Firestore.` });
      closeModal();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save player.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await removePlayer(deleteTarget.id);
      await refreshCatalog(true);
      setFeedback({ type: 'ok', text: `Deleted ${deleteTarget.fullName}.` });
      setDeleteTarget(null);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to delete player.',
      });
    } finally {
      setSaving(false);
    }
  };

  const updateFormatStat = (
    fmt: 'test' | 'odi' | 't20i',
    field: keyof FormatStats,
    val: string
  ) => {
    if (!editingPlayer) return;
    const currentFmt: FormatStats = {
      matches: editingPlayer.statsSummary?.[fmt]?.matches || 0,
      runs: editingPlayer.statsSummary?.[fmt]?.runs || 0,
      wickets: editingPlayer.statsSummary?.[fmt]?.wickets || 0,
      ...editingPlayer.statsSummary?.[fmt],
    };

    if (field === 'matches' || field === 'runs' || field === 'wickets') {
      currentFmt[field] = Math.max(0, parseInt(val || '0', 10) || 0);
    } else if (field === 'hundreds' || field === 'fifties' || field === 'fiveWickets') {
      if (val.trim() === '') delete currentFmt[field];
      else currentFmt[field] = Math.max(0, parseInt(val, 10) || 0);
    } else if (field === 'battingAvg' || field === 'strikeRate' || field === 'economy') {
      if (val.trim() === '') delete currentFmt[field];
      else {
        const parsed = parseFloat(val);
        if (Number.isFinite(parsed) && parsed >= 0) {
          currentFmt[field] = Math.round(parsed * 100) / 100;
        }
      }
    } else if (field === 'highScore' || field === 'bestBowling') {
      if (val.trim() === '') delete currentFmt[field];
      else currentFmt[field] = val.trim().slice(0, 16);
    }

    setEditingPlayer({
      ...editingPlayer,
      statsSummary: {
        ...editingPlayer.statsSummary,
        [fmt]: currentFmt,
      },
    });
  };

  const toggleTag = (field: 'formats' | 'eraTags', value: string) => {
    if (!editingPlayer) return;
    const current = editingPlayer[field] || [];
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    setEditingPlayer({ ...editingPlayer, [field]: next });
  };

  const handleToggleFlag = async (
    player: Player,
    flags: { featured?: boolean; status?: 'published' | 'draft' }
  ) => {
    setFlagBusyId(player.id);
    setFeedback(null);
    try {
      if (dataSource === 'static-fallback') {
        await savePlayer({ ...player, ...flags }, false);
      } else {
        await updatePlayerFlags(player.id, flags);
      }
      await refreshCatalog(true);
      setFeedback({
        type: 'ok',
        text: `Updated ${player.knownAs}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update player flag.',
      });
    } finally {
      setFlagBusyId(null);
    }
  };

  const toggleSelectRow = (playerId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(playerId)) {
        next.delete(playerId);
      } else {
        next.add(playerId);
      }
      return next;
    });
  };

  const toggleSelectPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) {
        paginated.forEach((p) => next.delete(p.id));
      } else {
        paginated.forEach((p) => next.add(p.id));
      }
      return next;
    });
  };

  const selectAllMatching = () => {
    setSelectedIds(new Set(filtered.map((p) => p.id)));
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  const handleBulkFlags = async (
    flags: { featured?: boolean; status?: 'published' | 'draft' },
    actionLabel: string
  ) => {
    if (selectedPlayers.length === 0) return;
    setBulkBusy(true);
    setFeedback(null);
    try {
      const count = await bulkUpdatePlayerFlags(selectedPlayers, flags);
      await refreshCatalog(true);
      setSelectedIds(new Set());
      setFeedback({
        type: 'ok',
        text: `${actionLabel} (${count} ${count === 1 ? 'player' : 'players'}).`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Bulk update failed.',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleExportCsv = (playersToExport: Player[], prefix: string) => {
    if (playersToExport.length === 0) return;
    downloadPlayersCsv(playersToExport, prefix);
    setFeedback({
      type: 'ok',
      text: `Exported ${playersToExport.length} ${
        playersToExport.length === 1 ? 'player' : 'players'
      } to CSV.`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Players Manager</h1>
          <p className="text-sm text-slate-500 mt-1">
            {stateCounts.all} total ({stateCounts.published} published, {stateCounts.draft} drafts,{' '}
            {stateCounts.featured} featured)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => handleExportCsv(filtered, 'bangladesh-cricket-players')}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            title="Export current filtered list as CSV"
          >
            <Download className="w-4 h-4" />
            Export CSV ({filtered.length})
          </button>
          <button
            type="button"
            onClick={() => setSeriesUpdaterOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-emerald-50 border border-emerald-200 text-flag-500 text-sm font-semibold rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
            title="Quickly increment active player stats after a completed series"
          >
            <TrendingUp className="w-4 h-4" />
            Post-Series Stats
          </button>
          <button
            type="button"
            onClick={() => setBulkOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4" />
            Bulk Import
          </button>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 bg-flag-500 text-white text-sm font-medium rounded-lg hover:bg-flag-600 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Player
          </button>
        </div>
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

      {/* Search & Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name, district, or role..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-flag-500"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
            {['All', ...ALL_FORMATS].map((fmt) => (
              <button
                key={fmt}
                onClick={() => {
                  setFormatFilter(fmt);
                  setPage(1);
                }}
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
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'published', label: 'Published' },
                { key: 'draft', label: 'Drafts' },
                { key: 'featured', label: 'Featured' },
                { key: 'no_photo', label: 'Needs Photo' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setStateFilter(tab.key);
                  setPage(1);
                  const next = new URLSearchParams(searchParams);
                  if (tab.key === 'all') {
                    next.delete('filter');
                  } else {
                    next.set('filter', tab.key);
                  }
                  setSearchParams(next, { replace: true });
                }}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                  stateFilter === tab.key
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                <span className="opacity-75 tabular-nums">{stateCounts[tab.key]}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { key: 'all', label: 'All Divisions' },
                { key: 'men', label: "Men's" },
                { key: 'women', label: "Women's" },
                { key: 'domestic', label: 'Domestic' },
              ] as const
            ).map((div) => (
              <button
                key={div.key}
                type="button"
                onClick={() => {
                  setDivisionFilter(div.key);
                  setPage(1);
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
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
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="bg-slate-900 text-white rounded-xl px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-semibold text-sm tabular-nums">
              {selectedIds.size} {selectedIds.size === 1 ? 'player' : 'players'} selected
            </span>
            {allOnPageSelected &&
              filtered.length > paginated.length &&
              selectedIds.size < filtered.length && (
                <button
                  type="button"
                  onClick={selectAllMatching}
                  className="text-flag-gold-400 hover:underline font-medium"
                >
                  Select all {filtered.length} matching players
                </button>
              )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSeriesUpdaterOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-flag-500 hover:bg-flag-600 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <TrendingUp className="w-3.5 h-3.5" />
              Post-Series Stats ({selectedIds.size})
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkFlags({ status: 'published' }, 'Published players')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              Publish
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkFlags({ status: 'draft' }, 'Moved players to Draft')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 transition-colors"
            >
              <EyeOff className="w-3.5 h-3.5" />
              Move to Draft
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkFlags({ featured: true }, 'Featured players')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-50 transition-colors"
            >
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              Feature
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkFlags({ featured: false }, 'Unfeatured players')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-50 transition-colors"
            >
              <Star className="w-3.5 h-3.5 text-slate-300" />
              Unfeature
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleExportCsv(selectedPlayers, 'bangladesh-cricket-selected')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white text-slate-900 hover:bg-slate-100 disabled:opacity-50 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={clearSelection}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <th className="py-3 pl-4 pr-2 w-10 text-left">
                  <input
                    ref={selectAllCheckboxRef}
                    type="checkbox"
                    checked={allOnPageSelected}
                    onChange={toggleSelectPage}
                    aria-label="Select all players on current page"
                    className="rounded border-slate-300 text-flag-500 focus:ring-flag-500 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-4 text-left font-medium">Player</th>
                <th className="py-3 px-4 text-left font-medium">Role</th>
                <th className="py-3 px-4 text-left font-medium">District</th>
                <th className="py-3 px-4 text-left font-medium">Formats</th>
                <th className="py-3 px-4 text-right font-medium">Runs</th>
                <th className="py-3 px-4 text-right font-medium">Wickets</th>
                <th className="py-3 px-4 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    No players matched your filter.
                  </td>
                </tr>
              ) : (
                paginated.map((p) => {
                  const totalRuns = Object.values(p.statsSummary || {}).reduce(
                    (acc, s) => acc + (s?.runs || 0),
                    0
                  );
                  const totalWickets = Object.values(p.statsSummary || {}).reduce(
                    (acc, s) => acc + (s?.wickets || 0),
                    0
                  );
                  const isDraft = p.status === 'draft';
                  const isFeatured = Boolean(p.featured);
                  const isFlagBusy = flagBusyId === p.id || bulkBusy;
                  const isSelected = selectedIds.has(p.id);
                  return (
                    <tr
                      key={p.id}
                      className={isSelected ? 'bg-flag-500/5 hover:bg-flag-500/10' : 'hover:bg-slate-50'}
                    >
                      <td className="py-3 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(p.id)}
                          aria-label={`Select ${p.fullName}`}
                          className="rounded border-slate-300 text-flag-500 focus:ring-flag-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <PlayerAvatar name={p.fullName} imageUrl={p.imageUrl} division={getPlayerDivision(p)} size="sm" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-semibold text-slate-900">{p.fullName}</p>
                              {isDraft && (
                                <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-amber-100 text-amber-800">
                                  Draft
                                </span>
                              )}
                              {isFeatured && (
                                <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-flag-gold-400/20 text-amber-900">
                                  Featured
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 font-mono">{p.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 text-xs">
                        <div>{p.role}</div>
                        <div className="text-[11px] text-slate-400">
                          {DIVISION_LABELS[getPlayerDivision(p)]}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 text-xs">{p.district || '—'}</td>
                      <td className="py-3 px-4 text-slate-600 text-xs">
                        {(p.formats || []).join(' · ')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                        {totalRuns.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                        {totalWickets.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={isFlagBusy}
                          onClick={() => handleToggleFlag(p, { featured: !isFeatured })}
                          className={`p-1.5 transition-colors disabled:opacity-40 ${
                            isFeatured
                              ? 'text-amber-500 hover:text-amber-600'
                              : 'text-slate-300 hover:text-amber-500'
                          }`}
                          title={isFeatured ? 'Remove from Featured Tigers' : 'Pin to Featured Tigers'}
                        >
                          <Star className={`w-4 h-4 ${isFeatured ? 'fill-amber-400' : ''}`} />
                        </button>
                        <button
                          type="button"
                          disabled={isFlagBusy}
                          onClick={() =>
                            handleToggleFlag(p, { status: isDraft ? 'published' : 'draft' })
                          }
                          className={`p-1.5 transition-colors ml-0.5 disabled:opacity-40 ${
                            isDraft
                              ? 'text-amber-600 hover:text-emerald-600'
                              : 'text-slate-400 hover:text-slate-700'
                          }`}
                          title={isDraft ? 'Publish player' : 'Move to Draft (hide from public)'}
                        >
                          {isDraft ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => openEdit(p)}
                          className="p-1.5 text-slate-500 hover:text-flag-500 transition-colors ml-0.5"
                          title="Edit player"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(p)}
                          className="p-1.5 text-slate-500 hover:text-red-600 transition-colors ml-0.5"
                          title="Delete player"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span>
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of{' '}
              {filtered.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 border border-slate-200 rounded-md disabled:opacity-40 hover:bg-slate-50"
              >
                Previous
              </button>
              <span className="font-mono tabular-nums">
                {page} / {totalPages}
              </span>
              <button
                disabled={page === totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 border border-slate-200 rounded-md disabled:opacity-40 hover:bg-slate-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {editingPlayer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {isNew ? 'Add New Player' : `Edit ${editingPlayer.fullName}`}
              </h2>
              <button onClick={closeModal} className="p-1 text-slate-500 hover:text-slate-900">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 pt-3 border-b border-slate-200 flex gap-4 text-sm">
              {[
                { key: 'basic', label: 'Identity & Role' },
                { key: 'stats', label: 'Formats & Stats' },
                { key: 'bio', label: 'Bios & Awards' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setModalTab(t.key as any)}
                  className={`pb-3 font-medium border-b-2 transition-colors ${
                    modalTab === t.key
                      ? 'border-flag-500 text-flag-500'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
              {modalTab === 'basic' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingPlayer.fullName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditingPlayer({
                          ...editingPlayer,
                          fullName: val,
                          id: isNew ? sanitizeSlugId(val) : editingPlayer.id,
                        });
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Known As *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingPlayer.knownAs}
                      onChange={(e) =>
                        setEditingPlayer({ ...editingPlayer, knownAs: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Slug ID *
                    </label>
                    <input
                      type="text"
                      required
                      disabled={!isNew}
                      value={editingPlayer.id}
                      onChange={(e) =>
                        setEditingPlayer({ ...editingPlayer, id: sanitizeSlugId(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg disabled:bg-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Role *</label>
                    <select
                      value={
                        customRoleMode || !COMMON_ROLES.includes(editingPlayer.role)
                          ? '__other__'
                          : editingPlayer.role
                      }
                      onChange={(e) => {
                        if (e.target.value === '__other__') {
                          setCustomRoleMode(true);
                          if (COMMON_ROLES.includes(editingPlayer.role)) {
                            setEditingPlayer({ ...editingPlayer, role: '' });
                          }
                        } else {
                          setCustomRoleMode(false);
                          setEditingPlayer({ ...editingPlayer, role: e.target.value });
                        }
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    >
                      {COMMON_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                      <option value="__other__">
                        {!COMMON_ROLES.includes(editingPlayer.role) && editingPlayer.role.trim()
                          ? `Custom (${editingPlayer.role})`
                          : 'Other (Custom)...'}
                      </option>
                    </select>
                    {(customRoleMode || !COMMON_ROLES.includes(editingPlayer.role)) && (
                      <input
                        type="text"
                        required
                        placeholder="Enter custom role (e.g. Batting All-rounder)"
                        value={editingPlayer.role}
                        onChange={(e) =>
                          setEditingPlayer({ ...editingPlayer, role: e.target.value })
                        }
                        className="mt-2 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Division *
                    </label>
                    <select
                      value={getPlayerDivision(editingPlayer)}
                      onChange={(e) =>
                        setEditingPlayer({
                          ...editingPlayer,
                          division: e.target.value as PlayerDivision,
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    >
                      <option value="men">Men&apos;s National</option>
                      <option value="women">Women&apos;s Tigresses</option>
                      <option value="domestic">Domestic Circuit</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Date of Birth
                    </label>
                    <input
                      type="text"
                      placeholder="YYYY-MM-DD"
                      value={editingPlayer.dob}
                      onChange={(e) => setEditingPlayer({ ...editingPlayer, dob: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      District
                    </label>
                    <input
                      type="text"
                      value={editingPlayer.district}
                      onChange={(e) =>
                        setEditingPlayer({ ...editingPlayer, district: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Birthplace (English)
                    </label>
                    <input
                      type="text"
                      value={editingPlayer.birthPlace}
                      onChange={(e) =>
                        setEditingPlayer({ ...editingPlayer, birthPlace: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Birthplace (Bangla, optional)
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      placeholder={
                        translateBirthPlace(editingPlayer.birthPlace, 'bn') ||
                        'যেমন: ঢাকা, বাংলাদেশ'
                      }
                      value={editingPlayer.birthPlaceBn || ''}
                      onChange={(e) =>
                        setEditingPlayer({ ...editingPlayer, birthPlaceBn: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Photo Image URL & Live Preview
                    </label>
                    <div className="flex items-start gap-4 p-3 rounded-lg border border-slate-200 bg-slate-50/60">
                      <PlayerAvatar
                        name={editingPlayer.fullName || 'Player'}
                        imageUrl={editingPlayer.imageUrl}
                        division={getPlayerDivision(editingPlayer)}
                        size="md"
                      />
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="url"
                            placeholder="https://static.cricbuzz.com/..."
                            value={editingPlayer.imageUrl || ''}
                            onChange={(e) =>
                              setEditingPlayer({ ...editingPlayer, imageUrl: e.target.value })
                            }
                            className="flex-1 min-w-0 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-flag-500"
                          />
                          {editingPlayer.imageUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setEditingPlayer({ ...editingPlayer, imageUrl: '' })
                              }
                              className="px-2.5 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 shrink-0"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                        <div className="text-xs">
                          {previewStatus === 'idle' && (
                            <span className="text-slate-500">
                              HTTPS portrait URL (≥200×200px, square/top-cropped). Leave blank for the division-coded silhouette &amp; initials badge.
                            </span>
                          )}
                          {previewStatus === 'loading' && (
                            <span className="text-slate-500">Checking image URL...</span>
                          )}
                          {previewStatus === 'ok' && (
                            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Portrait loaded (cropped with object-top in circular frame)
                            </span>
                          )}
                          {previewStatus === 'error' && (
                            <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium">
                              <AlertCircle className="w-3.5 h-3.5" />
                              {previewMessage || 'Could not load image URL — silhouette & initials fallback will show'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Visibility Status
                    </label>
                    <select
                      value={editingPlayer.status === 'draft' ? 'draft' : 'published'}
                      onChange={(e) =>
                        setEditingPlayer({
                          ...editingPlayer,
                          status: e.target.value as 'published' | 'draft',
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    >
                      <option value="published">Published (Visible publicly)</option>
                      <option value="draft">Draft (Hidden from public)</option>
                    </select>
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editingPlayer.featured)}
                        onChange={(e) =>
                          setEditingPlayer({
                            ...editingPlayer,
                            featured: e.target.checked,
                          })
                        }
                        className="rounded border-slate-300 text-flag-500 focus:ring-flag-500"
                      />
                      <span>Feature on Home Page</span>
                    </label>
                  </div>
                </div>
              )}

              {modalTab === 'stats' && (
                <div className="space-y-6">
                  <div>
                    <p className="text-xs font-medium text-slate-700 mb-2">Active Formats</p>
                    <div className="flex flex-wrap gap-2">
                      {ALL_FORMATS.map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => toggleTag('formats', fmt)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
                            editingPlayer.formats?.includes(fmt)
                              ? 'bg-flag-500 text-white border-flag-500'
                              : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          {fmt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-slate-700 mb-2">Era Tags</p>
                    <div className="flex flex-wrap gap-2">
                      {ALL_ERAS.map((era) => (
                        <button
                          key={era}
                          type="button"
                          onClick={() => toggleTag('eraTags', era)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
                            editingPlayer.eraTags?.includes(era)
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          {era}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <p className="text-xs font-medium text-slate-700">Career Statistics</p>
                    {(['test', 'odi', 't20i'] as const).map((fmt) => {
                      const fmtData = editingPlayer.statsSummary?.[fmt];
                      return (
                        <div
                          key={fmt}
                          className="p-3.5 border border-slate-200 rounded-lg space-y-3 bg-slate-50/40"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase text-slate-800">{fmt}</span>
                            <span className="text-[11px] text-slate-400">
                              Core &amp; Deeper Batting / Bowling Metrics
                            </span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                            <div>
                              <label className="block text-[11px] text-slate-500">Matches</label>
                              <input
                                type="number"
                                min={0}
                                value={fmtData?.matches || 0}
                                onChange={(e) => updateFormatStat(fmt, 'matches', e.target.value)}
                                className="w-full px-2 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-500">Runs</label>
                              <input
                                type="number"
                                min={0}
                                value={fmtData?.runs || 0}
                                onChange={(e) => updateFormatStat(fmt, 'runs', e.target.value)}
                                className="w-full px-2 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-500">Avg</label>
                              <input
                                type="number"
                                step="0.01"
                                min={0}
                                placeholder="37.5"
                                value={fmtData?.battingAvg ?? ''}
                                onChange={(e) => updateFormatStat(fmt, 'battingAvg', e.target.value)}
                                className="w-full px-2 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-500">SR</label>
                              <input
                                type="number"
                                step="0.01"
                                min={0}
                                placeholder="82.5"
                                value={fmtData?.strikeRate ?? ''}
                                onChange={(e) => updateFormatStat(fmt, 'strikeRate', e.target.value)}
                                className="w-full px-2 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-500">HS</label>
                              <input
                                type="text"
                                maxLength={16}
                                placeholder="217*"
                                value={fmtData?.highScore ?? ''}
                                onChange={(e) => updateFormatStat(fmt, 'highScore', e.target.value)}
                                className="w-full px-2 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-500">100s</label>
                              <input
                                type="number"
                                min={0}
                                placeholder="0"
                                value={fmtData?.hundreds ?? ''}
                                onChange={(e) => updateFormatStat(fmt, 'hundreds', e.target.value)}
                                className="w-full px-2 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-500">50s</label>
                              <input
                                type="number"
                                min={0}
                                placeholder="0"
                                value={fmtData?.fifties ?? ''}
                                onChange={(e) => updateFormatStat(fmt, 'fifties', e.target.value)}
                                className="w-full px-2 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded"
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-200/70">
                            <div>
                              <label className="block text-[11px] text-slate-500">Wickets</label>
                              <input
                                type="number"
                                min={0}
                                value={fmtData?.wickets || 0}
                                onChange={(e) => updateFormatStat(fmt, 'wickets', e.target.value)}
                                className="w-full px-2 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-500">Econ</label>
                              <input
                                type="number"
                                step="0.01"
                                min={0}
                                placeholder="4.46"
                                value={fmtData?.economy ?? ''}
                                onChange={(e) => updateFormatStat(fmt, 'economy', e.target.value)}
                                className="w-full px-2 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-500">5WI</label>
                              <input
                                type="number"
                                min={0}
                                placeholder="0"
                                value={fmtData?.fiveWickets ?? ''}
                                onChange={(e) => updateFormatStat(fmt, 'fiveWickets', e.target.value)}
                                className="w-full px-2 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-500">BBI</label>
                              <input
                                type="text"
                                maxLength={16}
                                placeholder="7/36"
                                value={fmtData?.bestBowling ?? ''}
                                onChange={(e) => updateFormatStat(fmt, 'bestBowling', e.target.value)}
                                className="w-full px-2 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {modalTab === 'bio' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Biography (English)
                    </label>
                    <textarea
                      rows={4}
                      value={editingPlayer.bioEn}
                      onChange={(e) =>
                        setEditingPlayer({ ...editingPlayer, bioEn: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Biography (Bengali)
                    </label>
                    <textarea
                      rows={4}
                      value={editingPlayer.bioBn}
                      onChange={(e) =>
                        setEditingPlayer({ ...editingPlayer, bioBn: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Achievements (English, one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={(editingPlayer.achievementsEn || []).join('\n')}
                      onChange={(e) =>
                        setEditingPlayer({
                          ...editingPlayer,
                          achievementsEn: e.target.value
                            .split('\n')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Achievements (Bengali, one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={(editingPlayer.achievementsBn || []).join('\n')}
                      onChange={(e) =>
                        setEditingPlayer({
                          ...editingPlayer,
                          achievementsBn: e.target.value
                            .split('\n')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-medium text-slate-700">Awards</label>
                      <button
                        type="button"
                        onClick={() => {
                          const next: Award[] = [
                            ...(editingPlayer.awards || []),
                            { name: '', year: new Date().getFullYear(), significance: '' },
                          ];
                          setEditingPlayer({ ...editingPlayer, awards: next });
                        }}
                        className="text-xs font-medium text-flag-500 hover:underline"
                      >
                        + Add Award
                      </button>
                    </div>
                    <div className="space-y-2.5">
                      {(editingPlayer.awards || []).map((aw, idx) => (
                        <div
                          key={idx}
                          className="space-y-2 p-2.5 border border-slate-200 rounded-lg bg-slate-50/40"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                            <input
                              type="text"
                              placeholder="Award name (English)"
                              value={aw.name}
                              onChange={(e) => {
                                const next = [...(editingPlayer.awards || [])];
                                next[idx] = { ...aw, name: e.target.value };
                                setEditingPlayer({ ...editingPlayer, awards: next });
                              }}
                              className="sm:col-span-5 px-2 py-1 text-xs bg-white border border-slate-200 rounded"
                            />
                            <input
                              type="number"
                              placeholder="Year"
                              value={aw.year}
                              onChange={(e) => {
                                const next = [...(editingPlayer.awards || [])];
                                next[idx] = {
                                  ...aw,
                                  year: parseInt(e.target.value || '2024', 10) || 2024,
                                };
                                setEditingPlayer({ ...editingPlayer, awards: next });
                              }}
                              className="sm:col-span-2 px-2 py-1 text-xs bg-white border border-slate-200 rounded"
                            />
                            <input
                              type="text"
                              placeholder="Significance (English)"
                              value={aw.significance}
                              onChange={(e) => {
                                const next = [...(editingPlayer.awards || [])];
                                next[idx] = { ...aw, significance: e.target.value };
                                setEditingPlayer({ ...editingPlayer, awards: next });
                              }}
                              className="sm:col-span-4 px-2 py-1 text-xs bg-white border border-slate-200 rounded"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const next = (editingPlayer.awards || []).filter((_, i) => i !== idx);
                                setEditingPlayer({ ...editingPlayer, awards: next });
                              }}
                              className="sm:col-span-1 text-xs text-red-600 hover:underline"
                            >
                              Remove
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                            <input
                              type="text"
                              placeholder="পুরস্কারের নাম (বাংলা, ঐচ্ছিক)"
                              value={aw.nameBn || ''}
                              onChange={(e) => {
                                const next = [...(editingPlayer.awards || [])];
                                next[idx] = { ...aw, nameBn: e.target.value };
                                setEditingPlayer({ ...editingPlayer, awards: next });
                              }}
                              className="sm:col-span-5 px-2 py-1 text-xs bg-white border border-slate-200 rounded"
                            />
                            <input
                              type="text"
                              placeholder="তাৎপর্য (বাংলা, ঐচ্ছিক)"
                              value={aw.significanceBn || ''}
                              onChange={(e) => {
                                const next = [...(editingPlayer.awards || [])];
                                next[idx] = { ...aw, significanceBn: e.target.value };
                                setEditingPlayer({ ...editingPlayer, awards: next });
                              }}
                              className="sm:col-span-7 px-2 py-1 text-xs bg-white border border-slate-200 rounded"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium text-white bg-flag-500 rounded-lg hover:bg-flag-600 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Player'}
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
            <h3 className="text-lg font-bold text-slate-900">Delete Player</h3>
            <p className="text-sm text-slate-600">
              Are you sure you want to delete <strong>{deleteTarget.fullName}</strong>? This action
              removes the document from Firestore.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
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

      <BulkImportPlayersModal
        isOpen={bulkOpen}
        onClose={() => setBulkOpen(false)}
        existingIds={existingIds}
        onImported={async ({ created, updated, skipped }) => {
          await refreshCatalog(true);
          setFeedback({
            type: 'ok',
            text: `Bulk import complete: ${created} created, ${updated} updated, ${skipped} skipped.`,
          });
        }}
      />

      <BulkSeriesStatsModal
        isOpen={seriesUpdaterOpen}
        onClose={() => setSeriesUpdaterOpen(false)}
        players={allPlayers}
        preselectedIds={Array.from(selectedIds)}
        onSuccess={async (summary) => {
          await refreshCatalog(true);
          setSelectedIds(new Set());
          setFeedback({ type: 'ok', text: summary });
        }}
      />
    </div>
  );
}
