import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Fingerprint,
  Globe,
  HelpCircle,
  History,
  Loader2,
  Monitor,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import {
  AdminAuditLogRecord,
  AuditAction,
  AuditActorRole,
  AuditDateRange,
  AuditDeviceType,
  AuditResourceType,
  fetchAdminAuditLogsPage,
  fetchAllAdminAuditLogs,
  fetchLatestAuditLogId,
} from '../../services/auditLog';
import { warmAuditClientContext } from '../../services/clientContext';
import AdminAuditCharts from './AdminAuditCharts';

const ACTION_META: Record<AuditAction, { label: string; className: string }> = {
  create: { label: 'Create', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  update: { label: 'Update', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  delete: { label: 'Delete', className: 'bg-red-50 text-red-700 border-red-200' },
  moderate: { label: 'Moderate', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  pin: { label: 'Pin', className: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  unpin: { label: 'Unpin', className: 'bg-slate-100 text-slate-700 border-slate-200' },
  sync: { label: 'JSON Sync', className: 'bg-purple-50 text-purple-700 border-purple-200' },
  grant_admin: { label: 'Grant Admin', className: 'bg-emerald-50 text-emerald-800 border-emerald-300' },
  revoke_admin: { label: 'Revoke Admin', className: 'bg-red-50 text-red-800 border-red-300' },
};

const RESOURCE_LABELS: Record<AuditResourceType, string> = {
  player: 'Player',
  captain: 'Captain',
  era: 'Era',
  milestone: 'Milestone',
  tournament: 'Tournament',
  fixture: 'Fixture',
  trophy: 'Trophy',
  match: 'Scorecard',
  debate: 'Debate',
  quiz: 'Quiz',
  correction: 'Correction',
  community: 'Community',
  admin: 'Admin RBAC',
  system: 'System',
};

const ROLE_LABELS: Record<AuditActorRole, string> = {
  super_admin: 'Super Admin',
  editor: 'Editor',
  captain: 'Captain',
  moderator: 'Moderator',
};

function toMs(ts: AdminAuditLogRecord['createdAt']): number {
  if (!ts) return 0;
  if (ts instanceof Date) return ts.getTime();
  if (
    typeof ts === 'object' &&
    'toMillis' in ts &&
    typeof (ts as { toMillis: () => number }).toMillis === 'function'
  ) {
    try {
      return (ts as { toMillis: () => number }).toMillis();
    } catch {
      return 0;
    }
  }
  return 0;
}

function formatTimestamp(ms: number): string {
  if (!ms) return 'Just now';
  return new Date(ms).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatRelative(ms: number): string {
  if (!ms) return 'Just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

type DatePreset = 'all' | 'today' | '24h' | '7d' | '30d' | 'custom';
type SearchScope = 'all' | 'summary' | 'actor' | 'resource' | 'security';

function toDateInputString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseStartOfDay(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

function parseEndOfDay(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 23, 59, 59, 999);
}

function renderDeviceIcon(deviceType?: AuditDeviceType) {
  if (deviceType === 'mobile') return <Smartphone className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
  if (deviceType === 'tablet') return <Tablet className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
  return <Monitor className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
}

function formatDeviceTypeLabel(deviceType?: AuditDeviceType): string {
  if (deviceType === 'mobile') return 'Mobile';
  if (deviceType === 'tablet') return 'Tablet';
  if (deviceType === 'desktop') return 'Desktop';
  return 'Unknown';
}

interface ParsedSearchToken {
  negated: boolean;
  field?: 'actor' | 'role' | 'action' | 'resource' | 'id' | 'ip' | 'geo' | 'device';
  term: string;
}

function parseAdvancedQuery(raw: string): ParsedSearchToken[] {
  const tokens: ParsedSearchToken[] = [];
  const regex = /(-)?(?:(actor|role|action|resource|id|ip|geo|device):)?(?:"([^"]+)"|(\S+))/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(raw)) !== null) {
    const term = (match[3] || match[4] || '').trim().toLowerCase();
    if (!term) continue;
    tokens.push({
      negated: Boolean(match[1]),
      field: match[2]
        ? (match[2].toLowerCase() as ParsedSearchToken['field'])
        : undefined,
      term,
    });
  }
  return tokens;
}

function matchesAdvancedQuery(
  row: AdminAuditLogRecord,
  tokens: ParsedSearchToken[],
  scope: SearchScope
): boolean {
  if (tokens.length === 0) return true;

  const actorText = `${row.actorName || ''} ${row.actorEmail} ${row.actorUid}`.toLowerCase();
  const roleText = `${row.actorRole || ''} ${row.actorRole ? ROLE_LABELS[row.actorRole] : ''}`.toLowerCase();
  const actionText = `${row.action} ${ACTION_META[row.action]?.label || ''}`.toLowerCase();
  const resourceText = `${row.resourceType} ${RESOURCE_LABELS[row.resourceType] || ''}`.toLowerCase();
  const idText = `${row.resourceId || ''} ${row.resourceLabel || ''} ${row.id}`.toLowerCase();
  const summaryText = `${row.summary} ${row.details || ''}`.toLowerCase();
  const ipText = `${row.ipAddress || ''}`.toLowerCase();
  const geoText = `${row.geoLocation || ''} ${row.geoCountryCode || ''} ${row.geoIsp || ''}`.toLowerCase();
  const deviceText = `${row.deviceLabel || ''} ${row.deviceFingerprint || ''} ${row.deviceType || ''} ${row.deviceTimezone || ''}`.toLowerCase();
  const securityText = `${ipText} ${geoText} ${deviceText}`;

  const scopedHaystack =
    scope === 'actor'
      ? actorText
      : scope === 'summary'
        ? summaryText
        : scope === 'resource'
          ? `${resourceText} ${idText}`
          : scope === 'security'
            ? securityText
            : `${actorText} ${roleText} ${actionText} ${resourceText} ${idText} ${summaryText} ${securityText}`;

  for (const token of tokens) {
    let target = scopedHaystack;
    if (token.field === 'actor') target = actorText;
    else if (token.field === 'role') target = roleText;
    else if (token.field === 'action') target = actionText;
    else if (token.field === 'resource') target = resourceText;
    else if (token.field === 'id') target = idText;
    else if (token.field === 'ip') target = ipText;
    else if (token.field === 'geo') target = geoText;
    else if (token.field === 'device') target = deviceText;

    const hit = target.includes(token.term);
    if (token.negated ? hit : !hit) return false;
  }
  return true;
}

export default function AdminAuditLogViewer() {
  const [logs, setLogs] = useState<AdminAuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [pageCursor, setPageCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [hasNewRemoteEntries, setHasNewRemoteEntries] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fetchLimit, setFetchLimit] = useState<100 | 250>(100);
  const lastFetchedAtRef = useRef<number>(0);
  const latestLogIdRef = useRef<string | null>(null);

  const [search, setSearch] = useState('');
  const [searchScope, setSearchScope] = useState<SearchScope>('all');
  const [searchHelpOpen, setSearchHelpOpen] = useState(false);
  const [actionFilter, setActionFilter] = useState<'all' | AuditAction>('all');
  const [resourceFilter, setResourceFilter] = useState<'all' | AuditResourceType>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | AuditActorRole>('all');
  const [actorFilter, setActorFilter] = useState<string>('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedFpId, setCopiedFpId] = useState<string | null>(null);

  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<number | null>(null);
  const [exportNotice, setExportNotice] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    warmAuditClientContext();
  }, []);

  const handleCopyFingerprint = (e: React.MouseEvent, rowId: string, fp: string) => {
    e.stopPropagation();
    if (!navigator?.clipboard) return;
    void navigator.clipboard.writeText(fp).then(() => {
      setCopiedFpId(rowId);
      setTimeout(() => {
        setCopiedFpId((curr) => (curr === rowId ? null : curr));
      }, 1600);
    });
  };

  useEffect(() => {
    if (!exportMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(event.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [exportMenuOpen]);

  const dateRangeInvalid = Boolean(fromDate && toDate && fromDate > toDate);

  const effectiveDateRange = useMemo<AuditDateRange>(() => {
    if (dateRangeInvalid) return {};
    if (datePreset === '24h') {
      return { start: new Date(Date.now() - 86_400_000), end: null };
    }
    const start = fromDate ? parseStartOfDay(fromDate) : null;
    const end = toDate ? parseEndOfDay(toDate) : null;
    return { start, end };
  }, [datePreset, fromDate, toDate, dateRangeInvalid]);

  const applyDatePreset = (preset: DatePreset) => {
    setDatePreset(preset);
    const now = new Date();
    if (preset === 'all') {
      setFromDate('');
      setToDate('');
    } else if (preset === 'today') {
      const todayStr = toDateInputString(now);
      setFromDate(todayStr);
      setToDate(todayStr);
    } else if (preset === '24h') {
      setFromDate('');
      setToDate('');
    } else if (preset === '7d') {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      setFromDate(toDateInputString(start));
      setToDate(toDateInputString(now));
    } else if (preset === '30d') {
      const start = new Date(now);
      start.setDate(start.getDate() - 29);
      setFromDate(toDateInputString(start));
      setToDate(toDateInputString(now));
    }
  };

  const loadLogs = useCallback(async (limitNum: number, range?: AuditDateRange) => {
    setLoading(true);
    setError(null);
    setHasNewRemoteEntries(false);
    try {
      const page = await fetchAdminAuditLogsPage({ pageSize: limitNum, dateRange: range });
      setLogs(page.logs);
      setPageCursor(page.cursor);
      setHasMore(page.hasMore);
      lastFetchedAtRef.current = Date.now();
      latestLogIdRef.current = page.logs.length > 0 ? page.logs[0].id : null;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin audit logs.');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLoadOlder = useCallback(async () => {
    if (!pageCursor || loadingMore || dateRangeInvalid) return;
    setLoadingMore(true);
    setError(null);
    try {
      const nextPage = await fetchAdminAuditLogsPage({
        pageSize: 100,
        dateRange: effectiveDateRange,
        cursor: pageCursor,
      });
      setLogs((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const merged = [...prev];
        for (const item of nextPage.logs) {
          if (!seen.has(item.id)) {
            seen.add(item.id);
            merged.push(item);
          }
        }
        return merged;
      });
      setPageCursor(nextPage.cursor);
      setHasMore(nextPage.hasMore);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load older audit logs.');
    } finally {
      setLoadingMore(false);
    }
  }, [pageCursor, loadingMore, dateRangeInvalid, effectiveDateRange]);

  useEffect(() => {
    if (dateRangeInvalid) return;
    void loadLogs(fetchLimit, effectiveDateRange);
  }, [loadLogs, fetchLimit, effectiveDateRange, dateRangeInvalid]);

  // Lightweight 1-read check when returning to the tab after >60s to surface events from other admin sessions.
  useEffect(() => {
    const onFocus = () => {
      if (loading || loadingMore || dateRangeInvalid) return;
      if (Date.now() - lastFetchedAtRef.current < 60_000) return;
      void fetchLatestAuditLogId().then((latestId) => {
        if (latestId && latestId !== latestLogIdRef.current) {
          setHasNewRemoteEntries(true);
        }
      });
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loading, loadingMore, dateRangeInvalid]);

  const uniqueActors = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of logs) {
      if (!map.has(row.actorEmail)) {
        map.set(row.actorEmail, row.actorName || row.actorEmail);
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [logs]);

  const parsedTokens = useMemo(() => parseAdvancedQuery(search), [search]);

  const filteredLogs = useMemo(() => {
    if (dateRangeInvalid) return [];
    const startMs = effectiveDateRange.start ? effectiveDateRange.start.getTime() : null;
    const endMs = effectiveDateRange.end ? effectiveDateRange.end.getTime() : null;

    return logs.filter((row) => {
      if (actionFilter !== 'all' && row.action !== actionFilter) return false;
      if (resourceFilter !== 'all' && row.resourceType !== resourceFilter) return false;
      if (roleFilter !== 'all' && row.actorRole !== roleFilter) return false;
      if (actorFilter !== 'all' && row.actorEmail !== actorFilter) return false;
      if (startMs !== null || endMs !== null) {
        const ms = toMs(row.createdAt);
        if (ms > 0) {
          if (startMs !== null && ms < startMs) return false;
          if (endMs !== null && ms > endMs) return false;
        }
      }
      return matchesAdvancedQuery(row, parsedTokens, searchScope);
    });
  }, [
    logs,
    actionFilter,
    resourceFilter,
    roleFilter,
    actorFilter,
    effectiveDateRange,
    dateRangeInvalid,
    parsedTokens,
    searchScope,
  ]);

  const stats = useMemo(() => {
    const dayAgo = Date.now() - 86_400_000;
    let last24h = 0;
    let moderationAndRbac = 0;
    const actors = new Set<string>();
    const uniqueIps = new Set<string>();
    const uniqueDevices = new Set<string>();
    for (const row of logs) {
      actors.add(row.actorEmail);
      if (row.ipAddress) uniqueIps.add(row.ipAddress);
      if (row.deviceFingerprint) uniqueDevices.add(row.deviceFingerprint);
      if (toMs(row.createdAt) >= dayAgo) last24h += 1;
      if (
        row.action === 'moderate' ||
        row.action === 'grant_admin' ||
        row.action === 'revoke_admin' ||
        row.action === 'delete'
      ) {
        moderationAndRbac += 1;
      }
    }
    return {
      total: logs.length,
      last24h,
      uniqueActors: actors.size,
      uniqueIps: uniqueIps.size,
      uniqueDevices: uniqueDevices.size,
      moderationAndRbac,
    };
  }, [logs]);

  const actorSecurityCounts = useMemo(() => {
    const ipMap = new Map<string, Set<string>>();
    const deviceMap = new Map<string, Set<string>>();
    for (const row of logs) {
      if (row.ipAddress) {
        if (!ipMap.has(row.actorUid)) ipMap.set(row.actorUid, new Set());
        ipMap.get(row.actorUid)!.add(row.ipAddress);
      }
      if (row.deviceFingerprint) {
        if (!deviceMap.has(row.actorUid)) deviceMap.set(row.actorUid, new Set());
        deviceMap.get(row.actorUid)!.add(row.deviceFingerprint);
      }
    }
    return { ipMap, deviceMap };
  }, [logs]);

  const hasFilters =
    search.trim().length > 0 ||
    searchScope !== 'all' ||
    actionFilter !== 'all' ||
    resourceFilter !== 'all' ||
    roleFilter !== 'all' ||
    actorFilter !== 'all' ||
    datePreset !== 'all' ||
    fromDate !== '' ||
    toDate !== '';

  const resetFilters = () => {
    setSearch('');
    setSearchScope('all');
    setActionFilter('all');
    setResourceFilter('all');
    setRoleFilter('all');
    setActorFilter('all');
    setDatePreset('all');
    setFromDate('');
    setToDate('');
  };

  const triggerCsvDownload = (rows: AdminAuditLogRecord[], scope: 'complete' | 'filtered') => {
    const header = [
      'Log ID',
      'Timestamp (ISO)',
      'Timestamp (Local)',
      'Actor Name',
      'Actor Email',
      'Actor UID',
      'Role',
      'Action',
      'Resource Type',
      'Resource ID',
      'Resource Label',
      'Summary',
      'Details',
      'IP Address',
      'Location',
      'Country Code',
      'ISP / Network',
      'Device',
      'Device Type',
      'Device Fingerprint',
      'Timezone',
    ];
    const lines = [
      header.join(','),
      ...rows.map((row) => {
        const ms = toMs(row.createdAt);
        return [
          row.id,
          ms ? new Date(ms).toISOString() : '',
          formatTimestamp(ms),
          row.actorName || '',
          row.actorEmail,
          row.actorUid,
          row.actorRole ? ROLE_LABELS[row.actorRole] || row.actorRole : '',
          ACTION_META[row.action]?.label || row.action,
          RESOURCE_LABELS[row.resourceType] || row.resourceType,
          row.resourceId || '',
          row.resourceLabel || '',
          row.summary,
          row.details || '',
          row.ipAddress || '',
          row.geoLocation || '',
          row.geoCountryCode || '',
          row.geoIsp || '',
          row.deviceLabel || '',
          row.deviceType || '',
          row.deviceFingerprint || '',
          row.deviceTimezone || '',
        ]
          .map((cell) => escapeCsvCell(String(cell)))
          .join(',');
      }),
    ];
    // Include UTF-8 BOM so Excel renders Bengali characters cleanly.
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cricketerbd-audit-log-${scope}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const triggerJsonDownload = (
    rows: AdminAuditLogRecord[],
    scope: 'complete' | 'filtered',
    truncated = false
  ) => {
    const report = {
      reportType: 'cricketer_bd_admin_audit_log',
      scope,
      exportedAt: new Date().toISOString(),
      totalEntries: rows.length,
      truncated,
      ...(scope === 'filtered'
        ? {
            filters: {
              search: search.trim() || null,
              searchScope,
              action: actionFilter,
              resourceType: resourceFilter,
              role: roleFilter,
              actorEmail: actorFilter,
              datePreset,
              fromDate: fromDate || null,
              toDate: toDate || null,
            },
          }
        : {}),
      entries: rows.map((row) => {
        const ms = toMs(row.createdAt);
        return {
          id: row.id,
          createdAtIso: ms ? new Date(ms).toISOString() : null,
          actorUid: row.actorUid,
          actorEmail: row.actorEmail,
          actorName: row.actorName || null,
          actorRole: row.actorRole || null,
          action: row.action,
          resourceType: row.resourceType,
          resourceId: row.resourceId || null,
          resourceLabel: row.resourceLabel || null,
          summary: row.summary,
          details: row.details || null,
          ipAddress: row.ipAddress || null,
          geoLocation: row.geoLocation || null,
          geoCountryCode: row.geoCountryCode || null,
          geoIsp: row.geoIsp || null,
          deviceLabel: row.deviceLabel || null,
          deviceType: row.deviceType || null,
          deviceFingerprint: row.deviceFingerprint || null,
          deviceTimezone: row.deviceTimezone || null,
        };
      }),
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cricketerbd-audit-log-${scope}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportComplete = async (format: 'csv' | 'json') => {
    setExportMenuOpen(false);
    setExporting(true);
    setExportProgress(0);
    setExportNotice(null);
    try {
      const { logs: fullLogs, truncated } = await fetchAllAdminAuditLogs({
        pageSize: 200,
        maxEntries: 5000,
        onProgress: (count) => setExportProgress(count),
      });
      if (fullLogs.length === 0) {
        setExportNotice({
          type: 'ok',
          text: 'No audit log entries exist yet to export.',
        });
        return;
      }
      if (format === 'csv') {
        triggerCsvDownload(fullLogs, 'complete');
      } else {
        triggerJsonDownload(fullLogs, 'complete', truncated);
      }
      setExportNotice({
        type: 'ok',
        text: truncated
          ? `Exported the newest ${fullLogs.length.toLocaleString()} entries as ${format.toUpperCase()} (reached the 5,000-entry safety cap).`
          : `Exported the complete audit log (${fullLogs.length.toLocaleString()} entries) as ${format.toUpperCase()}.`,
      });
    } catch (err) {
      setExportNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to export complete audit log.',
      });
    } finally {
      setExporting(false);
      setExportProgress(null);
    }
  };

  const handleExportFiltered = (format: 'csv' | 'json') => {
    setExportMenuOpen(false);
    setExportNotice(null);
    if (filteredLogs.length === 0) {
      setExportNotice({
        type: 'ok',
        text: 'No matching entries in the current view to export.',
      });
      return;
    }
    if (format === 'csv') {
      triggerCsvDownload(filteredLogs, 'filtered');
    } else {
      triggerJsonDownload(filteredLogs, 'filtered', false);
    }
    setExportNotice({
      type: 'ok',
      text: `Exported ${filteredLogs.length.toLocaleString()} filtered view entries as ${format.toUpperCase()}.`,
    });
  };

  return (
    <section
      id="audit-log"
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 scroll-mt-6"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-2.5">
          <History className="w-5 h-5 text-flag-500 shrink-0 mt-0.5" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Admin Activity Audit Log
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-3 h-3" />
                Immutable
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Persisted in Firestore across restarts and all admin sessions. Append-only trail of
              edits, moderation actions, vault publishes, spotlight pins, syncs, and role changes.
              Entries cannot be altered or deleted.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void loadLogs(fetchLimit, effectiveDateRange)}
            disabled={loading || exporting || dateRangeInvalid}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <div ref={exportMenuRef} className="relative">
            <button
              type="button"
              disabled={exporting}
              onClick={() => setExportMenuOpen((open) => !open)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-flag-500 rounded-lg hover:bg-flag-600 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {exporting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>
                    Exporting{exportProgress !== null ? ` (${exportProgress})` : '...'}
                  </span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Report</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-80" />
                </>
              )}
            </button>

            {exportMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-60 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-30">
                <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Complete Log (All Pages)
                </p>
                <button
                  type="button"
                  onClick={() => void handleExportComplete('csv')}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-50 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span>Full Audit Log (CSV)</span>
                  <span className="text-[10px] text-slate-400">Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportComplete('json')}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-50 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span>Full Audit Log (JSON)</span>
                  <span className="text-[10px] text-slate-400">Structured</span>
                </button>

                <div className="my-1 border-t border-slate-100" />
                <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Current View ({filteredLogs.length})
                </p>
                <button
                  type="button"
                  disabled={filteredLogs.length === 0}
                  onClick={() => handleExportFiltered('csv')}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Filtered View (CSV)
                </button>
                <button
                  type="button"
                  disabled={filteredLogs.length === 0}
                  onClick={() => handleExportFiltered('json')}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Filtered View (JSON)
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {hasNewRemoteEntries && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border border-sky-200 bg-sky-50 text-xs text-sky-900">
          <span>New activity from another admin session is available in Firestore.</span>
          <button
            type="button"
            onClick={() => void loadLogs(fetchLimit, effectiveDateRange)}
            className="font-semibold text-sky-800 hover:underline whitespace-nowrap cursor-pointer"
          >
            Refresh now
          </button>
        </div>
      )}

      {exportNotice && (
        <div
          className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border text-xs ${
            exportNotice.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span className="flex items-center gap-2">
            {exportNotice.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            {exportNotice.text}
          </span>
          <button
            type="button"
            onClick={() => setExportNotice(null)}
            className="p-0.5 hover:opacity-70 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
          <p className="text-xs text-slate-500">Loaded Events</p>
          <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
            {loading ? '—' : stats.total}
          </p>
        </div>
        <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
          <p className="text-xs text-slate-500">Last 24 Hours</p>
          <p className="text-xl font-bold text-flag-600 tabular-nums mt-1">
            {loading ? '—' : stats.last24h}
          </p>
        </div>
        <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
          <p className="text-xs text-slate-500">Active Actors</p>
          <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
            {loading ? '—' : stats.uniqueActors}
          </p>
          {!loading && (stats.uniqueIps > 0 || stats.uniqueDevices > 0) && (
            <p className="text-[10px] text-slate-500 mt-0.5 tabular-nums">
              {stats.uniqueIps} IP{stats.uniqueIps === 1 ? '' : 's'} · {stats.uniqueDevices}{' '}
              device{stats.uniqueDevices === 1 ? '' : 's'}
            </p>
          )}
        </div>
        <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
          <p className="text-xs text-slate-500">Sensitive / Mod Actions</p>
          <p className="text-xl font-bold text-amber-700 tabular-nums mt-1">
            {loading ? '—' : stats.moderationAndRbac}
          </p>
        </div>
      </div>

      {/* Advanced Search & Date Range Controls */}
      <div className="space-y-3 p-3.5 rounded-xl bg-slate-50/70 border border-slate-200">
        {/* Quick Trace Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-500 mr-1">Quick trace:</span>
          {[
            {
              label: 'All Activity',
              active:
                roleFilter === 'all' &&
                resourceFilter === 'all' &&
                actionFilter === 'all' &&
                datePreset === 'all',
              onClick: () => resetFilters(),
            },
            {
              label: 'Captain Actions',
              active: roleFilter === 'captain',
              onClick: () => {
                setRoleFilter(roleFilter === 'captain' ? 'all' : 'captain');
              },
            },
            {
              label: 'Moderator Actions',
              active: roleFilter === 'moderator',
              onClick: () => {
                setRoleFilter(roleFilter === 'moderator' ? 'all' : 'moderator');
              },
            },
            {
              label: 'Corrections & Polls',
              active: actionFilter === 'moderate',
              onClick: () => {
                setActionFilter(actionFilter === 'moderate' ? 'all' : 'moderate');
              },
            },
            {
              label: 'Vault & Fixtures',
              active:
                resourceFilter === 'fixture' ||
                resourceFilter === 'trophy' ||
                resourceFilter === 'match' ||
                resourceFilter === 'debate',
              onClick: () => {
                setResourceFilter(resourceFilter === 'fixture' ? 'all' : 'fixture');
              },
            },
            {
              label: 'Deletions',
              active: actionFilter === 'delete',
              onClick: () => {
                setActionFilter(actionFilter === 'delete' ? 'all' : 'delete');
              },
            },
          ].map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.onClick}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                chip.active
                  ? 'bg-flag-500 text-white border-flag-500'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Search Input + Field Scope + Syntax Help */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="relative sm:col-span-8 lg:col-span-9">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder='Search... e.g. role:moderator ip:103. geo:dhaka device:fp- -sync'
              className="w-full pl-8 pr-14 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500/30"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchHelpOpen((open) => !open)}
                className={`p-1 rounded cursor-pointer ${
                  searchHelpOpen
                    ? 'text-flag-600 bg-flag-500/10'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
                aria-label="Search syntax help"
                title="Advanced search syntax"
              >
                <HelpCircle className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <select
            value={searchScope}
            onChange={(e) => setSearchScope(e.target.value as SearchScope)}
            className="sm:col-span-4 lg:col-span-3 px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            aria-label="Search scope"
          >
            <option value="all">Search: All Fields</option>
            <option value="summary">Search: Summary &amp; Details</option>
            <option value="actor">Search: Actor (Name/Email/UID)</option>
            <option value="resource">Search: Resource ID &amp; Label</option>
            <option value="security">Search: IP, Geo &amp; Device</option>
          </select>
        </div>

        {searchHelpOpen && (
          <div className="text-[11px] text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-2 flex flex-wrap gap-x-4 gap-y-1">
            <span>
              <code className="font-mono text-slate-800">actor:name</code> match actor
            </span>
            <span>
              <code className="font-mono text-slate-800">role:captain</code> or{' '}
              <code className="font-mono text-slate-800">role:moderator</code>
            </span>
            <span>
              <code className="font-mono text-slate-800">action:delete</code> filter action
            </span>
            <span>
              <code className="font-mono text-slate-800">resource:fixture</code> filter resource
            </span>
            <span>
              <code className="font-mono text-slate-800">id:corr-</code> match ID
            </span>
            <span>
              <code className="font-mono text-slate-800">ip:103.</code> match IP
            </span>
            <span>
              <code className="font-mono text-slate-800">geo:dhaka</code> match location/ISP
            </span>
            <span>
              <code className="font-mono text-slate-800">device:fp-</code> match browser/FP
            </span>
            <span>
              <code className="font-mono text-slate-800">&quot;exact phrase&quot;</code> quoted
              match
            </span>
            <span>
              <code className="font-mono text-slate-800">-sync</code> exclude term
            </span>
          </div>
        )}

        {/* Dropdown Filters */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value as 'all' | AuditAction)}
            className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">All Actions</option>
            {(Object.keys(ACTION_META) as AuditAction[]).map((k) => (
              <option key={k} value={k}>
                {ACTION_META[k].label}
              </option>
            ))}
          </select>

          <select
            value={resourceFilter}
            onChange={(e) => setResourceFilter(e.target.value as 'all' | AuditResourceType)}
            className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">All Resources</option>
            {(Object.keys(RESOURCE_LABELS) as AuditResourceType[]).map((k) => (
              <option key={k} value={k}>
                {RESOURCE_LABELS[k]}
              </option>
            ))}
          </select>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | AuditActorRole)}
            className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">All Roles</option>
            {(Object.keys(ROLE_LABELS) as AuditActorRole[]).map((k) => (
              <option key={k} value={k}>
                {ROLE_LABELS[k]}
              </option>
            ))}
          </select>

          <select
            value={actorFilter}
            onChange={(e) => setActorFilter(e.target.value)}
            className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">All Actors</option>
            {uniqueActors.map(([email, name]) => (
              <option key={email} value={email}>
                {name}
              </option>
            ))}
          </select>
        </div>

        {/* Date Range Filter Row (Server-backed) */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center pt-1 border-t border-slate-200/80">
          <div className="sm:col-span-4 lg:col-span-3 flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={datePreset}
              onChange={(e) => applyDatePreset(e.target.value as DatePreset)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
              aria-label="Date range preset"
            >
              <option value="all">Date: Any Time</option>
              <option value="today">Date: Today</option>
              <option value="24h">Date: Last 24 Hours</option>
              <option value="7d">Date: Last 7 Days</option>
              <option value="30d">Date: Last 30 Days</option>
              <option value="custom">Date: Custom Range</option>
            </select>
          </div>

          <div className="sm:col-span-4 lg:col-span-3 flex items-center gap-2">
            <span className="text-[11px] font-medium text-slate-500 shrink-0">From</span>
            <input
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(e) => {
                setFromDate(e.target.value);
                setDatePreset('custom');
              }}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
              aria-label="Start date"
            />
          </div>

          <div className="sm:col-span-4 lg:col-span-3 flex items-center gap-2">
            <span className="text-[11px] font-medium text-slate-500 shrink-0">To</span>
            <input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => {
                setToDate(e.target.value);
                setDatePreset('custom');
              }}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
              aria-label="End date"
            />
          </div>

          <div className="sm:col-span-12 lg:col-span-3 flex items-center justify-end gap-3 text-[11px]">
            {hasFilters ? (
              <>
                <span className="text-slate-500 tabular-nums">
                  <strong className="text-slate-900">{filteredLogs.length}</strong> / {logs.length}{' '}
                  shown
                </span>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-flag-600 font-semibold hover:underline cursor-pointer whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear all
                </button>
              </>
            ) : (
              <span className="text-slate-400">Filters query Firestore live</span>
            )}
          </div>
        </div>

        {dateRangeInvalid && (
          <p className="text-[11px] font-medium text-red-700 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            The &ldquo;From&rdquo; date must be on or before the &ldquo;To&rdquo; date.
          </p>
        )}
      </div>

      {/* Interactive Summary Charts (Recharts) */}
      <AdminAuditCharts
        logs={filteredLogs}
        loading={loading}
        activeRoleFilter={roleFilter}
        activeActionFilter={actionFilter}
        activeResourceFilter={resourceFilter}
        onToggleRole={(role) => setRoleFilter((prev) => (prev === role ? 'all' : role))}
        onToggleAction={(action) => setActionFilter((prev) => (prev === action ? 'all' : action))}
        onToggleResource={(resource) =>
          setResourceFilter((prev) => (prev === resource ? 'all' : resource))
        }
      />

      {/* Error State */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Table */}
      <div className="border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
            <tr>
              <th className="py-2.5 px-3 w-8" aria-label="Expand" />
              <th className="py-2.5 px-3 whitespace-nowrap">When</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Actor</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Action</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Resource</th>
              <th className="py-2.5 px-3 whitespace-nowrap">IP &amp; Location</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Device &amp; Fingerprint</th>
              <th className="py-2.5 px-3">Summary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-slate-500">
                  Loading audit activity trail...
                </td>
              </tr>
            ) : filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center space-y-1">
                  <p className="font-semibold text-slate-700">No audit events match this view</p>
                  <p className="text-[11px] text-slate-500">
                    New admin, captain, and moderator actions are recorded automatically as you save,
                    publish, pin, moderate, or manage roles.
                  </p>
                </td>
              </tr>
            ) : (
              filteredLogs.map((row) => {
                const ms = toMs(row.createdAt);
                const actionMeta = ACTION_META[row.action] || {
                  label: row.action,
                  className: 'bg-slate-100 text-slate-700 border-slate-200',
                };
                const expanded = expandedId === row.id;
                const actorIpCount = actorSecurityCounts.ipMap.get(row.actorUid)?.size || 0;
                const actorDeviceCount = actorSecurityCounts.deviceMap.get(row.actorUid)?.size || 0;
                return (
                  <React.Fragment key={row.id}>
                    <tr
                      onClick={() => setExpandedId(expanded ? null : row.id)}
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-3 text-slate-400">
                        {expanded ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <p className="font-medium text-slate-800 tabular-nums">
                          {formatRelative(ms)}
                        </p>
                        <p className="text-[10px] text-slate-400 tabular-nums">
                          {formatTimestamp(ms)}
                        </p>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <p className="font-semibold text-slate-900">
                          {row.actorName || row.actorEmail}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] font-mono text-slate-500 truncate max-w-[160px]">
                            {row.actorEmail}
                          </span>
                          {row.actorRole && (
                            <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 text-[9px] font-semibold">
                              {ROLE_LABELS[row.actorRole] || row.actorRole}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${actionMeta.className}`}
                        >
                          {actionMeta.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="text-[11px] font-medium text-slate-700">
                          {RESOURCE_LABELS[row.resourceType] || row.resourceType}
                        </span>
                        {row.resourceId && (
                          <p className="text-[10px] font-mono text-slate-400 truncate max-w-[140px]">
                            {row.resourceId}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {row.ipAddress || row.geoLocation ? (
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <Globe className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="text-[11px] font-mono font-medium text-slate-800">
                                {row.ipAddress || 'Unknown'}
                              </span>
                              {actorIpCount > 1 && (
                                <span
                                  className="px-1 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[9px] font-semibold"
                                  title={`This actor used ${actorIpCount} distinct IPs in the loaded entries`}
                                >
                                  {actorIpCount} IPs
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1 text-[10px] text-slate-500">
                              {row.geoCountryCode && (
                                <span className="px-1 rounded bg-slate-100 text-slate-700 font-semibold text-[9px]">
                                  {row.geoCountryCode}
                                </span>
                              )}
                              <span className="truncate max-w-[150px]">
                                {row.geoLocation || 'Location unavailable'}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">Not recorded</span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {row.deviceFingerprint || row.deviceLabel ? (
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              {renderDeviceIcon(row.deviceType)}
                              <span className="text-[11px] font-medium text-slate-800 truncate max-w-[140px]">
                                {row.deviceLabel || formatDeviceTypeLabel(row.deviceType)}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Fingerprint className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="text-[10px] font-mono text-slate-500">
                                {row.deviceFingerprint || '—'}
                              </span>
                              {actorDeviceCount > 1 && (
                                <span
                                  className="px-1 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[9px] font-semibold"
                                  title={`This actor used ${actorDeviceCount} distinct devices in the loaded entries`}
                                >
                                  {actorDeviceCount} dev
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">Not recorded</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-800 max-w-sm">
                        <p className="line-clamp-2">{row.summary}</p>
                      </td>
                    </tr>
                    {expanded && (
                      <tr className="bg-slate-50/80">
                        <td colSpan={8} className="px-6 py-3.5 text-[11px] text-slate-600 space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div>
                              <span className="font-semibold text-slate-700">Log ID:</span>{' '}
                              <span className="font-mono">{row.id}</span>
                            </div>
                            <div>
                              <span className="font-semibold text-slate-700">Actor UID:</span>{' '}
                              <span className="font-mono">{row.actorUid}</span>
                            </div>
                            <div>
                              <span className="font-semibold text-slate-700">Exact Time:</span>{' '}
                              <span className="font-mono">{formatTimestamp(ms)}</span>
                            </div>
                          </div>

                          <div className="pt-2.5 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                            <div>
                              <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                                IP Address
                              </p>
                              <p className="font-mono text-slate-800 mt-0.5">
                                {row.ipAddress || 'Not recorded'}
                                {actorIpCount > 1 && (
                                  <span className="ml-1.5 text-[10px] font-sans font-semibold text-amber-700">
                                    ({actorIpCount} distinct)
                                  </span>
                                )}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                                Geolocation &amp; Network
                              </p>
                              <p className="text-slate-800 mt-0.5">
                                {row.geoLocation || 'Not recorded'}
                                {row.geoCountryCode ? ` (${row.geoCountryCode})` : ''}
                              </p>
                              {row.geoIsp && (
                                <p className="text-[10px] text-slate-500">{row.geoIsp}</p>
                              )}
                            </div>
                            <div>
                              <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                                Device &amp; Timezone
                              </p>
                              <p className="text-slate-800 mt-0.5">
                                {row.deviceLabel || 'Not recorded'}
                                {row.deviceType ? ` · ${formatDeviceTypeLabel(row.deviceType)}` : ''}
                              </p>
                              {row.deviceTimezone && (
                                <p className="text-[10px] font-mono text-slate-500">
                                  {row.deviceTimezone}
                                </p>
                              )}
                            </div>
                            <div>
                              <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                                Device Fingerprint
                              </p>
                              {row.deviceFingerprint ? (
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className="font-mono text-slate-800">
                                    {row.deviceFingerprint}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) =>
                                      handleCopyFingerprint(e, row.id, row.deviceFingerprint!)
                                    }
                                    className="p-0.5 text-slate-400 hover:text-flag-600 rounded cursor-pointer"
                                    title="Copy fingerprint"
                                    aria-label="Copy device fingerprint"
                                  >
                                    {copiedFpId === row.id ? (
                                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                  {actorDeviceCount > 1 && (
                                    <span className="text-[10px] font-semibold text-amber-700">
                                      ({actorDeviceCount} distinct)
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <p className="text-slate-500 mt-0.5">Not recorded</p>
                              )}
                            </div>
                          </div>

                          {(row.resourceLabel || row.details) && (
                            <div className="pt-2.5 border-t border-slate-200/80 space-y-1">
                              {row.resourceLabel && (
                                <p>
                                  <span className="font-semibold text-slate-700">
                                    Resource Label:
                                  </span>{' '}
                                  {row.resourceLabel}
                                </p>
                              )}
                              {row.details && (
                                <p className="whitespace-pre-line">
                                  <span className="font-semibold text-slate-700">Details:</span>{' '}
                                  {row.details}
                                </p>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <span className="tabular-nums">
          Loaded {logs.length.toLocaleString()} persisted Firestore{' '}
          {logs.length === 1 ? 'entry' : 'entries'}
          {hasMore ? ' (older records available)' : ' (end of history)'}
        </span>
        <div className="flex items-center gap-3">
          {fetchLimit === 100 && logs.length >= 100 && (
            <button
              type="button"
              onClick={() => setFetchLimit(250)}
              className="text-slate-600 font-medium hover:text-slate-900 hover:underline cursor-pointer"
            >
              Start with 250
            </button>
          )}
          {hasMore && (
            <button
              type="button"
              disabled={loadingMore || loading}
              onClick={() => void handleLoadOlder()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-flag-600 bg-flag-500/10 hover:bg-flag-500/15 rounded-lg disabled:opacity-50 cursor-pointer"
            >
              {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {loadingMore ? 'Loading older...' : 'Load Older Events'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
