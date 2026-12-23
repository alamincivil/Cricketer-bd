import { useCallback, useEffect, useState } from 'react';
import {
  DAILY_STREAK_CHANGED_EVENT,
  DailyMissionId,
  getSyncedDailyStreakSnapshot,
  recordDailyMissionComplete,
} from '../utils/dailyStreakLoop';

export function useDailyStreakLoop() {
  const [snapshot, setSnapshot] = useState(() => getSyncedDailyStreakSnapshot());

  const refresh = useCallback(() => {
    setSnapshot(getSyncedDailyStreakSnapshot());
  }, []);

  useEffect(() => {
    const handleSync = () => refresh();
    window.addEventListener(DAILY_STREAK_CHANGED_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    window.addEventListener('focus', handleSync);
    return () => {
      window.removeEventListener(DAILY_STREAK_CHANGED_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('focus', handleSync);
    };
  }, [refresh]);

  const completeMission = useCallback((mission: DailyMissionId) => {
    recordDailyMissionComplete(mission);
    setSnapshot(getSyncedDailyStreakSnapshot());
  }, []);

  return {
    ...snapshot,
    completeMission,
    refresh,
  };
}
