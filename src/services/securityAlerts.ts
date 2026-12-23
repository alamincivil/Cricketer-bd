import {
  DocumentData,
  QueryConstraint,
  QueryDocumentSnapshot,
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  AlertDeliveryLogEntry,
  DEFAULT_SECURITY_ALERTS_POLICY,
  SecurityAlertSeverity,
  SecurityAlertTriggerKey,
  SecurityAlertsPolicy,
  WebhookProvider,
  sanitizeSecurityAlertsPolicy,
} from '../utils/securityAlerts';

export interface SecurityAlertsServerStatus {
  emailDeliveryConfigured: boolean;
  emailUsingCustomFrom?: boolean;
  emailFromFallbackReason?: 'consumer_domain';
  envSlackConfigured: boolean;
  envDiscordConfigured: boolean;
  envAlertEmailConfigured: boolean;
  recentDeliveries: AlertDeliveryLogEntry[];
}

async function getBearerHeader(): Promise<Record<string, string> | null> {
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

export async function fetchSecurityAlertsPolicy(): Promise<SecurityAlertsPolicy> {
  const path = 'meta/securityAlerts';
  try {
    const snap = await getDoc(doc(db, 'meta', 'securityAlerts'));
    if (!snap.exists()) {
      return {
        ...DEFAULT_SECURITY_ALERTS_POLICY,
        emailRecipients: [],
        triggers: [...DEFAULT_SECURITY_ALERTS_POLICY.triggers],
        webhooks: [],
      };
    }
    return sanitizeSecurityAlertsPolicy(snap.data());
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function syncSecurityAlertsToServer(): Promise<void> {
  const headers = await getBearerHeader();
  if (!headers) return;
  try {
    await fetch('/api/security-alerts/sync', {
      method: 'POST',
      headers,
      body: JSON.stringify({}),
    });
  } catch {
    // Non-blocking sync
  }
}

export async function saveSecurityAlertsPolicy(
  next: SecurityAlertsPolicy
): Promise<SecurityAlertsPolicy> {
  const path = 'meta/securityAlerts';
  const actorEmail = (auth.currentUser?.email || 'admin').trim().slice(0, 200);
  const sanitized = sanitizeSecurityAlertsPolicy({
    ...next,
    updatedBy: actorEmail,
  });

  try {
    await setDoc(doc(db, 'meta', 'securityAlerts'), {
      enabled: sanitized.enabled,
      emailEnabled: sanitized.emailEnabled,
      emailRecipients: sanitized.emailRecipients,
      triggers: sanitized.triggers,
      webhooks: sanitized.webhooks,
      updatedBy: actorEmail,
      updatedAt: serverTimestamp(),
    });
    await syncSecurityAlertsToServer();
    return sanitized;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchSecurityAlertsStatus(): Promise<SecurityAlertsServerStatus | null> {
  const headers = await getBearerHeader();
  if (!headers) return null;
  try {
    const res = await fetch('/api/security-alerts/status', {
      method: 'GET',
      cache: 'no-store',
      headers,
    });
    if (!res.ok) return null;
    return (await res.json()) as SecurityAlertsServerStatus;
  } catch {
    return null;
  }
}

export async function sendTestSecurityAlert(options?: {
  channelId?: string;
  sendEmail?: boolean;
  emailOnly?: boolean;
}): Promise<{
  results: AlertDeliveryLogEntry[];
  recentDeliveries: AlertDeliveryLogEntry[];
}> {
  const headers = await getBearerHeader();
  if (!headers) {
    throw new Error('Verified Google admin session required to send test alerts.');
  }
  const res = await fetch('/api/security-alerts/test', {
    method: 'POST',
    headers,
    body: JSON.stringify(options || {}),
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || `Test alert failed (HTTP ${res.status}).`);
  }
  return (await res.json()) as {
    results: AlertDeliveryLogEntry[];
    recentDeliveries: AlertDeliveryLogEntry[];
  };
}

export interface DispatchSecurityAlertPayload {
  trigger: SecurityAlertTriggerKey;
  summary: string;
  details?: string;
  actorRole?: string;
  ipAddress?: string;
  geoLocation?: string;
  deviceFingerprint?: string;
  resourceType?: string;
  resourceId?: string;
}

export async function dispatchSecurityAlert(
  payload: DispatchSecurityAlertPayload
): Promise<void> {
  const headers = await getBearerHeader();
  if (!headers) return;
  try {
    await fetch('/api/security-alerts/dispatch', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
  } catch {
    // Non-blocking background alert dispatch
  }
}

export interface PersistedAlertDeliveriesPage {
  entries: AlertDeliveryLogEntry[];
  cursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export async function fetchPersistedAlertDeliveries(options?: {
  pageSize?: number;
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
}): Promise<PersistedAlertDeliveriesPage> {
  const pageSize = Math.max(10, Math.min(50, Math.round(options?.pageSize ?? 25)));
  const path = 'securityAlertDeliveries';
  const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')];
  if (options?.cursor) {
    constraints.push(startAfter(options.cursor));
  }
  constraints.push(limit(pageSize));

  try {
    const snap = await getDocs(query(collection(db, path), ...constraints));
    const entries: AlertDeliveryLogEntry[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const createdAt = data.createdAt;
      let timestampIso = new Date().toISOString();
      if (createdAt instanceof Timestamp) {
        timestampIso = createdAt.toDate().toISOString();
      } else if (createdAt instanceof Date) {
        timestampIso = createdAt.toISOString();
      } else if (typeof data.timestampIso === 'string') {
        timestampIso = data.timestampIso;
      }
      const severityRaw = data.severity;
      const severity: SecurityAlertSeverity =
        severityRaw === 'critical' || severityRaw === 'high' || severityRaw === 'medium'
          ? severityRaw
          : 'high';
      const chTypeRaw = data.channelType;
      const channelType: WebhookProvider | 'email' =
        chTypeRaw === 'slack' ||
        chTypeRaw === 'discord' ||
        chTypeRaw === 'generic' ||
        chTypeRaw === 'email'
          ? chTypeRaw
          : 'generic';
      return {
        id: d.id,
        timestampIso,
        trigger: typeof data.trigger === 'string' ? data.trigger : 'security_alert_change',
        severity,
        channelName: typeof data.channelName === 'string' ? data.channelName : 'Channel',
        channelType,
        ok: Boolean(data.ok),
        ...(typeof data.statusCode === 'number' ? { statusCode: data.statusCode } : {}),
        latencyMs: typeof data.latencyMs === 'number' ? data.latencyMs : 0,
        ...(typeof data.error === 'string' && data.error ? { error: data.error } : {}),
        ...(typeof data.isTest === 'boolean' ? { isTest: data.isTest } : {}),
        ...(typeof data.actorEmail === 'string' ? { actorEmail: data.actorEmail } : {}),
        persisted: true,
      };
    });
    const lastDoc = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
    return {
      entries,
      cursor: lastDoc,
      hasMore: snap.docs.length === pageSize,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
