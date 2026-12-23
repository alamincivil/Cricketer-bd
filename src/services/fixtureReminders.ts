import type { BangladeshFixture } from '../data/fixturesSchedule';

export type ReminderLeadMinutes = 15 | 30 | 60 | 1440;

export interface SavedFixtureReminder {
  fixtureId: string;
  leadMinutes: ReminderLeadMinutes;
  createdAt: string;
  notifiedAt?: string;
  dismissedBannerAt?: string;
}

export const REMINDER_LEAD_OPTIONS: Array<{
  minutes: ReminderLeadMinutes;
  labelEn: string;
  labelBn: string;
}> = [
  { minutes: 15, labelEn: '15m before', labelBn: '১৫ মিনিট আগে' },
  { minutes: 30, labelEn: '30m before', labelBn: '৩০ মিনিট আগে' },
  { minutes: 60, labelEn: '1 hr before', labelBn: '১ ঘণ্টা আগে' },
  { minutes: 1440, labelEn: '1 day before', labelBn: '১ দিন আগে' },
];

export const REMINDERS_STORAGE_KEY = 'cricketerbd_fixture_reminders_v1';
export const DEFAULT_LEAD_STORAGE_KEY = 'cricketerbd_reminder_default_lead_v1';
export const REMINDERS_EVENT = 'cricketerbd:reminders-updated';
export const NOTIFICATIONS_PREF_KEY = 'cricketerbd_browser_alerts_v1';

const VALID_LEADS = new Set<number>([15, 30, 60, 1440]);

function sanitizeLead(value: unknown): ReminderLeadMinutes {
  const n = Number(value);
  return VALID_LEADS.has(n) ? (n as ReminderLeadMinutes) : 30;
}

function emitRemindersUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(REMINDERS_EVENT));
  }
}

export function loadDefaultReminderLead(): ReminderLeadMinutes {
  if (typeof window === 'undefined') return 30;
  try {
    return sanitizeLead(window.localStorage.getItem(DEFAULT_LEAD_STORAGE_KEY));
  } catch {
    return 30;
  }
}

export function saveDefaultReminderLead(leadMinutes: ReminderLeadMinutes): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEFAULT_LEAD_STORAGE_KEY, String(leadMinutes));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function loadFixtureReminders(): Record<string, SavedFixtureReminder> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(REMINDERS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};

    const clean: Record<string, SavedFixtureReminder> = {};
    for (const [id, entry] of Object.entries(parsed as Record<string, unknown>)) {
      if (!entry || typeof entry !== 'object') continue;
      const obj = entry as Partial<SavedFixtureReminder>;
      if (typeof id !== 'string' || !id.trim()) continue;
      clean[id] = {
        fixtureId: id,
        leadMinutes: sanitizeLead(obj.leadMinutes),
        createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString(),
        notifiedAt: typeof obj.notifiedAt === 'string' ? obj.notifiedAt : undefined,
        dismissedBannerAt:
          typeof obj.dismissedBannerAt === 'string' ? obj.dismissedBannerAt : undefined,
      };
    }
    return clean;
  } catch {
    return {};
  }
}

function persistReminders(map: Record<string, SavedFixtureReminder>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  emitRemindersUpdated();
}

export function toggleFixtureReminder(
  fixtureId: string,
  leadMinutes?: ReminderLeadMinutes
): { saved: boolean; reminders: Record<string, SavedFixtureReminder> } {
  const current = loadFixtureReminders();
  if (current[fixtureId]) {
    delete current[fixtureId];
    persistReminders(current);
    return { saved: false, reminders: current };
  }

  const chosenLead = leadMinutes ?? loadDefaultReminderLead();
  current[fixtureId] = {
    fixtureId,
    leadMinutes: chosenLead,
    createdAt: new Date().toISOString(),
  };
  persistReminders(current);
  return { saved: true, reminders: current };
}

export function updateFixtureReminderLead(
  fixtureId: string,
  leadMinutes: ReminderLeadMinutes
): Record<string, SavedFixtureReminder> {
  const current = loadFixtureReminders();
  if (!current[fixtureId]) return current;
  current[fixtureId] = {
    ...current[fixtureId],
    leadMinutes,
    notifiedAt: undefined,
    dismissedBannerAt: undefined,
  };
  persistReminders(current);
  return current;
}

