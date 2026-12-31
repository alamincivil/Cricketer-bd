import { auth } from '../firebase';
import type { FirestoreMetricsSnapshot } from './firestoreMetrics';

export type QuotaWebhookProvider = 'slack' | 'discord';
export type QuotaThresholdOption = 50 | 60 | 75 | 80 | 90;

export interface QuotaWebhookChannel {
  id: string;
  name: string;
  provider: QuotaWebhookProvider;
  url: string;
  enabled: boolean;
  createdAtIso: string;
}

export interface QuotaAlertConfig {
  enabled: boolean;
  warningThresholdPct: QuotaThresholdOption;
  alertOnCritical: boolean;
  useSecurityAlertChannels: boolean;
  channels: QuotaWebhookChannel[];
  /** Maps threshold key (e.g. "80", "100") to last Pacific YYYY-MM-DD alerted */
  lastAlertedByThreshold: Record<string, string>;
}

export interface QuotaAlertDeliveryEntry {
  id: string;
  timestampIso: string;
  channelName: string;
  provider: QuotaWebhookProvider;
  thresholdPct: number;
  ok: boolean;
  statusCode?: number;
  latencyMs: number;
  error?: string;
  isTest: boolean;
}

export const QUOTA_THRESHOLD_OPTIONS: readonly QuotaThresholdOption[] = [50, 60, 75, 80, 90];
export const FREE_DAILY_READ_LIMIT = 50_000;

const CONFIG_STORAGE_KEY = 'cbd_fs_quota_webhook_v1';
const LOG_STORAGE_KEY = 'cbd_fs_quota_webhook_log_v1';
const MAX_CHANNELS = 5;
const MAX_LOG_ENTRIES = 12;

export const DEFAULT_QUOTA_ALERT_CONFIG: QuotaAlertConfig = {
  enabled: false,
  warningThresholdPct: 80,
  alertOnCritical: true,
  useSecurityAlertChannels: true,
  channels: [],
  lastAlertedByThreshold: {},
};

const inFlightThresholds = new Set<string>();

function isValidThreshold(value: unknown): value is QuotaThresholdOption {
  return value === 50 || value === 60 || value === 75 || value === 80 || value === 90;
}

export function detectQuotaWebhookProvider(rawUrl: string): QuotaWebhookProvider | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return null;
    const host = parsed.hostname.toLowerCase();
    if (host === 'hooks.slack.com' && parsed.pathname.startsWith('/services/')) {
      return 'slack';
    }
    if (
      (host === 'discord.com' || host === 'discordapp.com') &&
      parsed.pathname.startsWith('/api/webhooks/')
    ) {
      return 'discord';
    }
    return null;
  } catch {
    return null;
  }
}

export function validateQuotaWebhookUrl(raw: string): {
  valid: boolean;
  provider?: QuotaWebhookProvider;
  normalized?: string;
  error?: string;
} {
  const clean = raw.trim();
  if (!clean) {
    return { valid: false, error: 'Enter a Slack or Discord HTTPS webhook URL.' };
  }
  if (clean.length > 400) {
    return { valid: false, error: 'Webhook URL is too long (max 400 characters).' };
  }
  let parsed: URL;
  try {
    parsed = new URL(clean);
  } catch {
    return { valid: false, error: 'Enter a valid URL starting with https://.' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, error: 'Only HTTPS webhook URLs are allowed.' };
  }
  if (parsed.username || parsed.password) {
    return { valid: false, error: 'Webhook URLs must not include embedded credentials.' };
  }
  const provider = detectQuotaWebhookProvider(parsed.toString());
  if (!provider) {
    return {
      valid: false,
      error:
        'Use an official Slack (https://hooks.slack.com/services/...) or Discord (https://discord.com/api/webhooks/...) webhook URL.',
    };
  }
  return { valid: true, provider, normalized: parsed.toString() };
}

export function maskQuotaWebhookUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const tail = parsed.pathname.slice(-6);
    return `${parsed.host}/...${tail}`;
  } catch {
    return 'https://...';
  }
}

