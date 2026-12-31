import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Database,
  Download,
  CheckCircle2,
  AlertCircle,
  Shield,
  Eye,
  Image as ImageIcon,
  RefreshCw,
  AlertTriangle,
  ExternalLink,
  Eraser,
  Activity,
  Rocket,
  Lock,
  Network,
  BellRing,
} from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { BOOTSTRAPPED_ADMIN_EMAIL, useAuth } from '../../contexts/AuthContext';
import firebaseConfig from '../../../firebase-applet-config.json';
import {
  SyncMode,
  SyncPlan,
  clearPlayersImageUrls,
  previewFirestoreSync,
  seedFirestoreFromStaticJson,
} from '../../services/firestoreData';
import {
  ImageProbeResult,
  auditPlayersMedia,
  runBatchImageProbe,
} from '../../utils/mediaValidation';
import {
  SystemHealthReport,
  clearRecoverableCaches,
  runSystemHealthCheck,
} from '../../services/healthCheck';
import AdminAuditLogViewer from '../../components/admin/AdminAuditLogViewer';
import AdminRbacManager from '../../components/admin/AdminRbacManager';
import AdminIpWhitelistManager from '../../components/admin/AdminIpWhitelistManager';
import AdminSecurityAlertsManager from '../../components/admin/AdminSecurityAlertsManager';
import AdminSwStoragePanel from '../../components/admin/AdminSwStoragePanel';
import AdminLiveScoresTester from '../../components/admin/AdminLiveScoresTester';
import AdminTelemetryRetentionPanel from '../../components/admin/AdminTelemetryRetentionPanel';
import AdminQuotaWebhookPanel from '../../components/admin/AdminQuotaWebhookPanel';
import { ROLE_META } from '../../utils/rbac';

function formatSyncError(err: unknown, fallback: string): string {
  let msg = err instanceof Error ? err.message : fallback;
  try {
    const parsed = JSON.parse(msg) as { error?: string; operationType?: string; path?: string };
    if (parsed?.error) {
      msg = `${parsed.error}${parsed.path ? ` (${parsed.operationType || 'write'} ${parsed.path})` : ''}`;
    }
  } catch {
    // keep raw message
  }
  return msg;
}

const SYNC_MODE_META: Record<
  SyncMode,
  { label: string; badge: string; desc: string }
> = {
  add_missing: {
    label: 'Add Missing Only',
    badge: 'Safe Default',
    desc: 'Only inserts bundled JSON records not yet in Firestore. Preserves 100% of your edits, stats, and portraits.',
  },
  merge_safe: {
    label: 'Enrich Blank Fields',
    badge: 'Non-Destructive',
    desc: 'Adds new records and fills only empty fields (missing Bengali bios, divisions, awards, or missing photos). Never overwrites existing values.',
  },
  overwrite: {
    label: 'Full Reset from JSON',
    badge: 'Destructive',
    desc: 'Replaces existing Firestore documents with bundled JSON values. Requires confirmation before writing.',
  },
};

type SettingsTabId =
  | 'rbac'
  | 'ip-whitelist'
  | 'security-alerts'
  | 'audit-log'
  | 'data-tools'
  | 'health';

