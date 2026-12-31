import { useCallback, useEffect, useState } from 'react';

export const MAX_COMPARE_TRAY = 3;
const MAX_RECENT_COMPARISONS = 6;
const MAX_SAVED_COMPARISONS = 12;

const TRAY_KEY = 'cricketerbd_compare_tray_v1';
const RECENT_COMPS_KEY = 'cricketerbd_recent_comparisons_v1';
const SAVED_COMPS_KEY = 'cricketerbd_saved_comparisons_v1';

export const COMPARE_TRAY_EVENT = 'cricketerbd:compare-tray-updated';

export interface StoredComparison {
  key: string;
  ids: string[];
  format: 'All' | 'Test' | 'ODI' | 'T20I';
  updatedAt: number;
}

function emitTrayUpdate(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(COMPARE_TRAY_EVENT));
  }
}

function readStringArray(key: string, max: number): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const deduped = Array.from(
      new Set(parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0))
    );
    return deduped.slice(0, max);
  } catch {
    return [];
  }
}

function writeStringArray(key: string, values: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(values));
  } catch {
    // Ignore storage quota errors
  }
  emitTrayUpdate();
}

export function makeComparisonKey(ids: string[], format: StoredComparison['format']): string {
  const cleanIds = Array.from(new Set(ids.filter(Boolean))).slice(0, 3);
  return `${cleanIds.join('|')}::${format}`;
}

export function buildComparePath(ids: string[], format?: StoredComparison['format']): string {
  const params = new URLSearchParams();
  if (ids[0]) params.set('a', ids[0]);
  if (ids[1]) params.set('b', ids[1]);
  if (ids[2]) params.set('c', ids[2]);
  if (format) params.set('f', format);
  const qs = params.toString();
  return `/compare${qs ? `?${qs}` : ''}`;
}

export function loadCompareTray(): string[] {
  return readStringArray(TRAY_KEY, MAX_COMPARE_TRAY);
}

export function addToCompareTray(playerId: string): string[] {
  const current = loadCompareTray();
  if (current.includes(playerId)) return current;
  const next =
    current.length >= MAX_COMPARE_TRAY
      ? [...current.slice(1), playerId]
      : [...current, playerId];
  writeStringArray(TRAY_KEY, next);
  return next;
}

export function removeFromCompareTray(playerId: string): string[] {
  const next = loadCompareTray().filter((id) => id !== playerId);
  writeStringArray(TRAY_KEY, next);
  return next;
}

export function toggleCompareTray(playerId: string): { added: boolean; ids: string[] } {
  const current = loadCompareTray();
  if (current.includes(playerId)) {
    return { added: false, ids: removeFromCompareTray(playerId) };
  }
  return { added: true, ids: addToCompareTray(playerId) };
}

export function clearCompareTray(): void {
  writeStringArray(TRAY_KEY, []);
}

function readComparisonList(key: string, max: number): StoredComparison[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is StoredComparison => {
        if (!item || typeof item !== 'object') return false;
        const obj = item as Partial<StoredComparison>;
        return (
          typeof obj.key === 'string' &&
          Array.isArray(obj.ids) &&
          obj.ids.length >= 2 &&
          obj.ids.every((id) => typeof id === 'string') &&
          typeof obj.format === 'string' &&
          typeof obj.updatedAt === 'number'
        );
      })
      .slice(0, max);
  } catch {
    return [];
  }
}

function writeComparisonList(key: string, list: StoredComparison[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
  emitTrayUpdate();
}

export function loadRecentComparisons(): StoredComparison[] {
  return readComparisonList(RECENT_COMPS_KEY, MAX_RECENT_COMPARISONS);
}

export function recordRecentComparison(ids: string[], format: StoredComparison['format']): void {
  const cleanIds = Array.from(new Set(ids.filter(Boolean))).slice(0, 3);
  if (cleanIds.length < 2) return;
  const key = makeComparisonKey(cleanIds, format);
  const existing = loadRecentComparisons().filter((item) => item.key !== key);
  const next: StoredComparison[] = [
    { key, ids: cleanIds, format, updatedAt: Date.now() },
    ...existing,
  ].slice(0, MAX_RECENT_COMPARISONS);
  writeComparisonList(RECENT_COMPS_KEY, next);
}

export function clearRecentComparisons(): void {
  writeComparisonList(RECENT_COMPS_KEY, []);
}

export function loadSavedComparisons(): StoredComparison[] {
  return readComparisonList(SAVED_COMPS_KEY, MAX_SAVED_COMPARISONS);
}

export function toggleSavedComparison(
  ids: string[],
  format: StoredComparison['format']
): { saved: boolean; list: StoredComparison[] } {
  const cleanIds = Array.from(new Set(ids.filter(Boolean))).slice(0, 3);
  if (cleanIds.length < 2) return { saved: false, list: loadSavedComparisons() };
  const key = makeComparisonKey(cleanIds, format);
  const current = loadSavedComparisons();
  const exists = current.some((item) => item.key === key);
  if (exists) {
    const next = current.filter((item) => item.key !== key);
    writeComparisonList(SAVED_COMPS_KEY, next);
    return { saved: false, list: next };
  }
  const next: StoredComparison[] = [
    { key, ids: cleanIds, format, updatedAt: Date.now() },
    ...current,
  ].slice(0, MAX_SAVED_COMPARISONS);
  writeComparisonList(SAVED_COMPS_KEY, next);
  return { saved: true, list: next };
}

export function removeSavedComparison(key: string): StoredComparison[] {
  const next = loadSavedComparisons().filter((item) => item.key !== key);
  writeComparisonList(SAVED_COMPS_KEY, next);
  return next;
}

export function useCompareTray() {
  const [trayIds, setTrayIds] = useState<string[]>(() => loadCompareTray());

  useEffect(() => {
    const sync = () => setTrayIds(loadCompareTray());
    window.addEventListener(COMPARE_TRAY_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(COMPARE_TRAY_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isInTray = useCallback((id: string) => trayIds.includes(id), [trayIds]);

  const toggle = useCallback((id: string) => {
    return toggleCompareTray(id);
  }, []);

  const remove = useCallback((id: string) => {
    return removeFromCompareTray(id);
  }, []);

  const clear = useCallback(() => {
    clearCompareTray();
  }, []);

  return {
    trayIds,
    count: trayIds.length,
    isInTray,
    toggle,
    remove,
    clear,
    comparePath: buildComparePath(trayIds),
  };
}
