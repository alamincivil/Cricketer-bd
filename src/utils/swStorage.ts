export type CacheBucketKind = 'precache' | 'portraits' | 'fonts' | 'runtime' | 'custom';

export interface CacheBucketClassification {
  label: string;
  description: string;
  kind: CacheBucketKind;
  isPrecache: boolean;
}

export interface CacheBucketInfo extends CacheBucketClassification {
  name: string;
  entryCount: number;
  bytes: number;
  sampledEntries: number;
  isEstimated: boolean;
  opaqueCount: number;
}

export interface ServiceWorkerRegistrationInfo {
  scope: string;
  state: 'active' | 'waiting' | 'installing' | 'redundant';
  hasWaitingUpdate: boolean;
  scriptURL: string;
}

export interface LocalStorageSummary {
  totalBytes: number;
  keyCount: number;
  catalogBytes: number;
  preservedKeyCount: number;
}

export interface SwStorageSnapshot {
  inspectedAt: number;
  cachesSupported: boolean;
  storageEstimateSupported: boolean;
  swSupported: boolean;
  originUsageBytes: number | null;
  originQuotaBytes: number | null;
  originUsagePct: number | null;
  totalCacheBytes: number;
  totalCacheEntries: number;
  totalMeasuredBytes: number;
  hasEstimatedBuckets: boolean;
  buckets: CacheBucketInfo[];
  registrations: ServiceWorkerRegistrationInfo[];
  localStorage: LocalStorageSummary;
}

const CATALOG_CACHE_KEY = 'cricketer_bd_catalog_v1';
const LAZY_RELOAD_SESSION_KEY = 'cricketer_bd_lazy_reload';
const MAX_SAMPLE_ENTRIES_PER_BUCKET = 60;

// Patterns for user-generated or preference localStorage keys that cache clears must never delete
const PROTECTED_KEY_PATTERNS = [
  'favorite',
  'fav_',
  'bookmark',
  'pin',
  'streak',
  'reminder',
  'dream',
  'quiz',
  'theme',
  'lang',
  'locale',
  'vote',
  'poll',
  'notification',
  'history',
];

function isProtectedLocalStorageKey(key: string): boolean {
  if (key === CATALOG_CACHE_KEY) return false;
  const lower = key.toLowerCase();
  return PROTECTED_KEY_PATTERNS.some((pattern) => lower.includes(pattern));
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb < 10 ? mb.toFixed(2) : mb.toFixed(1)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function classifyCacheBucket(name: string): CacheBucketClassification {
  const lower = name.toLowerCase();

  if (lower.startsWith('workbox-precache') || lower.includes('precache')) {
    return {
      label: 'App Shell Precache',
      description: 'Core HTML, JS bundles, styles, and icons required for instant offline launch.',
      kind: 'precache',
      isPrecache: true,
    };
  }

  if (lower.includes('player-portraits')) {
    return {
      label: 'Player Portraits',
      description: 'Cached player headshots served stale-while-revalidate for fast mobile browsing.',
      kind: 'portraits',
      isPrecache: false,
    };
  }

  if (lower.includes('google-fonts')) {
    return {
      label: 'Google Fonts CSS',
      description: 'Stylesheets for English and Bengali typography.',
      kind: 'fonts',
      isPrecache: false,
    };
  }

  if (lower.includes('gstatic-fonts')) {
    return {
      label: 'Font Files (WOFF2)',
      description: 'Downloaded font binaries used across English and Bengali views.',
      kind: 'fonts',
      isPrecache: false,
    };
  }

  if (lower.includes('runtime') || lower.includes('api') || lower.includes('images')) {
    return {
      label: 'Runtime Cache',
      description: 'Dynamically cached network assets stored during browsing.',
      kind: 'runtime',
      isPrecache: false,
    };
  }

  return {
    label: 'Custom Cache',
    description: 'Additional Cache Storage bucket registered on this origin.',
    kind: 'custom',
    isPrecache: false,
  };
}

export function inspectLocalStorageSummary(): LocalStorageSummary {
  if (typeof window === 'undefined' || !window.localStorage) {
    return {
      totalBytes: 0,
      keyCount: 0,
      catalogBytes: 0,
      preservedKeyCount: 0,
    };
  }

  let totalBytes = 0;
  let catalogBytes = 0;
  let preservedKeyCount = 0;
  let keyCount = 0;

  try {
    keyCount = window.localStorage.length;
    for (let i = 0; i < keyCount; i += 1) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      const value = window.localStorage.getItem(key) ?? '';
      const entryBytes = (key.length + value.length) * 2;
      totalBytes += entryBytes;
      if (key === CATALOG_CACHE_KEY) {
        catalogBytes = entryBytes;
      } else if (isProtectedLocalStorageKey(key)) {
        preservedKeyCount += 1;
      }
    }
  } catch {
    // ignore storage access errors in restricted frames
  }

  return {
    totalBytes,
    keyCount,
    catalogBytes,
    preservedKeyCount,
  };
}

