import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BellRing,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  Save,
  Send,
  ShieldAlert,
  Trash2,
  Undo2,
  Webhook,
  X,
} from 'lucide-react';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import {
  SecurityAlertsServerStatus,
  fetchPersistedAlertDeliveries,
  fetchSecurityAlertsPolicy,
  fetchSecurityAlertsStatus,
  saveSecurityAlertsPolicy,
  sendTestSecurityAlert,
} from '../../services/securityAlerts';
import { logAdminAction } from '../../services/auditLog';
import {
  AlertDeliveryLogEntry,
  DEFAULT_SECURITY_ALERTS_POLICY,
  SECURITY_ALERT_TRIGGERS,
  SecurityAlertSeverity,
  SecurityAlertTriggerKey,
  SecurityAlertsPolicy,
  WebhookChannelConfig,
  WebhookProvider,
  detectWebhookProvider,
  isValidAlertEmail,
  validateWebhookUrlInput,
} from '../../utils/securityAlerts';

const SEVERITY_BADGE: Record<SecurityAlertSeverity, string> = {
  critical: 'bg-red-50 text-red-700 border-red-200',
  high: 'bg-amber-50 text-amber-800 border-amber-200',
  medium: 'bg-sky-50 text-sky-800 border-sky-200',
};

const PROVIDER_META: Record<WebhookProvider, { label: string; badgeClass: string }> = {
  slack: { label: 'Slack', badgeClass: 'bg-purple-50 text-purple-700 border-purple-200' },
  discord: { label: 'Discord', badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  generic: { label: 'HTTPS JSON', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200' },
};

function maskWebhookUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const tail = parsed.pathname.slice(-6);
    return `${parsed.host}/...${tail}`;
  } catch {
    return 'https://...';
  }
}

function policySignature(policy: SecurityAlertsPolicy): string {
  return JSON.stringify({
    enabled: policy.enabled,
    emailEnabled: policy.emailEnabled,
    emailRecipients: [...policy.emailRecipients].sort(),
    triggers: [...policy.triggers].sort(),
    webhooks: policy.webhooks.map((w) => ({
      id: w.id,
      name: w.name,
      provider: w.provider,
      url: w.url,
      enabled: w.enabled,
      events: [...w.events].sort(),
    })),
  });
}

function formatError(err: unknown, fallback: string): string {
  let msg = err instanceof Error ? err.message : fallback;
  try {
    const parsed = JSON.parse(msg) as { error?: string; operationType?: string; path?: string };
    if (parsed?.error) {
      msg = `${parsed.error}${parsed.path ? ` (${parsed.operationType || 'write'} ${parsed.path})` : ''}`;
    }
  } catch {
    // keep raw text
  }
  return msg;
}

function generateWebhookId(): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `wh-${rand}`;
}

function mergeDeliveries(
  primary: AlertDeliveryLogEntry[],
  secondary: AlertDeliveryLogEntry[]
): AlertDeliveryLogEntry[] {
  const byId = new Map<string, AlertDeliveryLogEntry>();
  for (const item of [...primary, ...secondary]) {
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, item);
    } else if (!existing.persisted && item.persisted) {
      byId.set(item.id, { ...existing, ...item });
    }
  }
  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.timestampIso).getTime() - new Date(a.timestampIso).getTime()
  );
}

