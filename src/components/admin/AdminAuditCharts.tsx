import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, ChevronDown, ChevronUp } from 'lucide-react';
import {
  AdminAuditLogRecord,
  AuditAction,
  AuditActorRole,
  AuditResourceType,
} from '../../services/auditLog';

interface AdminAuditChartsProps {
  logs: AdminAuditLogRecord[];
  loading: boolean;
  activeRoleFilter: 'all' | AuditActorRole;
  activeActionFilter: 'all' | AuditAction;
  activeResourceFilter: 'all' | AuditResourceType;
  onToggleRole: (role: AuditActorRole) => void;
  onToggleAction: (action: AuditAction) => void;
  onToggleResource: (resource: AuditResourceType) => void;
}

type TimelineMode = 'role' | 'category';
type BreakdownMode = 'resource' | 'action';

type ActionCategoryKey = 'content' | 'moderation' | 'deletion' | 'system';

const ROLE_SERIES: Array<{ key: AuditActorRole | 'other'; label: string; color: string }> = [
  { key: 'super_admin', label: 'Super Admin', color: '#059669' },
  { key: 'captain', label: 'Captain', color: '#4f46e5' },
  { key: 'editor', label: 'Editor', color: '#0284c7' },
  { key: 'moderator', label: 'Moderator', color: '#d97706' },
  { key: 'other', label: 'Other / Unset', color: '#94a3b8' },
];

const CATEGORY_SERIES: Array<{ key: ActionCategoryKey; label: string; color: string }> = [
  { key: 'content', label: 'Content Edits', color: '#059669' },
  { key: 'moderation', label: 'Moderation & Pins', color: '#d97706' },
  { key: 'system', label: 'System & RBAC', color: '#4f46e5' },
  { key: 'deletion', label: 'Deletions', color: '#dc2626' },
];

const ACTION_LABELS: Record<AuditAction, string> = {
  create: 'Create',
  update: 'Update',
  delete: 'Delete',
  moderate: 'Moderate',
  pin: 'Pin',
  unpin: 'Unpin',
  sync: 'JSON Sync',
  grant_admin: 'Grant Admin',
  revoke_admin: 'Revoke Admin',
};

const ACTION_COLORS: Record<AuditAction, string> = {
  create: '#059669',
  update: '#0284c7',
  delete: '#dc2626',
  moderate: '#d97706',
  pin: '#4f46e5',
  unpin: '#64748b',
  sync: '#7c3aed',
  grant_admin: '#0d9488',
  revoke_admin: '#e11d48',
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

const RESOURCE_COLORS: string[] = [
  '#059669',
  '#4f46e5',
  '#0284c7',
  '#d97706',
  '#0d9488',
  '#7c3aed',
  '#db2777',
  '#64748b',
];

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

function getActionCategory(action: AuditAction): ActionCategoryKey {
  if (action === 'delete') return 'deletion';
  if (action === 'moderate' || action === 'pin' || action === 'unpin') return 'moderation';
  if (action === 'sync' || action === 'grant_admin' || action === 'revoke_admin') return 'system';
  return 'content';
}

function formatDayBucketKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatHourBucketKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  return `${y}-${m}-${day} ${h}:00`;
}

function formatDayLabel(d: Date): string {
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatHourLabel(d: Date): string {
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  payload?: CustomTooltipPayloadItem[];
}

function ChartTooltip({ active, label, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const nonZero = payload.filter((item) => (item.value ?? 0) > 0);
  const total = payload.reduce((sum, item) => sum + (Number(item.value) || 0), 0);

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-3 py-2 text-[11px] min-w-[140px]">
      {label && <p className="font-semibold text-slate-900 mb-1.5 border-b border-slate-100 pb-1">{label}</p>}
      <div className="space-y-1">
        {(nonZero.length > 0 ? nonZero : payload).map((item, idx) => (
          <div key={`${item.name || idx}`} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: item.color || '#64748b' }}
              />
              {item.name}
            </span>
            <span className="font-semibold text-slate-900 tabular-nums">{item.value ?? 0}</span>
          </div>
        ))}
      </div>
      {payload.length > 1 && (
        <div className="flex items-center justify-between gap-4 pt-1 mt-1 border-t border-slate-100 font-semibold text-slate-900">
          <span>Total</span>
          <span className="tabular-nums">{total}</span>
        </div>
      )}
    </div>
  );
}

