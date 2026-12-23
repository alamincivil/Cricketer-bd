export type SecurityAlertTriggerKey =
  | 'rbac_grant_revoke'
  | 'rbac_permission_override'
  | 'ip_whitelist_change'
  | 'ip_whitelist_block'
  | 'bulk_sync_overwrite'
  | 'content_delete'
  | 'community_moderate'
  | 'security_alert_change';

export type WebhookProvider = 'slack' | 'discord' | 'generic';

export type SecurityAlertSeverity = 'critical' | 'high' | 'medium';

export interface SecurityAlertTriggerMeta {
  key: SecurityAlertTriggerKey;
  label: string;
  description: string;
  severity: SecurityAlertSeverity;
  defaultEnabled: boolean;
}

export const SECURITY_ALERT_TRIGGERS: SecurityAlertTriggerMeta[] = [
  {
    key: 'rbac_grant_revoke',
    label: 'Admin Role Granted or Revoked',
    description: 'Fires immediately when an administrator is added or removed from the team.',
    severity: 'critical',
    defaultEnabled: true,
  },
  {
    key: 'ip_whitelist_block',
    label: 'Blocked Non-Whitelisted IP Access',
    description: 'Fires when a Captain, Moderator, or Editor is blocked by the IP whitelist gate.',
    severity: 'critical',
    defaultEnabled: true,
  },
  {
    key: 'rbac_permission_override',
    label: 'Permission Override or Role Matrix Change',
    description: 'Fires when custom permissions or the shared RBAC role matrix are modified.',
    severity: 'high',
    defaultEnabled: true,
  },
  {
    key: 'ip_whitelist_change',
    label: 'IP Whitelist Policy Updated',
    description: 'Fires when authorized IP/CIDR rules or enforcement toggles are modified.',
    severity: 'high',
    defaultEnabled: true,
  },
  {
    key: 'security_alert_change',
    label: 'Webhook or Alert Trigger Modified',
    description: 'Fires when alert channels, recipient emails, or trigger rules are changed.',
    severity: 'high',
    defaultEnabled: true,
  },
  {
    key: 'bulk_sync_overwrite',
    label: 'Firestore Sync or Reset Executed',
    description: 'Fires when bulk JSON sync or overwrite operations run on catalog data.',
    severity: 'high',
    defaultEnabled: true,
  },
  {
    key: 'content_delete',
    label: 'Content or Record Deletion',
    description: 'Fires when players, fixtures, trophies, scorecards, or milestones are deleted.',
    severity: 'medium',
    defaultEnabled: false,
  },
  {
    key: 'community_moderate',
    label: 'Community Moderation or Poll Reset',
    description: 'Fires when corrections are triaged, polls reset, or arcade scores moderated.',
    severity: 'medium',
    defaultEnabled: false,
  },
];

export const TRIGGER_META_MAP: Record<SecurityAlertTriggerKey, SecurityAlertTriggerMeta> =
  SECURITY_ALERT_TRIGGERS.reduce(
    (acc, item) => {
      acc[item.key] = item;
      return acc;
    },
    {} as Record<SecurityAlertTriggerKey, SecurityAlertTriggerMeta>
  );

export const ALL_TRIGGER_KEYS: SecurityAlertTriggerKey[] = SECURITY_ALERT_TRIGGERS.map(
  (t) => t.key
);

export const DEFAULT_ENABLED_TRIGGERS: SecurityAlertTriggerKey[] = SECURITY_ALERT_TRIGGERS.filter(
  (t) => t.defaultEnabled
).map((t) => t.key);

export interface WebhookChannelConfig {
  id: string;
  name: string;
  provider: WebhookProvider;
  url: string;
  enabled: boolean;
  events: Array<SecurityAlertTriggerKey | 'all'>;
  createdAtIso: string;
}

export interface SecurityAlertsPolicy {
  enabled: boolean;
  emailEnabled: boolean;
  emailRecipients: string[];
  triggers: SecurityAlertTriggerKey[];
  webhooks: WebhookChannelConfig[];
  updatedBy?: string;
}

export const DEFAULT_SECURITY_ALERTS_POLICY: SecurityAlertsPolicy = {
  enabled: false,
  emailEnabled: false,
  emailRecipients: [],
  triggers: [...DEFAULT_ENABLED_TRIGGERS],
  webhooks: [],
};

