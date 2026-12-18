import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Image as ImageIcon,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
  Download,
  Wrench,
  Trash2,
  ExternalLink,
  X,
  Globe,
  Sparkles,
  Loader2,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Edit3,
} from 'lucide-react';
import { Player } from '../../types/player';
import { useData } from '../../contexts/DataContext';
import PlayerAvatar from '../../components/PlayerAvatar';
import {
  auditPlayersMedia,
  classifyPortraitHost,
  exportPortraitAuditCsv,
  getDivisionPortraitCoverage,
  getPortraitHostBreakdown,
  ImageProbeOutput,
  ImageProbeResult,
  LOW_RES_MIN_DIMENSION,
  probeImageReachability,
  runBatchImageProbe,
  suggestPortraitUrlFix,
  validateSafeImageUrl,
} from '../../utils/mediaValidation';
import {
  batchUpdatePlayerImageUrls,
  updatePlayerImageUrl,
} from '../../services/firestoreData';

type StatusFilter =
  | 'all'
  | 'missing'
  | 'repairable'
  | 'broken'
  | 'cors_blocked'
  | 'low_res'
  | 'healthy';

type DivisionFilter = 'all' | 'men' | 'women' | 'domestic';

const PAGE_SIZE = 20;

const VALID_STATUS_FILTERS: StatusFilter[] = [
  'all',
  'missing',
  'repairable',
  'broken',
  'cors_blocked',
  'low_res',
  'healthy',
];

