import React, { useEffect, useState } from 'react';
import { Bell, BellRing, Check, Copy, Share2 } from 'lucide-react';
import {
  BangladeshFixture,
  FixtureTimezoneMode,
  buildFixtureShareText,
  buildWhatsAppShareUrl,
} from '../data/fixturesSchedule';
import {
  REMINDER_LEAD_OPTIONS,
  ReminderLeadMinutes,
  formatReminderLeadLabel,
} from '../services/fixtureReminders';

interface FixtureReminderButtonProps {
  fixtureId: string;
  isSaved: boolean;
  leadMinutes?: ReminderLeadMinutes;
  lang: 'en' | 'bn';
  onToggle: (fixtureId: string) => void;
  onChangeLead?: (fixtureId: string, minutes: ReminderLeadMinutes) => void;
  compact?: boolean;
  tone?: 'default' | 'hero' | 'women';
}

export function FixtureReminderButton({
  fixtureId,
  isSaved,
  leadMinutes = 30,
  lang,
  onToggle,
  onChangeLead,
  compact = false,
  tone = 'default',
}: FixtureReminderButtonProps) {
  const buttonClass = (() => {
    if (tone === 'hero') {
      return isSaved
        ? 'bg-flag-gold-400 text-gray-950 border-flag-gold-300 hover:bg-flag-gold-300'
        : 'bg-white/15 hover:bg-white/25 text-white border-white/25';
    }
    if (isSaved) {
      return tone === 'women'
        ? 'bg-rose-600 text-white border-rose-600 hover:bg-rose-700'
        : 'bg-flag-600 text-white border-flag-600 hover:bg-flag-700';
    }
    return 'bg-gray-50 dark:bg-slate-800 hover:border-flag-500 dark:hover:border-emerald-400 text-gray-800 dark:text-slate-200 border-gray-200 dark:border-slate-700';
  })();

  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      <button
        type="button"
        onClick={() => onToggle(fixtureId)}
        aria-pressed={isSaved}
        className={`inline-flex items-center justify-center gap-1.5 border font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 rounded-xl ${
          compact ? 'min-h-[40px] px-3 py-1.5 text-xs' : 'min-h-[44px] sm:min-h-[38px] px-3.5 py-2 text-xs'
        } ${buttonClass}`}
      >
        {isSaved ? (
          <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Bell className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>
          {isSaved
            ? lang === 'bn'
              ? compact
                ? 'রিমাইন্ডার চালু'
                : `রিমাইন্ডার (${formatReminderLeadLabel(leadMinutes, 'bn')})`
              : compact
                ? 'Reminded'
                : `Reminded (${formatReminderLeadLabel(leadMinutes, 'en')})`
            : lang === 'bn'
              ? 'রিমাইন্ড করুন'
              : 'Remind Me'}
        </span>
      </button>

      {isSaved && onChangeLead && !compact && (
        <label className="sr-only" htmlFor={`lead-${fixtureId}`}>
          {lang === 'bn' ? 'রিমাইন্ডার সময়' : 'Reminder timing'}
        </label>
      )}
      {isSaved && onChangeLead && !compact && (
        <select
          id={`lead-${fixtureId}`}
          value={leadMinutes}
          onChange={(e) => onChangeLead(fixtureId, Number(e.target.value) as ReminderLeadMinutes)}
          className="min-h-[44px] sm:min-h-[38px] px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-semibold text-gray-800 dark:text-slate-200 cursor-pointer"
        >
          {REMINDER_LEAD_OPTIONS.map((opt) => (
            <option key={opt.minutes} value={opt.minutes}>
              {lang === 'bn' ? opt.labelBn : opt.labelEn}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

interface FixtureShareButtonsProps {
  fixture: BangladeshFixture;
  lang: 'en' | 'bn';
  tzMode: FixtureTimezoneMode;
}

export function FixtureShareButtons({ fixture, lang, tzMode }: FixtureShareButtonsProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  const shareText = buildFixtureShareText(fixture, lang, tzMode);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
    } catch {
      // Clipboard unavailable (e.g., restricted iframe)
    }
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <a
        href={buildWhatsAppShareUrl(shareText)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 hover:border-emerald-500 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-800 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
      >
        <Share2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
        <span>{lang === 'bn' ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
      </a>

      <button
        type="button"
        onClick={() => void handleCopy()}
        aria-label={lang === 'bn' ? 'ম্যাচের তথ্য কপি করুন' : 'Copy match details'}
        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 hover:border-flag-500 dark:hover:border-emerald-400 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        {copied ? (
          <Check className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
        ) : (
          <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{copied ? (lang === 'bn' ? 'কপি হয়েছে' : 'Copied') : lang === 'bn' ? 'কপি' : 'Copy'}</span>
      </button>
    </div>
  );
}
