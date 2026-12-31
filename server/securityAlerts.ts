import crypto from 'crypto';
import dns from 'dns/promises';
import express from 'express';
import type { Express, Request, Response } from 'express';
import fs from 'fs';
import { isIP } from 'net';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type SecurityAlertTriggerKey =
  | 'rbac_grant_revoke'
  | 'rbac_permission_override'
  | 'ip_whitelist_change'
  | 'ip_whitelist_block'
  | 'bulk_sync_overwrite'
  | 'content_delete'
  | 'community_moderate'
  | 'security_alert_change';

type WebhookProvider = 'slack' | 'discord' | 'generic';
type Severity = 'critical' | 'high' | 'medium';

interface StoredWebhook {
  id: string;
  name: string;
  provider: WebhookProvider;
  url: string;
  enabled: boolean;
  events: string[];
}

interface StoredPolicy {
  enabled: boolean;
  emailEnabled: boolean;
  emailRecipients: string[];
  triggers: string[];
  webhooks: StoredWebhook[];
}

interface DeliveryLog {
  id: string;
  timestampIso: string;
  trigger: string;
  severity: Severity;
  channelName: string;
  channelType: WebhookProvider | 'email';
  ok: boolean;
  statusCode?: number;
  latencyMs: number;
  error?: string;
  isTest?: boolean;
  actorEmail?: string;
  persisted?: boolean;
}

interface VerifiedAuthUser {
  uid: string;
  email: string;
}

interface FirebaseAppletConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

const TRIGGER_LABELS: Record<SecurityAlertTriggerKey, { label: string; severity: Severity }> = {
  rbac_grant_revoke: { label: 'Admin Role Granted / Revoked', severity: 'critical' },
  ip_whitelist_block: { label: 'Blocked Non-Whitelisted IP Access', severity: 'critical' },
  rbac_permission_override: { label: 'Permission Override / Role Matrix Change', severity: 'high' },
  ip_whitelist_change: { label: 'IP Whitelist Policy Updated', severity: 'high' },
  security_alert_change: { label: 'Webhook or Alert Rule Modified', severity: 'high' },
  bulk_sync_overwrite: { label: 'Firestore Sync or Reset Run', severity: 'high' },
  content_delete: { label: 'Content or Record Deletion', severity: 'medium' },
  community_moderate: { label: 'Community Moderation / Poll Reset', severity: 'medium' },
};

const VALID_TRIGGERS = new Set<string>(Object.keys(TRIGGER_LABELS));
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const MAX_DELIVERY_LOGS = 20;

