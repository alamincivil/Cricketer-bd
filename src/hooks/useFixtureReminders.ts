import { useCallback, useEffect, useState } from 'react';
import {
  REMINDERS_EVENT,
  REMINDERS_STORAGE_KEY,
  ReminderLeadMinutes,
  SavedFixtureReminder,
  clearAllFixtureReminders,
  dismissFixtureReminderBanner,
  loadDefaultReminderLead,
  loadFixtureReminders,
  removeFixtureReminder,
  saveDefaultReminderLead,
  toggleFixtureReminder,
  updateFixtureReminderLead,
} from '../services/fixtureReminders';

export function useFixtureReminders() {
  const [reminders, setReminders] = useState<Record<string, SavedFixtureReminder>>(() =>
    loadFixtureReminders()
  );
  const [defaultLead, setDefaultLeadState] = useState<ReminderLeadMinutes>(() =>
    loadDefaultReminderLead()
  );

  useEffect(() => {
    const sync = () => {
      setReminders(loadFixtureReminders());
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === REMINDERS_STORAGE_KEY || event.key === null) {
        sync();
      }
    };

    window.addEventListener(REMINDERS_EVENT, sync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(REMINDERS_EVENT, sync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const isSaved = useCallback(
    (fixtureId: string) => Boolean(reminders[fixtureId]),
    [reminders]
  );

  const toggle = useCallback(
    (fixtureId: string, leadMinutes?: ReminderLeadMinutes) => {
      const result = toggleFixtureReminder(fixtureId, leadMinutes ?? defaultLead);
      setReminders(result.reminders);
      return result.saved;
    },
    [defaultLead]
  );

  const updateLead = useCallback((fixtureId: string, leadMinutes: ReminderLeadMinutes) => {
    setReminders(updateFixtureReminderLead(fixtureId, leadMinutes));
  }, []);

  const remove = useCallback((fixtureId: string) => {
    setReminders(removeFixtureReminder(fixtureId));
  }, []);

  const clearAll = useCallback(() => {
    setReminders(clearAllFixtureReminders());
  }, []);

  const dismissBanner = useCallback((fixtureId: string) => {
    setReminders(dismissFixtureReminderBanner(fixtureId));
  }, []);

  const setDefaultLead = useCallback((leadMinutes: ReminderLeadMinutes) => {
    saveDefaultReminderLead(leadMinutes);
    setDefaultLeadState(leadMinutes);
  }, []);

  const savedCount = Object.keys(reminders).length;

  return {
    reminders,
    savedCount,
    defaultLead,
    isSaved,
    toggle,
    updateLead,
    remove,
    clearAll,
    dismissBanner,
    setDefaultLead,
  };
}