export function loadQuotaAlertConfig(): QuotaAlertConfig {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return { ...DEFAULT_QUOTA_ALERT_CONFIG, channels: [], lastAlertedByThreshold: {} };
  }
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_QUOTA_ALERT_CONFIG, channels: [], lastAlertedByThreshold: {} };
    const parsed = JSON.parse(raw) as Partial<QuotaAlertConfig>;
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_QUOTA_ALERT_CONFIG, channels: [], lastAlertedByThreshold: {} };
    }

    const channels: QuotaWebhookChannel[] = [];
    if (Array.isArray(parsed.channels)) {
      for (const item of parsed.channels) {
        if (!item || typeof item !== 'object') continue;
        const ch = item as Partial<QuotaWebhookChannel>;
        const check = typeof ch.url === 'string' ? validateQuotaWebhookUrl(ch.url) : { valid: false };
        if (!check.valid || !check.provider || !check.normalized) continue;
        channels.push({
          id:
            typeof ch.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(ch.id)
              ? ch.id
              : `qw-${Math.random().toString(36).slice(2, 10)}`,
          name:
            typeof ch.name === 'string' && ch.name.trim()
              ? ch.name.trim().slice(0, 60)
              : check.provider === 'slack'
                ? 'Slack Quota Alert'
                : 'Discord Quota Alert',
          provider: check.provider,
          url: check.normalized,
          enabled: ch.enabled !== false,
          createdAtIso:
            typeof ch.createdAtIso === 'string' && ch.createdAtIso.trim()
              ? ch.createdAtIso.trim().slice(0, 40)
              : new Date().toISOString(),
        });
        if (channels.length >= MAX_CHANNELS) break;
      }
    }

    const lastAlertedByThreshold: Record<string, string> = {};
    if (parsed.lastAlertedByThreshold && typeof parsed.lastAlertedByThreshold === 'object') {
      for (const [k, v] of Object.entries(parsed.lastAlertedByThreshold)) {
        if (/^\d{1,3}$/.test(k) && typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
          lastAlertedByThreshold[k] = v;
        }
      }
    }

    return {
      enabled: Boolean(parsed.enabled),
      warningThresholdPct: isValidThreshold(parsed.warningThresholdPct)
        ? parsed.warningThresholdPct
        : DEFAULT_QUOTA_ALERT_CONFIG.warningThresholdPct,
      alertOnCritical:
        typeof parsed.alertOnCritical === 'boolean'
          ? parsed.alertOnCritical
          : DEFAULT_QUOTA_ALERT_CONFIG.alertOnCritical,
      useSecurityAlertChannels:
        typeof parsed.useSecurityAlertChannels === 'boolean'
          ? parsed.useSecurityAlertChannels
          : DEFAULT_QUOTA_ALERT_CONFIG.useSecurityAlertChannels,
      channels,
      lastAlertedByThreshold,
    };
  } catch {
    return { ...DEFAULT_QUOTA_ALERT_CONFIG, channels: [], lastAlertedByThreshold: {} };
  }
}

export function saveQuotaAlertConfig(next: QuotaAlertConfig): QuotaAlertConfig {
  const normalized: QuotaAlertConfig = {
    enabled: Boolean(next.enabled),
    warningThresholdPct: isValidThreshold(next.warningThresholdPct)
      ? next.warningThresholdPct
      : DEFAULT_QUOTA_ALERT_CONFIG.warningThresholdPct,
    alertOnCritical: Boolean(next.alertOnCritical),
    useSecurityAlertChannels: Boolean(next.useSecurityAlertChannels),
    channels: next.channels.slice(0, MAX_CHANNELS),
    lastAlertedByThreshold: { ...next.lastAlertedByThreshold },
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(normalized));
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('cbd:quota-config-updated'));
    }
  } catch {
    // Ignore storage errors
  }
  return normalized;
}

export function loadQuotaAlertHistory(): QuotaAlertDeliveryEntry[] {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as QuotaAlertDeliveryEntry[]).slice(0, MAX_LOG_ENTRIES) : [];
  } catch {
    return [];
  }
}

function appendQuotaAlertHistory(entries: QuotaAlertDeliveryEntry[]): QuotaAlertDeliveryEntry[] {
  const merged = [...entries, ...loadQuotaAlertHistory()].slice(0, MAX_LOG_ENTRIES);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(merged));
    }
  } catch {
    // Ignore storage errors
  }
  return merged;
}

