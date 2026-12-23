import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Globe,
  Lock,
  Network,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  fetchIpWhitelistPolicy,
  saveIpWhitelistPolicy,
} from '../../services/firestoreData';
import {
  AuditClientContext,
  getAuditClientContext,
} from '../../services/clientContext';
import { useAuth } from '../../contexts/AuthContext';
import { AdminRole, ROLE_META } from '../../utils/rbac';
import {
  DEFAULT_IP_WHITELIST_POLICY,
  IpEntryRoleScope,
  IpRestrictedRole,
  IpWhitelistEntry,
  IpWhitelistPolicy,
  RESTRICTED_IP_ROLES,
  entryAppliesToRole,
  evaluateIpAccess,
  isLocalOrPrivateIp,
  validateIpOrCidr,
} from '../../utils/ipWhitelist';

function formatError(err: unknown, fallback: string): string {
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

function policySignature(policy: IpWhitelistPolicy): string {
  return JSON.stringify({
    enabled: policy.enabled,
    allowLocalhost: policy.allowLocalhost,
    enforceForRoles: [...policy.enforceForRoles].sort(),
    entries: policy.entries.map((e) => ({
      id: e.id,
      cidr: e.cidr,
      label: e.label,
      roles: [...e.roles].sort(),
      active: e.active,
    })),
  });
}

function generateRuleId(): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `ip-${rand}`;
}