export default function AdminSecurityAlertsManager() {
  const [savedPolicy, setSavedPolicy] = useState<SecurityAlertsPolicy>({
    ...DEFAULT_SECURITY_ALERTS_POLICY,
    emailRecipients: [],
    triggers: [...DEFAULT_SECURITY_ALERTS_POLICY.triggers],
    webhooks: [],
  });
  const [draft, setDraft] = useState<SecurityAlertsPolicy>({
    ...DEFAULT_SECURITY_ALERTS_POLICY,
    emailRecipients: [],
    triggers: [...DEFAULT_SECURITY_ALERTS_POLICY.triggers],
    webhooks: [],
  });
  const [serverStatus, setServerStatus] = useState<SecurityAlertsServerStatus | null>(null);
  const [deliveries, setDeliveries] = useState<AlertDeliveryLogEntry[]>([]);
  const [deliveryCursor, setDeliveryCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [deliveryHasMore, setDeliveryHasMore] = useState(false);
  const [loadingMoreDeliveries, setLoadingMoreDeliveries] = useState(false);
  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState<'all' | 'ok' | 'failed'>('all');
  const [deliveryChannelFilter, setDeliveryChannelFilter] = useState<'all' | WebhookProvider | 'email'>('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Add webhook form
  const [newName, setNewName] = useState('');
  const [newProvider, setNewProvider] = useState<'auto' | WebhookProvider>('auto');
  const [newUrl, setNewUrl] = useState('');
  const [newScope, setNewScope] = useState<'all' | 'critical_only'>('all');
  const [webhookError, setWebhookError] = useState<string | null>(null);

  // Add email recipient form
  const [newEmail, setNewEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [policy, status, persistedPage] = await Promise.all([
        fetchSecurityAlertsPolicy(),
        fetchSecurityAlertsStatus(),
        fetchPersistedAlertDeliveries({ pageSize: 25 }).catch(() => null),
      ]);
      setSavedPolicy(policy);
      setDraft({
        ...policy,
        emailRecipients: [...policy.emailRecipients],
        triggers: [...policy.triggers],
        webhooks: policy.webhooks.map((w) => ({ ...w, events: [...w.events] })),
      });
      if (status) {
        setServerStatus(status);
      }
      if (persistedPage) {
        setDeliveries(mergeDeliveries(persistedPage.entries, status?.recentDeliveries || []));
        setDeliveryCursor(persistedPage.cursor);
        setDeliveryHasMore(persistedPage.hasMore);
      } else if (status) {
        setDeliveries(status.recentDeliveries || []);
        setDeliveryCursor(null);
        setDeliveryHasMore(false);
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatError(err, 'Unable to load security alert settings.'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLoadMoreDeliveries = async () => {
    if (!deliveryCursor || loadingMoreDeliveries) return;
    setLoadingMoreDeliveries(true);
    try {
      const nextPage = await fetchPersistedAlertDeliveries({
        pageSize: 25,
        cursor: deliveryCursor,
      });
      setDeliveries((prev) => mergeDeliveries(prev, nextPage.entries));
      setDeliveryCursor(nextPage.cursor);
      setDeliveryHasMore(nextPage.hasMore);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatError(err, 'Unable to load older alert deliveries.'),
      });
    } finally {
      setLoadingMoreDeliveries(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredDeliveries = useMemo(() => {
    return deliveries.filter((entry) => {
      if (deliveryStatusFilter === 'ok' && !entry.ok) return false;
      if (deliveryStatusFilter === 'failed' && entry.ok) return false;
      if (deliveryChannelFilter !== 'all' && entry.channelType !== deliveryChannelFilter) {
        return false;
      }
      return true;
    });
  }, [deliveries, deliveryStatusFilter, deliveryChannelFilter]);

  const isDirty = useMemo(
    () => policySignature(draft) !== policySignature(savedPolicy),
    [draft, savedPolicy]
  );

  const detectedProvider = useMemo(
    () => (newUrl.trim() ? detectWebhookProvider(newUrl.trim()) : 'slack'),
    [newUrl]
  );

  const handleAddWebhook = (e: React.FormEvent) => {
    e.preventDefault();
    setWebhookError(null);
    const check = validateWebhookUrlInput(newUrl);
    if (!check.valid || !check.normalized) {
      setWebhookError(check.error || 'Enter a valid HTTPS webhook URL.');
      return;
    }
    if (draft.webhooks.length >= 10) {
      setWebhookError('Maximum of 10 webhook channels reached.');
      return;
    }
    if (draft.webhooks.some((w) => w.url === check.normalized)) {
      setWebhookError('This webhook URL is already configured.');
      return;
    }

    const provider: WebhookProvider =
      newProvider === 'auto' ? detectWebhookProvider(check.normalized) : newProvider;
    const defaultLabel =
      provider === 'slack'
        ? 'Slack Security Channel'
        : provider === 'discord'
          ? 'Discord Security Channel'
          : 'Custom HTTPS Webhook';
    const events: Array<SecurityAlertTriggerKey | 'all'> =
      newScope === 'critical_only'
        ? ['rbac_grant_revoke', 'ip_whitelist_block', 'rbac_permission_override']
        : ['all'];

    const channel: WebhookChannelConfig = {
      id: generateWebhookId(),
      name: newName.trim().slice(0, 80) || defaultLabel,
      provider,
      url: check.normalized,
      enabled: true,
      events,
      createdAtIso: new Date().toISOString(),
    };
    setDraft((prev) => ({
      ...prev,
      webhooks: [channel, ...prev.webhooks],
    }));
    setNewName('');
    setNewUrl('');
    setNewProvider('auto');
    setNewScope('all');
  };

  const handleAddEmail = (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);
    const clean = newEmail.trim().toLowerCase();
    if (!isValidAlertEmail(clean)) {
      setEmailError('Enter a valid email address.');
      return;
    }
    if (draft.emailRecipients.includes(clean)) {
      setEmailError('That recipient is already listed.');
      return;
    }
    if (draft.emailRecipients.length >= 10) {
      setEmailError('Maximum of 10 email recipients reached.');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      emailRecipients: [...prev.emailRecipients, clean],
    }));
    setNewEmail('');
  };

  const toggleTrigger = (key: SecurityAlertTriggerKey) => {
    setDraft((prev) => ({
      ...prev,
      triggers: prev.triggers.includes(key)
        ? prev.triggers.filter((k) => k !== key)
        : [...prev.triggers, key],
    }));
  };

  const toggleWebhookEnabled = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      webhooks: prev.webhooks.map((w) =>
        w.id === id ? { ...w, enabled: !w.enabled } : w
      ),
    }));
  };

  const removeWebhook = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      webhooks: prev.webhooks.filter((w) => w.id !== id),
    }));
  };

  const removeEmail = (email: string) => {
    setDraft((prev) => ({
      ...prev,
      emailRecipients: prev.emailRecipients.filter((e) => e !== email),
    }));
  };

  const handleDiscard = () => {
    setDraft({
      ...savedPolicy,
      emailRecipients: [...savedPolicy.emailRecipients],
      triggers: [...savedPolicy.triggers],
      webhooks: savedPolicy.webhooks.map((w) => ({ ...w, events: [...w.events] })),
    });
    setWebhookError(null);
    setEmailError(null);
    setFeedback(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const saved = await saveSecurityAlertsPolicy(draft);
      setSavedPolicy(saved);
      setDraft({
        ...saved,
        emailRecipients: [...saved.emailRecipients],
        triggers: [...saved.triggers],
        webhooks: saved.webhooks.map((w) => ({ ...w, events: [...w.events] })),
      });
      void logAdminAction({
        action: 'update',
        resourceType: 'system',
        resourceId: 'security-alerts',
        resourceLabel: 'Security Alerts & Webhooks',
        summary: `${saved.enabled ? 'Enabled' : 'Updated (paused)'} security alert triggers (${saved.webhooks.filter((w) => w.enabled).length} webhooks, ${saved.triggers.length} triggers)`,
        details: `Email alerts: ${saved.emailEnabled ? `on (${saved.emailRecipients.length} recipients)` : 'off'}`,
      });
      setFeedback({
        type: 'ok',
        text: saved.enabled
          ? `Security alerts saved and active (${saved.webhooks.filter((w) => w.enabled).length} webhook channel${saved.webhooks.filter((w) => w.enabled).length === 1 ? '' : 's'}, ${saved.triggers.length} triggers).`
          : 'Security alert settings saved (dispatching is currently paused).',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatError(err, 'Failed to save security alert policy.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (channelId?: string) => {
    if (isDirty) {
      setFeedback({
        type: 'err',
        text: 'Save your alert policy changes before sending a test alert.',
      });
      return;
    }
    setTestingId(channelId || '__all__');
    setFeedback(null);
    try {
      const res = await sendTestSecurityAlert({
        channelId,
        sendEmail: !channelId && savedPolicy.emailEnabled,
      });
      setDeliveries((prev) => mergeDeliveries(res.results || [], prev));
      const okCount = res.results.filter((r) => r.ok).length;
      if (res.results.length === 0) {
        setFeedback({
          type: 'err',
          text: 'No enabled webhook channels (or configured email delivery) found to test.',
        });
      } else if (okCount === res.results.length) {
        setFeedback({
          type: 'ok',
          text: `Delivered ${okCount}/${res.results.length} test security alert${res.results.length === 1 ? '' : 's'} successfully.`,
        });
      } else {
        const failedMsg = res.results
          .filter((r) => !r.ok)
          .map((r) => `${r.channelName}: ${r.error || 'failed'}`)
          .join(' · ');
        setFeedback({
          type: 'err',
          text: `Sent ${okCount}/${res.results.length}. Failed: ${failedMsg}`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatError(err, 'Test alert failed.'),
      });
    } finally {
      setTestingId(null);
    }
  };

  const handleTestEmail = async () => {
    if (isDirty) {
      setFeedback({
        type: 'err',
        text: 'Save your alert policy changes before sending a test email.',
      });
      return;
    }
    setTestingId('__email__');
    setFeedback(null);
    try {
      const res = await sendTestSecurityAlert({ emailOnly: true, sendEmail: true });
      setDeliveries((prev) => mergeDeliveries(res.results || [], prev));
      const emailEntry = res.results[0];
      if (!emailEntry) {
        setFeedback({
          type: 'err',
          text: 'Add RESEND_API_KEY in server secrets and at least one recipient email to test.',
        });
      } else if (emailEntry.ok) {
        setFeedback({
          type: 'ok',
          text: `Test security alert email sent (${emailEntry.channelName}) in ${emailEntry.latencyMs}ms.`,
        });
      } else {
        setFeedback({
          type: 'err',
          text: `Test email failed: ${emailEntry.error || 'Unknown error'}.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatError(err, 'Test email failed.'),
      });
    } finally {
      setTestingId(null);
    }
  };

  return (
    <section
      id="security-alerts"
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 scroll-mt-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-2.5">
          <BellRing className="w-5 h-5 text-flag-500 shrink-0 mt-0.5" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Security Alerts &amp; Webhooks
              </h2>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                  savedPolicy.enabled
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                <ShieldAlert className="w-3 h-3" />
                {savedPolicy.enabled ? 'Active' : 'Paused'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Dispatch real-time Slack, Discord, HTTPS webhook, or email alerts whenever critical
              audit log events, permission overrides, or blocked network attempts occur. Webhook
              URLs are visible only to <strong className="text-slate-700">Roles &amp; Permissions</strong> admins.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start">
          <button
            type="button"
            disabled={loading || saving || testingId !== null || (savedPolicy.webhooks.length === 0 && !savedPolicy.emailEnabled)}
            onClick={() => void handleTest()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-flag-600 bg-flag-500/10 hover:bg-flag-500/15 rounded-lg disabled:opacity-50"
          >
            {testingId === '__all__' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            Test All Channels
          </button>
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading || saving}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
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

      {/* Master Toggle */}
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-slate-900">
            Enable Real-Time Security Alert Dispatching
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Fires selected alert triggers through your active Slack, Discord, HTTPS webhook, and
            email channels. All outbound calls are HTTPS-only and protected against private-network redirects.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={draft.enabled}
          aria-label="Enable security alerts"
          onClick={() => setDraft((prev) => ({ ...prev, enabled: !prev.enabled }))}
          className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
            draft.enabled ? 'bg-flag-500' : 'bg-slate-300'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
              draft.enabled ? 'translate-x-4' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* Slack / Discord / Custom Webhook Channels */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Webhook className="w-4 h-4 text-flag-500" />
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Slack, Discord &amp; HTTPS Webhooks
            </h3>
          </div>
          {(serverStatus?.envSlackConfigured || serverStatus?.envDiscordConfigured) && (
            <span className="text-[11px] text-emerald-700 font-medium">
              Server env defaults active:{' '}
              {[
                serverStatus.envSlackConfigured ? 'Slack' : '',
                serverStatus.envDiscordConfigured ? 'Discord' : '',
              ]
                .filter(Boolean)
                .join(' & ')}
            </span>
          )}
        </div>

        <form
          onSubmit={handleAddWebhook}
          className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              placeholder="Channel name (e.g. #security-ops)"
              value={newName}
              maxLength={80}
              onChange={(e) => setNewName(e.target.value)}
              className="sm:col-span-3 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500/30"
            />
            <input
              type="url"
              placeholder="https://hooks.slack.com/... or https://discord.com/api/webhooks/..."
              value={newUrl}
              onChange={(e) => {
                setNewUrl(e.target.value);
                if (webhookError) setWebhookError(null);
              }}
              className="sm:col-span-5 px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500/30"
            />
            <select
              value={newProvider}
              onChange={(e) => setNewProvider(e.target.value as 'auto' | WebhookProvider)}
              className="sm:col-span-2 px-2 py-2 text-xs bg-white border border-slate-200 rounded-lg"
            >
              <option value="auto">Auto ({PROVIDER_META[detectedProvider].label})</option>
              <option value="slack">Slack</option>
              <option value="discord">Discord</option>
              <option value="generic">HTTPS JSON</option>
            </select>
            <button
              type="submit"
              disabled={draft.webhooks.length >= 10}
              className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-flag-500 hover:bg-flag-600 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Webhook
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <div className="flex items-center gap-2">
              <span>Event scope:</span>
              <select
                value={newScope}
                onChange={(e) => setNewScope(e.target.value as 'all' | 'critical_only')}
                className="px-2 py-0.5 text-[11px] bg-white border border-slate-200 rounded-md"
              >
                <option value="all">All enabled triggers</option>
                <option value="critical_only">Critical RBAC &amp; IP blocks only</option>
              </select>
            </div>
            <span className="tabular-nums text-slate-400">{draft.webhooks.length} / 10 webhooks</span>
          </div>
          {webhookError && (
            <p className="text-[11px] font-medium text-red-700 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {webhookError}
            </p>
          )}
        </form>

        <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
          {loading ? (
            <div className="p-6 text-center text-xs text-slate-500">Loading webhook channels...</div>
          ) : draft.webhooks.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No webhook channels added yet. Paste a Slack, Discord, or custom HTTPS webhook URL
              above to start receiving real-time security alerts.
            </div>
          ) : (
            draft.webhooks.map((wh) => {
              const pMeta = PROVIDER_META[wh.provider];
              const revealed = Boolean(revealedIds[wh.id]);
              return (
                <div
                  key={wh.id}
                  className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    wh.enabled ? '' : 'opacity-60 bg-slate-50/50'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={wh.enabled}
                      aria-label={`Toggle ${wh.name}`}
                      onClick={() => toggleWebhookEnabled(wh.id)}
                      className={`mt-0.5 relative inline-flex h-4 w-8 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                        wh.enabled ? 'bg-flag-500' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-3 w-3 rounded-full bg-white shadow transition-transform ${
                          wh.enabled ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold text-slate-900">{wh.name}</span>
                        <span className={`px-1.5 py-0.5 text-[10px] font-semibold rounded border ${pMeta.badgeClass}`}>
                          {pMeta.label}
                        </span>
                        <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-slate-100 text-slate-600">
                          {wh.events.includes('all') ? 'All enabled triggers' : `${wh.events.length} critical events`}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-mono text-slate-500 truncate max-w-xs sm:max-w-md">
                          {revealed ? wh.url : maskWebhookUrl(wh.url)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedIds((prev) => ({ ...prev, [wh.id]: !prev[wh.id] }))
                          }
                          className="p-0.5 text-slate-400 hover:text-slate-700"
                          aria-label={revealed ? 'Hide URL' : 'Show URL'}
                        >
                          {revealed ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={testingId !== null || isDirty}
                      onClick={() => void handleTest(wh.id)}
                      title={isDirty ? 'Save changes before testing' : 'Send test alert'}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                    >
                      {testingId === wh.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Send className="w-3 h-3" />
                      )}
                      Test
                    </button>
                    <button
                      type="button"
                      onClick={() => removeWebhook(wh.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                      aria-label={`Remove ${wh.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Email Alert Recipients */}
      <div className="border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-flag-500" />
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Email Alert Recipients
            </h3>
            <span
              className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${
                serverStatus?.emailDeliveryConfigured
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {serverStatus?.emailDeliveryConfigured ? 'Server Email Ready' : 'Env Setup Needed'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {serverStatus?.emailDeliveryConfigured && (
              <button
                type="button"
                disabled={testingId !== null || isDirty || (savedPolicy.emailRecipients.length === 0 && !serverStatus.envAlertEmailConfigured)}
                onClick={() => void handleTestEmail()}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-flag-600 bg-flag-500/10 hover:bg-flag-500/15 rounded-lg disabled:opacity-40"
              >
                {testingId === '__email__' ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Send className="w-3 h-3" />
                )}
                Test Email
              </button>
            )}
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.emailEnabled}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, emailEnabled: e.target.checked }))
                }
                className="rounded border-slate-300 text-flag-500 focus:ring-flag-500"
              />
              Send email alerts
            </label>
          </div>
        </div>

        {!serverStatus?.emailDeliveryConfigured ? (
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            Add <span className="font-mono">RESEND_API_KEY</span> in your server secrets to enable
            live email alerts. By default it uses Resend&apos;s built-in sender for quick testing;
            optionally add <span className="font-mono">SECURITY_ALERT_FROM_EMAIL</span> once you
            verify your own domain.
          </p>
        ) : serverStatus.emailFromFallbackReason === 'consumer_domain' ? (
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            Your <span className="font-mono">SECURITY_ALERT_FROM_EMAIL</span> uses a free email
            domain (like Gmail/Yahoo/Outlook), which Resend blocks as a sender. Automatically using{' '}
            <span className="font-mono">onboarding@resend.dev</span> with your address as Reply-To
            so alerts deliver immediately. To send to multiple team members, verify your own domain
            in Resend and update <span className="font-mono">SECURITY_ALERT_FROM_EMAIL</span>.
          </p>
        ) : !serverStatus.emailUsingCustomFrom ? (
          <p className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
            Sending via Resend&apos;s test sender (<span className="font-mono">onboarding@resend.dev</span>).
            To email multiple team recipients, verify a domain in Resend and set{' '}
            <span className="font-mono">SECURITY_ALERT_FROM_EMAIL</span> in server secrets.
          </p>
        ) : null}

        <form onSubmit={handleAddEmail} className="flex flex-col sm:flex-row gap-2">
          <input
            type="email"
            placeholder="security@yourdomain.com"
            value={newEmail}
            onChange={(e) => {
              setNewEmail(e.target.value);
              if (emailError) setEmailError(null);
            }}
            className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500/30"
          />
          <button
            type="submit"
            disabled={draft.emailRecipients.length >= 10}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Recipient
          </button>
        </form>
        {emailError && (
          <p className="text-[11px] text-red-700 font-medium">{emailError}</p>
        )}

        {draft.emailRecipients.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {draft.emailRecipients.map((email) => (
              <span
                key={email}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 text-[11px] font-mono border border-slate-200"
              >
                {email}
                <button
                  type="button"
                  onClick={() => removeEmail(email)}
                  className="text-slate-400 hover:text-red-600"
                  aria-label={`Remove ${email}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Critical Event Trigger Matrix */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Event Trigger Rules
          </h3>
          <span className="text-[11px] text-slate-500 tabular-nums">
            {draft.triggers.length} of {SECURITY_ALERT_TRIGGERS.length} triggers active
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {SECURITY_ALERT_TRIGGERS.map((trigger) => {
            const checked = draft.triggers.includes(trigger.key);
            return (
              <label
                key={trigger.key}
                className={`flex items-start gap-2.5 p-3 rounded-lg border text-xs cursor-pointer transition-colors ${
                  checked
                    ? 'border-flag-500/40 bg-emerald-50/35'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleTrigger(trigger.key)}
                  className="mt-0.5 rounded border-slate-300 text-flag-500 focus:ring-flag-500"
                />
                <span className="min-w-0 space-y-0.5">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-slate-900">{trigger.label}</span>
                    <span
                      className={`px-1.5 py-0.2 text-[9px] font-bold uppercase rounded border ${SEVERITY_BADGE[trigger.severity]}`}
                    >
                      {trigger.severity}
                    </span>
                  </span>
                  <span className="block text-[11px] text-slate-500 leading-snug">
                    {trigger.description}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Persistent Delivery History */}
      <div className="border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <span className="text-xs font-semibold text-slate-800">
              Alert Delivery History
            </span>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Saved to Firestore across server restarts · showing {filteredDeliveries.length} of{' '}
              {deliveries.length} loaded
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter delivery status"
              value={deliveryStatusFilter}
              onChange={(e) => setDeliveryStatusFilter(e.target.value as 'all' | 'ok' | 'failed')}
              className="px-2.5 py-1 text-[11px] font-medium bg-white border border-slate-200 rounded-lg text-slate-700"
            >
              <option value="all">All statuses</option>
              <option value="ok">Delivered</option>
              <option value="failed">Failed</option>
            </select>
            <select
              aria-label="Filter delivery channel"
              value={deliveryChannelFilter}
              onChange={(e) =>
                setDeliveryChannelFilter(e.target.value as 'all' | WebhookProvider | 'email')
              }
              className="px-2.5 py-1 text-[11px] font-medium bg-white border border-slate-200 rounded-lg text-slate-700"
            >
              <option value="all">All channels</option>
              <option value="slack">Slack</option>
              <option value="discord">Discord</option>
              <option value="email">Email</option>
              <option value="generic">HTTPS JSON</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-6 text-center text-xs text-slate-500">
            Loading persisted delivery history...
          </div>
        ) : filteredDeliveries.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            {deliveries.length === 0
              ? 'No alert deliveries recorded yet. Send a test alert above to confirm Slack, Discord, or email delivery.'
              : 'No deliveries match the selected filters.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead className="border-b border-slate-100 text-slate-500 bg-white">
                <tr>
                  <th className="py-2 px-3 font-medium">Time</th>
                  <th className="py-2 px-3 font-medium">Channel</th>
                  <th className="py-2 px-3 font-medium">Trigger</th>
                  <th className="py-2 px-3 font-medium">Triggered By</th>
                  <th className="py-2 px-3 font-medium">Status</th>
                  <th className="py-2 px-3 font-medium text-right">Latency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDeliveries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="py-2 px-3 text-slate-500 whitespace-nowrap tabular-nums">
                      {new Date(entry.timestampIso).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-2 px-3 font-medium text-slate-800 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        {entry.channelName}
                        {entry.isTest && (
                          <span className="px-1.5 py-0.5 text-[9px] font-semibold uppercase rounded bg-slate-100 text-slate-600 border border-slate-200">
                            Test
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-600 whitespace-nowrap">
                      {entry.trigger}
                    </td>
                    <td className="py-2 px-3 text-slate-500 font-mono whitespace-nowrap max-w-[180px] truncate">
                      {entry.actorEmail || '—'}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {entry.ok ? (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                          OK{entry.statusCode ? ` ${entry.statusCode}` : ''}
                        </span>
                      ) : (
                        <span
                          title={entry.error || 'Failed'}
                          className="inline-block max-w-[260px] truncate align-bottom px-1.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 font-semibold"
                        >
                          {entry.error || 'Failed'}
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-slate-500 tabular-nums whitespace-nowrap">
                      {entry.latencyMs}ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {deliveryHasMore && !loading && (
          <div className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-100 flex justify-center">
            <button
              type="button"
              disabled={loadingMoreDeliveries}
              onClick={() => void handleLoadMoreDeliveries()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50"
            >
              {loadingMoreDeliveries && <Loader2 className="w-3 h-3 animate-spin" />}
              {loadingMoreDeliveries ? 'Loading...' : 'Load Older Deliveries'}
            </button>
          </div>
        )}
      </div>

      {/* Dirty Save Bar */}
      {isDirty && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-amber-900">
            <span className="font-semibold">Unsaved security alert changes</span> ·{' '}
            {draft.enabled ? 'Dispatching ON' : 'Dispatching PAUSED'} ·{' '}
            {draft.webhooks.filter((w) => w.enabled).length} active webhook
            {draft.webhooks.filter((w) => w.enabled).length === 1 ? '' : 's'}
          </p>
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
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-flag-500 hover:bg-flag-600 rounded-lg disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Alert Policy'}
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