export default function AdminPortraitsPage() {
  const { allPlayers, refreshCatalog, dataSource } = useData();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialStatusParam = searchParams.get('status') as StatusFilter | null;
  const initialHostParam = searchParams.get('host') || 'all';

  const [statusFilter, setStatusFilter] = useState<StatusFilter>(
    initialStatusParam && VALID_STATUS_FILTERS.includes(initialStatusParam)
      ? initialStatusParam
      : 'all'
  );
  const [divisionFilter, setDivisionFilter] = useState<DivisionFilter>('all');
  const [hostFilter, setHostFilter] = useState<string>(initialHostParam);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  // Live probe state (display reachability + canvas CORS readiness)
  const [probeMap, setProbeMap] = useState<Record<string, ImageProbeResult>>({});
  const [probingAll, setProbingAll] = useState(false);
  const [probeProgress, setProbeProgress] = useState<{ checked: number; total: number }>({
    checked: 0,
    total: 0,
  });
  const [singleProbingId, setSingleProbingId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Suggested bulk repair test & apply state
  const [testingRepairs, setTestingRepairs] = useState(false);
  const [repairTestProgress, setRepairTestProgress] = useState<{ checked: number; total: number }>({
    checked: 0,
    total: 0,
  });
  const [repairProbeMap, setRepairProbeMap] = useState<Record<string, ImageProbeOutput>>({});
  const [confirmBulkRepair, setConfirmBulkRepair] = useState(false);
  const [applyingBulkRepair, setApplyingBulkRepair] = useState(false);

  // Bulk clear broken/flagged state
  const [confirmBulkClear, setConfirmBulkClear] = useState(false);
  const [clearingBulk, setClearingBulk] = useState(false);

  // Inline portrait editor modal state
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [draftUrl, setDraftUrl] = useState('');
  const [draftTesting, setDraftTesting] = useState(false);
  const [draftProbe, setDraftProbe] = useState<ImageProbeOutput | null>(null);
  const [savingPortrait, setSavingPortrait] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Page-level feedback banner
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  // Sync URL filter params when changed
  useEffect(() => {
    const next = new URLSearchParams();
    if (statusFilter !== 'all') next.set('status', statusFilter);
    if (hostFilter !== 'all') next.set('host', hostFilter);
    setSearchParams(next, { replace: true });
  }, [statusFilter, hostFilter, setSearchParams]);

  // Reset pagination when filters change
  useEffect(() => {
    setPage(1);
  }, [statusFilter, divisionFilter, hostFilter, searchQuery]);

  // Core audit metrics
  const audit = useMemo(() => auditPlayersMedia(allPlayers), [allPlayers]);
  const hostBreakdown = useMemo(() => getPortraitHostBreakdown(allPlayers), [allPlayers]);
  const divisionCoverage = useMemo(() => getDivisionPortraitCoverage(allPlayers), [allPlayers]);

  const fixableItems = useMemo(() => {
    const list: Array<{ player: Player; suggestedUrl: string; reason: string }> = [];
    for (const player of allPlayers) {
      const fix = suggestPortraitUrlFix(player.imageUrl);
      if (fix) {
        list.push({
          player,
          suggestedUrl: fix.suggestedUrl,
          reason: fix.reason,
        });
      }
    }
    return list;
  }, [allPlayers]);

  const scannedCount = useMemo(() => Object.keys(probeMap).length, [probeMap]);

  const liveCounts = useMemo(() => {
    let broken = audit.flagged.length;
    let unreachableOnly = 0;
    let corsBlocked = 0;
    let lowRes = 0;
    let healthy = 0;

    for (const player of audit.withValidHttps) {
      const probe = probeMap[player.id];
      if (!probe) continue;
      if (!probe.ok) {
        broken += 1;
        unreachableOnly += 1;
      } else {
        if (probe.corsOk === false) corsBlocked += 1;
        if (probe.lowRes) lowRes += 1;
        if (probe.corsOk !== false && !probe.lowRes) healthy += 1;
      }
    }

    return {
      broken,
      unreachableOnly,
      corsBlocked,
      lowRes,
      healthy,
    };
  }, [audit, probeMap]);

  // Targets eligible for bulk clear (flagged unsafe URLs + live-confirmed broken URLs)
  const bulkClearTargets = useMemo(() => {
    const map = new Map<string, Player>();
    for (const item of audit.flagged) {
      map.set(item.player.id, item.player);
    }
    for (const player of audit.withValidHttps) {
      const probe = probeMap[player.id];
      if (probe && !probe.ok) {
        map.set(player.id, player);
      }
    }
    return Array.from(map.values());
  }, [audit, probeMap]);

  // Verified working repairs (if admin ran "Test Repaired URLs First")
  const testedRepairStats = useMemo(() => {
    const testedIds = Object.keys(repairProbeMap);
    if (testedIds.length === 0) return null;
    let okCount = 0;
    let corsReadyCount = 0;
    for (const id of testedIds) {
      const res = repairProbeMap[id];
      if (res?.ok) {
        okCount += 1;
        if (res.corsOk) corsReadyCount += 1;
      }
    }
    return {
      tested: testedIds.length,
      okCount,
      corsReadyCount,
    };
  }, [repairProbeMap]);

  // Filtered player rows
  const filteredPlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return allPlayers.filter((player) => {
      if (divisionFilter !== 'all' && (player.division || 'men') !== divisionFilter) {
        return false;
      }

      const rawUrl = (player.imageUrl || '').trim();
      const validation = validateSafeImageUrl(rawUrl);
      const hostProfile = classifyPortraitHost(rawUrl);
      const probe = probeMap[player.id];
      const fix = suggestPortraitUrlFix(rawUrl);

      if (hostFilter === 'none') {
        if (validation.reason !== 'empty') return false;
      } else if (hostFilter !== 'all') {
        if (hostProfile.hostname !== hostFilter) return false;
      }

      if (statusFilter === 'missing' && validation.reason !== 'empty') return false;
      if (statusFilter === 'repairable' && !fix) return false;
      if (statusFilter === 'broken') {
        const isFlagged = validation.reason !== 'empty' && !validation.valid;
        const isUnreachable = Boolean(probe && !probe.ok);
        if (!isFlagged && !isUnreachable) return false;
      }
      if (statusFilter === 'cors_blocked') {
        if (!(probe && probe.ok && probe.corsOk === false)) return false;
      }
      if (statusFilter === 'low_res') {
        if (!(probe && probe.ok && probe.lowRes)) return false;
      }
      if (statusFilter === 'healthy') {
        if (!(probe && probe.ok && probe.corsOk !== false && !probe.lowRes)) return false;
      }

      if (q) {
        const haystack = [
          player.knownAs,
          player.fullName,
          player.nameBn,
          player.id,
          player.district,
          player.role,
          hostProfile.hostname,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [allPlayers, divisionFilter, hostFilter, statusFilter, searchQuery, probeMap]);

  const totalPages = Math.max(1, Math.ceil(filteredPlayers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagePlayers = useMemo(
    () => filteredPlayers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredPlayers, safePage]
  );

  // Handlers
  const handleRunFullAudit = async () => {
    if (probingAll) {
      abortRef.current?.abort();
      setProbingAll(false);
      return;
    }

    const targets = audit.withValidHttps;
    if (targets.length === 0) {
      setFeedback({ type: 'info', text: 'No external HTTPS portraits found to scan.' });
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setProbingAll(true);
    setFeedback(null);
    setProbeProgress({ checked: 0, total: targets.length });

    try {
      const results = await runBatchImageProbe(targets, {
        concurrency: 6,
        timeoutMs: 8000,
        checkCors: true,
        signal: controller.signal,
        onProgress: (checked, total, latest) => {
          setProbeProgress({ checked, total });
          setProbeMap((prev) => ({ ...prev, [latest.player.id]: latest }));
        },
      });

      if (!controller.signal.aborted) {
        const brokenNow = results.filter((r) => !r.ok).length;
        const corsNow = results.filter((r) => r.ok && r.corsOk === false).length;
        const lowResNow = results.filter((r) => r.ok && r.lowRes).length;
        setFeedback({
          type: brokenNow > 0 ? 'info' : 'success',
          text: `Scanned ${results.length} portraits: ${results.length - brokenNow} reachable, ${brokenNow} broken, ${corsNow} CORS-blocked on stat cards, ${lowResNow} low-resolution.`,
        });
      }
    } finally {
      setProbingAll(false);
      abortRef.current = null;
    }
  };

  const handleProbeSinglePlayer = async (player: Player) => {
    const url = (player.imageUrl || '').trim();
    if (!url) return;
    setSingleProbingId(player.id);
    try {
      const output = await probeImageReachability(url, 8000, { checkCors: true });
      setProbeMap((prev) => ({
        ...prev,
        [player.id]: {
          player,
          url,
          ...output,
        },
      }));
    } finally {
      setSingleProbingId(null);
    }
  };

  const handleTestSuggestedRepairs = async () => {
    if (fixableItems.length === 0 || testingRepairs) return;
    setTestingRepairs(true);
    setRepairTestProgress({ checked: 0, total: fixableItems.length });
    setFeedback(null);

    const nextMap: Record<string, ImageProbeOutput> = {};
    let cursor = 0;
    let checked = 0;

    const worker = async () => {
      while (cursor < fixableItems.length) {
        const idx = cursor;
        cursor += 1;
        const item = fixableItems[idx];
        const res = await probeImageReachability(item.suggestedUrl, 7500, { checkCors: true });
        nextMap[item.player.id] = res;
        checked += 1;
        setRepairTestProgress({ checked, total: fixableItems.length });
        setRepairProbeMap((prev) => ({ ...prev, [item.player.id]: res }));
      }
    };

    try {
      await Promise.all(
        Array.from({ length: Math.min(6, fixableItems.length) }, () => worker())
      );
      const okCount = Object.values(nextMap).filter((r) => r.ok).length;
      const corsCount = Object.values(nextMap).filter((r) => r.ok && r.corsOk).length;
      setFeedback({
        type: okCount > 0 ? 'success' : 'info',
        text: `Verified ${fixableItems.length} suggested URL repairs: ${okCount} loaded cleanly (${corsCount} CORS-ready for PNG stat cards).`,
      });
    } finally {
      setTestingRepairs(false);
    }
  };

  const handleApplyBulkRepair = async (onlyVerifiedWorking: boolean) => {
    const targets = onlyVerifiedWorking
      ? fixableItems.filter((item) => repairProbeMap[item.player.id]?.ok)
      : fixableItems;

    if (targets.length === 0) {
      setFeedback({ type: 'info', text: 'No verified working repairs to apply.' });
      setConfirmBulkRepair(false);
      return;
    }

    setApplyingBulkRepair(true);
    setFeedback(null);
    try {
      const updated = await batchUpdatePlayerImageUrls(
        targets.map((item) => ({ player: item.player, imageUrl: item.suggestedUrl }))
      );
      await refreshCatalog(true);

      // Update probeMap with verified results where available, or clear stale probe entries for updated players
      setProbeMap((prev) => {
        const copy = { ...prev };
        for (const item of targets) {
          const verified = repairProbeMap[item.player.id];
          if (verified) {
            copy[item.player.id] = {
              player: { ...item.player, imageUrl: item.suggestedUrl },
              url: item.suggestedUrl,
              ...verified,
            };
          } else {
            delete copy[item.player.id];
          }
        }
        return copy;
      });
      setRepairProbeMap({});
      setConfirmBulkRepair(false);
      setFeedback({
        type: 'success',
        text: `Safely updated ${updated} player portrait URL${updated === 1 ? '' : 's'} in Firestore.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to apply bulk portrait repairs.',
      });
    } finally {
      setApplyingBulkRepair(false);
    }
  };

  const handleApplyBulkClear = async () => {
    if (bulkClearTargets.length === 0) {
      setConfirmBulkClear(false);
      return;
    }

    setClearingBulk(true);
    setFeedback(null);
    try {
      const cleared = await batchUpdatePlayerImageUrls(
        bulkClearTargets.map((player) => ({ player, imageUrl: '' }))
      );
      await refreshCatalog(true);
      setProbeMap((prev) => {
        const copy = { ...prev };
        for (const p of bulkClearTargets) {
          delete copy[p.id];
        }
        return copy;
      });
      setConfirmBulkClear(false);
      setFeedback({
        type: 'success',
        text: `Cleared ${cleared} broken/flagged portrait URL${cleared === 1 ? '' : 's'} back to the heritage monogram fallback.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to clear broken portrait URLs.',
      });
    } finally {
      setClearingBulk(false);
    }
  };

  const handleExportCsv = () => {
    const csv = exportPortraitAuditCsv(allPlayers, probeMap);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    anchor.href = objectUrl;
    anchor.download = `cricketer-bd-portrait-audit-${dateStamp}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(objectUrl);
  };

  // Modal helpers
  const openPortraitEditor = (player: Player, prefillUrl?: string) => {
    const startUrl = prefillUrl !== undefined ? prefillUrl : (player.imageUrl || '').trim();
    setEditingPlayer(player);
    setDraftUrl(startUrl);
    setModalError(null);
    setDraftTesting(false);
    const existingProbe = probeMap[player.id];
    if (existingProbe && existingProbe.url === startUrl) {
      setDraftProbe(existingProbe);
    } else {
      setDraftProbe(null);
    }
  };

  const closePortraitEditor = () => {
    if (savingPortrait) return;
    setEditingPlayer(null);
    setDraftUrl('');
    setDraftProbe(null);
    setModalError(null);
  };

  const draftValidation = useMemo(() => validateSafeImageUrl(draftUrl), [draftUrl]);
  const draftSuggestion = useMemo(() => suggestPortraitUrlFix(draftUrl), [draftUrl]);

  const handleTestDraftUrl = async () => {
    if (draftValidation.reason !== 'ok') return;
    setDraftTesting(true);
    setModalError(null);
    try {
      const result = await probeImageReachability(draftValidation.normalized, 8000, {
        checkCors: true,
      });
      setDraftProbe(result);
    } finally {
      setDraftTesting(false);
    }
  };

  const handleSaveDraftPortrait = async (explicitClear = false) => {
    if (!editingPlayer) return;
    const nextUrl = explicitClear ? '' : draftUrl.trim();
    const check = validateSafeImageUrl(nextUrl);
    if (!check.valid) {
      setModalError(check.message || 'Please enter a valid HTTPS image URL.');
      return;
    }

    setSavingPortrait(true);
    setModalError(null);
    try {
      const savedUrl = await updatePlayerImageUrl(editingPlayer, nextUrl);
      await refreshCatalog(true);

      setProbeMap((prev) => {
        const copy = { ...prev };
        if (!savedUrl) {
          delete copy[editingPlayer.id];
        } else if (draftProbe && draftValidation.normalized === savedUrl) {
          copy[editingPlayer.id] = {
            player: { ...editingPlayer, imageUrl: savedUrl },
            url: savedUrl,
            ...draftProbe,
          };
        } else {
          delete copy[editingPlayer.id];
        }
        return copy;
      });

      setFeedback({
        type: 'success',
        text: savedUrl
          ? `Updated portrait URL for ${editingPlayer.knownAs}.`
          : `Cleared portrait for ${editingPlayer.knownAs} — now uses heritage monogram.`,
      });
      setEditingPlayer(null);
      setDraftUrl('');
      setDraftProbe(null);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Failed to save portrait URL.');
    } finally {
      setSavingPortrait(false);
    }
  };

  const coveragePercent =
    audit.total > 0 ? Math.round((audit.withValidHttps.length / audit.total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Portrait Coverage &amp; Image Health
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded-md bg-slate-100 text-slate-700 border border-slate-200 tabular-nums">
              {allPlayers.length} Tigers
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Audit external photo hosts, verify live reachability and PNG stat-card CORS support, and
            safely repair or update player portraits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={handleRunFullAudit}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${
              probingAll
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-flag-500 text-white hover:bg-flag-600'
            }`}
          >
            {probingAll ? (
              <>
                <X className="w-4 h-4" />
                Stop Scan ({probeProgress.checked}/{probeProgress.total})
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" />
                Run Health &amp; CORS Audit
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Scan Progress Bar */}
      {probingAll && probeProgress.total > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-700">
            <span className="flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-flag-500" />
              Testing live browser reachability, resolution &amp; canvas CORS headers...
            </span>
            <span className="tabular-nums font-mono">
              {probeProgress.checked} / {probeProgress.total} (
              {Math.round((probeProgress.checked / probeProgress.total) * 100)}%)
            </span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-flag-500 transition-all duration-200"
              style={{ width: `${Math.round((probeProgress.checked / probeProgress.total) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm flex items-start justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-slate-50 border-slate-200 text-slate-800'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            ) : feedback.type === 'error' ? (
              <XCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-flag-500 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-current opacity-60 hover:opacity-100"
            aria-label="Dismiss message"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {dataSource === 'static-fallback' && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-900 flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
          <span>
            Firestore is currently using the bundled fallback catalog. Saving any portrait update or
            bulk repair here will automatically create the player record in Firestore.
          </span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-medium">HTTPS Coverage</span>
            <ImageIcon className="w-4 h-4 text-flag-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{coveragePercent}%</p>
          <div className="mt-2 h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-flag-500" style={{ width: `${coveragePercent}%` }} />
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
            {audit.withValidHttps.length} of {audit.total} players
          </p>
        </div>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'missing' ? 'all' : 'missing')}
          className={`text-left bg-white border rounded-xl p-4 transition-colors ${
            statusFilter === 'missing'
              ? 'border-amber-500 ring-2 ring-amber-500/15'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-medium">Missing Photos</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{audit.missing.length}</p>
          <p className="text-[11px] text-slate-500 mt-1">Showing heritage monogram</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'broken' ? 'all' : 'broken')}
          className={`text-left bg-white border rounded-xl p-4 transition-colors ${
            statusFilter === 'broken'
              ? 'border-red-500 ring-2 ring-red-500/15'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-medium">Broken / Unsafe</span>
            <ShieldAlert className="w-4 h-4 text-red-600" />
          </div>
          <p className="text-2xl font-bold text-red-700 tabular-nums">{liveCounts.broken}</p>
          <p className="text-[11px] text-slate-500 mt-1">
            {scannedCount > 0
              ? `${liveCounts.unreachableOnly} dead · ${audit.flagged.length} unsafe`
              : `${audit.flagged.length} unsafe · scan for 404s`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'cors_blocked' ? 'all' : 'cors_blocked')}
          className={`text-left bg-white border rounded-xl p-4 transition-colors ${
            statusFilter === 'cors_blocked'
              ? 'border-amber-500 ring-2 ring-amber-500/15'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-medium">CORS Blocked</span>
            <Globe className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {scannedCount > 0 ? liveCounts.corsBlocked : '—'}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {scannedCount > 0 ? 'Stat cards use monogram' : 'Run live audit to test'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'low_res' ? 'all' : 'low_res')}
          className={`text-left bg-white border rounded-xl p-4 transition-colors ${
            statusFilter === 'low_res'
              ? 'border-amber-500 ring-2 ring-amber-500/15'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-medium">Low Resolution</span>
            <SlidersHorizontal className="w-4 h-4 text-slate-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {scannedCount > 0 ? liveCounts.lowRes : '—'}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Under {LOW_RES_MIN_DIMENSION}×{LOW_RES_MIN_DIMENSION} px
          </p>
        </button>
      </div>

      {/* Division Coverage + External Host Risk Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Division Coverage */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Coverage by Division</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any division to focus portrait curation.
            </p>
            <div className="mt-4 space-y-3.5">
              {divisionCoverage.map((item) => {
                const label =
                  item.division === 'men'
                    ? "Men's International"
                    : item.division === 'women'
                    ? "Women's International"
                    : 'Domestic & Emerging';
                const active = divisionFilter === item.division;
                return (
                  <button
                    key={item.division}
                    type="button"
                    onClick={() =>
                      setDivisionFilter(active ? 'all' : item.division)
                    }
                    className={`w-full text-left p-2.5 -mx-2.5 rounded-lg transition-colors ${
                      active ? 'bg-flag-500/10' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-800">{label}</span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {item.withValidHttps}/{item.total} ({item.percent}%)
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-flag-500 transition-all"
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {item.missing} missing photo{item.missing === 1 ? '' : 's'}
                      {item.flagged > 0 ? ` · ${item.flagged} unsafe` : ''}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500">
            Safe policy: HTTPS-only URLs (max 500 chars), private hosts &amp; placeholders blocked,
            and PNG stat cards require CORS headers.
          </div>
        </div>

        {/* External Host Risk Breakdown */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                External Host Breakdown ({audit.withValidHttps.length} Hosted Portraits)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any domain below to filter the table by host.
              </p>
            </div>
            {hostFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setHostFilter('all')}
                className="text-xs font-medium text-flag-500 hover:underline self-start sm:self-auto"
              >
                Clear host filter
              </button>
            )}
          </div>

          {hostBreakdown.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No external portrait hosts detected yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {hostBreakdown.map((host) => {
                const active = hostFilter === host.hostname;
                let hostOk = 0;
                let hostBroken = 0;
                let hostCorsBlocked = 0;
                for (const p of host.players) {
                  const pr = probeMap[p.id];
                  if (!pr) continue;
                  if (!pr.ok) hostBroken += 1;
                  else {
                    hostOk += 1;
                    if (pr.corsOk === false) hostCorsBlocked += 1;
                  }
                }
                const hostScanned = hostOk + hostBroken;

                return (
                  <button
                    key={host.hostname}
                    type="button"
                    onClick={() => setHostFilter(active ? 'all' : host.hostname)}
                    className={`text-left p-3.5 rounded-xl border transition-all ${
                      active
                        ? 'border-flag-500 bg-flag-500/5 ring-2 ring-flag-500/15'
                        : 'border-slate-200 hover:border-slate-300 bg-slate-50/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-mono font-semibold text-slate-900 truncate">
                          {host.hostname}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{host.label}</p>
                      </div>
                      <span className="px-2 py-0.5 text-xs font-bold bg-white border border-slate-200 rounded-md text-slate-900 tabular-nums shrink-0">
                        {host.count}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {host.corsExpected === 'supported' && (
                        <span className="px-2 py-0.5 text-[10px] font-semibold rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                          CORS Friendly
                        </span>
                      )}
                      {host.corsExpected === 'broken_host' && (
                        <span className="px-2 py-0.5 text-[10px] font-semibold rounded bg-red-50 text-red-700 border border-red-200">
                          Repairable Legacy Host
                        </span>
                      )}
                      {host.corsExpected === 'often_blocked' && (
                        <span className="px-2 py-0.5 text-[10px] font-semibold rounded bg-amber-50 text-amber-800 border border-amber-200">
                          CORS / Hotlink Risk
                        </span>
                      )}
                      {host.corsExpected === 'unknown' && (
                        <span className="px-2 py-0.5 text-[10px] font-semibold rounded bg-slate-100 text-slate-600 border border-slate-200">
                          External HTTPS
                        </span>
                      )}
                      {hostScanned > 0 && (
                        <span className="text-[11px] text-slate-600 font-mono tabular-nums ml-auto">
                          {hostOk} ok · {hostBroken} dead
                          {hostCorsBlocked > 0 ? ` · ${hostCorsBlocked} no-CORS` : ''}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Actionable Bulk Repair Callout (e.g., legacy thumb.wikimedia.org -> upload.wikimedia.org) */}
      {fixableItems.length > 0 && (
        <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-5 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Wrench className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-amber-950">
                  {fixableItems.length} Repairable Portrait URL
                  {fixableItems.length === 1 ? '' : 's'} Detected
                </h2>
                <p className="text-xs text-amber-900 mt-0.5 leading-relaxed">
                  These profiles point to legacy subdomains (such as{' '}
                  <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">
                    thumb.wikimedia.org
                  </code>
                  ) or insecure <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">http://</code>{' '}
                  links that can be rewritten safely to{' '}
                  <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">
                    upload.wikimedia.org
                  </code>{' '}
                  / HTTPS. Test them live first before writing to Firestore.
                </p>
                {testedRepairStats && (
                  <p className="text-xs font-semibold text-emerald-800 mt-1.5">
                    Live verification complete: {testedRepairStats.okCount} of{' '}
                    {testedRepairStats.tested} repaired URLs loaded cleanly (
                    {testedRepairStats.corsReadyCount} CORS-ready for PNG stat cards).
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleTestSuggestedRepairs}
                disabled={testingRepairs || applyingBulkRepair}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-950 bg-white border border-amber-300 rounded-lg hover:bg-amber-100/60 disabled:opacity-50 transition-colors"
              >
                {testingRepairs ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Testing {repairTestProgress.checked}/{repairTestProgress.total}...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Test Repaired URLs First
                  </>
                )}
              </button>

              {!confirmBulkRepair ? (
                <button
                  type="button"
                  onClick={() => setConfirmBulkRepair(true)}
                  disabled={testingRepairs || applyingBulkRepair}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-flag-500 hover:bg-flag-600 rounded-lg disabled:opacity-50 transition-colors"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  Apply Bulk Repair
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2 bg-white border border-amber-300 rounded-lg p-2">
                  {testedRepairStats && testedRepairStats.okCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => handleApplyBulkRepair(true)}
                      disabled={applyingBulkRepair}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-flag-500 hover:bg-flag-600 rounded-md disabled:opacity-50"
                    >
                      {applyingBulkRepair
                        ? 'Applying...'
                        : `Apply ${testedRepairStats.okCount} Verified`}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => handleApplyBulkRepair(false)}
                    disabled={applyingBulkRepair}
                    className="px-3 py-1.5 text-xs font-semibold text-amber-950 bg-amber-100 hover:bg-amber-200 rounded-md disabled:opacity-50"
                  >
                    {applyingBulkRepair ? 'Applying...' : `Apply All ${fixableItems.length}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmBulkRepair(false)}
                    disabled={applyingBulkRepair}
                    className="px-2 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bulk Clear Broken / Flagged URLs Callout */}
      {bulkClearTargets.length > 0 && (
        <div className="bg-red-50/80 border border-red-200 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-red-950">
                {bulkClearTargets.length} Broken or Flagged Portrait URL
                {bulkClearTargets.length === 1 ? '' : 's'}
              </h2>
              <p className="text-xs text-red-800 mt-0.5">
                Clear dead or unsafe URLs so these players render the crisp heritage monogram until
                verified photos are added.
              </p>
            </div>
          </div>

          {!confirmBulkClear ? (
            <button
              type="button"
              onClick={() => setConfirmBulkClear(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors shrink-0 self-start sm:self-auto"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear {bulkClearTargets.length} to Monogram
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleApplyBulkClear}
                disabled={clearingBulk}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50"
              >
                {clearingBulk ? 'Clearing...' : `Confirm Clear (${bulkClearTargets.length})`}
              </button>
              <button
                type="button"
                onClick={() => setConfirmBulkClear(false)}
                disabled={clearingBulk}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Directory Table Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Filter Toolbar */}
        <div className="p-4 border-b border-slate-200 space-y-3">
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Players', count: allPlayers.length },
                { id: 'missing', label: 'Missing Photo', count: audit.missing.length },
                { id: 'repairable', label: 'Repairable', count: fixableItems.length },
                { id: 'broken', label: 'Broken / Unsafe', count: liveCounts.broken },
                { id: 'cors_blocked', label: 'CORS Blocked', count: liveCounts.corsBlocked },
                { id: 'low_res', label: 'Low Res', count: liveCounts.lowRes },
                { id: 'healthy', label: 'Healthy', count: liveCounts.healthy },
              ] as Array<{ id: StatusFilter; label: string; count: number }>
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-flag-500 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-white/80' : 'text-slate-500'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search + Selects */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search player name, Bengali name, district, or host..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-flag-500"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={divisionFilter}
                onChange={(e) => setDivisionFilter(e.target.value as DivisionFilter)}
                aria-label="Filter by division"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-flag-500"
              >
                <option value="all">All Divisions</option>
                <option value="men">Men&apos;s International</option>
                <option value="women">Women&apos;s International</option>
                <option value="domestic">Domestic &amp; Emerging</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={hostFilter}
                onChange={(e) => setHostFilter(e.target.value)}
                aria-label="Filter by external host"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-flag-500"
              >
                <option value="all">All Hosts</option>
                <option value="none">No Photo (Monogram)</option>
                {hostBreakdown.map((h) => (
                  <option key={h.hostname} value={h.hostname}>
                    {h.hostname} ({h.count})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Player</th>
                <th className="py-3 px-4">Host &amp; Specs</th>
                <th className="py-3 px-4">Health &amp; Stat-Card CORS</th>
                <th className="py-3 px-4 text-right">Safe Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {pagePlayers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 px-4 text-center text-slate-500">
                    No players match the current portrait filters.
                  </td>
                </tr>
              ) : (
                pagePlayers.map((player) => {
                  const rawUrl = (player.imageUrl || '').trim();
                  const validation = validateSafeImageUrl(rawUrl);
                  const hostProfile = classifyPortraitHost(rawUrl);
                  const probe = probeMap[player.id];
                  const fix = suggestPortraitUrlFix(rawUrl);
                  const isSingleProbing = singleProbingId === player.id;

                  return (
                    <tr key={player.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Player Column */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <PlayerAvatar
                            name={player.knownAs}
                            imageUrl={player.imageUrl}
                            size="sm"
                            className="shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">{player.knownAs}</p>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                              <span className="capitalize">{player.division || 'men'}</span>
                              <span>·</span>
                              <span className="truncate">{player.role}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Host & Specs */}
                      <td className="py-3 px-4">
                        {validation.reason === 'empty' ? (
                          <span className="text-xs text-slate-400">No external URL</span>
                        ) : (
                          <div className="space-y-1 max-w-[260px]">
                            <p className="text-xs font-mono font-medium text-slate-800 truncate">
                              {hostProfile.hostname || 'Invalid host'}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 tabular-nums">
                              {probe?.width && probe?.height ? (
                                <span>
                                  {probe.width}×{probe.height}px
                                </span>
                              ) : (
                                <span>{hostProfile.label}</span>
                              )}
                              {probe?.latencyMs ? <span>· {probe.latencyMs}ms</span> : null}
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Health & CORS Badges */}
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {validation.reason === 'empty' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                              Monogram Fallback
                            </span>
                          )}

                          {validation.reason !== 'empty' && !validation.valid && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                              <XCircle className="w-3.5 h-3.5" />
                              Unsafe ({validation.reason})
                            </span>
                          )}

                          {validation.reason === 'ok' && !probe && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
                              Not Scanned
                            </span>
                          )}

                          {validation.reason === 'ok' && probe && !probe.ok && (
                            <span
                              title={probe.error}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-red-50 text-red-700 border border-red-200"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Unreachable / Broken
                            </span>
                          )}

                          {validation.reason === 'ok' && probe && probe.ok && (
                            <>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Reachable
                              </span>
                              {probe.corsOk === true && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-emerald-50/70 text-emerald-800 border border-emerald-200">
                                  CORS Ready
                                </span>
                              )}
                              {probe.corsOk === false && (
                                <span
                                  title="Displays on pages, but canvas PNG stat card export falls back to monogram"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200"
                                >
                                  CORS Blocked
                                </span>
                              )}
                              {probe.lowRes && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                  Low Res
                                </span>
                              )}
                            </>
                          )}

                          {fix && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                              <Wrench className="w-3 h-3" />
                              Fix Available
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {fix && (
                            <button
                              type="button"
                              onClick={() => openPortraitEditor(player, fix.suggestedUrl)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg transition-colors"
                              title={fix.reason}
                            >
                              <Wrench className="w-3.5 h-3.5" />
                              Preview Fix
                            </button>
                          )}

                          {validation.reason === 'ok' && (
                            <button
                              type="button"
                              onClick={() => handleProbeSinglePlayer(player)}
                              disabled={isSingleProbing}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg disabled:opacity-50 transition-colors"
                              title="Test live reachability & CORS"
                            >
                              <RefreshCw
                                className={`w-3.5 h-3.5 ${isSingleProbing ? 'animate-spin' : ''}`}
                              />
                              Test
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openPortraitEditor(player)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-flag-500 hover:bg-flag-600 rounded-lg transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            {rawUrl ? 'Manage' : 'Add Photo'}
                          </button>

                          <Link
                            to={`/admin/players?edit=${encodeURIComponent(player.id)}`}
                            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
                            title="Open full player profile editor"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
          <span className="tabular-nums">
            Showing{' '}
            <strong>
              {filteredPlayers.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filteredPlayers.length)}
            </strong>{' '}
            of <strong>{filteredPlayers.length}</strong> matching players
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <span className="font-mono tabular-nums px-1">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Safe Portrait Editor Modal */}
      {editingPlayer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={closePortraitEditor}
          />
          <div className="relative w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden z-10">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-900 truncate">
                  Safe Portrait Manager — {editingPlayer.knownAs}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verify HTTPS validity, image resolution, and PNG stat-card CORS before saving.
                </p>
              </div>
              <button
                type="button"
                onClick={closePortraitEditor}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {/* Live Avatar & Health Preview */}
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <PlayerAvatar
                  name={editingPlayer.knownAs}
                  imageUrl={draftValidation.reason === 'ok' ? draftValidation.normalized : undefined}
                  size="xl"
                  className="shrink-0"
                />

                <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
                  <p className="text-sm font-bold text-slate-900">{editingPlayer.knownAs}</p>
                  <p className="text-xs text-slate-500">
                    {editingPlayer.role} · {editingPlayer.district}
                  </p>

                  <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 pt-1">
                    {draftValidation.reason === 'empty' && (
                      <span className="px-2 py-0.5 text-xs font-medium rounded bg-white border border-slate-200 text-slate-700">
                        Heritage Monogram Fallback
                      </span>
                    )}
                    {draftValidation.reason === 'ok' && (
                      <span className="px-2 py-0.5 text-xs font-semibold rounded bg-emerald-50 border border-emerald-200 text-emerald-700">
                        Valid HTTPS ({draftValidation.hostname})
                      </span>
                    )}
                    {!draftValidation.valid && (
                      <span className="px-2 py-0.5 text-xs font-semibold rounded bg-red-50 border border-red-200 text-red-700">
                        Blocked ({draftValidation.reason})
                      </span>
                    )}
                  </div>

                  {draftProbe && (
                    <div className="pt-1 text-xs space-y-1">
                      {draftProbe.ok ? (
                        <div className="space-y-1">
                          <p className="font-medium text-emerald-700 flex items-center justify-center sm:justify-start gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            Loaded cleanly ({draftProbe.width}×{draftProbe.height}px
                            {draftProbe.latencyMs ? `, ${draftProbe.latencyMs}ms` : ''})
                          </p>
                          <p
                            className={`text-[11px] ${
                              draftProbe.corsOk ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {draftProbe.corsOk
                              ? 'Canvas CORS enabled — portrait renders on downloadable PNG stat cards.'
                              : 'Canvas CORS blocked — displays on site, but PNG stat cards fall back to monogram.'}
                          </p>
                          {draftProbe.lowRes && (
                            <p className="text-[11px] text-amber-700">
                              Warning: Resolution is below {LOW_RES_MIN_DIMENSION}×
                              {LOW_RES_MIN_DIMENSION}px and may look blurry.
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="font-medium text-red-700 flex items-center justify-center sm:justify-start gap-1.5">
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                          {draftProbe.error || 'Could not load image from this URL.'}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* URL Input */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="portrait-url-input"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Portrait HTTPS URL
                  </label>
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      draftUrl.trim().length > 500 ? 'text-red-600 font-semibold' : 'text-slate-400'
                    }`}
                  >
                    {draftUrl.trim().length}/500
                  </span>
                </div>

                <input
                  id="portrait-url-input"
                  type="url"
                  value={draftUrl}
                  onChange={(e) => {
                    setDraftUrl(e.target.value);
                    setDraftProbe(null);
                    setModalError(null);
                  }}
                  placeholder="https://upload.wikimedia.org/wikipedia/commons/..."
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-flag-500"
                />

                {!draftValidation.valid && draftValidation.message && (
                  <p className="text-xs text-red-600 font-medium">{draftValidation.message}</p>
                )}

                {draftSuggestion && (
                  <div className="flex items-center justify-between gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-amber-950">
                        Suggested URL Repair
                      </p>
                      <p className="text-[11px] text-amber-800 truncate">
                        {draftSuggestion.reason}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftUrl(draftSuggestion.suggestedUrl);
                        setDraftProbe(null);
                      }}
                      className="px-2.5 py-1.5 text-xs font-semibold text-amber-950 bg-amber-200 hover:bg-amber-300 rounded-md shrink-0"
                    >
                      Use Suggested URL
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleTestDraftUrl}
                    disabled={draftValidation.reason !== 'ok' || draftTesting}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-40 transition-colors"
                  >
                    {draftTesting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Testing Live &amp; CORS...
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5 text-flag-500" />
                        Test Reachability &amp; CORS
                      </>
                    )}
                  </button>

                  <a
                    href={`https://commons.wikimedia.org/w/index.php?search=${encodeURIComponent(
                      `${editingPlayer.fullName || editingPlayer.knownAs} cricket`
                    )}&title=Special:MediaSearch&go=Go&type=image`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-flag-500 hover:underline"
                  >
                    Find CC Photo on Wikimedia Commons
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {modalError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 font-medium">
                  {modalError}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                {(editingPlayer.imageUrl || '').trim() !== '' && (
                  <button
                    type="button"
                    onClick={() => handleSaveDraftPortrait(true)}
                    disabled={savingPortrait}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear to Monogram
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={closePortraitEditor}
                  disabled={savingPortrait}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveDraftPortrait(false)}
                  disabled={savingPortrait || !draftValidation.valid}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-flag-500 hover:bg-flag-600 rounded-lg disabled:opacity-50 transition-colors"
                >
                  {savingPortrait ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save Portrait'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