export default function AdminIpWhitelistManager() {
  const { user, adminRecord } = useAuth();
  const [savedPolicy, setSavedPolicy] = useState<IpWhitelistPolicy>({
    ...DEFAULT_IP_WHITELIST_POLICY,
    enforceForRoles: [...DEFAULT_IP_WHITELIST_POLICY.enforceForRoles],
    entries: [],
  });
  const [draft, setDraft] = useState<IpWhitelistPolicy>({
    ...DEFAULT_IP_WHITELIST_POLICY,
    enforceForRoles: [...DEFAULT_IP_WHITELIST_POLICY.enforceForRoles],
    entries: [],
  });
  const [clientCtx, setClientCtx] = useState<AuditClientContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Add Rule form state
  const [newCidr, setNewCidr] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newRoleScopes, setNewRoleScopes] = useState<IpEntryRoleScope[]>(['all']);
  const [formError, setFormError] = useState<string | null>(null);

  // Simulator state
  const [testIp, setTestIp] = useState('');
  const [testRole, setTestRole] = useState<AdminRole>('captain');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [policy, ctx] = await Promise.all([
        fetchIpWhitelistPolicy(),
        getAuditClientContext(),
      ]);
      setSavedPolicy(policy);
      setDraft({
        ...policy,
        enforceForRoles: [...policy.enforceForRoles],
        entries: policy.entries.map((e) => ({ ...e, roles: [...e.roles] })),
      });
      setClientCtx(ctx);
      if (ctx.ipAddress && ctx.ipAddress !== 'local') {
        setTestIp((prev) => prev || ctx.ipAddress || '');
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatError(err, 'Unable to load IP whitelist policy.'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const isDirty = useMemo(
    () => policySignature(draft) !== policySignature(savedPolicy),
    [draft, savedPolicy]
  );

  const currentIp = clientCtx?.ipAddress || '';
  const currentIpIsLocal = isLocalOrPrivateIp(currentIp);
  const currentIpAlreadyListed = useMemo(() => {
    if (!currentIp || currentIp === 'local') return false;
    return draft.entries.some((e) => e.cidr === currentIp);
  }, [currentIp, draft.entries]);

  const currentEval = useMemo(
    () =>
      evaluateIpAccess({
        policy: draft,
        ip: currentIp,
        role: adminRecord?.role || 'super_admin',
        email: user?.email,
      }),
    [draft, currentIp, adminRecord?.role, user?.email]
  );

  const rolesWithNoRules = useMemo(() => {
    if (!draft.enabled || draft.allowLocalhost) return [] as IpRestrictedRole[];
    return draft.enforceForRoles.filter(
      (role) => !draft.entries.some((entry) => entryAppliesToRole(entry, role))
    );
  }, [draft]);

  const simResult = useMemo(() => {
    const clean = testIp.trim();
    if (!clean) return null;
    const valid = validateIpOrCidr(clean);
    if (!valid.valid || clean.includes('/')) {
      return { invalid: true as const };
    }
    return {
      invalid: false as const,
      eval: evaluateIpAccess({
        policy: draft,
        ip: clean,
        role: testRole,
        email: testRole === 'super_admin' ? undefined : 'member@cricketer.bd',
      }),
    };
  }, [testIp, testRole, draft]);

  const toggleEnforcedRole = (role: IpRestrictedRole) => {
    setDraft((prev) => {
      const exists = prev.enforceForRoles.includes(role);
      return {
        ...prev,
        enforceForRoles: exists
          ? prev.enforceForRoles.filter((r) => r !== role)
          : [...prev.enforceForRoles, role],
      };
    });
  };

  const toggleNewRoleScope = (scope: IpEntryRoleScope) => {
    if (scope === 'all') {
      setNewRoleScopes(['all']);
      return;
    }
    setNewRoleScopes((prev) => {
      const withoutAll = prev.filter((s) => s !== 'all');
      const next = withoutAll.includes(scope)
        ? withoutAll.filter((s) => s !== scope)
        : [...withoutAll, scope];
      return next.length === 0 ? ['all'] : next;
    });
  };

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const check = validateIpOrCidr(newCidr);
    if (!check.valid || !check.normalized) {
      setFormError(check.error || 'Enter a valid IP address or CIDR range.');
      return;
    }
    if (draft.entries.some((item) => item.cidr === check.normalized)) {
      setFormError(`${check.normalized} is already in the whitelist.`);
      return;
    }
    if (draft.entries.length >= 50) {
      setFormError('Maximum of 50 whitelist rules reached. Remove an unused entry first.');
      return;
    }
    const label = newLabel.trim().slice(0, 80) || 'Authorized Network';
    const entry: IpWhitelistEntry = {
      id: generateRuleId(),
      cidr: check.normalized,
      label,
      roles: [...newRoleScopes],
      active: true,
      addedBy: user?.email || undefined,
      createdAtIso: new Date().toISOString(),
    };
    setDraft((prev) => ({
      ...prev,
      entries: [entry, ...prev.entries],
    }));
    setNewCidr('');
    setNewLabel('');
    setNewRoleScopes(['all']);
  };

  const handleQuickAddCurrentIp = () => {
    if (!currentIp || currentIp === 'local' || currentIpAlreadyListed) return;
    const check = validateIpOrCidr(currentIp);
    if (!check.valid || !check.normalized) return;
    const locLabel = clientCtx?.geoLocation
      ? `Current Admin (${clientCtx.geoLocation})`
      : 'Current Admin IP';
    const entry: IpWhitelistEntry = {
      id: generateRuleId(),
      cidr: check.normalized,
      label: locLabel.slice(0, 80),
      roles: ['all'],
      active: true,
      addedBy: user?.email || undefined,
      createdAtIso: new Date().toISOString(),
    };
    setDraft((prev) => ({
      ...prev,
      entries: [entry, ...prev.entries],
    }));
    setFeedback({
      type: 'ok',
      text: `Staged ${check.normalized} in your whitelist. Click "Save IP Policy" to apply.`,
    });
  };

  const toggleRuleActive = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      entries: prev.entries.map((entry) =>
        entry.id === id ? { ...entry, active: !entry.active } : entry
      ),
    }));
  };

  const removeRule = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      entries: prev.entries.filter((entry) => entry.id !== id),
    }));
  };

  const handleDiscard = () => {
    setDraft({
      ...savedPolicy,
      enforceForRoles: [...savedPolicy.enforceForRoles],
      entries: savedPolicy.entries.map((e) => ({ ...e, roles: [...e.roles] })),
    });
    setFormError(null);
    setFeedback(null);
  };

  const handleSave = async () => {
    setFeedback(null);
    if (rolesWithNoRules.length > 0) {
      setFeedback({
        type: 'err',
        text: `Add at least one active IP/CIDR rule covering ${rolesWithNoRules.map((r) => ROLE_META[r].label).join(', ')} (or enable local/dev networks) before enforcing.`,
      });
      return;
    }

    setSaving(true);
    try {
      const saved = await saveIpWhitelistPolicy(draft, savedPolicy);
      setSavedPolicy(saved);
      setDraft({
        ...saved,
        enforceForRoles: [...saved.enforceForRoles],
        entries: saved.entries.map((e) => ({ ...e, roles: [...e.roles] })),
      });
      setFeedback({
        type: 'ok',
        text: saved.enabled
          ? `IP whitelist policy saved and actively enforcing across ${saved.enforceForRoles.length} role${saved.enforceForRoles.length === 1 ? '' : 's'} (${saved.entries.filter((e) => e.active).length} active rule${saved.entries.filter((e) => e.active).length === 1 ? '' : 's'}).`
          : 'IP whitelist policy saved (enforcement is currently paused).',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatError(err, 'Failed to save IP whitelist policy.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const activeRuleCount = draft.entries.filter((e) => e.active).length;

  return (
    <section
      id="ip-whitelist"
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 scroll-mt-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-2.5">
          <Network className="w-5 h-5 text-flag-500 shrink-0 mt-0.5" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                IP Address Whitelisting
              </h2>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                  savedPolicy.enabled
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                <ShieldCheck className="w-3 h-3" />
                {savedPolicy.enabled ? 'Enforcing' : 'Paused'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Restrict admin console access for authorized <strong className="text-slate-700">Captain</strong>,{' '}
              <strong className="text-slate-700">Moderator</strong>, and optional{' '}
              <strong className="text-slate-700">Editor</strong> networks using exact IPv4/IPv6
              addresses or CIDR ranges. Gates the admin console via verified server IP while database
              rules remain enforced by Google Auth and RBAC.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading || saving}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 shrink-0 self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-lg border flex items-center justify-between gap-2.5 text-xs ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-0.5 opacity-60 hover:opacity-100"
            aria-label="Dismiss message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Current Session Network Card */}
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4 text-flag-500" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-500">Your Current Admin Network</p>
            <div className="flex flex-wrap items-center gap-2 mt-0.5">
              <span className="text-sm font-bold font-mono text-slate-900">
                {loading ? 'Detecting...' : currentIp || 'Unavailable'}
              </span>
              {clientCtx?.geoCountryCode && (
                <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-white border border-slate-200 text-slate-700">
                  {clientCtx.geoCountryCode}
                </span>
              )}
              {currentEval.reason === 'owner_bypass' || currentEval.reason === 'super_admin_bypass' ? (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Lock className="w-2.5 h-2.5" />
                  Recovery Bypass
                </span>
              ) : (
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-semibold rounded border ${
                    currentEval.allowed
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}
                >
                  {currentEval.allowed ? 'Allowed' : 'Would Block'}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              {[clientCtx?.geoLocation, clientCtx?.geoIsp].filter(Boolean).join(' · ') ||
                (currentIpIsLocal ? 'Local / private network detected' : 'Network location unavailable')}
            </p>
          </div>
        </div>

        {currentIp && !currentIpIsLocal && (
          <button
            type="button"
            disabled={currentIpAlreadyListed || draft.entries.length >= 50}
            onClick={handleQuickAddCurrentIp}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-flag-600 bg-white border border-flag-500/30 rounded-lg hover:bg-emerald-50/50 disabled:opacity-50 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {currentIpAlreadyListed ? 'IP Already Listed' : 'Add My Current IP'}
          </button>
        )}
      </div>

      {/* Policy Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Enforce IP Whitelist on Admin Console
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                When active, members in the selected roles can only open <span className="font-mono">/admin</span>{' '}
                from an approved IP or CIDR network.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.enabled}
              aria-label="Enable IP whitelist enforcement"
              onClick={() => setDraft((prev) => ({ ...prev, enabled: !prev.enabled }))}
              className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                draft.enabled ? 'bg-flag-500' : 'bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                  draft.enabled ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Allow Local &amp; Development Networks
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                Permits loopback (<span className="font-mono">127.0.0.1</span>, <span className="font-mono">::1</span>) and private LAN addresses during local previews.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.allowLocalhost}
              aria-label="Allow local and development networks"
              onClick={() =>
                setDraft((prev) => ({ ...prev, allowLocalhost: !prev.allowLocalhost }))
              }
              className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                draft.allowLocalhost ? 'bg-flag-500' : 'bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                  draft.allowLocalhost ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 space-y-3">
          <div>
            <p className="text-xs font-semibold text-slate-900">Roles Restricted by Whitelist</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Select which admin roles must connect from an authorized network.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {RESTRICTED_IP_ROLES.map((roleKey) => {
              const checked = draft.enforceForRoles.includes(roleKey);
              return (
                <label
                  key={roleKey}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                    checked
                      ? 'border-flag-500/40 bg-emerald-50/40 text-slate-900 font-medium'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleEnforcedRole(roleKey)}
                    className="rounded border-slate-300 text-flag-500 focus:ring-flag-500"
                  />
                  <span>{ROLE_META[roleKey].label}</span>
                </label>
              );
            })}
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-500">
              <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">Owner / Super Admin exempt</span>
            </div>
          </div>
        </div>
      </div>

      {rolesWithNoRules.length > 0 && (
        <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Enforcement is enabled with local access off, but no active whitelist rule covers:{' '}
            <strong>{rolesWithNoRules.map((r) => ROLE_META[r].label).join(', ')}</strong>. Add an
            authorized IP/CIDR entry below before saving to prevent blocking your team.
          </span>
        </div>
      )}

      {/* Add Authorized Network Form */}
      <form
        onSubmit={handleAddRule}
        className="border border-slate-200 rounded-xl p-4 bg-slate-50/60 space-y-3"
      >
        <p className="text-xs font-semibold text-slate-900">Add Authorized IP or CIDR Network</p>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            placeholder="IP or CIDR (e.g. 103.145.72.0/24)"
            value={newCidr}
            onChange={(e) => {
              setNewCidr(e.target.value);
              if (formError) setFormError(null);
            }}
            className="sm:col-span-4 px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500/30 focus:border-flag-500"
          />
          <input
            type="text"
            placeholder="Network label (e.g. BCB Press Box)"
            value={newLabel}
            maxLength={80}
            onChange={(e) => setNewLabel(e.target.value)}
            className="sm:col-span-4 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500/30 focus:border-flag-500"
          />
          <div className="sm:col-span-2 flex items-center gap-1 flex-wrap">
            {(['all', 'captain', 'moderator'] as IpEntryRoleScope[]).map((scope) => {
              const active = newRoleScopes.includes(scope);
              const label =
                scope === 'all' ? 'All' : scope === 'captain' ? 'Capt' : 'Mod';
              return (
                <button
                  key={scope}
                  type="button"
                  onClick={() => toggleNewRoleScope(scope)}
                  title={
                    scope === 'all'
                      ? 'Apply to all restricted roles'
                      : `Scope to ${ROLE_META[scope].label}`
                  }
                  className={`px-2 py-1.5 rounded-md text-[11px] font-semibold border transition-colors ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <button
            type="submit"
            disabled={draft.entries.length >= 50}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-flag-500 hover:bg-flag-600 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Rule
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2 text-slate-500">
            <span>More scope:</span>
            <button
              type="button"
              onClick={() => toggleNewRoleScope('editor')}
              className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${
                newRoleScopes.includes('editor')
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Editor
            </button>
            <span className="text-slate-400">
              Selected:{' '}
              {newRoleScopes.includes('all')
                ? 'All restricted roles'
                : newRoleScopes.map((s) => (s === 'all' ? 'All' : ROLE_META[s].label)).join(', ')}
            </span>
          </div>
          <span className="text-slate-400 tabular-nums">{draft.entries.length} / 50 rules</span>
        </div>

        {formError && (
          <p className="text-[11px] font-medium text-red-700 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {formError}
          </p>
        )}
      </form>

      {/* Authorized Networks Table */}
      <div className="border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
            <tr>
              <th className="py-2.5 px-3 whitespace-nowrap">Active</th>
              <th className="py-2.5 px-3 whitespace-nowrap">IP / CIDR Network</th>
              <th className="py-2.5 px-3">Label</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Role Scope</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Added</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">Remove</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-500">
                  Loading authorized networks...
                </td>
              </tr>
            ) : draft.entries.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center space-y-1">
                  <p className="font-semibold text-slate-700">No whitelisted networks configured</p>
                  <p className="text-[11px] text-slate-500">
                    Add your office, press box, or moderator IP/CIDR ranges above, then turn on
                    enforcement when ready.
                  </p>
                </td>
              </tr>
            ) : (
              draft.entries.map((entry) => {
                const version = entry.cidr.includes(':') ? 'IPv6' : 'IPv4';
                return (
                  <tr key={entry.id} className={entry.active ? 'hover:bg-slate-50/70' : 'opacity-60 bg-slate-50/40'}>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={entry.active}
                        aria-label={`Toggle ${entry.cidr}`}
                        onClick={() => toggleRuleActive(entry.id)}
                        className={`relative inline-flex h-4 w-8 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                          entry.active ? 'bg-flag-500' : 'bg-slate-300'
                        }`}
                      >
                        <span
                          className={`inline-block h-3 w-3 rounded-full bg-white shadow transition-transform ${
                            entry.active ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="font-mono font-semibold text-slate-900">{entry.cidr}</span>
                      <span className="ml-1.5 px-1.5 py-0.5 text-[9px] font-semibold rounded bg-slate-100 text-slate-600">
                        {version}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">{entry.label}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="flex flex-wrap gap-1">
                        {entry.roles.includes('all') ? (
                          <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-slate-100 text-slate-700">
                            All Restricted
                          </span>
                        ) : (
                          entry.roles.map((r) =>
                            r === 'all' ? null : (
                              <span
                                key={r}
                                className={`px-1.5 py-0.5 text-[10px] font-semibold rounded border ${ROLE_META[r].badgeClassName}`}
                              >
                                {ROLE_META[r].shortLabel}
                              </span>
                            )
                          )
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-[11px] text-slate-500">
                      <p className="truncate max-w-[140px] font-mono">{entry.addedBy || 'Admin'}</p>
                      <p className="text-[10px] text-slate-400">
                        {new Date(entry.createdAtIso).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => removeRule(entry.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                        aria-label={`Remove ${entry.cidr}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Live IP Access Simulator */}
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-flag-500" />
          <p className="text-xs font-semibold text-slate-900">Test IP Access Rule</p>
          <span className="text-[11px] text-slate-500">
            Verify any IP against your current draft policy before saving
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
          <input
            type="text"
            placeholder="Enter IP to test (e.g. 103.145.72.22)"
            value={testIp}
            onChange={(e) => setTestIp(e.target.value)}
            className="sm:col-span-5 px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500/30"
          />
          <select
            value={testRole}
            onChange={(e) => setTestRole(e.target.value as AdminRole)}
            className="sm:col-span-3 px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg"
          >
            <option value="captain">Role: Captain</option>
            <option value="moderator">Role: Moderator</option>
            <option value="editor">Role: Editor</option>
            <option value="super_admin">Role: Super Admin</option>
          </select>
          <div className="sm:col-span-4 text-xs">
            {!simResult ? (
              <span className="text-slate-400">Type an IP address to test</span>
            ) : simResult.invalid ? (
              <span className="text-red-700 font-medium">Enter a single valid IPv4/IPv6 address</span>
            ) : simResult.eval.allowed ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-800 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Allowed —{' '}
                <span className="font-normal text-emerald-700">
                  {simResult.eval.reason === 'matched_rule'
                    ? `matches ${simResult.eval.matchedEntry?.cidr}`
                    : simResult.eval.reason === 'super_admin_bypass'
                      ? 'Super Admin exempt'
                      : simResult.eval.reason === 'disabled'
                        ? 'enforcement paused'
                        : simResult.eval.reason === 'role_exempt'
                          ? 'role not restricted'
                          : 'local/dev network allowed'}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-red-700 font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                Blocked — <span className="font-normal">no matching active rule</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Dirty State Save Bar */}
      {isDirty && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-amber-900">
            <span className="font-semibold">Unsaved IP policy changes</span> ·{' '}
            <span>
              {draft.enabled ? 'Enforcement ON' : 'Enforcement PAUSED'} · {activeRuleCount} active
              rule{activeRuleCount === 1 ? '' : 's'}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={saving}
              onClick={handleDiscard}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Discard
            </button>
            <button
              type="button"
              disabled={saving || rolesWithNoRules.length > 0}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-flag-500 hover:bg-flag-600 rounded-lg disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save IP Policy'}
            </button>
          </div>
        </div>
      )}

      {savedPolicy.updatedBy && !isDirty && (
        <p className="text-[11px] text-slate-400">
          Last updated by <span className="font-mono text-slate-500">{savedPolicy.updatedBy}</span>
        </p>
      )}
    </section>
  );
}
