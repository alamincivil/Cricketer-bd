import { useState, useEffect, useCallback } from 'react';

const RECENT_KEY = 'cricketer.bd:recently_viewed';
const MAX_RECENT = 10;

function readRecentIds(): string[] {
  try {
    const saved = localStorage.getItem(RECENT_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const useRecentlyViewed = () => {
  const [recentIds, setRecentIds] = useState<string[]>(readRecentIds);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(recentIds));
    } catch {
      // ignore localStorage quota errors
    }
  }, [recentIds]);

  const addRecent = useCallback((playerId: string) => {
    setRecentIds((prev) => {
      if (prev[0] === playerId) return prev;
      const filtered = prev.filter((id) => id !== playerId);
      return [playerId, ...filtered].slice(0, MAX_RECENT);
    });
  }, []);

  const clearRecent = useCallback(() => {
    setRecentIds([]);
  }, []);

  return {
    recentIds,
    addRecent,
    clearRecent,
  };
};
