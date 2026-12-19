import { useCallback, useEffect, useState } from 'react';
import { Player } from '../types/player';

const OFFLINE_IDS_KEY = 'cricketer_bd_offline_reading_v1';
export const OFFLINE_EVENT = 'cricketerbd:offline-reading-changed';
const PORTRAIT_CACHE_NAME = 'player-portraits-cache';

export function readStoredOfflineIds(): string[] {
  try {
    const raw = localStorage.getItem(OFFLINE_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string').slice(0, 200)
      : [];
  } catch {
    return [];
  }
}

export function writeStoredOfflineIds(ids: string[], emit = true) {
  const unique = Array.from(
    new Set(ids.filter((id): id is string => typeof id === 'string' && id.trim().length > 0))
  ).slice(0, 200);
  try {
    localStorage.setItem(OFFLINE_IDS_KEY, JSON.stringify(unique));
  } catch {
    // ignore storage quota errors
  }
  if (emit && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OFFLINE_EVENT, { detail: unique }));
  }
}

async function cacheSinglePortrait(url?: string): Promise<boolean> {
  if (!url || !url.startsWith('https://')) return false;
  if (typeof window === 'undefined' || !('caches' in window)) return false;

  try {
    const cache = await window.caches.open(PORTRAIT_CACHE_NAME);
    const existing = await cache.match(url);
    if (existing) return true;

    const response = await fetch(url, { mode: 'no-cors' });
    if (response && (response.ok || response.type === 'opaque')) {
      await cache.put(url, response);
      return true;
    }
  } catch {
    // Ignore cross-origin or network failures during opportunistic portrait pre-cache
  }
  return false;
}

export function useOfflineReading() {
  const [offlineIds, setOfflineIds] = useState<string[]>(readStoredOfflineIds);

  useEffect(() => {
    const sync = () => {
      setOfflineIds(readStoredOfflineIds());
    };
    window.addEventListener(OFFLINE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(OFFLINE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isSavedOffline = useCallback(
    (playerId: string) => offlineIds.includes(playerId),
    [offlineIds]
  );

  const toggleOfflinePlayer = useCallback(async (player: Player) => {
    const current = readStoredOfflineIds();
    const exists = current.includes(player.id);
    const next = exists ? current.filter((id) => id !== player.id) : [player.id, ...current];
    writeStoredOfflineIds(next);

    if (!exists && player.imageUrl) {
      await cacheSinglePortrait(player.imageUrl);
    }
    return !exists;
  }, []);

  const saveManyOffline = useCallback(async (playersToSave: Player[]) => {
    const current = readStoredOfflineIds();
    const nextSet = new Set(current);
    playersToSave.forEach((p) => nextSet.add(p.id));
    const next = Array.from(nextSet);
    writeStoredOfflineIds(next);
    return next.length;
  }, []);

  const cachePortraitsForPlayers = useCallback(async (targetPlayers: Player[]) => {
    const urls = Array.from(
      new Set(
        targetPlayers
          .map((p) => p.imageUrl)
          .filter((u): u is string => typeof u === 'string' && u.startsWith('https://'))
      )
    );
    if (urls.length === 0) {
      return { cached: 0, total: 0 };
    }

    let cached = 0;
    const concurrency = 4;
    for (let i = 0; i < urls.length; i += concurrency) {
      const batch = urls.slice(i, i + concurrency);
      const results = await Promise.all(batch.map((url) => cacheSinglePortrait(url)));
      cached += results.filter(Boolean).length;
    }

    return { cached, total: urls.length };
  }, []);

  return {
    offlineIds,
    isSavedOffline,
    toggleOfflinePlayer,
    saveManyOffline,
    cachePortraitsForPlayers,
  };
}
