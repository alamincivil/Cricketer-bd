import {
  DocumentData,
  Query,
  QueryConstraint,
  QueryDocumentSnapshot,
  QuerySnapshot,
  Timestamp,
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  AuditDeviceType,
  getAuditClientContext,
} from './clientContext';
import { classifyAuditEventTrigger } from '../utils/securityAlerts';
import { dispatchSecurityAlert } from './securityAlerts';

export type { AuditDeviceType };

export type AuditActorRole = 'super_admin' | 'editor' | 'captain' | 'moderator';

export type AuditAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'moderate'
  | 'pin'
  | 'unpin'
  | 'sync'
  | 'grant_admin'
  | 'revoke_admin';

export type AuditResourceType =
  | 'player'
  | 'captain'
  | 'era'
  | 'milestone'
  | 'tournament'
  | 'fixture'
  | 'trophy'
  | 'match'
  | 'debate'
  | 'quiz'
  | 'correction'
  | 'community'
  | 'admin'
  | 'system';

export interface AdminAuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorName?: string;
  actorRole?: AuditActorRole;
  action: AuditAction;
  resourceType: AuditResourceType;
  resourceId?: string;
  resourceLabel?: string;
  summary: string;
  details?: string;
  ipAddress?: string;
  geoLocation?: string;
  geoCountryCode?: string;
  geoIsp?: string;
  deviceFingerprint?: string;
  deviceLabel?: string;
  deviceType?: AuditDeviceType;
  deviceTimezone?: string;
  createdAt?: Timestamp | Date | null;
}

export interface LogAdminActionInput {
  action: AuditAction;
  resourceType: AuditResourceType;
  resourceId?: string;
  resourceLabel?: string;
  summary: string;
  details?: string;
}

let cachedActorRole: AuditActorRole | null = null;
let cachedActorName: string | null = null;

export function setAuditActorContext(
  role: AuditActorRole | null,
  displayName?: string | null
): void {
  cachedActorRole = role;
  cachedActorName = displayName?.trim() || null;
}

function generateAuditLogId(): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `aud-${Date.now().toString(36)}-${rand}`;
}

export async function logAdminAction(input: LogAdminActionInput): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.uid || !user.email || !user.emailVerified) {
    return;
  }

  const id = generateAuditLogId();
  const summary = input.summary.trim().slice(0, 400);
  if (summary.length < 3) return;

  const payload: Record<string, unknown> = {
    id,
    actorUid: user.uid,
    actorEmail: user.email.slice(0, 200),
    action: input.action,
    resourceType: input.resourceType,
    summary,
    createdAt: serverTimestamp(),
  };

  const actorName = (cachedActorName || user.displayName || '').trim().slice(0, 120);
  if (actorName) payload.actorName = actorName;
  if (cachedActorRole) payload.actorRole = cachedActorRole;

  const resourceId = input.resourceId?.trim().slice(0, 128);
  if (resourceId) payload.resourceId = resourceId;

  const resourceLabel = input.resourceLabel?.trim().slice(0, 180);
  if (resourceLabel) payload.resourceLabel = resourceLabel;

  const details = input.details?.trim().slice(0, 1000);
  if (details) payload.details = details;

  try {
    const clientCtx = await getAuditClientContext();
    if (clientCtx.ipAddress) {
      payload.ipAddress = clientCtx.ipAddress.slice(0, 64);
    }
    if (clientCtx.geoLocation) {
      payload.geoLocation = clientCtx.geoLocation.slice(0, 140);
    }
    if (clientCtx.geoCountryCode && /^[A-Z]{2}$/.test(clientCtx.geoCountryCode)) {
      payload.geoCountryCode = clientCtx.geoCountryCode;
    }
    if (clientCtx.geoIsp) {
      payload.geoIsp = clientCtx.geoIsp.slice(0, 120);
    }
    if (
      clientCtx.deviceFingerprint &&
      /^fp-[a-z0-9]+$/.test(clientCtx.deviceFingerprint)
    ) {
      payload.deviceFingerprint = clientCtx.deviceFingerprint.slice(0, 40);
    }
    if (clientCtx.deviceLabel) {
      payload.deviceLabel = clientCtx.deviceLabel.slice(0, 120);
    }
    if (
      clientCtx.deviceType &&
      ['desktop', 'mobile', 'tablet', 'unknown'].includes(clientCtx.deviceType)
    ) {
      payload.deviceType = clientCtx.deviceType;
    }
    if (clientCtx.deviceTimezone) {
      payload.deviceTimezone = clientCtx.deviceTimezone.slice(0, 64);
    }
  } catch {
    // Proceed with core audit entry even if client context resolution fails
  }

  const corePayload: Record<string, unknown> = {
    id,
    actorUid: user.uid,
    actorEmail: user.email.slice(0, 200),
    action: input.action,
    resourceType: input.resourceType,
    summary,
    createdAt: serverTimestamp(),
  };
  if (actorName) corePayload.actorName = actorName;
  if (cachedActorRole) corePayload.actorRole = cachedActorRole;
  if (resourceId) corePayload.resourceId = resourceId;
  if (resourceLabel) corePayload.resourceLabel = resourceLabel;
  if (details) corePayload.details = details;

  try {
    await setDoc(doc(db, 'adminAuditLogs', id), payload);
  } catch (err) {
    // Retry once with core required fields only so unexpected metadata formatting never drops an audit log.
    try {
      await setDoc(doc(db, 'adminAuditLogs', id), corePayload);
    } catch (retryErr) {
      // Non-blocking secondary trail: never break primary admin save/delete on audit failure.
      console.warn('[AuditLog] Failed to record admin action:', retryErr ?? err);
      return;
    }
  }

  const trigger = classifyAuditEventTrigger({
    action: input.action,
    resourceType: input.resourceType,
    resourceId,
  });
  if (trigger) {
    void dispatchSecurityAlert({
      trigger,
      summary,
      details,
      actorRole: cachedActorRole || undefined,
      ipAddress: typeof payload.ipAddress === 'string' ? payload.ipAddress : undefined,
      geoLocation: typeof payload.geoLocation === 'string' ? payload.geoLocation : undefined,
      deviceFingerprint:
        typeof payload.deviceFingerprint === 'string' ? payload.deviceFingerprint : undefined,
      resourceType: input.resourceType,
      resourceId,
    });
  }
}

