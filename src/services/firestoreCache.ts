/**
 * Lightweight two-tier (in-memory + sessionStorage) TTL cache with in-flight
 * request deduplication to minimize redundant Firestore reads across route
 * changes, component remounts, and React StrictMode double-effects.
 */

import {
  FirestoreComponentCategory,
  recordFirestoreOp,
} from './firestoreMetrics';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const STORAGE_PREFIX = 'cbd_fs_cache_v1:';
const memoryCache = new Map<string, CacheEntry<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();

function readFromSessionStorage<T>(key: string): CacheEntry<T> | null {
  if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') {
    return null;
  }
  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry<T>;
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof parsed.expiresAt === 'number' &&
      'value' in parsed
    ) {
      return parsed;
    }
    sessionStorage.removeItem(STORAGE_PREFIX + key);
    return null;
  } catch {
    return null;
  }
}

function writeToSessionStorage<T>(key: string, entry: CacheEntry<T>): void {
  if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') {
    return;
  }
  try {
    sessionStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors; in-memory cache still works
  }
}

function removeFromSessionStorage(key: string): void {
  if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') {
    return;
  }
  try {
    sessionStorage.removeItem(STORAGE_PREFIX + key);
  } catch {
    // Ignore storage access errors
  }
}

export function getCachedValue<T>(key: string): T | null {
  const now = Date.now();
  const mem = memoryCache.get(key) as CacheEntry<T> | undefined;
  if (mem) {
    if (mem.expiresAt > now) {
      return mem.value;
    }
    memoryCache.delete(key);
  }

  const stored = readFromSessionStorage<T>(key);
  if (stored) {
    if (stored.expiresAt > now) {
      memoryCache.set(key, stored);
      return stored.value;
    }
    removeFromSessionStorage(key);
  }
  return null;
}

export function setCachedValue<T>(key: string, value: T, ttlMs: number): void {
  const entry: CacheEntry<T> = {
    value,
    expiresAt: Date.now() + Math.max(0, ttlMs),
  };
  memoryCache.set(key, entry);
  writeToSessionStorage(key, entry);
}

export function invalidateCache(key: string): void {
  memoryCache.delete(key);
  removeFromSessionStorage(key);
}

export function invalidateCacheByPrefix(prefix: string): void {
  for (const key of Array.from(memoryCache.keys())) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }
  if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') {
    return;
  }
  try {
    const fullPrefix = STORAGE_PREFIX + prefix;
    const toRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(fullPrefix)) {
        toRemove.push(k);
      }
    }
    toRemove.forEach((k) => sessionStorage.removeItem(k));
  } catch {
    // Ignore storage access errors
  }
}

export interface FetchWithCacheOptions {
  ttlMs: number;
  force?: boolean;
  /** Skip caching empty objects/arrays if a transient failure returned fallback data */
  shouldCache?: (value: unknown) => boolean;
  /** Optional telemetry metadata for real-time admin Firestore monitor */
  metricComponent?: string;
  metricCategory?: FirestoreComponentCategory;
  estimatedDocs?: number;
}

/**
 * Returns cached value if fresh, deduplicates concurrent requests sharing the
 * same key, and stores the resolved result for `ttlMs`.
 */
export async function fetchWithCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: FetchWithCacheOptions
): Promise<T> {
  const {
    ttlMs,
    force = false,
    shouldCache,
    metricComponent,
    metricCategory = 'System',
    estimatedDocs = 1,
  } = options;

  if (!force) {
    const cached = getCachedValue<T>(key);
    if (cached !== null) {
      if (metricComponent) {
        recordFirestoreOp({
          component: metricComponent,
          category: metricCategory,
          op: 'cache_hit',
          estimatedSavedReads: estimatedDocs,
          detail: `Cache hit (${key})`,
        });
      }
      return cached;
    }
  }

  const existingInFlight = inFlightRequests.get(key) as Promise<T> | undefined;
  if (existingInFlight && !force) {
    if (metricComponent) {
      recordFirestoreOp({
        component: metricComponent,
        category: metricCategory,
        op: 'dedupe_hit',
        estimatedSavedReads: estimatedDocs,
        detail: `Deduped in-flight (${key})`,
      });
    }
    return existingInFlight;
  }

  const promise = fetcher()
    .then((result) => {
      if (!shouldCache || shouldCache(result)) {
        setCachedValue(key, result, ttlMs);
      }
      return result;
    })
    .finally(() => {
      if (inFlightRequests.get(key) === promise) {
        inFlightRequests.delete(key);
      }
    });

  inFlightRequests.set(key, promise);
  return promise;
}

export function isFirestoreNotFoundError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: unknown }).code;
  if (code === 'not-found') return true;
  const message = (err as { message?: unknown }).message;
  return typeof message === 'string' && message.toLowerCase().includes('no document to update');
}