let cachedProjectConfig: { projectId: string; databaseId: string } | null = null;
let googleCertsCache: { certs: Record<string, string>; expiresAt: number } | null = null;
let activePolicy: StoredPolicy = {
  enabled: false,
  emailEnabled: false,
  emailRecipients: [],
  triggers: [],
  webhooks: [],
};
const deliveryHistory: DeliveryLog[] = [];
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function getProjectConfig(): { projectId: string; databaseId: string } {
  if (cachedProjectConfig) return cachedProjectConfig;
  let projectId = process.env.GOOGLE_CLOUD_PROJECT || '';
  let databaseId = '(default)';
  try {
    const raw = fs.readFileSync(path.join(__dirname, '..', 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as FirebaseAppletConfig;
    if (parsed.projectId) projectId = parsed.projectId;
    if (parsed.firestoreDatabaseId) databaseId = parsed.firestoreDatabaseId;
  } catch {
    // keep env fallback
  }
  cachedProjectConfig = { projectId, databaseId };
  return cachedProjectConfig;
}

function isPublicIp(ip: string): boolean {
  let clean = ip.trim().toLowerCase();
  if (clean.startsWith('::ffff:')) {
    clean = clean.slice(7);
  }
  const version = isIP(clean);
  if (version === 0) return false;
  if (version === 4) {
    if (
      clean.startsWith('0.') ||
      clean.startsWith('10.') ||
      clean.startsWith('127.') ||
      clean.startsWith('169.254.') ||
      clean.startsWith('192.168.') ||
      clean.startsWith('224.') ||
      clean.startsWith('240.')
    ) {
      return false;
    }
    const octets = clean.split('.').map(Number);
    if (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) return false;
    if (octets[0] === 100 && octets[1] >= 64 && octets[1] <= 127) return false;
    if (octets[0] === 198 && (octets[1] === 18 || octets[1] === 19)) return false;
    return true;
  }
  // IPv6
  if (clean === '::1' || clean === '::') return false;
  if (clean.startsWith('fc') || clean.startsWith('fd') || clean.startsWith('fe80:') || clean.startsWith('ff')) {
    return false;
  }
  return true;
}

async function validateWebhookUrlSafe(raw: string): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const clean = raw.trim();
  if (!clean || clean.length > 400) {
    return { ok: false, error: 'Webhook URL must be 1–400 characters.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(clean);
  } catch {
    return { ok: false, error: 'Invalid webhook URL.' };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only HTTPS webhook URLs are allowed.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Embedded credentials are not allowed in webhook URLs.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    return { ok: false, error: 'Local and internal hostnames are blocked.' };
  }
  if (isIP(host) !== 0) {
    if (!isPublicIp(host)) {
      return { ok: false, error: 'Private, loopback, and metadata IP addresses are blocked.' };
    }
    return { ok: true, url: parsed.toString() };
  }
  try {
    const resolved = await dns.lookup(host, { all: true });
    if (!resolved || resolved.length === 0) {
      return { ok: false, error: 'Webhook hostname could not be resolved.' };
    }
    for (const entry of resolved) {
      if (!isPublicIp(entry.address)) {
        return { ok: false, error: 'Webhook host resolves to a non-public IP address and was blocked.' };
      }
    }
  } catch {
    return { ok: false, error: 'Webhook DNS lookup failed.' };
  }
  return { ok: true, url: parsed.toString() };
}

function base64UrlDecode(segment: string): Buffer {
  const padLen = (4 - (segment.length % 4)) % 4;
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  return Buffer.from(padded, 'base64');
}

async function getGoogleCerts(): Promise<Record<string, string>> {
  if (googleCertsCache && Date.now() < googleCertsCache.expiresAt) {
    return googleCertsCache.certs;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(GOOGLE_CERTS_URL, { signal: controller.signal });
    if (!res.ok) throw new Error('Unable to fetch Google Auth certs');
    const certs = (await res.json()) as Record<string, string>;
    const cc = res.headers.get('cache-control') || '';
    const match = /max-age=(\d+)/i.exec(cc);
    const maxAgeMs = match ? Math.min(Number(match[1]) * 1000, 3600_000) : 300_000;
    googleCertsCache = { certs, expiresAt: Date.now() + maxAgeMs };
    return certs;
  } finally {
    clearTimeout(timer);
  }
}

async function verifyBearerToken(req: Request): Promise<{ user: VerifiedAuthUser; token: string } | null> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(base64UrlDecode(parts[0]).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(base64UrlDecode(parts[1]).toString('utf8')) as {
      iss?: string;
      aud?: string;
      exp?: number;
      sub?: string;
      email?: string;
      email_verified?: boolean;
    };
    if (header.alg !== 'RS256' || !header.kid) return null;

    const { projectId } = getProjectConfig();
    if (!projectId) return null;
    if (payload.aud !== projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (!payload.exp || payload.exp * 1000 < Date.now()) return null;
    if (!payload.sub || !payload.email || payload.email_verified !== true) return null;

    const certs = await getGoogleCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const signature = base64UrlDecode(parts[2]);
    if (!verifier.verify(cert, signature)) return null;

    return {
      user: { uid: payload.sub, email: payload.email },
      token,
    };
  } catch {
    return null;
  }
}

function checkRateLimit(key: string, maxPerMin: number): boolean {
  const now = Date.now();
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt < now) {
    if (rateBuckets.size > 512) rateBuckets.clear();
    rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (existing.count >= maxPerMin) return false;
  existing.count += 1;
  return true;
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').trim().slice(0, maxLen);
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function recordDelivery(entry: DeliveryLog): void {
  deliveryHistory.unshift(entry);
  if (deliveryHistory.length > MAX_DELIVERY_LOGS) {
    deliveryHistory.length = MAX_DELIVERY_LOGS;
  }
}

async function persistDeliveriesToFirestore(
  entries: DeliveryLog[],
  idToken: string,
  actorEmail: string
): Promise<void> {
  if (entries.length === 0 || !idToken || !actorEmail) return;
  const { projectId, databaseId } = getProjectConfig();
  if (!projectId) return;

  const commitUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents:commit`;
  const docBase = `projects/${projectId}/databases/${databaseId}/documents/securityAlertDeliveries`;

  const writes = entries.slice(0, 12).map((entry) => {
    const safeId = entry.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || `dlv-${Date.now().toString(36)}`;
    const safeLatency = Math.max(0, Math.min(60000, Math.round(entry.latencyMs || 0)));
    const safeStatus =
      typeof entry.statusCode === 'number' &&
      Number.isInteger(entry.statusCode) &&
      entry.statusCode >= 100 &&
      entry.statusCode <= 599
        ? entry.statusCode
        : undefined;
    const fields: Record<string, unknown> = {
      id: { stringValue: safeId },
      trigger: { stringValue: VALID_TRIGGERS.has(entry.trigger) ? entry.trigger : 'security_alert_change' },
      severity: {
        stringValue:
          entry.severity === 'critical' || entry.severity === 'high' || entry.severity === 'medium'
            ? entry.severity
            : 'high',
      },
      channelName: { stringValue: sanitizeText(entry.channelName, 100) || 'Channel' },
      channelType: {
        stringValue:
          entry.channelType === 'slack' ||
          entry.channelType === 'discord' ||
          entry.channelType === 'generic' ||
          entry.channelType === 'email'
            ? entry.channelType
            : 'generic',
      },
      ok: { booleanValue: Boolean(entry.ok) },
      latencyMs: { integerValue: String(safeLatency) },
      actorEmail: { stringValue: actorEmail.slice(0, 200) },
    };
    if (safeStatus !== undefined) {
      fields.statusCode = { integerValue: String(safeStatus) };
    }
    const safeErr = entry.error ? sanitizeText(entry.error, 240) : '';
    if (safeErr) {
      fields.error = { stringValue: safeErr };
    }
    if (typeof entry.isTest === 'boolean') {
      fields.isTest = { booleanValue: entry.isTest };
    }

    return {
      update: {
        name: `${docBase}/${safeId}`,
        fields,
      },
      currentDocument: { exists: false },
      updateTransforms: [
        {
          fieldPath: 'createdAt',
          setToServerValue: 'REQUEST_TIME',
        },
      ],
    };
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(commitUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ writes }),
      signal: controller.signal,
    });
    if (res.ok) {
      for (const entry of entries) {
        entry.persisted = true;
      }
    }
  } catch {
    // Non-blocking secondary persistence: never break alert delivery response
  } finally {
    clearTimeout(timer);
  }
}

function unwrapFirestoreValue(val: unknown): unknown {
  if (!val || typeof val !== 'object') return undefined;
  const obj = val as Record<string, unknown>;
  if ('booleanValue' in obj) return Boolean(obj.booleanValue);
  if ('stringValue' in obj) return String(obj.stringValue);
  if ('integerValue' in obj) return Number(obj.integerValue);
  if ('doubleValue' in obj) return Number(obj.doubleValue);
  if ('arrayValue' in obj) {
    const arr = obj.arrayValue as { values?: unknown[] };
    return Array.isArray(arr?.values) ? arr.values.map(unwrapFirestoreValue) : [];
  }
  if ('mapValue' in obj) {
    const m = obj.mapValue as { fields?: Record<string, unknown> };
    const out: Record<string, unknown> = {};
    if (m?.fields && typeof m.fields === 'object') {
      for (const [k, v] of Object.entries(m.fields)) {
        out[k] = unwrapFirestoreValue(v);
      }
    }
    return out;
  }
  return undefined;
}

async function fetchPolicyFromFirestoreWithUserToken(idToken: string): Promise<StoredPolicy | null> {
  const { projectId, databaseId } = getProjectConfig();
  if (!projectId) return null;
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents/meta/securityAlerts`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${idToken}` },
      signal: controller.signal,
    });
    if (res.status === 404) {
      return {
        enabled: false,
        emailEnabled: false,
        emailRecipients: [],
        triggers: [],
        webhooks: [],
      };
    }
    if (!res.ok) return null;
    const doc = (await res.json()) as { fields?: Record<string, unknown> };
    if (!doc?.fields) return null;

    const raw: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(doc.fields)) {
      raw[k] = unwrapFirestoreValue(v);
    }

    const webhooks: StoredWebhook[] = [];
    if (Array.isArray(raw.webhooks)) {
      for (const item of raw.webhooks) {
        if (!item || typeof item !== 'object') continue;
        const w = item as Record<string, unknown>;
        if (typeof w.url !== 'string' || !w.url.trim()) continue;
        webhooks.push({
          id: sanitizeText(w.id, 64) || 'wh',
          name: sanitizeText(w.name, 80) || 'Security Webhook',
          provider:
            w.provider === 'slack' || w.provider === 'discord' ? w.provider : 'generic',
          url: w.url.trim().slice(0, 400),
          enabled: w.enabled !== false,
          events: Array.isArray(w.events)
            ? w.events.filter((e): e is string => typeof e === 'string')
            : ['all'],
        });
        if (webhooks.length >= 10) break;
      }
    }

    return {
      enabled: Boolean(raw.enabled),
      emailEnabled: Boolean(raw.emailEnabled),
      emailRecipients: Array.isArray(raw.emailRecipients)
        ? raw.emailRecipients
            .filter((e): e is string => typeof e === 'string' && e.includes('@'))
            .slice(0, 10)
        : [],
      triggers: Array.isArray(raw.triggers)
        ? raw.triggers.filter((t): t is string => typeof t === 'string' && VALID_TRIGGERS.has(t))
        : [],
      webhooks,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

interface AlertEventPayload {
  trigger: SecurityAlertTriggerKey;
  summary: string;
  details?: string;
  actorEmail: string;
  actorRole?: string;
  ipAddress?: string;
  geoLocation?: string;
  deviceFingerprint?: string;
  resourceType?: string;
  resourceId?: string;
  isTest?: boolean;
}

function buildWebhookBody(provider: WebhookProvider, event: AlertEventPayload): Record<string, unknown> {
  const meta = TRIGGER_LABELS[event.trigger] || { label: event.trigger, severity: 'high' as Severity };
  const heading = `${event.isTest ? '[TEST] ' : ''}[${meta.severity.toUpperCase()}] ${meta.label}`;
  const timestamp = new Date().toISOString();
  const networkText = [event.ipAddress, event.geoLocation].filter(Boolean).join(' · ') || 'Unavailable';

  if (provider === 'slack') {
    return {
      text: `${heading} — ${event.summary}`,
      blocks: [
        {
          type: 'header',
          text: { type: 'plain_text', text: heading.slice(0, 140), emoji: false },
        },
        {
          type: 'section',
          text: { type: 'mrkdwn', text: `*Summary:* ${event.summary}` },
        },
        {
          type: 'section',
          fields: [
            { type: 'mrkdwn', text: `*Actor:*\n${event.actorEmail}${event.actorRole ? ` (${event.actorRole})` : ''}` },
            { type: 'mrkdwn', text: `*Network:*\n${networkText}` },
            { type: 'mrkdwn', text: `*Device FP:*\n${event.deviceFingerprint || 'Not recorded'}` },
            { type: 'mrkdwn', text: `*Time (UTC):*\n${timestamp}` },
          ],
        },
        ...(event.details
          ? [
              {
                type: 'context',
                elements: [{ type: 'mrkdwn', text: `Details: ${event.details.slice(0, 400)}` }],
              },
            ]
          : []),
      ],
    };
  }

  if (provider === 'discord') {
    const color =
      meta.severity === 'critical' ? 0xdc2626 : meta.severity === 'high' ? 0xd97706 : 0x2563eb;
    return {
      username: 'Cricketer.bd Security',
      embeds: [
        {
          title: heading.slice(0, 240),
          description: event.summary.slice(0, 1000),
          color,
          fields: [
            { name: 'Actor', value: `${event.actorEmail}${event.actorRole ? ` (${event.actorRole})` : ''}`, inline: true },
            { name: 'Network', value: networkText.slice(0, 200), inline: true },
            { name: 'Device Fingerprint', value: event.deviceFingerprint || 'Not recorded', inline: true },
            ...(event.details
              ? [{ name: 'Details', value: event.details.slice(0, 500), inline: false }]
              : []),
          ],
          footer: { text: 'Cricketer.bd Admin Security Monitor' },
          timestamp,
        },
      ],
    };
  }

  return {
    source: 'cricketer.bd',
    test: Boolean(event.isTest),
    event: event.trigger,
    eventLabel: meta.label,
    severity: meta.severity,
    summary: event.summary,
    details: event.details || null,
    actor: {
      email: event.actorEmail,
      role: event.actorRole || null,
    },
    network: {
      ipAddress: event.ipAddress || null,
      geoLocation: event.geoLocation || null,
    },
    deviceFingerprint: event.deviceFingerprint || null,
    resource: {
      type: event.resourceType || null,
      id: event.resourceId || null,
    },
    timestampIso: timestamp,
  };
}

async function sendWebhook(
  channel: { name: string; provider: WebhookProvider; url: string },
  event: AlertEventPayload
): Promise<DeliveryLog> {
  const started = Date.now();
  const meta = TRIGGER_LABELS[event.trigger] || { label: event.trigger, severity: 'high' as Severity };
  const safeCheck = await validateWebhookUrlSafe(channel.url);
  if (!safeCheck.ok) {
    const entry: DeliveryLog = {
      id: `dlv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      timestampIso: new Date().toISOString(),
      trigger: event.trigger,
      severity: meta.severity,
      channelName: channel.name,
      channelType: channel.provider,
      ok: false,
      latencyMs: Date.now() - started,
      error: safeCheck.error,
    };
    recordDelivery(entry);
    return entry;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(safeCheck.url, {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildWebhookBody(channel.provider, event)),
      signal: controller.signal,
    });
    const entry: DeliveryLog = {
      id: `dlv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      timestampIso: new Date().toISOString(),
      trigger: event.trigger,
      severity: meta.severity,
      channelName: channel.name,
      channelType: channel.provider,
      ok: res.ok,
      statusCode: res.status,
      latencyMs: Date.now() - started,
      ...(res.ok ? {} : { error: `HTTP ${res.status}` }),
    };
    recordDelivery(entry);
    return entry;
  } catch (err) {
    const entry: DeliveryLog = {
      id: `dlv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      timestampIso: new Date().toISOString(),
      trigger: event.trigger,
      severity: meta.severity,
      channelName: channel.name,
      channelType: channel.provider,
      ok: false,
      latencyMs: Date.now() - started,
      error: err instanceof Error ? err.message.slice(0, 120) : 'Request failed',
    };
    recordDelivery(entry);
    return entry;
  } finally {
    clearTimeout(timer);
  }
}

