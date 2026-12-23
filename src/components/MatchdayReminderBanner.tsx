import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BellRing, X } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useFixtureReminders } from '../hooks/useFixtureReminders';
import { formatNumber } from '../i18n/translations';
import {
  getDueReminderFixtures,
  markFixtureReminderNotified,
  triggerFixtureBrowserNotification,
} from '../services/fixtureReminders';

function formatStartsIn(ms: number, lang: 'en' | 'bn'): string {
  if (ms <= 0) {
    return lang === 'bn' ? 'শুরু হয়েছে বা শুরু হতে চলেছে' : 'Starting now / in progress';
  }
  const totalMinutes = Math.max(1, Math.floor(ms / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours >= 1) {
    return lang === 'bn'
      ? `${formatNumber(hours, 'bn')} ঘণ্টা ${formatNumber(minutes, 'bn')} মিনিট পর`
      : `Starts in ${hours}h ${minutes}m`;
  }
  return lang === 'bn'
    ? `${formatNumber(totalMinutes, 'bn')} মিনিট পর`
    : `Starts in ${totalMinutes}m`;
}

export default function MatchdayReminderBanner() {
  const { fixtures } = useData();
  const { lang } = useLanguage();
  const { reminders, dismissBanner } = useFixtureReminders();
  const [nowMs, setNowMs] = useState(() => Date.now());

  const hasAnyReminders = Object.keys(reminders).length > 0;

  // Lightweight 60s ticker only when the user actually has saved reminders
  useEffect(() => {
    if (!hasAnyReminders) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, [hasAnyReminders]);

  const dueItems = useMemo(
    () => getDueReminderFixtures(fixtures, reminders, nowMs),
    [fixtures, reminders, nowMs]
  );

  // Trigger optional browser notification once per fixture when inside lead window
  useEffect(() => {
    if (!dueItems.length) return;
    for (const item of dueItems) {
      if (item.reminder.notifiedAt) continue;
      if (item.startsInMs <= item.reminder.leadMinutes * 60_000 && item.startsInMs >= -15 * 60_000) {
        const sent = triggerFixtureBrowserNotification(item.fixture, lang);
        if (sent) {
          markFixtureReminderNotified(item.fixture.id);
        }
      }
    }
  }, [dueItems, lang]);

  if (dueItems.length === 0) return null;

  const primary = dueItems[0];
  const extraCount = dueItems.length - 1;
  const label = lang === 'bn' ? primary.fixture.matchLabelBn : primary.fixture.matchLabelEn;
  const timing = formatStartsIn(primary.startsInMs, lang);

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800/70 text-amber-950 dark:text-amber-100"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <BellRing
            className="w-4 h-4 text-amber-700 dark:text-flag-gold-400 shrink-0"
            aria-hidden="true"
          />
          <p className="text-xs sm:text-sm font-semibold truncate">
            <span className="font-bold text-amber-900 dark:text-flag-gold-300 tabular-nums">
              {timing}
            </span>
            <span className="mx-1.5 opacity-50" aria-hidden="true">
              ·
            </span>
            <span>{label}</span>
            {extraCount > 0 && (
              <span className="ml-1.5 text-xs opacity-75 tabular-nums">
                (+{formatNumber(extraCount, lang)})
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/fixtures#reminders"
            className="inline-flex items-center gap-1 min-h-[36px] px-2.5 text-xs font-bold text-flag-700 dark:text-emerald-300 hover:underline whitespace-nowrap shrink-0"
          >
            <span>{lang === 'bn' ? 'রিমাইন্ডার' : 'Reminders'}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => dismissBanner(primary.fixture.id)}
            aria-label={lang === 'bn' ? 'রিমাইন্ডার ব্যানার বন্ধ করুন' : 'Dismiss reminder banner'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg hover:bg-amber-200/60 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-200 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
