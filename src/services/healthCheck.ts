import { doc, getDocFromServer } from 'firebase/firestore';
import { db } from '../firebase';

export interface ApiHealthStatus {
  ok: boolean;
  latencyMs: number | null;
  environment?: string;
  uptimeSeconds?: number;
  liveScoresConfigured?: boolean;
  error?: string;
}

export interface FirestoreHealthStatus {
  ok: boolean;
  latencyMs: number | null;
  catalogSeeded: boolean;
  catalogVersion: number | null;
  error?: string;
}

export interface LocalCacheStatus {
  ok: boolean;
  hasCachedCatalog: boolean;
  cachedPlayerCount: number;
  version: number | null;
  savedAt: number | null;
  approxKb: number;
}

export interface PwaRuntimeStatus {
  online: boolean;
  swSupported: boolean;
  swActive: boolean;
  cacheCount: number;
}

export interface SystemHealthReport {
  checkedAt: number;
  api: ApiHealthStatus;
  firestore: FirestoreHealthStatus;
  localCache: LocalCacheStatus;
  pwa: PwaRuntimeStatus;
}

export type AppErrorKind =
  | 'chunk_load'
  | 'firestore_permission'
  | 'network_offline'
  | 'unexpected';

export interface ClassifiedError {
  kind: AppErrorKind;
  detail: string;
  operationPath?: string;
}

export function classifyAppError(error: unknown): ClassifiedError {
  const rawMessage = error instanceof Error ? error.message : String(error || 'Unexpected error');

  try {
    const parsed = JSON.parse(rawMessage) as {
      error?: string;
      operationType?: string;
      path?: string;
    };
    if (parsed && typeof parsed.error === 'string' && parsed.operationType) {
      return {
        kind: 'firestore_permission',
        detail: parsed.error,
        operationPath: `${parsed.operationType} ${parsed.path || ''}`.trim(),
      };
    }
  } catch {
    // Not a structured Firestore error JSON string
  }

  const lower = rawMessage.toLowerCase();
  if (
    lower.includes('failed to fetch dynamically imported module') ||
    lower.includes('loading chunk') ||
    lower.includes('importing a module script failed')
  ) {
    return { kind: 'chunk_load', detail: rawMessage };
  }

  if (
    (typeof navigator !== 'undefined' && !navigator.onLine) ||
    lower.includes('client is offline') ||
    lower.includes('networkerror') ||
    lower.includes('failed to fetch')
  ) {
    return { kind: 'network_offline', detail: rawMessage };
  }

  return { kind: 'unexpected', detail: rawMessage };
}

export async function checkApiHealth(): Promise<ApiHealthStatus> {
  const started = performance.now();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch('/api/health', {
      cache: 'no-store',
      signal: controller.signal,
    });
    const latencyMs = Math.round(performance.now() - started);
    if (!res.ok) {
      return {
        ok: false,
        latencyMs,
        error: `HTTP ${res.status}`,
      };
    }
    const payload = (await res.json()) as {
      status?: string;
      environment?: string;
      uptimeSeconds?: number;
      liveScoresConfigured?: boolean;
    };
    return {
      ok: payload.status === 'ok',
      latencyMs,
      environment: payload.environment,
      uptimeSeconds: payload.uptimeSeconds,
      liveScoresConfigured: payload.liveScoresConfigured,
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Math.round(performance.now() - started),
      error: err instanceof Error ? err.message : 'Server unreachable',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function checkFirestoreHealth(): Promise<FirestoreHealthStatus> {
  const started = performance.now();
  let timer: number | undefined;
  try {
    const snap = await Promise.race([
      getDocFromServer(doc(db, 'meta', 'catalog')),
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(() => reject(new Error('Firestore health check timed out')), 6000);
      }),
    ]);
    const latencyMs = Math.round(performance.now() - started);
    const data = snap.exists() ? (snap.data() as { version?: number }) : null;
    return {
      ok: true,
      latencyMs,
      catalogSeeded: snap.exists(),
      catalogVersion: typeof data?.version === 'number' ? data.version : null,
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Math.round(performance.now() - started),
      catalogSeeded: false,
      catalogVersion: null,
      error: err instanceof Error ? err.message : 'Firestore unreachable',
    };
  } finally {
    if (timer) window.clearTimeout(timer);
  }
}

export function inspectLocalCache(): LocalCacheStatus {
  try {
    const raw = localStorage.getItem('cricketer_bd_catalog_v1');
    if (!raw) {
      return {
        ok: true,
        hasCachedCatalog: false,
        cachedPlayerCount: 0,
        version: null,
        savedAt: null,
        approxKb: 0,
      };
    }
    const parsed = JSON.parse(raw) as {
      version?: number;
      savedAt?: number;
      players?: unknown[];
    };
    return {
      ok: true,
      hasCachedCatalog: true,
      cachedPlayerCount: Array.isArray(parsed.players) ? parsed.players.length : 0,
      version: typeof parsed.version === 'number' ? parsed.version : null,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : null,
      approxKb: Math.round((raw.length * 2) / 1024),
    };
  } catch {
    return {
      ok: false,
      hasCachedCatalog: false,
      cachedPlayerCount: 0,
      version: null,
      savedAt: null,
      approxKb: 0,
    };
  }
}

export async function inspectPwaRuntime(): Promise<PwaRuntimeStatus> {
  const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
  const swSupported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
  let swActive = false;
  let cacheCount = 0;

  if (swSupported) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      swActive = Boolean(reg?.active || navigator.serviceWorker.controller);
    } catch {
      swActive = false;
    }
  }

  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const keys = await window.caches.keys();
      cacheCount = keys.length;
    } catch {
      cacheCount = 0;
    }
  }

  return { online, swSupported, swActive, cacheCount };
}

export async function runSystemHealthCheck(): Promise<SystemHealthReport> {
  const [api, firestore, pwa] = await Promise.all([
    checkApiHealth(),
    checkFirestoreHealth(),
    inspectPwaRuntime(),
  ]);
  const localCache = inspectLocalCache();

  return {
    checkedAt: Date.now(),
    api,
    firestore,
    localCache,
    pwa,
  };
}

export async function clearRecoverableCaches(options?: {
  clearServiceWorkerCaches?: boolean;
}): Promise<void> {
  try {
    localStorage.removeItem('cricketer_bd_catalog_v1');
    sessionStorage.removeItem('cricketer_bd_lazy_reload');
  } catch {
    // ignore storage errors
  }

  if (options?.clearServiceWorkerCaches && typeof window !== 'undefined') {
    if ('caches' in window) {
      try {
        const keys = await window.caches.keys();
        await Promise.all(
          keys
            .filter((k) => !k.includes('player-portraits'))
            .map((k) => window.caches.delete(k))
        );
      } catch {
        // ignore cache deletion errors
      }
    }
    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        await reg?.update();
      } catch {
        // ignore SW update errors
      }
    }
  }
}