const DEFAULT_RESEND_FROM = 'Cricketer.bd Security <onboarding@resend.dev>';
const CONSUMER_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.uk',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'proton.me',
  'protonmail.com',
]);

function extractBareEmail(raw: string): string {
  const angleMatch = /<([^<>]+)>/.exec(raw);
  return (angleMatch ? angleMatch[1] : raw).trim().replace(/^["']|["']$/g, '').toLowerCase();
}

function resolveResendFromConfig(): {
  from: string;
  replyTo?: string;
  usingCustomFrom: boolean;
  fallbackReason?: 'consumer_domain';
} {
  const rawFrom = process.env.SECURITY_ALERT_FROM_EMAIL?.trim() || '';
  if (!rawFrom) {
    return { from: DEFAULT_RESEND_FROM, usingCustomFrom: false };
  }
  const bare = extractBareEmail(rawFrom);
  const atIndex = bare.lastIndexOf('@');
  const domain = atIndex >= 0 ? bare.slice(atIndex + 1) : '';
  if (!domain || CONSUMER_EMAIL_DOMAINS.has(domain)) {
    return {
      from: DEFAULT_RESEND_FROM,
      ...(bare.includes('@') ? { replyTo: bare } : {}),
      usingCustomFrom: false,
      ...(domain && CONSUMER_EMAIL_DOMAINS.has(domain)
        ? { fallbackReason: 'consumer_domain' as const }
        : {}),
    };
  }
  return {
    from: rawFrom,
    usingCustomFrom: true,
  };
}

async function sendResendEmail(
  recipients: string[],
  event: AlertEventPayload
): Promise<DeliveryLog | null> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromConfig = resolveResendFromConfig();
  if (!apiKey || recipients.length === 0) return null;

  const started = Date.now();
  const meta = TRIGGER_LABELS[event.trigger] || { label: event.trigger, severity: 'high' as Severity };
  const subject = `${event.isTest ? '[TEST] ' : ''}[Cricketer.bd ${meta.severity.toUpperCase()}] ${meta.label}`;
  const html = `
    <div style="font-family: sans-serif; color: #0f172a; line-height: 1.5; max-width: 560px;">
      <h2 style="margin: 0 0 8px;">${escapeHtml(subject)}</h2>
      <p style="margin: 0 0 12px;"><strong>Summary:</strong> ${escapeHtml(event.summary)}</p>
      <p style="margin: 0 0 6px; font-size: 13px;"><strong>Actor:</strong> ${escapeHtml(event.actorEmail)}${event.actorRole ? ` (${escapeHtml(event.actorRole)})` : ''}</p>
      <p style="margin: 0 0 6px; font-size: 13px;"><strong>Network:</strong> ${escapeHtml([event.ipAddress, event.geoLocation].filter(Boolean).join(' · ') || 'Unavailable')}</p>
      <p style="margin: 0 0 6px; font-size: 13px;"><strong>Device Fingerprint:</strong> ${escapeHtml(event.deviceFingerprint || 'Not recorded')}</p>
      ${event.details ? `<p style="margin: 8px 0 0; font-size: 13px; color: #475569;"><strong>Details:</strong> ${escapeHtml(event.details)}</p>` : ''}
    </div>
  `.trim();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromConfig.from,
        ...(fromConfig.replyTo ? { reply_to: fromConfig.replyTo } : {}),
        to: recipients.slice(0, 10),
        subject: subject.slice(0, 140),
        html,
      }),
      signal: controller.signal,
    });
    let errorDetail: string | undefined;
    if (!res.ok) {
      try {
        const errJson = (await res.json()) as { message?: string; name?: string };
        errorDetail = sanitizeText(errJson?.message || errJson?.name, 240) || `HTTP ${res.status}`;
      } catch {
        errorDetail = `HTTP ${res.status}`;
      }
    }
    const entry: DeliveryLog = {
      id: `dlv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      timestampIso: new Date().toISOString(),
      trigger: event.trigger,
      severity: meta.severity,
      channelName: `Email (${recipients.length})`,
      channelType: 'email',
      ok: res.ok,
      statusCode: res.status,
      latencyMs: Date.now() - started,
      ...(res.ok ? {} : { error: errorDetail || `HTTP ${res.status}` }),
    };
    recordDelivery(entry);
    return entry;
  } catch (err) {
    const entry: DeliveryLog = {
      id: `dlv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      timestampIso: new Date().toISOString(),
      trigger: event.trigger,
      severity: meta.severity,
      channelName: `Email (${recipients.length})`,
      channelType: 'email',
      ok: false,
      latencyMs: Date.now() - started,
      error: err instanceof Error ? err.message.slice(0, 120) : 'Email request failed',
    };
    recordDelivery(entry);
    return entry;
  } finally {
    clearTimeout(timer);
  }
}