export function removeFixtureReminder(
  fixtureId: string
): Record<string, SavedFixtureReminder> {
  const current = loadFixtureReminders();
  if (!current[fixtureId]) return current;
  delete current[fixtureId];
  persistReminders(current);
  return current;
}

export function clearAllFixtureReminders(): Record<string, SavedFixtureReminder> {
  persistReminders({});
  return {};
}

export function dismissFixtureReminderBanner(
  fixtureId: string
): Record<string, SavedFixtureReminder> {
  const current = loadFixtureReminders();
  if (!current[fixtureId]) return current;
  current[fixtureId] = {
    ...current[fixtureId],
    dismissedBannerAt: new Date().toISOString(),
  };
  persistReminders(current);
  return current;
}

export function markFixtureReminderNotified(fixtureId: string): void {
  const current = loadFixtureReminders();
  if (!current[fixtureId]) return;
  current[fixtureId] = {
    ...current[fixtureId],
    notifiedAt: new Date().toISOString(),
  };
  persistReminders(current);
}

export function loadBrowserAlertsEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(NOTIFICATIONS_PREF_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveBrowserAlertsEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NOTIFICATIONS_PREF_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

export function getBrowserNotificationStatus(): 'unsupported' | 'default' | 'granted' | 'denied' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  'unsupported' | 'granted' | 'denied' | 'default'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    saveBrowserAlertsEnabled(result === 'granted');
    return result;
  } catch {
    return Notification.permission;
  }
}

/**
 * Returns saved fixtures whose reminder window is active now or starting within
 * the next 24 hours (and that haven't finished more than 4 hours ago).
 */
export function getDueReminderFixtures(
  fixtures: BangladeshFixture[],
  reminders: Record<string, SavedFixtureReminder>,
  nowMs: number,
  options?: { includeDismissed?: boolean }
): Array<{ fixture: BangladeshFixture; reminder: SavedFixtureReminder; startsInMs: number }> {
  const results: Array<{
    fixture: BangladeshFixture;
    reminder: SavedFixtureReminder;
    startsInMs: number;
  }> = [];

  for (const fixture of fixtures) {
    const reminder = reminders[fixture.id];
    if (!reminder) continue;
    if (!options?.includeDismissed && reminder.dismissedBannerAt) continue;

    const startMs = new Date(fixture.startTimeIso).getTime();
    if (Number.isNaN(startMs)) continue;

    const startsInMs = startMs - nowMs;
    const windowMs = Math.max(reminder.leadMinutes * 60_000, 24 * 60 * 60_000);
    // Show while upcoming inside the window or up to 4h past scheduled start
    if (startsInMs <= windowMs && startsInMs >= -4 * 60 * 60_000) {
      results.push({ fixture, reminder, startsInMs });
    }
  }

  return results.sort((a, b) => a.startsInMs - b.startsInMs);
}

export function triggerFixtureBrowserNotification(
  fixture: BangladeshFixture,
  lang: 'en' | 'bn'
): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;
  if (!loadBrowserAlertsEnabled()) return false;

  try {
    const title =
      lang === 'bn'
        ? `ম্যাচ শুরু হচ্ছে: ${fixture.matchLabelBn}`
        : `Match reminder: ${fixture.matchLabelEn}`;
    const body =
      lang === 'bn'
        ? `${fixture.seriesBn} · ${fixture.venueBn}`
        : `${fixture.seriesEn} · ${fixture.venueEn}`;

    new Notification(title, {
      body,
      tag: `cricketerbd-reminder-${fixture.id}`,
    });
    return true;
  } catch {
    return false;
  }
}

export function formatReminderLeadLabel(
  minutes: ReminderLeadMinutes,
  lang: 'en' | 'bn'
): string {
  const found = REMINDER_LEAD_OPTIONS.find((opt) => opt.minutes === minutes);
  if (!found) return lang === 'bn' ? '৩০ মিনিট আগে' : '30m before';
  return lang === 'bn' ? found.labelBn : found.labelEn;
}