export interface AlertDeliveryLogEntry {
  id: string;
  timestampIso: string;
  trigger: string;
  severity: SecurityAlertSeverity;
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

export function detectWebhookProvider(url: string): WebhookProvider {
  const lower = url.toLowerCase();
  if (lower.includes('hooks.slack.com')) return 'slack';
  if (lower.includes('discord.com/api/webhooks') || lower.includes('discordapp.com/api/webhooks')) {
    return 'discord';
  }
  return 'generic';
}

export function validateWebhookUrlInput(raw: string): {
  valid: boolean;
  normalized?: string;
  error?: string;
} {
  const clean = raw.trim();
  if (!clean) return { valid: false, error: 'Enter an HTTPS webhook URL.' };
  if (clean.length > 400) return { valid: false, error: 'Webhook URL is too long (max 400 chars).' };
  let parsed: URL;
  try {
    parsed = new URL(clean);
  } catch {
    return { valid: false, error: 'Enter a valid absolute URL starting with https://.' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, error: 'Only HTTPS webhook URLs are allowed for security.' };
  }
  if (parsed.username || parsed.password) {
    return { valid: false, error: 'Webhook URLs must not contain embedded credentials.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '169.254.169.254' ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  ) {
    return { valid: false, error: 'Local, private, and internal network hosts are blocked.' };
  }
  return { valid: true, normalized: parsed.toString() };
}

export function isValidAlertEmail(raw: string): boolean {
  const clean = raw.trim().toLowerCase();
  return clean.length >= 5 && clean.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean);
}

export function sanitizeSecurityAlertsPolicy(raw: unknown): SecurityAlertsPolicy {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_SECURITY_ALERTS_POLICY,
      emailRecipients: [],
      triggers: [...DEFAULT_ENABLED_TRIGGERS],
      webhooks: [],
    };
  }
  const obj = raw as Record<string, unknown>;
  const validTriggerSet = new Set<string>(ALL_TRIGGER_KEYS);
  const validProviders = new Set<string>(['slack', 'discord', 'generic']);

  const emailRecipients = Array.isArray(obj.emailRecipients)
    ? Array.from(
        new Set(
          obj.emailRecipients
            .filter((e): e is string => typeof e === 'string' && isValidAlertEmail(e))
            .map((e) => e.trim().toLowerCase())
        )
      ).slice(0, 10)
    : [];

  const triggers = Array.isArray(obj.triggers)
    ? Array.from(
        new Set(
          obj.triggers.filter(
            (t): t is SecurityAlertTriggerKey => typeof t === 'string' && validTriggerSet.has(t)
          )
        )
      ).slice(0, 10)
    : [...DEFAULT_ENABLED_TRIGGERS];

  const webhooks: WebhookChannelConfig[] = [];
  if (Array.isArray(obj.webhooks)) {
    for (const item of obj.webhooks) {
      if (!item || typeof item !== 'object') continue;
      const w = item as Record<string, unknown>;
      const urlCheck =
        typeof w.url === 'string' ? validateWebhookUrlInput(w.url) : { valid: false };
      if (!urlCheck.valid || !urlCheck.normalized) continue;
      const id =
        typeof w.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(w.id)
          ? w.id
          : `wh-${Math.random().toString(36).slice(2, 10)}`;
      const name = typeof w.name === 'string' ? w.name.trim().slice(0, 80) : 'Security Webhook';
      const provider: WebhookProvider =
        typeof w.provider === 'string' && validProviders.has(w.provider)
          ? (w.provider as WebhookProvider)
          : detectWebhookProvider(urlCheck.normalized);
      const eventsRaw = Array.isArray(w.events) ? w.events : ['all'];
      const events = Array.from(
        new Set(
          eventsRaw.filter(
            (ev): ev is SecurityAlertTriggerKey | 'all' =>
              typeof ev === 'string' && (ev === 'all' || validTriggerSet.has(ev))
          )
        )
      );
      webhooks.push({
        id,
        name: name || 'Security Webhook',
        provider,
        url: urlCheck.normalized,
        enabled: w.enabled !== false,
        events: events.length > 0 ? events : ['all'],
        createdAtIso:
          typeof w.createdAtIso === 'string' && w.createdAtIso.trim()
            ? w.createdAtIso.trim().slice(0, 40)
            : new Date().toISOString(),
      });
      if (webhooks.length >= 10) break;
    }
  }

  return {
    enabled: Boolean(obj.enabled),
    emailEnabled: Boolean(obj.emailEnabled),
    emailRecipients,
    triggers,
    webhooks,
    ...(typeof obj.updatedBy === 'string' && obj.updatedBy.trim()
      ? { updatedBy: obj.updatedBy.trim().slice(0, 200) }
      : {}),
  };
}

export function classifyAuditEventTrigger(input: {
  action: string;
  resourceType: string;
  resourceId?: string;
}): SecurityAlertTriggerKey | null {
  if (input.resourceId === 'ip-whitelist-block') return 'ip_whitelist_block';
  if (input.resourceId === 'ip-whitelist') return 'ip_whitelist_change';
  if (input.resourceId === 'security-alerts') return 'security_alert_change';
  if (input.action === 'grant_admin' || input.action === 'revoke_admin') {
    return 'rbac_grant_revoke';
  }
  if (
    input.resourceType === 'admin' &&
    (input.resourceId === 'rbac-matrix' || input.action === 'update')
  ) {
    return 'rbac_permission_override';
  }
  if (input.action === 'sync') return 'bulk_sync_overwrite';
  if (input.action === 'delete') return 'content_delete';
  if (input.action === 'moderate') return 'community_moderate';
  return null;
}