async function measureCacheBucket(name: string): Promise<CacheBucketInfo> {
  const classification = classifyCacheBucket(name);

  try {
    const cache = await window.caches.open(name);
    const requests = await cache.keys();
    const entryCount = requests.length;

    if (entryCount === 0) {
      return {
        name,
        ...classification,
        entryCount: 0,
        bytes: 0,
        sampledEntries: 0,
        isEstimated: false,
        opaqueCount: 0,
      };
    }

    const sampleLimit = Math.min(entryCount, MAX_SAMPLE_ENTRIES_PER_BUCKET);
    let measuredBytes = 0;
    let measuredCount = 0;
    let opaqueCount = 0;

    for (let i = 0; i < sampleLimit; i += 1) {
      try {
        const res = await cache.match(requests[i]);
        if (!res) continue;

        const contentLengthHeader = res.headers.get('content-length');
        const parsedLength = contentLengthHeader ? Number.parseInt(contentLengthHeader, 10) : NaN;

        if (Number.isFinite(parsedLength) && parsedLength >= 0) {
          measuredBytes += parsedLength;
          measuredCount += 1;
          continue;
        }

        if (res.type === 'opaque') {
          opaqueCount += 1;
          continue;
        }

        const blob = await res.clone().blob();
        measuredBytes += blob.size;
        measuredCount += 1;
      } catch {
        // skip unreadable cache entry without failing whole bucket
      }
    }

    const sampledAll = entryCount <= sampleLimit;
    let totalBytes = measuredBytes;
    let isEstimated = opaqueCount > 0;

    if (!sampledAll) {
      isEstimated = true;
      if (measuredCount > 0) {
        const avgBytes = measuredBytes / measuredCount;
        totalBytes = Math.round(avgBytes * entryCount);
      }
    }

    return {
      name,
      ...classification,
      entryCount,
      bytes: totalBytes,
      sampledEntries: sampleLimit,
      isEstimated,
      opaqueCount,
    };
  } catch {
    return {
      name,
      ...classification,
      entryCount: 0,
      bytes: 0,
      sampledEntries: 0,
      isEstimated: true,
      opaqueCount: 0,
    };
  }
}

async function inspectRegistrations(): Promise<ServiceWorkerRegistrationInfo[]> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return [];
  }

  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    return regs.map((reg) => {
      const worker = reg.active ?? reg.waiting ?? reg.installing;
      let state: ServiceWorkerRegistrationInfo['state'] = 'redundant';
      if (reg.waiting) state = 'waiting';
      else if (reg.active) state = 'active';
      else if (reg.installing) state = 'installing';

      return {
        scope: reg.scope,
        state,
        hasWaitingUpdate: Boolean(reg.waiting),
        scriptURL: worker?.scriptURL ?? '',
      };
    });
  } catch {
    return [];
  }
}