export function clearQuotaAlertHistory(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(LOG_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function getBearerHeaders(): Promise<Record<string, string> | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;
  try {
    const token = await user.getIdToken();
    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  } catch {
    return null;
  }
}

export interface SendQuotaAlertOptions {
  config: QuotaAlertConfig;
  dailyReads: number;
  dailyWrites: number;
  dateId: string;
  thresholdPct: number;
  isTest: boolean;
  /** Optional single channel override for per-row test pings */
  onlyChannelId?: string;
}

export async function dispatchQuotaWebhookAlert(options: SendQuotaAlertOptions): Promise<{
  dispatched: number;
  succeeded: number;
  results: QuotaAlertDeliveryEntry[];
}> {
  const headers = await getBearerHeaders();
  if (!headers) {
    throw new Error('Verified Google admin session required to send webhook alerts.');
  }

  const targetChannels = options.onlyChannelId
    ? options.config.channels.filter((c) => c.id === options.onlyChannelId)
    : options.config.channels.filter((c) => c.enabled);

  const res = await fetch('/api/security-alerts/quota-alert', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      isTest: options.isTest,
      dailyReads: options.dailyReads,
      dailyWrites: options.dailyWrites,
      dailyLimit: FREE_DAILY_READ_LIMIT,
      thresholdPct: options.thresholdPct,
      dateId: options.dateId,
      useSecurityAlertChannels: options.onlyChannelId
        ? false
        : options.config.useSecurityAlertChannels,
      channels: targetChannels.map((c) => ({
        name: c.name,
        url: c.url,
        enabled: true,
      })),
    }),
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || `Webhook alert failed (HTTP ${res.status}).`);
  }

  const data = (await res.json()) as {
    dispatched: number;
    succeeded: number;
    results: QuotaAlertDeliveryEntry[];
  };
  if (Array.isArray(data.results) && data.results.length > 0) {
    appendQuotaAlertHistory(data.results);
  }
  return data;
}

/**
 * Automatically pings configured Slack/Discord webhooks once per Pacific day
 * when recorded daily reads cross the warning threshold (or 100% critical cap).
 */
export async function maybeTriggerQuotaWebhook(snapshot: FirestoreMetricsSnapshot): Promise<void> {
  if (typeof window === 'undefined') return;
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const config = loadQuotaAlertConfig();
  if (!config.enabled) return;
  if (
    !config.useSecurityAlertChannels &&
    config.channels.filter((c) => c.enabled).length === 0
  ) {
    return;
  }

  const readPct = (snapshot.dailyReads / FREE_DAILY_READ_LIMIT) * 100;
  let triggeredThreshold: number | null = null;

  if (config.alertOnCritical && readPct >= 100) {
    triggeredThreshold = 100;
  } else if (readPct >= config.warningThresholdPct) {
    triggeredThreshold = config.warningThresholdPct;
  }

  if (triggeredThreshold === null) return;

  const thresholdKey = String(triggeredThreshold);
  const flightKey = `${snapshot.dailyDateId}:${thresholdKey}`;
  if (config.lastAlertedByThreshold[thresholdKey] === snapshot.dailyDateId) return;
  if (inFlightThresholds.has(flightKey)) return;

  inFlightThresholds.add(flightKey);
  try {
    const res = await dispatchQuotaWebhookAlert({
      config,
      dailyReads: snapshot.dailyReads,
      dailyWrites: snapshot.dailyWrites,
      dateId: snapshot.dailyDateId,
      thresholdPct: triggeredThreshold,
      isTest: false,
    });
    if (res.succeeded > 0) {
      const latest = loadQuotaAlertConfig();
      saveQuotaAlertConfig({
        ...latest,
        lastAlertedByThreshold: {
          ...latest.lastAlertedByThreshold,
          [thresholdKey]: snapshot.dailyDateId,
        },
      });
    }
  } catch {
    // Background threshold check must never disrupt admin UI navigation
  } finally {
    inFlightThresholds.delete(flightKey);
  }
}