export interface AuditDateRange {
  start?: Date | null;
  end?: Date | null;
}

export interface AdminAuditLogPage {
  logs: AdminAuditLogRecord[];
  cursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export async function fetchAdminAuditLogsPage(options?: {
  pageSize?: number;
  dateRange?: AuditDateRange;
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
}): Promise<AdminAuditLogPage> {
  const safeLimit = Math.max(10, Math.min(250, Math.round(options?.pageSize ?? 100)));
  const path = 'adminAuditLogs';
  const constraints: QueryConstraint[] = [];
  const dateRange = options?.dateRange;

  if (dateRange?.start instanceof Date && !Number.isNaN(dateRange.start.getTime())) {
    constraints.push(where('createdAt', '>=', Timestamp.fromDate(dateRange.start)));
  }
  if (dateRange?.end instanceof Date && !Number.isNaN(dateRange.end.getTime())) {
    constraints.push(where('createdAt', '<=', Timestamp.fromDate(dateRange.end)));
  }

  constraints.push(orderBy('createdAt', 'desc'));
  if (options?.cursor) {
    constraints.push(startAfter(options.cursor));
  }
  constraints.push(limit(safeLimit));

  try {
    const snap = await getDocs(query(collection(db, path), ...constraints));
    const logs = snap.docs.map((d) => ({
      ...(d.data() as AdminAuditLogRecord),
      id: d.id,
    }));
    const cursor = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
    return {
      logs,
      cursor,
      hasMore: snap.docs.length === safeLimit,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchLatestAuditLogId(): Promise<string | null> {
  const path = 'adminAuditLogs';
  try {
    const snap = await getDocs(
      query(collection(db, path), orderBy('createdAt', 'desc'), limit(1))
    );
    return snap.empty ? null : snap.docs[0].id;
  } catch {
    return null;
  }
}

export async function fetchAdminAuditLogs(
  limitCount = 150,
  dateRange?: AuditDateRange
): Promise<AdminAuditLogRecord[]> {
  const page = await fetchAdminAuditLogsPage({ pageSize: limitCount, dateRange });
  return page.logs;
}

export async function fetchAllAdminAuditLogs(options?: {
  pageSize?: number;
  maxEntries?: number;
  onProgress?: (loadedCount: number) => void;
}): Promise<{ logs: AdminAuditLogRecord[]; truncated: boolean }> {
  const pageSize = Math.max(50, Math.min(250, Math.round(options?.pageSize ?? 200)));
  const maxEntries = Math.max(pageSize, Math.min(5000, Math.round(options?.maxEntries ?? 5000)));
  const path = 'adminAuditLogs';

  const seenIds = new Set<string>();
  const collected: AdminAuditLogRecord[] = [];
  let cursor: QueryDocumentSnapshot<DocumentData> | null = null;
  let truncated = false;

  try {
    while (collected.length < maxEntries) {
      const remaining = maxEntries - collected.length;
      const batchLimit = Math.min(pageSize, remaining);
      const q: Query<DocumentData> = cursor
        ? query(
            collection(db, path),
            orderBy('createdAt', 'desc'),
            startAfter(cursor),
            limit(batchLimit)
          )
        : query(collection(db, path), orderBy('createdAt', 'desc'), limit(batchLimit));

      const snap: QuerySnapshot<DocumentData> = await getDocs(q);
      if (snap.empty) break;

      for (const d of snap.docs) {
        if (!seenIds.has(d.id)) {
          seenIds.add(d.id);
          collected.push({
            ...(d.data() as AdminAuditLogRecord),
            id: d.id,
          });
        }
      }

      options?.onProgress?.(collected.length);

      if (snap.docs.length < batchLimit) {
        break;
      }

      cursor = snap.docs[snap.docs.length - 1];
      if (collected.length >= maxEntries) {
        truncated = true;
        break;
      }
    }

    return { logs: collected, truncated };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