export async function inspectServiceWorkerStorage(): Promise<SwStorageSnapshot> {
  const cachesSupported = typeof window !== 'undefined' && 'caches' in window;
  const swSupported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
  const storageEstimateSupported =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.storage) &&
    typeof navigator.storage.estimate === 'function';

  const localStorageSummary = inspectLocalStorageSummary();

  let originUsageBytes: number | null = null;
  let originQuotaBytes: number | null = null;
  let originUsagePct: number | null = null;

  const [estimateResult, registrations, bucketResults] = await Promise.all([
    storageEstimateSupported
      ? navigator.storage.estimate().catch(() => null)
      : Promise.resolve(null),
    inspectRegistrations(),
    cachesSupported
      ? window.caches
          .keys()
          .then((keys) => Promise.all(keys.map((key) => measureCacheBucket(key))))
          .catch(() => [] as CacheBucketInfo[])
      : Promise.resolve([] as CacheBucketInfo[]),
  ]);

  if (estimateResult) {
    if (typeof estimateResult.usage === 'number') {
      originUsageBytes = estimateResult.usage;
    }
    if (typeof estimateResult.quota === 'number' && estimateResult.quota > 0) {
      originQuotaBytes = estimateResult.quota;
    }
    if (originUsageBytes !== null && originQuotaBytes !== null && originQuotaBytes > 0) {
      originUsagePct = Math.min(100, (originUsageBytes / originQuotaBytes) * 100);
    }
  }

  // Sort precache first, then largest runtime buckets
  const buckets = [...bucketResults].sort((a, b) => {
    if (a.isPrecache !== b.isPrecache) return a.isPrecache ? -1 : 1;
    if (b.bytes !== a.bytes) return b.bytes - a.bytes;
    return a.label.localeCompare(b.label);
  });

  const totalCacheBytes = buckets.reduce((sum, bucket) => sum + bucket.bytes, 0);
  const totalCacheEntries = buckets.reduce((sum, bucket) => sum + bucket.entryCount, 0);
  const hasEstimatedBuckets = buckets.some((bucket) => bucket.isEstimated);

  return {
    inspectedAt: Date.now(),
    cachesSupported,
    storageEstimateSupported,
    swSupported,
    originUsageBytes,
    originQuotaBytes,
    originUsagePct,
    totalCacheBytes,
    totalCacheEntries,
    totalMeasuredBytes: totalCacheBytes + localStorageSummary.totalBytes,
    hasEstimatedBuckets,
    buckets,
    registrations,
    localStorage: localStorageSummary,
  };
}

export async function clearSingleCacheBucket(cacheName: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('caches' in window)) return false;
  try {
    return await window.caches.delete(cacheName);
  } catch {
    return false;
  }
}

export interface ClearSwCachesResult {
  deletedBuckets: string[];
  preservedBuckets: string[];
  clearedCatalogCache: boolean;
}

export async function clearServiceWorkerCaches(options?: {
  includePrecache?: boolean;
  clearCatalogCache?: boolean;
}): Promise<ClearSwCachesResult> {
  const includePrecache = Boolean(options?.includePrecache);
  const clearCatalogCache = Boolean(options?.clearCatalogCache);

  const deletedBuckets: string[] = [];
  const preservedBuckets: string[] = [];

  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const keys = await window.caches.keys();
      await Promise.all(
        keys.map(async (key) => {
          const { isPrecache } = classifyCacheBucket(key);
          if (isPrecache && !includePrecache) {
            preservedBuckets.push(key);
            return;
          }
          const ok = await window.caches.delete(key);
          if (ok) {
            deletedBuckets.push(key);
          }
        })
      );
    } catch {
      // ignore cache API deletion errors
    }
  }

  let clearedCatalogCache = false;
  if (clearCatalogCache && typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(CATALOG_CACHE_KEY);
      window.sessionStorage.removeItem(LAZY_RELOAD_SESSION_KEY);
      clearedCatalogCache = true;
    } catch {
      clearedCatalogCache = false;
    }
  }

  return {
    deletedBuckets,
    preservedBuckets,
    clearedCatalogCache,
  };
}

export async function triggerServiceWorkerUpdate(): Promise<{
  ok: boolean;
  foundUpdate: boolean;
}> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return { ok: false, foundUpdate: false };
  }

  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    if (regs.length === 0) {
      return { ok: false, foundUpdate: false };
    }

    await Promise.all(regs.map((reg) => reg.update()));
    const refreshed = await navigator.serviceWorker.getRegistrations();
    const foundUpdate = refreshed.some((reg) => Boolean(reg.waiting || reg.installing));
    return { ok: true, foundUpdate };
  } catch {
    return { ok: false, foundUpdate: false };
  }
}

export async function activateWaitingServiceWorker(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return false;

  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    let activated = false;
    for (const reg of regs) {
      if (reg.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        activated = true;
      }
    }
    return activated;
  } catch {
    return false;
  }
}

export async function unregisterServiceWorkers(): Promise<number> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return 0;

  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    const results = await Promise.all(regs.map((reg) => reg.unregister()));
    return results.filter(Boolean).length;
  } catch {
    return 0;
  }
}
