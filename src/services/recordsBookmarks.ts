import { useCallback, useEffect, useState } from 'react';

const SAVED_RECORDS_KEY = 'cricketer_bd_saved_records_v1';
const SAVED_MILESTONES_KEY = 'cricketer_bd_saved_milestones_v1';
const SAVED_LEADER_VIEWS_KEY = 'cricketer_bd_saved_leader_views_v1';

const RECORDS_EVENT = 'cricketer_bd:saved_records_changed';
const MILESTONES_EVENT = 'cricketer_bd:saved_milestones_changed';
const LEADER_VIEWS_EVENT = 'cricketer_bd:saved_leader_views_changed';

export const MAX_SAVED_LEADER_VIEWS = 8;

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

/** Converts Bengali numerals (০-৯) to ASCII digits (0-9) for bilingual search. */
export function normalizeBnDigits(raw: string): string {
  return raw.replace(/[০-৯]/g, (digit) => {
    const idx = BN_DIGITS.indexOf(digit);
    return idx >= 0 ? String(idx) : digit;
  });
}

export interface SavedLeaderView {
  id: string;
  labelEn: string;
  labelBn: string;
  search: string;
  createdAt: number;
}

function readStringList(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function writeStringList(key: string, eventName: string, list: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent(eventName));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function readLeaderViews(): SavedLeaderView[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_LEADER_VIEWS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedLeaderView =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.labelEn === 'string' &&
          typeof item.labelBn === 'string' &&
          typeof item.search === 'string'
      )
      .slice(0, MAX_SAVED_LEADER_VIEWS);
  } catch {
    return [];
  }
}

function writeLeaderViews(list: SavedLeaderView[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      SAVED_LEADER_VIEWS_KEY,
      JSON.stringify(list.slice(0, MAX_SAVED_LEADER_VIEWS))
    );
    window.dispatchEvent(new CustomEvent(LEADER_VIEWS_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function createIdListHook(storageKey: string, eventName: string) {
  return function useSavedIdList() {
    const [ids, setIds] = useState<string[]>(() => readStringList(storageKey));

    useEffect(() => {
      const sync = () => setIds(readStringList(storageKey));
      window.addEventListener(eventName, sync);
      window.addEventListener('storage', sync);
      return () => {
        window.removeEventListener(eventName, sync);
        window.removeEventListener('storage', sync);
      };
    }, []);

    const toggle = useCallback((id: string) => {
      const current = readStringList(storageKey);
      const exists = current.includes(id);
      const next = exists ? current.filter((item) => item !== id) : [id, ...current];
      writeStringList(storageKey, eventName, next);
      setIds(next);
    }, []);

    const isSaved = useCallback((id: string) => ids.includes(id), [ids]);

    const clearAll = useCallback(() => {
      writeStringList(storageKey, eventName, []);
      setIds([]);
    }, []);

    return {
      ids,
      count: ids.length,
      isSaved,
      toggle,
      clearAll,
    };
  };
}

export const useSavedRecords = createIdListHook(SAVED_RECORDS_KEY, RECORDS_EVENT);
export const useSavedMilestones = createIdListHook(SAVED_MILESTONES_KEY, MILESTONES_EVENT);

export function useSavedLeaderViews() {
  const [views, setViews] = useState<SavedLeaderView[]>(() => readLeaderViews());

  useEffect(() => {
    const sync = () => setViews(readLeaderViews());
    window.addEventListener(LEADER_VIEWS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(LEADER_VIEWS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const saveView = useCallback((entry: Omit<SavedLeaderView, 'id' | 'createdAt'>) => {
    const current = readLeaderViews();
    const deduped = current.filter((item) => item.search !== entry.search);
    const next: SavedLeaderView[] = [
      {
        id: `lv-${Date.now()}`,
        labelEn: entry.labelEn,
        labelBn: entry.labelBn,
        search: entry.search,
        createdAt: Date.now(),
      },
      ...deduped,
    ].slice(0, MAX_SAVED_LEADER_VIEWS);
    writeLeaderViews(next);
    setViews(next);
  }, []);

  const removeView = useCallback((id: string) => {
    const next = readLeaderViews().filter((item) => item.id !== id);
    writeLeaderViews(next);
    setViews(next);
  }, []);

  const hasSearch = useCallback(
    (search: string) => views.some((item) => item.search === search),
    [views]
  );

  return {
    views,
    count: views.length,
    saveView,
    removeView,
    hasSearch,
  };
}