export default function AdminAuditCharts({
  logs,
  loading,
  activeRoleFilter,
  activeActionFilter,
  activeResourceFilter,
  onToggleRole,
  onToggleAction,
  onToggleResource,
}: AdminAuditChartsProps) {
  const [expanded, setExpanded] = useState(true);
  const [timelineMode, setTimelineMode] = useState<TimelineMode>('role');
  const [breakdownMode, setBreakdownMode] = useState<BreakdownMode>('resource');

  const analytics = useMemo(() => {
    const timestamps = logs.map((l) => toMs(l.createdAt)).filter((ms) => ms > 0);
    const minMs = timestamps.length > 0 ? Math.min(...timestamps) : 0;
    const maxMs = timestamps.length > 0 ? Math.max(...timestamps) : 0;
    const useHourly = timestamps.length > 0 && maxMs - minMs <= 36 * 60 * 60 * 1000;

    interface BucketRow {
      sortKey: string;
      label: string;
      super_admin: number;
      captain: number;
      editor: number;
      moderator: number;
      other: number;
      content: number;
      moderation: number;
      system: number;
      deletion: number;
      total: number;
    }

    const bucketMap = new Map<string, BucketRow>();

    // Seed continuous buckets if daily & bounded (<= 31 days) so timeline looks honest
    if (!useHourly && minMs > 0 && maxMs > 0) {
      const spanDays = Math.ceil((maxMs - minMs) / 86_400_000);
      if (spanDays <= 30) {
        const cursor = new Date(minMs);
        cursor.setHours(0, 0, 0, 0);
        const endDay = new Date(maxMs);
        endDay.setHours(0, 0, 0, 0);
        while (cursor <= endDay) {
          const k = formatDayBucketKey(cursor);
          bucketMap.set(k, {
            sortKey: k,
            label: formatDayLabel(cursor),
            super_admin: 0,
            captain: 0,
            editor: 0,
            moderator: 0,
            other: 0,
            content: 0,
            moderation: 0,
            system: 0,
            deletion: 0,
            total: 0,
          });
          cursor.setDate(cursor.getDate() + 1);
        }
      }
    }

    const roleCounts: Record<AuditActorRole | 'other', number> = {
      super_admin: 0,
      captain: 0,
      editor: 0,
      moderator: 0,
      other: 0,
    };

    const actionCounts = new Map<AuditAction, number>();
    const resourceCounts = new Map<AuditResourceType, number>();

    for (const row of logs) {
      const roleKey: AuditActorRole | 'other' =
        row.actorRole && row.actorRole in roleCounts ? row.actorRole : 'other';
      roleCounts[roleKey] += 1;

      actionCounts.set(row.action, (actionCounts.get(row.action) || 0) + 1);
      resourceCounts.set(row.resourceType, (resourceCounts.get(row.resourceType) || 0) + 1);

      const ms = toMs(row.createdAt);
      if (ms > 0) {
        const d = new Date(ms);
        const sortKey = useHourly ? formatHourBucketKey(d) : formatDayBucketKey(d);
        const label = useHourly ? formatHourLabel(d) : formatDayLabel(d);
        let bucket = bucketMap.get(sortKey);
        if (!bucket) {
          bucket = {
            sortKey,
            label,
            super_admin: 0,
            captain: 0,
            editor: 0,
            moderator: 0,
            other: 0,
            content: 0,
            moderation: 0,
            system: 0,
            deletion: 0,
            total: 0,
          };
          bucketMap.set(sortKey, bucket);
        }
        bucket[roleKey] += 1;
        bucket[getActionCategory(row.action)] += 1;
        bucket.total += 1;
      }
    }

    const timelineData = Array.from(bucketMap.values()).sort((a, b) =>
      a.sortKey.localeCompare(b.sortKey)
    );

    const roleData = ROLE_SERIES.map((s) => ({
      key: s.key,
      name: s.label,
      value: roleCounts[s.key],
      color: s.color,
    })).filter((d) => d.value > 0);

    const actionData = Array.from(actionCounts.entries())
      .map(([key, value]) => ({
        key,
        name: ACTION_LABELS[key] || key,
        value,
        color: ACTION_COLORS[key] || '#64748b',
      }))
      .sort((a, b) => b.value - a.value);

    const sortedResources = Array.from(resourceCounts.entries())
      .map(([key, value]) => ({
        key,
        name: RESOURCE_LABELS[key] || key,
        value,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8)
      .map((item, idx) => ({
        ...item,
        color: RESOURCE_COLORS[idx % RESOURCE_COLORS.length],
      }));

    return {
      useHourly,
      timelineData,
      roleData,
      actionData,
      resourceData: sortedResources,
      total: logs.length,
    };
  }, [logs]);

  const activeBreakdownData: Array<{
    key: string;
    name: string;
    value: number;
    color: string;
  }> = breakdownMode === 'resource' ? analytics.resourceData : analytics.actionData;

  return (
    <div className="border border-slate-200 rounded-xl bg-slate-50/40 overflow-hidden">
      {/* Header Toggle Bar */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-flag-500 shrink-0" />
          <span className="text-xs font-semibold text-slate-900">
            Activity Summary Charts
          </span>
          <span className="text-[11px] text-slate-500">
            ({analytics.total.toLocaleString()} {analytics.total === 1 ? 'event' : 'events'} in current view)
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
          {expanded ? 'Hide Charts' : 'Show Charts'}
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </span>
      </button>

      {expanded && (
        <div className="p-4 border-t border-slate-200 space-y-4">
          {loading ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-500">
              Preparing activity charts...
            </div>
          ) : analytics.total === 0 ? (
            <div className="h-36 flex items-center justify-center text-xs text-slate-500">
              No audit events in the current filter range to visualize.
            </div>
          ) : (
            <>
              {/* Chart 1: Stacked Timeline */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-900">
                      Administrative Actions Over Time
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Stacked {analytics.useHourly ? 'hourly' : 'daily'} breakdown by{' '}
                      {timelineMode === 'role' ? 'actor role' : 'action category'}
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 self-start">
                    <button
                      type="button"
                      onClick={() => setTimelineMode('role')}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                        timelineMode === 'role'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      By Role
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimelineMode('category')}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                        timelineMode === 'category'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      By Category
                    </button>
                  </div>
                </div>

                <div className="h-60 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analytics.timelineData}
                      margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        axisLine={{ stroke: '#e2e8f0' }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        content={<ChartTooltip />}
                        cursor={{ fill: '#f1f5f9', opacity: 0.7 }}
                      />
                      {timelineMode === 'role'
                        ? ROLE_SERIES.map((s) => (
                            <Bar
                              key={s.key}
                              dataKey={s.key}
                              name={s.label}
                              stackId="a"
                              fill={s.color}
                              maxBarSize={42}
                            />
                          ))
                        : CATEGORY_SERIES.map((s) => (
                            <Bar
                              key={s.key}
                              dataKey={s.key}
                              name={s.label}
                              stackId="a"
                              fill={s.color}
                              maxBarSize={42}
                            />
                          ))}
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Crisp inline legend */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[11px] text-slate-600">
                  {(timelineMode === 'role' ? ROLE_SERIES : CATEGORY_SERIES).map((item) => (
                    <span key={item.key} className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Bottom 2-Column Row: By Role Donut & By Category Bar Chart */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Chart 2: Actions by Role */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-semibold text-slate-900">Actions by Role</h3>
                      <p className="text-[11px] text-slate-500">
                        Click a role to filter the activity table
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <div className="h-48 w-full min-w-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={analytics.roleData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={44}
                            outerRadius={72}
                            paddingAngle={2}
                            onClick={(_data, index) => {
                              const item = analytics.roleData[index];
                              if (item && item.key !== 'other') {
                                onToggleRole(item.key);
                              }
                            }}
                          >
                            {analytics.roleData.map((entry) => {
                              const isSelected = activeRoleFilter === entry.key;
                              return (
                                <Cell
                                  key={entry.key}
                                  fill={entry.color}
                                  stroke={isSelected ? '#0f172a' : '#ffffff'}
                                  strokeWidth={isSelected ? 2 : 1}
                                  style={{
                                    cursor: entry.key !== 'other' ? 'pointer' : 'default',
                                  }}
                                />
                              );
                            })}
                          </Pie>
                          <Tooltip content={<ChartTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="space-y-1.5">
                      {analytics.roleData.map((entry) => {
                        const pct = analytics.total
                          ? Math.round((entry.value / analytics.total) * 100)
                          : 0;
                        const isSelected = activeRoleFilter === entry.key;
                        const clickable = entry.key !== 'other';
                        return (
                          <button
                            key={entry.key}
                            type="button"
                            disabled={!clickable}
                            onClick={() => {
                              if (entry.key !== 'other') onToggleRole(entry.key);
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs border transition-colors ${
                              isSelected
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-slate-50/70 text-slate-700 border-slate-200 hover:bg-slate-100'
                            } ${clickable ? 'cursor-pointer' : 'cursor-default opacity-80'}`}
                          >
                            <span className="flex items-center gap-2 truncate">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: entry.color }}
                              />
                              <span className="truncate font-medium">{entry.name}</span>
                            </span>
                            <span className="tabular-nums font-semibold shrink-0">
                              {entry.value}{' '}
                              <span className={isSelected ? 'text-slate-300' : 'text-slate-400'}>
                                ({pct}%)
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Chart 3: Actions by Category (Resource or Action Type) */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-semibold text-slate-900">
                        Actions by {breakdownMode === 'resource' ? 'Resource' : 'Action Type'}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Click a bar to filter matching entries
                      </p>
                    </div>
                    <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 self-start">
                      <button
                        type="button"
                        onClick={() => setBreakdownMode('resource')}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                          breakdownMode === 'resource'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        Resource
                      </button>
                      <button
                        type="button"
                        onClick={() => setBreakdownMode('action')}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                          breakdownMode === 'action'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        Action
                      </button>
                    </div>
                  </div>

                  <div className="h-48 w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={activeBreakdownData}
                        layout="vertical"
                        margin={{ top: 4, right: 16, left: 6, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                        <XAxis
                          type="number"
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: '#64748b' }}
                          axisLine={{ stroke: '#e2e8f0' }}
                          tickLine={false}
                        />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={88}
                          tick={{ fontSize: 11, fill: '#334155' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          content={<ChartTooltip />}
                          cursor={{ fill: '#f1f5f9', opacity: 0.7 }}
                        />
                        <Bar
                          dataKey="value"
                          name="Events"
                          radius={[0, 4, 4, 0]}
                          maxBarSize={22}
                          onClick={(_data, index) => {
                            const item = activeBreakdownData[index];
                            if (!item) return;
                            if (breakdownMode === 'resource') {
                              onToggleResource(item.key as AuditResourceType);
                            } else {
                              onToggleAction(item.key as AuditAction);
                            }
                          }}
                        >
                          {activeBreakdownData.map((entry) => {
                            const selected =
                              breakdownMode === 'resource'
                                ? activeResourceFilter === entry.key
                                : activeActionFilter === entry.key;
                            return (
                              <Cell
                                key={entry.key}
                                fill={entry.color}
                                stroke={selected ? '#0f172a' : 'none'}
                                strokeWidth={selected ? 2 : 0}
                                style={{ cursor: 'pointer' }}
                              />
                            );
                          })}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
