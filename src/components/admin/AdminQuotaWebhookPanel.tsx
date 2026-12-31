import React, { useMemo, useState, useSyncExternalStore } from 'react';
import {
  AlertCircle,
  BellRing,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Plus,
  Send,
  Trash2,
  Webhook,
} from 'lucide-react';
import {
  getFirestoreMetricsSnapshot,
  subscribeFirestoreMetrics,
} from '../../services/firestoreMetrics';
import {
  FREE_DAILY_READ_LIMIT,
  QUOTA_THRESHOLD_OPTIONS,
  QuotaAlertConfig,
  QuotaAlertDeliveryEntry,
  QuotaThresholdOption,
  QuotaWebhookChannel,
  clearQuotaAlertHistory,
  detectQuotaWebhookProvider,
  dispatchQuotaWebhookAlert,
  loadQuotaAlertConfig,
  loadQuotaAlertHistory,
  maskQuotaWebhookUrl,
  saveQuotaAlertConfig,
  validateQuotaWebhookUrl,
} from '../../services/quotaAlerts';

interface AdminQuotaWebhookPanelProps {
  /** Server-side webhook endpoint verifies manage_rbac permission. */
  canDispatch: boolean;
  /** Optional callback to open the Security Alerts tab where shared channels live. */
  onOpenSecurityAlerts?: () => void;
}

function generateChannelId(): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `qw-${rand}`;
}

function formatTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function AdminQuotaWebhookPanel({
  canDispatch,
  onOpenSecurityAlerts,
}: AdminQuotaWebhookPanelProps) {
  const snapshot = useSyncExternalStore(
    subscribeFirestoreMetrics,
    getFirestoreMetricsSnapshot,
    getFirestoreMetricsSnapshot
  );

  const [config, setConfig] = useState<QuotaAlertConfig>(() => loadQuotaAlertConfig());
  const [history, setHistory] = useState<QuotaAlertDeliveryEntry[]>(() => loadQuotaAlertHistory());
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [testingId, setTestingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const detectedProvider = useMemo(
    () => (newUrl.trim() ? detectQuotaWebhookProvider(newUrl) : null),
    [newUrl]
  );

  const updateConfig = (patch: Partial<QuotaAlertConfig>) => {
    const next = saveQuotaAlertConfig({ ...config, ...patch });
    setConfig(next);
    setFeedback(null);
  };

  const readPct = (snapshot.dailyReads / FREE_DAILY_READ_LIMIT) * 100;
  const triggerReadCount = Math.round((FREE_DAILY_READ_LIMIT * config.warningThresholdPct) / 100);
  const hasEnabledTarget =
    config.useSecurityAlertChannels || config.channels.some((c) => c.enabled);

  const handleAddChannel = (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError(null);
    setFeedback(null);

    const check = validateQuotaWebhookUrl(newUrl);
    if (!check.valid || !check.provider || !check.normalized) {
      setUrlError(check.error || 'Enter a valid Slack or Discord HTTPS webhook URL.');
      return;
    }
    if (config.channels.length >= 5) {
      setUrlError('Maximum of 5 dedicated quota webhook channels reached.');
      return;
    }
    if (config.channels.some((c) => c.url === check.normalized)) {
      setUrlError('This webhook URL is already added.');
      return;
    }

    const channel: QuotaWebhookChannel = {
      id: generateChannelId(),
      name:
        newName.trim().slice(0, 60) ||
        (check.provider === 'slack' ? 'Slack Quota Alert' : 'Discord Quota Alert'),
      provider: check.provider,
      url: check.normalized,
      enabled: true,
      createdAtIso: new Date().toISOString(),
    };

    updateConfig({ channels: [channel, ...config.channels] });
    setNewName('');
    setNewUrl('');
    setFeedback({
      type: 'ok',
      text: `Added ${channel.provider === 'slack' ? 'Slack' : 'Discord'} webhook "${channel.name}".`,
    });
  };

  const handleToggleChannel = (id: string) => {
    updateConfig({
      channels: config.channels.map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c)),
    });
  };

  const handleDeleteChannel = (id: string) => {
    updateConfig({
      channels: config.channels.filter((c) => c.id !== id),
    });
  };

  const handleSendTest = async (onlyChannelId?: string) => {
    if (!canDispatch || testingId !== null) return;
    setTestingId(onlyChannelId ?? 'all');
    setFeedback(null);
    try {
      const res = await dispatchQuotaWebhookAlert({
        config,
        dailyReads: snapshot.dailyReads,
        dailyWrites: snapshot.dailyWrites,
        dateId: snapshot.dailyDateId,
        thresholdPct: config.warningThresholdPct,
        isTest: true,
        onlyChannelId,
      });
      setHistory(loadQuotaAlertHistory());
      if (res.succeeded === res.dispatched && res.dispatched > 0) {
        setFeedback({
          type: 'ok',
          text: `Test ping delivered to ${res.succeeded} Slack/Discord channel${res.succeeded === 1 ? '' : 's'}.`,
        });
      } else {
        const failed = res.results.find((r) => !r.ok);
        setFeedback({
          type: 'err',
          text: `${res.succeeded} of ${res.dispatched} pings succeeded${failed?.error ? ` (${failed.error})` : ''}.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to dispatch test webhook ping.',
      });
    } finally {
      setTestingId(null);
    }
  };

  const handleClearLog = () => {
    clearQuotaAlertHistory();
    setHistory([]);
  };

  const lastWarningAlertDate = config.lastAlertedByThreshold[String(config.warningThresholdPct)];
  const lastCriticalAlertDate = config.lastAlertedByThreshold['100'];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-2.5">
          <BellRing className="w-5 h-5 text-flag-500 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Firestore Quota Alert Webhooks (Slack &amp; Discord)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Automatically ping Slack or Discord once per Pacific day when recorded daily Firestore
              reads cross your warning threshold. Sent securely through the server (settings stored
              locally with zero extra Firestore writes).
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={config.enabled}
          aria-label="Enable Firestore quota webhook alerts"
          onClick={() => updateConfig({ enabled: !config.enabled })}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
            config.enabled
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span
            className={`inline-block w-2 h-2 rounded-full ${
              config.enabled ? 'bg-emerald-500' : 'bg-slate-400'
            }`}
          />
          {config.enabled ? 'Quota Alerts Enabled' : 'Quota Alerts Paused'}
        </button>
      </div>

      {!canDispatch && (
        <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            Server-side webhook pings require the <span className="font-mono font-semibold">manage_rbac</span>{' '}
            permission (Super Admin).
          </span>
        </div>
      )}

      {/* Threshold & Channel Routing */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700">Warning Read Threshold</p>
          <div className="grid grid-cols-5 gap-1.5">
            {QUOTA_THRESHOLD_OPTIONS.map((pct: QuotaThresholdOption) => {
              const active = config.warningThresholdPct === pct;
              return (
                <button
                  key={pct}
                  type="button"
                  onClick={() => updateConfig({ warningThresholdPct: pct })}
                  className={`py-2 px-1 rounded-lg border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                    active
                      ? 'border-flag-500 bg-emerald-50/50 text-slate-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {pct}%
                  {pct === 80 && (
                    <span className="block text-[9px] font-medium text-emerald-700">Default</span>
                  )}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-500 tabular-nums">
            Pings at <strong className="text-slate-700">{triggerReadCount.toLocaleString()}</strong>{' '}
            reads/day (current: {snapshot.dailyReads.toLocaleString()} ·{' '}
            {readPct < 0.1 && readPct > 0 ? '<0.1%' : `${readPct.toFixed(1)}%`}).
          </p>
        </div>

        <div className="space-y-2.5 p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={config.alertOnCritical}
              onChange={(e) => updateConfig({ alertOnCritical: e.target.checked })}
              className="mt-0.5 rounded border-slate-300 text-flag-500 focus:ring-flag-500"
            />
            <span>
              <strong className="text-slate-900">Send critical alert at 100%</strong> (50,000 reads/day)
              {lastCriticalAlertDate && (
                <span className="block text-[10px] text-slate-500">
                  Last critical alert: {lastCriticalAlertDate}
                </span>
              )}
            </span>
          </label>
          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={config.useSecurityAlertChannels}
              onChange={(e) => updateConfig({ useSecurityAlertChannels: e.target.checked })}
              className="mt-0.5 rounded border-slate-300 text-flag-500 focus:ring-flag-500"
            />
            <span>
              <strong className="text-slate-900">Include active Security Alert Slack/Discord channels</strong>
              <span className="block text-[10px] text-slate-500">
                Reuses Slack/Discord webhooks configured in{' '}
                {onOpenSecurityAlerts ? (
                  <button
                    type="button"
                    onClick={onOpenSecurityAlerts}
                    className="text-flag-600 font-semibold hover:underline cursor-pointer"
                  >
                    Alerts &amp; Webhooks
                  </button>
                ) : (
                  'Alerts & Webhooks'
                )}
                .
              </span>
            </span>
          </label>
          {lastWarningAlertDate && (
            <p className="text-[10px] text-slate-500 pt-0.5 border-t border-slate-200/80">
              Last {config.warningThresholdPct}% alert sent: <span className="font-mono">{lastWarningAlertDate}</span> (PT)
            </p>
          )}
        </div>
      </div>

      {/* Add Dedicated Webhook URL Form */}
      <form onSubmit={handleAddChannel} className="space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <Webhook className="w-3.5 h-3.5 text-slate-500" />
            Dedicated Quota Webhook Channels
          </p>
          <span className="text-[11px] text-slate-400 tabular-nums">
            {config.channels.length} / 5 channels
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Channel label (e.g. #firestore-alerts)"
            maxLength={60}
            className="sm:col-span-4 px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500/30 focus:border-flag-500"
          />
          <div className="sm:col-span-6 relative">
            <input
              type="url"
              value={newUrl}
              onChange={(e) => {
                setNewUrl(e.target.value);
                if (urlError) setUrlError(null);
              }}
              placeholder="https://hooks.slack.com/services/... or https://discord.com/api/webhooks/..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-flag-500/30 focus:border-flag-500"
            />
            {detectedProvider && (
              <span
                className={`absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                  detectedProvider === 'slack'
                    ? 'bg-purple-50 text-purple-700 border-purple-200'
                    : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                }`}
              >
                {detectedProvider === 'slack' ? 'Slack' : 'Discord'}
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={config.channels.length >= 5}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>

        {urlError && (
          <p className="text-[11px] text-red-600 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {urlError}
          </p>
        )}
      </form>

      {/* Saved Dedicated Channels */}
      {config.channels.length > 0 && (
        <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
          {config.channels.map((ch) => {
            const revealed = Boolean(revealedIds[ch.id]);
            const isTestingThis = testingId === ch.id;
            return (
              <div
                key={ch.id}
                className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">{ch.name}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${
                        ch.provider === 'slack'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                      }`}
                    >
                      {ch.provider === 'slack' ? 'Slack' : 'Discord'}
                    </span>
                    <span
                      className={`text-[10px] font-semibold ${
                        ch.enabled ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {ch.enabled ? 'Active' : 'Paused'}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-slate-500 truncate max-w-md">
                    {revealed ? ch.url : maskQuotaWebhookUrl(ch.url)}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedIds((prev) => ({ ...prev, [ch.id]: !prev[ch.id] }))
                    }
                    aria-label={revealed ? 'Hide webhook URL' : 'Reveal webhook URL'}
                    className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    disabled={!canDispatch || testingId !== null}
                    onClick={() => void handleSendTest(ch.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {isTestingThis ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Send className="w-3 h-3" />
                    )}
                    Test
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleChannel(ch.id)}
                    className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium cursor-pointer"
                  >
                    {ch.enabled ? 'Pause' : 'Resume'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteChannel(ch.id)}
                    aria-label={`Remove ${ch.name}`}
                    className="p-1.5 rounded-md text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {feedback && (
        <div
          className={`p-3 rounded-lg border flex items-center gap-2 text-xs ${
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

      {/* Global Test Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          disabled={!canDispatch || testingId !== null || !hasEnabledTarget}
          onClick={() => void handleSendTest()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-flag-500 hover:bg-flag-600 text-white text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
        >
          {testingId === 'all' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          {testingId === 'all' ? 'Sending Test Ping...' : 'Send Test Quota Alert'}
        </button>

        <span className="text-[11px] text-slate-400">
          Only official Slack &amp; Discord HTTPS webhooks allowed · Max 1 ping/day per threshold
        </span>
      </div>

      {/* Local Delivery History */}
      {history.length > 0 && (
        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-800">
              Recent Quota Webhook Deliveries ({history.length})
            </span>
            <button
              type="button"
              onClick={handleClearLog}
              className="text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Clear Log
            </button>
          </div>
          <div className="divide-y divide-slate-100 max-h-44 overflow-y-auto">
            {history.map((entry) => (
              <div
                key={entry.id}
                className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                      entry.ok
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-red-50 text-red-700 border-red-200'
                    }`}
                  >
                    {entry.ok ? `OK${entry.statusCode ? ` ${entry.statusCode}` : ''}` : entry.error || 'ERR'}
                  </span>
                  <span className="font-semibold text-slate-900">{entry.channelName}</span>
                  <span className="text-[10px] uppercase tracking-wide text-slate-500">
                    {entry.isTest ? 'Test' : `${entry.thresholdPct}% Alert`}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {entry.latencyMs}ms · {formatTime(entry.timestampIso)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