export function registerSecurityAlertRoutes(app: Express): void {
  const jsonParser = express.json({ limit: '64kb' });

  app.get('/api/security-alerts/status', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const authCtx = await verifyBearerToken(req);
    if (!authCtx) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const firestorePolicy = await fetchPolicyFromFirestoreWithUserToken(authCtx.token);
    if (!firestorePolicy) {
      res.status(403).json({ error: 'Manage RBAC permission required.' });
      return;
    }
    activePolicy = firestorePolicy;

    const fromConfig = resolveResendFromConfig();
    res.json({
      emailDeliveryConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
      emailUsingCustomFrom: fromConfig.usingCustomFrom,
      ...(fromConfig.fallbackReason ? { emailFromFallbackReason: fromConfig.fallbackReason } : {}),
      envSlackConfigured: Boolean(process.env.SECURITY_SLACK_WEBHOOK_URL?.trim()),
      envDiscordConfigured: Boolean(process.env.SECURITY_DISCORD_WEBHOOK_URL?.trim()),
      envAlertEmailConfigured: Boolean(process.env.SECURITY_ALERT_EMAIL?.trim()),
      recentDeliveries: deliveryHistory,
    });
  });

  app.post('/api/security-alerts/sync', jsonParser, async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const authCtx = await verifyBearerToken(req);
    if (!authCtx) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const firestorePolicy = await fetchPolicyFromFirestoreWithUserToken(authCtx.token);
    if (!firestorePolicy) {
      res.status(403).json({ error: 'Manage RBAC permission required.' });
      return;
    }
    activePolicy = firestorePolicy;
    res.json({
      synced: true,
      enabled: activePolicy.enabled,
      activeWebhooks: activePolicy.webhooks.filter((w) => w.enabled).length,
      activeTriggers: activePolicy.triggers.length,
    });
  });

  app.post('/api/security-alerts/test', jsonParser, async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const authCtx = await verifyBearerToken(req);
    if (!authCtx) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!checkRateLimit(`test:${authCtx.user.uid}`, 10)) {
      res.status(429).json({ error: 'Too many test alerts. Wait a minute and try again.' });
      return;
    }
    const firestorePolicy = await fetchPolicyFromFirestoreWithUserToken(authCtx.token);
    if (!firestorePolicy) {
      res.status(403).json({ error: 'Manage RBAC permission required.' });
      return;
    }
    activePolicy = firestorePolicy;

    const body = (req.body || {}) as {
      channelId?: string;
      sendEmail?: boolean;
      emailOnly?: boolean;
    };
    const testEvent: AlertEventPayload = {
      trigger: 'security_alert_change',
      summary: 'Test security alert dispatched from Cricketer.bd /admin/settings.',
      details: `Initiated by ${authCtx.user.email} to confirm real-time delivery.`,
      actorEmail: authCtx.user.email,
      actorRole: 'security_admin',
      isTest: true,
    };

    const results: DeliveryLog[] = [];
    if (!body.emailOnly) {
      const targetWebhooks = body.channelId
        ? activePolicy.webhooks.filter((w) => w.id === body.channelId)
        : activePolicy.webhooks.filter((w) => w.enabled);

      for (const wh of targetWebhooks) {
        results.push(await sendWebhook(wh, testEvent));
      }
    }

    if (body.emailOnly || body.sendEmail || (!body.channelId && activePolicy.emailEnabled)) {
      const recipients =
        activePolicy.emailRecipients.length > 0
          ? activePolicy.emailRecipients
          : process.env.SECURITY_ALERT_EMAIL?.trim()
            ? [process.env.SECURITY_ALERT_EMAIL.trim()]
            : [];
      const emailRes = await sendResendEmail(recipients, testEvent);
      if (emailRes) results.push(emailRes);
    }

    for (const entry of results) {
      entry.isTest = true;
      entry.actorEmail = authCtx.user.email;
    }
    if (results.length > 0) {
      await persistDeliveriesToFirestore(results, authCtx.token, authCtx.user.email);
    }

    res.json({
      results,
      recentDeliveries: deliveryHistory,
    });
  });

  app.post('/api/security-alerts/dispatch', jsonParser, async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const authCtx = await verifyBearerToken(req);
    if (!authCtx) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!checkRateLimit(`dispatch:${authCtx.user.uid}`, 20)) {
      res.status(429).json({ error: 'Alert dispatch rate limit exceeded.' });
      return;
    }

    const raw = (req.body || {}) as Record<string, unknown>;
    const triggerRaw = sanitizeText(raw.trigger, 64);
    if (!VALID_TRIGGERS.has(triggerRaw)) {
      res.status(400).json({ error: 'Unknown alert trigger.' });
      return;
    }
    const trigger = triggerRaw as SecurityAlertTriggerKey;
    const summary = sanitizeText(raw.summary, 400);
    if (summary.length < 3) {
      res.status(400).json({ error: 'Alert summary is required.' });
      return;
    }

    const event: AlertEventPayload = {
      trigger,
      summary,
      details: sanitizeText(raw.details, 600) || undefined,
      actorEmail: authCtx.user.email,
      actorRole: sanitizeText(raw.actorRole, 40) || undefined,
      ipAddress: sanitizeText(raw.ipAddress, 64) || undefined,
      geoLocation: sanitizeText(raw.geoLocation, 140) || undefined,
      deviceFingerprint: sanitizeText(raw.deviceFingerprint, 40) || undefined,
      resourceType: sanitizeText(raw.resourceType, 40) || undefined,
      resourceId: sanitizeText(raw.resourceId, 128) || undefined,
    };

    const promises: Array<Promise<DeliveryLog | null>> = [];

    const envEmail = process.env.SECURITY_ALERT_EMAIL?.trim();
    let policyEmailSent = false;

    if (activePolicy.enabled && activePolicy.triggers.includes(trigger)) {
      for (const wh of activePolicy.webhooks) {
        if (!wh.enabled) continue;
        if (!wh.events.includes('all') && !wh.events.includes(trigger)) continue;
        promises.push(sendWebhook(wh, event));
      }
      const policyRecipients =
        activePolicy.emailRecipients.length > 0
          ? activePolicy.emailRecipients
          : envEmail
            ? [envEmail]
            : [];
      if (activePolicy.emailEnabled && policyRecipients.length > 0) {
        policyEmailSent = true;
        promises.push(sendResendEmail(policyRecipients, event));
      }
    }

    // Optional env-configured default channels always fire on configured critical triggers
    const envSlack = process.env.SECURITY_SLACK_WEBHOOK_URL?.trim();
    const envDiscord = process.env.SECURITY_DISCORD_WEBHOOK_URL?.trim();
    const isCriticalOrHigh = TRIGGER_LABELS[trigger].severity !== 'medium';
    if (envSlack && isCriticalOrHigh) {
      promises.push(sendWebhook({ name: 'Env Slack Webhook', provider: 'slack', url: envSlack }, event));
    }
    if (envDiscord && isCriticalOrHigh) {
      promises.push(sendWebhook({ name: 'Env Discord Webhook', provider: 'discord', url: envDiscord }, event));
    }
    if (envEmail && isCriticalOrHigh && !policyEmailSent) {
      promises.push(sendResendEmail([envEmail], event));
    }

    if (promises.length === 0) {
      res.json({ dispatched: 0 });
      return;
    }

    const settled = await Promise.all(promises);
    const delivered = settled.filter((r): r is DeliveryLog => Boolean(r));
    for (const entry of delivered) {
      entry.isTest = false;
      entry.actorEmail = authCtx.user.email;
    }
    if (delivered.length > 0) {
      await persistDeliveriesToFirestore(delivered, authCtx.token, authCtx.user.email);
    }
    res.json({
      dispatched: delivered.length,
      succeeded: delivered.filter((d) => d.ok).length,
    });
  });

  app.post('/api/security-alerts/quota-alert', jsonParser, async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const authCtx = await verifyBearerToken(req);
    if (!authCtx) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!checkRateLimit(`quota:${authCtx.user.uid}`, 6)) {
      res.status(429).json({ error: 'Too many quota alerts sent. Wait a minute and try again.' });
      return;
    }
    const firestorePolicy = await fetchPolicyFromFirestoreWithUserToken(authCtx.token);
    if (!firestorePolicy) {
      res.status(403).json({ error: 'Manage RBAC permission required to dispatch quota webhooks.' });
      return;
    }
    activePolicy = firestorePolicy;

    const raw = (req.body || {}) as Record<string, unknown>;
    const isTest = Boolean(raw.isTest);
    const dailyReads = Math.max(0, Math.min(100_000_000, Math.round(Number(raw.dailyReads) || 0)));
    const dailyWrites = Math.max(0, Math.min(100_000_000, Math.round(Number(raw.dailyWrites) || 0)));
    const dailyLimit = Math.max(1, Math.min(100_000_000, Math.round(Number(raw.dailyLimit) || 50_000)));
    const thresholdPct = Math.max(1, Math.min(200, Math.round(Number(raw.thresholdPct) || 80)));
    const dateIdRaw = sanitizeText(raw.dateId, 16);
    const dateId = /^\d{4}-\d{2}-\d{2}$/.test(dateIdRaw)
      ? dateIdRaw
      : new Date().toISOString().slice(0, 10);
    const useSecurityAlertChannels = Boolean(raw.useSecurityAlertChannels);

    const targets: Array<{ name: string; provider: 'slack' | 'discord'; url: string }> = [];
    const seenUrls = new Set<string>();

    const isAllowedQuotaHost = (rawUrl: string): 'slack' | 'discord' | null => {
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
    };

    const addTarget = (name: string, rawUrl: string) => {
      const cleanUrl = rawUrl.trim();
      if (!cleanUrl || seenUrls.has(cleanUrl)) return;
      const detected = isAllowedQuotaHost(cleanUrl);
      if (!detected) return;
      seenUrls.add(cleanUrl);
      targets.push({
        name: sanitizeText(name, 80) || (detected === 'slack' ? 'Slack Quota Alert' : 'Discord Quota Alert'),
        provider: detected,
        url: cleanUrl,
      });
    };

    if (Array.isArray(raw.channels)) {
      for (const item of raw.channels.slice(0, 5)) {
        if (!item || typeof item !== 'object') continue;
        const ch = item as Record<string, unknown>;
        if (ch.enabled === false) continue;
        if (typeof ch.url !== 'string') continue;
        addTarget(typeof ch.name === 'string' ? ch.name : 'Quota Webhook', ch.url);
      }
    }

    if (useSecurityAlertChannels) {
      for (const wh of activePolicy.webhooks) {
        if (!wh.enabled) continue;
        if (wh.provider === 'slack' || wh.provider === 'discord') {
          addTarget(wh.name, wh.url);
        }
      }
    }

    const envQuotaSlack = process.env.QUOTA_SLACK_WEBHOOK_URL?.trim();
    const envQuotaDiscord = process.env.QUOTA_DISCORD_WEBHOOK_URL?.trim();
    if (envQuotaSlack) addTarget('Env Slack Quota Webhook', envQuotaSlack);
    if (envQuotaDiscord) addTarget('Env Discord Quota Webhook', envQuotaDiscord);

    if (targets.length === 0) {
      res.status(400).json({
        error: 'No valid Slack or Discord webhook URLs configured. Add an https://hooks.slack.com/services/... or https://discord.com/api/webhooks/... URL.',
      });
      return;
    }

    const pctUsed = Math.round((dailyReads / dailyLimit) * 1000) / 10;
    const isCritical = pctUsed >= 100 || thresholdPct >= 100;
    const severityLabel = isCritical ? 'CRITICAL' : 'WARNING';
    const heading = `${isTest ? '[TEST] ' : ''}[${severityLabel}] Firestore Daily Read Quota (${pctUsed}%)`;
    const summaryText = isTest
      ? `Test quota alert from Cricketer.bd Admin Settings (threshold: ${thresholdPct}%, current reads: ${dailyReads.toLocaleString()} / ${dailyLimit.toLocaleString()}).`
      : `Daily Firestore reads reached ${dailyReads.toLocaleString()} / ${dailyLimit.toLocaleString()} (${pctUsed}%), crossing the ${thresholdPct}% threshold on ${dateId} (Pacific Time).`;
    const timestamp = new Date().toISOString();

    const buildQuotaPayload = (provider: 'slack' | 'discord'): Record<string, unknown> => {
      if (provider === 'slack') {
        return {
          text: `${heading} — ${summaryText}`,
          blocks: [
            {
              type: 'header',
              text: { type: 'plain_text', text: heading.slice(0, 140), emoji: false },
            },
            {
              type: 'section',
              text: { type: 'mrkdwn', text: summaryText },
            },
            {
              type: 'section',
              fields: [
                { type: 'mrkdwn', text: `*Daily Reads:*\n${dailyReads.toLocaleString()} / ${dailyLimit.toLocaleString()}` },
                { type: 'mrkdwn', text: `*Daily Writes:*\n${dailyWrites.toLocaleString()}` },
                { type: 'mrkdwn', text: `*Threshold:*\n${thresholdPct}%` },
                { type: 'mrkdwn', text: `*Pacific Date:*\n${dateId}` },
              ],
            },
            {
              type: 'context',
              elements: [
                { type: 'mrkdwn', text: `Triggered by ${authCtx.user.email} · Quotas reset midnight PT` },
              ],
            },
          ],
        };
      }
      return {
        username: 'Cricketer.bd Quota Monitor',
        embeds: [
          {
            title: heading.slice(0, 240),
            description: summaryText.slice(0, 1000),
            color: isCritical ? 0xdc2626 : 0xd97706,
            fields: [
              { name: 'Daily Reads', value: `${dailyReads.toLocaleString()} / ${dailyLimit.toLocaleString()} (${pctUsed}%)`, inline: true },
              { name: 'Daily Writes', value: dailyWrites.toLocaleString(), inline: true },
              { name: 'Threshold', value: `${thresholdPct}%`, inline: true },
              { name: 'Pacific Date', value: dateId, inline: true },
              { name: 'Triggered By', value: authCtx.user.email, inline: true },
            ],
            footer: { text: 'Cricketer.bd Firestore Quota Monitor · Resets midnight PT' },
            timestamp,
          },
        ],
      };
    };

    const results: Array<{
      id: string;
      timestampIso: string;
      channelName: string;
      provider: 'slack' | 'discord';
      thresholdPct: number;
      ok: boolean;
      statusCode?: number;
      latencyMs: number;
      error?: string;
      isTest: boolean;
    }> = [];

    for (const target of targets) {
      const started = Date.now();
      const safeCheck = await validateWebhookUrlSafe(target.url);
      if (!safeCheck.ok) {
        results.push({
          id: `qa-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          timestampIso: new Date().toISOString(),
          channelName: target.name,
          provider: target.provider,
          thresholdPct,
          ok: false,
          latencyMs: Date.now() - started,
          error: safeCheck.error,
          isTest,
        });
        continue;
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const resp = await fetch(safeCheck.url, {
          method: 'POST',
          redirect: 'error',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(buildQuotaPayload(target.provider)),
          signal: controller.signal,
        });
        results.push({
          id: `qa-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          timestampIso: new Date().toISOString(),
          channelName: target.name,
          provider: target.provider,
          thresholdPct,
          ok: resp.ok,
          statusCode: resp.status,
          latencyMs: Date.now() - started,
          ...(resp.ok ? {} : { error: `HTTP ${resp.status}` }),
          isTest,
        });
      } catch (err) {
        results.push({
          id: `qa-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          timestampIso: new Date().toISOString(),
          channelName: target.name,
          provider: target.provider,
          thresholdPct,
          ok: false,
          latencyMs: Date.now() - started,
          error: err instanceof Error ? err.message.slice(0, 100) : 'Request failed',
          isTest,
        });
      } finally {
        clearTimeout(timer);
      }
    }

    res.json({
      dispatched: results.length,
      succeeded: results.filter((r) => r.ok).length,
      results,
    });
  });
}