export default function AdminSettingsPage() {
  const { user, isAdmin, adminRecord, hasPermission } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const canManageRbac = hasPermission('manage_rbac');
  const canManageData = hasPermission('manage_data_tools');
  const canViewAudit = hasPermission('view_audit_logs');
  const canViewAnalytics = hasPermission('view_analytics');

  const tabs = useMemo(() => {
    const items: Array<{
      id: SettingsTabId;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
    }> = [];
    if (canManageRbac) {
      items.push(
        { id: 'rbac', label: 'Roles & RBAC', icon: Shield },
        { id: 'ip-whitelist', label: 'IP Whitelist', icon: Network },
        { id: 'security-alerts', label: 'Alerts & Webhooks', icon: BellRing }
      );
    }
    if (canViewAudit) {
      items.push({ id: 'audit-log', label: 'Audit Log', icon: Activity });
    }
    if (canManageData) {
      items.push(
        { id: 'data-tools', label: 'Data & Media', icon: Database },
        { id: 'health', label: 'Health & Launch', icon: Rocket }
      );
    }
    return items;
  }, [canManageRbac, canViewAudit, canManageData]);

  const activeTab: SettingsTabId | null = useMemo(() => {
    if (tabs.length === 0) return null;
    const rawHash = location.hash.replace(/^#/, '').trim();
    const matched = tabs.find((t) => t.id === rawHash);
    return matched ? matched.id : tabs[0].id;
  }, [tabs, location.hash]);

  const handleSelectTab = (tabId: SettingsTabId) => {
    if (location.hash === `#${tabId}`) return;
    navigate({ pathname: location.pathname, search: location.search, hash: tabId }, { replace: true });
  };
  const {
    allPlayers: players,
    captains,
    eras,
    milestones,
    tournaments,
    quizQuestions,
    dataSource,
    catalogVersion,
    refreshCatalog,
  } = useData();

  // Sync & Diff state
  const [syncMode, setSyncMode] = useState<SyncMode>('add_missing');
  const [preservePortraits, setPreservePortraits] = useState(true);
  const [previewing, setPreviewing] = useState(false);
  const [syncPlan, setSyncPlan] = useState<SyncPlan | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [confirmOverwriteOpen, setConfirmOverwriteOpen] = useState(false);

  // Media Audit state
  const [probing, setProbing] = useState(false);
  const [probeProgress, setProbeProgress] = useState<{ checked: number; total: number } | null>(null);
  const [probeResults, setProbeResults] = useState<ImageProbeResult[] | null>(null);
  const [clearingMedia, setClearingMedia] = useState(false);
  const [confirmBulkClearOpen, setConfirmBulkClearOpen] = useState(false);
  const probeAbortRef = useRef<AbortController | null>(null);

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // System Health Diagnostics state
  const [healthReport, setHealthReport] = useState<SystemHealthReport | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const handleRunHealthCheck = async () => {
    setCheckingHealth(true);
    try {
      const report = await runSystemHealthCheck();
      setHealthReport(report);
    } finally {
      setCheckingHealth(false);
    }
  };

  const handleClearDiagnosticsCache = async () => {
    await clearRecoverableCaches({ clearServiceWorkerCaches: true });
    await handleRunHealthCheck();
    setFeedback({
      type: 'ok',
      text: 'Cleared cached catalog and service worker runtime caches. Favorites and offline pins were preserved.',
    });
  };

  useEffect(() => {
    if (activeTab === 'health' && !healthReport && !checkingHealth) {
      void handleRunHealthCheck();
    }
  }, [activeTab, healthReport, checkingHealth]);

  useEffect(() => {
    return () => {
      probeAbortRef.current?.abort();
    };
  }, []);

  const mediaAudit = useMemo(() => auditPlayersMedia(players), [players]);

  const brokenProbes = useMemo(
    () => (probeResults || []).filter((r) => !r.ok),
    [probeResults]
  );

  const mediaIssueRows = useMemo(() => {
    const rows: Array<{
      id: string;
      name: string;
      url: string;
      badge: string;
      detail: string;
    }> = [];
    for (const item of mediaAudit.flagged) {
      const badgeMap: Record<string, string> = {
        insecure_http: 'Insecure HTTP',
        unsafe_scheme: 'Unsafe Scheme',
        placeholder: 'Placeholder URL',
        too_long: 'URL Too Long',
        invalid_url: 'Invalid URL',
      };
      rows.push({
        id: item.player.id,
        name: item.player.fullName,
        url: item.player.imageUrl || '',
        badge: badgeMap[item.validation.reason] || 'Invalid URL',
        detail: item.validation.message || 'Blocked URL',
      });
    }
    for (const broken of brokenProbes) {
      if (rows.some((r) => r.id === broken.player.id)) continue;
      rows.push({
        id: broken.player.id,
        name: broken.player.fullName,
        url: broken.url,
        badge: 'Unreachable / 404',
        detail: broken.error || 'Image failed to load',
      });
    }
    return rows;
  }, [mediaAudit.flagged, brokenProbes]);

  const handlePreviewSync = async () => {
    setPreviewing(true);
    setFeedback(null);
    try {
      const plan = await previewFirestoreSync(syncMode, {
        preserveExistingPortraits: preservePortraits,
      });
      setSyncPlan(plan);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatSyncError(err, 'Failed to preview Firestore sync.'),
      });
    } finally {
      setPreviewing(false);
    }
  };

  const executeSync = async () => {
    setConfirmOverwriteOpen(false);
    setSeeding(true);
    setFeedback(null);
    try {
      const result = await seedFirestoreFromStaticJson(
        (label, cur, total) => {
          setFeedback({ type: 'ok', text: `${label} (${cur}/${total})` });
        },
        syncMode,
        { preserveExistingPortraits: preservePortraits }
      );
      await refreshCatalog(true);
      setSyncPlan(null);
      if (result.created === 0 && result.updated === 0) {
        setFeedback({
          type: 'ok',
          text: `Firestore is already up to date (${result.unchanged} existing records preserved, 0 writes needed).`,
        });
      } else {
        setFeedback({
          type: 'ok',
          text: `Sync complete (${SYNC_MODE_META[result.mode].label}): ${result.created} added, ${result.updated} updated, ${result.unchanged} preserved.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatSyncError(err, 'Failed to sync Firestore.'),
      });
    } finally {
      setSeeding(false);
    }
  };

  const handleRunSyncClick = () => {
    if (syncMode === 'overwrite') {
      setConfirmOverwriteOpen(true);
      return;
    }
    void executeSync();
  };

  const handleStartLiveProbe = async () => {
    if (mediaAudit.withValidHttps.length === 0) {
      setProbeResults([]);
      return;
    }
    probeAbortRef.current?.abort();
    const controller = new AbortController();
    probeAbortRef.current = controller;

    setProbing(true);
    setProbeResults(null);
    setProbeProgress({ checked: 0, total: mediaAudit.withValidHttps.length });

    try {
      const results = await runBatchImageProbe(mediaAudit.withValidHttps, {
        concurrency: 4,
        timeoutMs: 8000,
        signal: controller.signal,
        onProgress: (checked, total) => {
          setProbeProgress({ checked, total });
        },
      });
      if (!controller.signal.aborted) {
        setProbeResults(results);
      }
    } finally {
      if (!controller.signal.aborted) {
        setProbing(false);
        setProbeProgress(null);
      }
    }
  };

  const handleStopProbe = () => {
    probeAbortRef.current?.abort();
    setProbing(false);
    setProbeProgress(null);
  };

  const handleClearSingleImage = async (playerId: string, playerName: string) => {
    setClearingMedia(true);
    setFeedback(null);
    try {
      await clearPlayersImageUrls([playerId]);
      await refreshCatalog(true);
      setProbeResults((prev) =>
        prev ? prev.filter((item) => item.player.id !== playerId) : prev
      );
      setFeedback({
        type: 'ok',
        text: `Cleared broken portrait URL for ${playerName}; profile now uses safe initials avatar.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatSyncError(err, 'Failed to clear portrait URL.'),
      });
    } finally {
      setClearingMedia(false);
    }
  };

  const handleBulkClearBrokenMedia = async () => {
    setConfirmBulkClearOpen(false);
    const ids = mediaIssueRows.map((row) => row.id);
    if (ids.length === 0) return;

    setClearingMedia(true);
    setFeedback(null);
    try {
      const count = await clearPlayersImageUrls(ids);
      await refreshCatalog(true);
      const idSet = new Set(ids);
      setProbeResults((prev) =>
        prev ? prev.filter((item) => !idSet.has(item.player.id)) : prev
      );
      setFeedback({
        type: 'ok',
        text: `Cleared ${count} invalid/broken portrait URL${count === 1 ? '' : 's'}. Affected profiles now use initials avatars.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatSyncError(err, 'Failed to clear broken portrait URLs.'),
      });
    } finally {
      setClearingMedia(false);
    }
  };

  const downloadJson = (filename: string, data: unknown) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Admins &amp; Data Tools</h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage team roles, network access, real-time security alerts, audit logs, catalog sync, and system health.
        </p>
      </div>

      {/* Hash-Synced Underline Tab Navigation */}
      {tabs.length > 0 && (
        <nav
          role="tablist"
          aria-label="Admin settings sections"
          className="border-b border-slate-200 overflow-x-auto -mx-1 px-1"
        >
          <div className="flex items-center gap-1 min-w-max">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`settings-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`settings-panel-${tab.id}`}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-flag-500 text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-flag-500' : 'text-slate-400'}`} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {tabs.length === 0 && (
        <div className="p-6 rounded-xl border border-slate-200 bg-white text-sm text-slate-600">
          Your current admin role does not have access to any settings modules.
        </div>
      )}

      {(!canManageRbac || !canManageData) && tabs.length > 0 && (
        <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-600 flex items-center gap-2">
          <Lock className="w-4 h-4 text-slate-400 shrink-0" />
          <span>
            Signed in as{' '}
            <strong className="text-slate-900">
              {adminRecord ? ROLE_META[adminRecord.role].label : 'Admin'}
            </strong>
            . Only tabs authorized for your role are shown.
          </span>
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

      {/* Role-Based Access Control (RBAC) */}
      {activeTab === 'rbac' && canManageRbac && (
        <div role="tabpanel" id="settings-panel-rbac" aria-labelledby="settings-tab-rbac">
          <AdminRbacManager />
        </div>
      )}

      {/* IP Address Whitelisting Security */}
      {activeTab === 'ip-whitelist' && canManageRbac && (
        <div role="tabpanel" id="settings-panel-ip-whitelist" aria-labelledby="settings-tab-ip-whitelist">
          <AdminIpWhitelistManager />
        </div>
      )}

      {/* Security Alerts & Slack/Discord Webhooks */}
      {activeTab === 'security-alerts' && canManageRbac && (
        <div role="tabpanel" id="settings-panel-security-alerts" aria-labelledby="settings-tab-security-alerts">
          <AdminSecurityAlertsManager />
        </div>
      )}

      {/* Data Sync, Backups & Safe Media Audit */}
      {activeTab === 'data-tools' && canManageData && (
        <div role="tabpanel" id="settings-panel-data-tools" aria-labelledby="settings-tab-data-tools" className="space-y-6">

      {/* Non-Destructive Sync & Backups */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Database className="w-5 h-5 text-flag-500" />
              <h2 className="text-base font-semibold text-slate-900">
                Non-Destructive Firestore Sync
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              Source: <span className="font-mono font-semibold text-slate-900">{dataSource}</span> · v
              {catalogVersion}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(['add_missing', 'merge_safe', 'overwrite'] as SyncMode[]).map((modeKey) => {
              const meta = SYNC_MODE_META[modeKey];
              const active = syncMode === modeKey;
              const isDanger = modeKey === 'overwrite';
              return (
                <button
                  key={modeKey}
                  type="button"
                  onClick={() => {
                    setSyncMode(modeKey);
                    setSyncPlan(null);
                  }}
                  className={`text-left p-3.5 rounded-lg border transition-colors ${
                    active
                      ? isDanger
                        ? 'border-amber-500 bg-amber-50/70'
                        : 'border-flag-500 bg-emerald-50/40'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 mb-1">
                    <span className="text-xs font-bold text-slate-900">{meta.label}</span>
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-semibold rounded ${
                        isDanger
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {meta.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{meta.desc}</p>
                </button>
              );
            })}
          </div>

          {syncMode === 'overwrite' && (
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={preservePortraits}
                onChange={(e) => {
                  setPreservePortraits(e.target.checked);
                  setSyncPlan(null);
                }}
                className="rounded border-slate-300 text-flag-500 focus:ring-flag-500"
              />
              <span>
                Preserve existing valid HTTPS player portraits when bundled JSON has no image URL
              </span>
            </label>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handlePreviewSync}
              disabled={previewing || seeding}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 disabled:opacity-50"
            >
              <Eye className="w-4 h-4" />
              {previewing ? 'Comparing with Firestore...' : 'Preview Changes'}
            </button>
            <button
              type="button"
              onClick={handleRunSyncClick}
              disabled={seeding || previewing}
              className={`inline-flex items-center gap-2 px-4 py-2 text-white text-sm font-medium rounded-lg disabled:opacity-50 ${
                syncMode === 'overwrite'
                  ? 'bg-amber-700 hover:bg-amber-800'
                  : 'bg-flag-500 hover:bg-flag-600'
              }`}
            >
              <Database className="w-4 h-4" />
              {seeding
                ? 'Syncing...'
                : syncMode === 'overwrite'
                  ? 'Reset from JSON...'
                  : `Run ${SYNC_MODE_META[syncMode].label}`}
            </button>
          </div>

          {syncPlan && (
            <div className="border border-slate-200 rounded-lg bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900">
                  Sync Diff Preview — {SYNC_MODE_META[syncPlan.mode].label}
                </span>
                <span className="font-mono text-slate-600 tabular-nums">
                  {syncPlan.totalWrites} Firestore write{syncPlan.totalWrites === 1 ? '' : 's'} queued
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-1.5 text-left font-medium">Collection</th>
                      <th className="py-1.5 text-right font-medium">Add New</th>
                      <th className="py-1.5 text-right font-medium">Safe Update</th>
                      <th className="py-1.5 text-right font-medium">Preserved</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60">
                    {(
                      [
                        { label: 'Players', diff: syncPlan.players },
                        { label: 'Captains', diff: syncPlan.captains },
                        { label: 'Eras', diff: syncPlan.eras },
                        { label: 'Milestones', diff: syncPlan.milestones },
                        { label: 'Tournaments', diff: syncPlan.tournaments },
                        { label: 'Quiz Questions', diff: syncPlan.quiz },
                      ] as const
                    ).map((row) => (
                      <tr key={row.label}>
                        <td className="py-1.5 font-medium text-slate-800">{row.label}</td>
                        <td className="py-1.5 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                          +{row.diff.createCount}
                        </td>
                        <td className="py-1.5 text-right font-mono tabular-nums text-amber-700 font-semibold">
                          ~{row.diff.updateCount}
                        </td>
                        <td className="py-1.5 text-right font-mono tabular-nums text-slate-500">
                          {row.diff.unchangedCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {(syncPlan.players.sampleCreateIds.length > 0 ||
                syncPlan.players.sampleUpdateDetails.length > 0) && (
                <div className="text-[11px] text-slate-600 space-y-1 pt-1 border-t border-slate-200">
                  {syncPlan.players.sampleCreateIds.length > 0 && (
                    <p>
                      <span className="font-semibold text-emerald-800">Sample new players:</span>{' '}
                      <span className="font-mono">
                        {syncPlan.players.sampleCreateIds.join(', ')}
                      </span>
                    </p>
                  )}
                  {syncPlan.players.sampleUpdateDetails.length > 0 && (
                    <p>
                      <span className="font-semibold text-amber-800">Sample updates:</span>{' '}
                      <span className="font-mono">
                        {syncPlan.players.sampleUpdateDetails.join(' · ')}
                      </span>
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Download className="w-5 h-5 text-slate-700" />
            <h2 className="text-base font-semibold text-slate-900">Export JSON Backups</h2>
          </div>
          <p className="text-sm text-slate-600">
            Download clean JSON snapshots of your live catalog ({players.length} players,{' '}
            {captains.length} captains, {eras.length} eras) anytime at zero cost.
          </p>
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'players.json', data: players },
              { label: 'captains.json', data: captains },
              { label: 'eras.json', data: eras },
              { label: 'milestones.json', data: milestones },
              { label: 'tournaments.json', data: tournaments },
              { label: 'quiz.json', data: quizQuestions },
            ].map((item) => (
              <button
                key={item.label}
                onClick={() => downloadJson(item.label, item.data)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                <Download className="w-3.5 h-3.5" />
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Safe Media & Portrait Hygiene Audit */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <ImageIcon className="w-5 h-5 text-flag-500 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Safe Media & Portrait Audit
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Enforces HTTPS-only portrait URLs, flags placeholder or broken external links, and
                cleanly restores initials avatars without leaving orphaned URLs.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/admin/portraits"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-flag-500 bg-flag-500/10 hover:bg-flag-500/15 rounded-lg transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Full Portrait Audit
            </Link>
            {probing ? (
              <button
                type="button"
                onClick={handleStopProbe}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Stop Check ({probeProgress?.checked || 0}/{probeProgress?.total || 0})
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartLiveProbe}
                disabled={mediaAudit.withValidHttps.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Check {mediaAudit.withValidHttps.length} Live Portrait Links
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
            <p className="text-xs text-slate-500">Valid HTTPS Photos</p>
            <p className="text-xl font-bold text-emerald-700 tabular-nums mt-1">
              {mediaAudit.withValidHttps.length}
            </p>
          </div>
          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
            <p className="text-xs text-slate-500">Initials Fallback</p>
            <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
              {mediaAudit.missing.length}
            </p>
          </div>
          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
            <p className="text-xs text-slate-500">Invalid / HTTP URLs</p>
            <p
              className={`text-xl font-bold tabular-nums mt-1 ${
                mediaAudit.flagged.length > 0 ? 'text-amber-700' : 'text-slate-900'
              }`}
            >
              {mediaAudit.flagged.length}
            </p>
          </div>
          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
            <p className="text-xs text-slate-500">Unreachable Links</p>
            <p
              className={`text-xl font-bold tabular-nums mt-1 ${
                brokenProbes.length > 0 ? 'text-red-600' : 'text-slate-900'
              }`}
            >
              {probeResults === null ? 'Not Scanned' : brokenProbes.length}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1.5">
            <p className="text-xs font-semibold text-slate-900">
              Portrait Curation &amp; URL Standards
            </p>
            <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
              <li>
                Use direct <span className="font-mono">https://</span> portraits from verified
                cricket archives or Wikimedia Commons (min <span className="font-mono">200×200px</span>,
                prefer <span className="font-mono">400×400px</span>).
              </li>
              <li>
                Circular frames crop with <span className="font-mono">object-cover object-top</span>{' '}
                to keep faces and caps centered; never link stock placeholders or generic logos.
              </li>
            </ul>
          </div>
          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1.5">
            <p className="text-xs font-semibold text-slate-900">
              Initials &amp; Silhouette Fallback Rules
            </p>
            <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
              <li>
                Missing portraits render a high-contrast (<span className="font-mono">≥4.5:1</span>)
                two-letter monogram over a cricket-stumps silhouette watermark and division-coded
                heritage gradient (Men&apos;s emerald, Women&apos;s crimson/emerald, Domestic slate).
              </li>
              <li>
                Leave <span className="font-mono">imageUrl</span> blank for pre-2000 pioneers or
                unphotographed domestic players, and run <span className="font-semibold">Enrich Blank Fields</span>{' '}
                above to sync new bundled photos into Firestore.
              </li>
            </ul>
          </div>
        </div>

        {mediaIssueRows.length > 0 ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-amber-800 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                {mediaIssueRows.length} portrait URL issue{mediaIssueRows.length === 1 ? '' : 's'}{' '}
                detected
              </p>
              <button
                type="button"
                disabled={clearingMedia}
                onClick={() => setConfirmBulkClearOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50"
              >
                <Eraser className="w-3.5 h-3.5" />
                Clear All Broken ({mediaIssueRows.length})
              </button>
            </div>
            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <th className="py-2 px-3 text-left font-medium">Player</th>
                    <th className="py-2 px-3 text-left font-medium">Issue</th>
                    <th className="py-2 px-3 text-left font-medium">URL</th>
                    <th className="py-2 px-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {mediaIssueRows.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3">
                        <p className="font-semibold text-slate-900">{row.name}</p>
                        <p className="font-mono text-[11px] text-slate-500">{row.id}</p>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="inline-block px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold">
                          {row.badge}
                        </span>
                        <p className="text-[11px] text-slate-500 mt-0.5">{row.detail}</p>
                      </td>
                      <td className="py-2.5 px-3 max-w-xs truncate font-mono text-[11px] text-slate-600">
                        {row.url}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-2">
                        <Link
                          to={`/admin/players?edit=${row.id}`}
                          className="inline-flex items-center gap-1 text-flag-500 font-medium hover:underline"
                        >
                          Edit
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                        <button
                          type="button"
                          disabled={clearingMedia}
                          onClick={() => handleClearSingleImage(row.id, row.name)}
                          className="text-red-600 font-medium hover:underline disabled:opacity-50"
                        >
                          Clear URL
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : probeResults !== null ? (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              All {probeResults.length} HTTPS portrait links loaded successfully with zero syntax
              or reachability issues.
            </span>
          </div>
        ) : null}
      </div>

      {/* Firestore Telemetry Retention Policy */}
      <AdminTelemetryRetentionPanel canExecuteFirestore={canViewAnalytics} />

      {/* Firestore Quota Alert Webhooks (Slack & Discord) */}
      <AdminQuotaWebhookPanel
        canDispatch={canManageRbac}
        onOpenSecurityAlerts={
          canManageRbac ? () => handleSelectTab('security-alerts') : undefined
        }
      />
        </div>
      )}

      {/* System Health & Launch Readiness */}
      {activeTab === 'health' && canManageData && (
        <div role="tabpanel" id="settings-panel-health" aria-labelledby="settings-tab-health" className="space-y-6">
      {/* System Health & Error Recovery */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <Activity className="w-5 h-5 text-flag-500 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                System Health & Error Recovery
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live diagnostics for the Express server, Firestore connection, PWA service worker,
                and local catalog cache.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleRunHealthCheck()}
              disabled={checkingHealth}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-flag-500 rounded-lg hover:bg-flag-600 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />
              {checkingHealth ? 'Checking...' : 'Run Health Check'}
            </button>
            <button
              type="button"
              onClick={() => void handleClearDiagnosticsCache()}
              disabled={checkingHealth}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50"
            >
              <Eraser className="w-3.5 h-3.5" />
              Clear Local Cache
            </button>
          </div>
        </div>

        {healthReport ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">API (/api/health)</p>
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                    healthReport.api.ok
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {healthReport.api.ok ? 'OK' : 'Error'}
                </span>
              </div>
              <p className="text-sm font-bold text-slate-900 tabular-nums">
                {healthReport.api.latencyMs !== null ? `${healthReport.api.latencyMs} ms` : '—'}
              </p>
              <p className="text-[11px] text-slate-500">
                {healthReport.api.ok
                  ? `Live Scores Key: ${healthReport.api.liveScoresConfigured ? 'Configured' : 'Not set'}`
                  : healthReport.api.error || 'Unreachable'}
              </p>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">Firestore Server</p>
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                    healthReport.firestore.ok
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {healthReport.firestore.ok ? 'Connected' : 'Issue'}
                </span>
              </div>
              <p className="text-sm font-bold text-slate-900 tabular-nums">
                {healthReport.firestore.latencyMs !== null
                  ? `${healthReport.firestore.latencyMs} ms`
                  : '—'}
              </p>
              <p className="text-[11px] text-slate-500">
                {healthReport.firestore.ok
                  ? healthReport.firestore.catalogSeeded
                    ? `Catalog v${healthReport.firestore.catalogVersion ?? 0} live`
                    : 'Not seeded yet (fallback active)'
                  : healthReport.firestore.error || 'Offline'}
              </p>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">Local Catalog Cache</p>
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                    healthReport.localCache.hasCachedCatalog
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {healthReport.localCache.hasCachedCatalog ? 'Warm' : 'Empty'}
                </span>
              </div>
              <p className="text-sm font-bold text-slate-900 tabular-nums">
                {healthReport.localCache.hasCachedCatalog
                  ? `${healthReport.localCache.cachedPlayerCount} players`
                  : '0 cached'}
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {healthReport.localCache.hasCachedCatalog
                  ? `v${healthReport.localCache.version ?? 0} · ${healthReport.localCache.approxKb} KB`
                  : 'Using static bundle until synced'}
              </p>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">PWA & Offline</p>
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                    healthReport.pwa.online
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {healthReport.pwa.online ? 'Online' : 'Offline'}
                </span>
              </div>
              <p className="text-sm font-bold text-slate-900">
                {healthReport.pwa.swActive ? 'SW Active' : 'SW Pending'}
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {healthReport.pwa.cacheCount} Cache Storage bucket
                {healthReport.pwa.cacheCount === 1 ? '' : 's'}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500">Running system diagnostics...</p>
        )}
      </div>

      {/* Live Cricket Scores API Tester */}
      <AdminLiveScoresTester />

      {/* Service Worker Storage & Cache Manager */}
      <AdminSwStoragePanel onCacheCleared={() => void handleRunHealthCheck()} />

      {/* Production Deployment & Auth Checklist */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Rocket className="w-5 h-5 text-flag-500 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Production Deployment & Auth Checklist
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live launch readiness checks across authentication, Firestore, media safety, server
                API, and PWA delivery.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono text-slate-500">
            Project: <span className="font-semibold text-slate-800">{firebaseConfig.projectId}</span>
          </span>
        </div>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
          {[
            {
              title: 'Verified Admin Session & RBAC',
              ok: Boolean(user?.emailVerified && isAdmin),
              statusLabel: user?.emailVerified && isAdmin ? 'Verified' : 'Check Auth',
              detail: user
                ? `Signed in as ${user.email} (${adminRecord?.role || 'admin'}). Owner fallback: ${BOOTSTRAPPED_ADMIN_EMAIL}.`
                : 'Sign in with a verified Google admin account.',
            },
            {
              title: 'Firebase Auth Authorized Domain',
              ok: Boolean(firebaseConfig.authDomain),
              statusLabel: 'Action on Custom Domain',
              detail: `Current host: ${typeof window !== 'undefined' ? window.location.hostname : 'localhost'} · Auth domain: ${firebaseConfig.authDomain}. Ensure any custom production domain is listed under Firebase Console → Authentication → Settings → Authorized domains.`,
            },
            {
              title: 'Firestore Catalog Seeded & Versioned',
              ok: dataSource !== 'static-fallback' && catalogVersion > 0,
              statusLabel:
                dataSource !== 'static-fallback' && catalogVersion > 0
                  ? `Live v${catalogVersion}`
                  : 'Needs Initial Sync',
              detail:
                dataSource !== 'static-fallback' && catalogVersion > 0
                  ? `Public clients load ${players.length} players from Firestore with versioned local caching.`
                  : 'Run "Add Missing Only" sync above to publish the static JSON catalog into Firestore.',
            },
            {
              title: 'HTTPS Portrait Media Hygiene',
              ok: mediaAudit.flagged.length === 0,
              statusLabel:
                mediaAudit.flagged.length === 0
                  ? 'Clean'
                  : `${mediaAudit.flagged.length} Flagged`,
              detail:
                mediaAudit.flagged.length === 0
                  ? `${mediaAudit.withValidHttps.length} verified HTTPS portraits and ${mediaAudit.missing.length} clean initials fallbacks.`
                  : 'Clear flagged non-HTTPS or placeholder URLs in the Safe Media Audit above.',
            },
            {
              title: 'Server Health Endpoint (/api/health)',
              ok: Boolean(healthReport?.api.ok),
              statusLabel: healthReport?.api.ok ? 'Online' : 'Pending Check',
              detail: healthReport?.api.ok
                ? `Responding in ${healthReport.api.latencyMs ?? 0} ms (${healthReport.api.environment}).`
                : 'Run Health Check above to verify the Express server response.',
            },
            {
              title: 'PWA Offline Reading & Service Worker',
              ok: Boolean(healthReport?.pwa.swActive),
              statusLabel: healthReport?.pwa.swActive ? 'Active' : 'Registering',
              detail: `Web App Manifest, 192px/512px/maskable PNG icons, and offline reading shelf active on ${typeof window !== 'undefined' ? window.location.protocol : 'https:'}// origins.`,
            },
            {
              title: 'Live Cricket Scores Secret (CRICAPI_KEY)',
              ok: Boolean(healthReport?.api.liveScoresConfigured),
              statusLabel: healthReport?.api.liveScoresConfigured ? 'Configured' : 'Optional',
              detail: healthReport?.api.liveScoresConfigured
                ? 'Server-side CRICAPI_KEY secret is set; /api/live-scores uses /v1/currentMatches with 15m caching (100 hits/day free tier friendly).'
                : 'Optional: Add CRICAPI_KEY in AI Studio Secrets or Vercel Environment Variables to enable live match scores.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-slate-900">{item.title}</p>
                <p className="text-xs text-slate-500 leading-relaxed">{item.detail}</p>
              </div>
              <span
                className={`self-start sm:self-center shrink-0 px-2.5 py-1 text-[11px] font-semibold rounded-md ${
                  item.ok
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {item.statusLabel}
              </span>
            </div>
          ))}
        </div>
      </div>
        </div>
      )}

      {/* Immutable Admin Activity Audit Log */}
      {activeTab === 'audit-log' && canViewAudit && (
        <div role="tabpanel" id="settings-panel-audit-log" aria-labelledby="settings-tab-audit-log">
          <AdminAuditLogViewer />
        </div>
      )}

      {/* Confirm Overwrite Sync Modal */}
      {confirmOverwriteOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-amber-700">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-lg font-bold text-slate-900">Confirm Full JSON Reset</h3>
            </div>
            <p className="text-sm text-slate-600">
              This will overwrite existing Firestore documents with values from the bundled static
              JSON files.
              {preservePortraits
                ? ' Existing valid HTTPS portraits will be kept if the JSON lacks a photo.'
                : ' Custom portraits missing from JSON will also be cleared.'}
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOverwriteOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void executeSync()}
                className="px-4 py-2 text-sm font-medium text-white bg-amber-700 rounded-lg hover:bg-amber-800"
              >
                Confirm Overwrite Sync
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Bulk Clear Broken Media Modal */}
      {confirmBulkClearOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Clear Broken Portrait URLs</h3>
            <p className="text-sm text-slate-600">
              Remove <strong>{mediaIssueRows.length}</strong> invalid or unreachable{' '}
              <span className="font-mono text-xs">imageUrl</span> value
              {mediaIssueRows.length === 1 ? '' : 's'} from Firestore? Affected player cards will
              cleanly display initials avatars instead.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmBulkClearOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleBulkClearBrokenMedia()}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700"
              >
                Clear {mediaIssueRows.length} URL{mediaIssueRows.length === 1 ? '' : 's'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
