import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, ChevronUp, History } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import {
  CareerTimelineCaptaincyInput,
  CareerTimelineEvent,
  CareerTimelineKind,
  CareerTimelineMilestoneInput,
  buildCareerYearActivity,
  buildPlayerCareerTimeline,
} from '../utils/playerCareerTimeline';
import { CapWallEntry } from '../data/capWall';
import { Player } from '../types/player';

interface PlayerCareerTimelineProps {
  player: Player;
  officialCaps: CapWallEntry[];
  captaincy: CareerTimelineCaptaincyInput[];
  milestones: CareerTimelineMilestoneInput[];
}

type TimelineFilter = 'all' | CareerTimelineKind;

const KIND_META: Record<
  CareerTimelineKind,
  {
    en: string;
    bn: string;
    dotClass: string;
    labelClass: string;
  }
> = {
  debut: {
    en: 'Debut Cap',
    bn: 'অভিষেক ক্যাপ',
    dotClass: 'bg-flag-600 dark:bg-emerald-400',
    labelClass: 'text-flag-700 dark:text-emerald-400',
  },
  honor: {
    en: 'Honors',
    bn: 'অনার্স বোর্ড',
    dotClass: 'bg-amber-500 dark:bg-amber-400',
    labelClass: 'text-amber-700 dark:text-amber-400',
  },
  match: {
    en: 'Historic Match',
    bn: 'ঐতিহাসিক ম্যাচ',
    dotClass: 'bg-sky-600 dark:bg-sky-400',
    labelClass: 'text-sky-700 dark:text-sky-400',
  },
  thriller: {
    en: 'Thriller',
    bn: 'থ্রিলার',
    dotClass: 'bg-flag-red-500 dark:bg-rose-400',
    labelClass: 'text-flag-red-600 dark:text-rose-400',
  },
  captaincy: {
    en: 'Captaincy',
    bn: 'অধিনায়কত্ব',
    dotClass: 'bg-emerald-700 dark:bg-teal-400',
    labelClass: 'text-emerald-800 dark:text-teal-300',
  },
  milestone: {
    en: 'Milestone',
    bn: 'মাইলফলক',
    dotClass: 'bg-slate-600 dark:bg-slate-400',
    labelClass: 'text-slate-700 dark:text-slate-300',
  },
  award: {
    en: 'Award',
    bn: 'পুরস্কার',
    dotClass: 'bg-amber-600 dark:bg-yellow-400',
    labelClass: 'text-amber-800 dark:text-yellow-300',
  },
};

const MOBILE_INITIAL_VISIBLE = 6;

export default function PlayerCareerTimeline({
  player,
  officialCaps,
  captaincy,
  milestones,
}: PlayerCareerTimelineProps) {
  const { lang } = useLanguage();
  const [filter, setFilter] = useState<TimelineFilter>('all');
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);

  const allEvents = useMemo(
    () => buildPlayerCareerTimeline({ player, officialCaps, captaincy, milestones }),
    [player, officialCaps, captaincy, milestones]
  );

  const yearActivity = useMemo(() => buildCareerYearActivity(allEvents), [allEvents]);
  const maxYearCount = useMemo(
    () => Math.max(...yearActivity.map((y) => y.count), 1),
    [yearActivity]
  );

  const availableKinds = useMemo(() => {
    const present = new Set<CareerTimelineKind>(allEvents.map((e) => e.kind));
    return (Object.keys(KIND_META) as CareerTimelineKind[]).filter((k) => present.has(k));
  }, [allEvents]);

  const filteredEvents = useMemo(() => {
    return allEvents.filter((ev) => {
      if (filter !== 'all' && ev.kind !== filter) return false;
      if (selectedYear !== null && ev.year !== selectedYear) return false;
      return true;
    });
  }, [allEvents, filter, selectedYear]);

  if (allEvents.length < 2) {
    return null;
  }

  const visibleEvents = expanded
    ? filteredEvents
    : filteredEvents.slice(0, MOBILE_INITIAL_VISIBLE);
  const hiddenCount = filteredEvents.length - visibleEvents.length;
  const firstYear = allEvents[0].year;
  const lastYear = allEvents[allEvents.length - 1].year;

  return (
    <section
      aria-labelledby="career-form-timeline-heading"
      className="bg-white dark:bg-slate-900 p-5 sm:p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2
            id="career-form-timeline-heading"
            className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-slate-100 flex items-center gap-2.5"
          >
            <History className="w-5 h-5 sm:w-6 sm:h-6 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'bn' ? 'ক্যারিয়ার ফর্ম ও মাইলফলক টাইমলাইন' : 'Career Form & Milestone Timeline'}
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 mt-1 tabular-nums">
            {lang === 'bn'
              ? `${formatNumber(firstYear, 'bn')}–${formatNumber(lastYear, 'bn')} · ${formatNumber(allEvents.length, 'bn')}টি যাচাইকৃত মুহূর্ত`
              : `${firstYear}–${lastYear} · ${allEvents.length} verified career moments`}
          </p>
        </div>

        {selectedYear !== null && (
          <button
            type="button"
            onClick={() => setSelectedYear(null)}
            className="self-start sm:self-auto min-h-[38px] px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-slate-800 text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
          >
            {lang === 'bn'
              ? `${formatNumber(selectedYear, 'bn')} ফিল্টার সরান`
              : `Clear ${selectedYear}`}
          </button>
        )}
      </div>

      {/* Peak-Year Activity Bar Strip (pure CSS/flex — zero heavy chart lib) */}
      {yearActivity.length >= 2 && (
        <div className="p-4 rounded-2xl bg-gray-50/70 dark:bg-slate-800/35 border border-gray-100 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-gray-600 dark:text-slate-400">
            <span className="font-semibold">
              {lang === 'bn' ? 'বছরভিত্তিক সাফল্যের ঘনত্ব (বছরে ট্যাপ করে ফিল্টার করুন)' : 'Peak Years (tap a year to filter)'}
            </span>
            <span className="tabular-nums font-medium">
              {lang === 'bn' ? 'সর্বোচ্চ' : 'Peak'}: {formatNumber(maxYearCount, lang)}
            </span>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="flex items-end gap-1.5 sm:gap-2 min-w-max h-24 pt-2">
              {yearActivity.map((item) => {
                const heightPct = Math.max(20, Math.round((item.count / maxYearCount) * 100));
                const isSelected = selectedYear === item.year;
                return (
                  <button
                    key={item.year}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedYear((prev) => (prev === item.year ? null : item.year));
                      setExpanded(true);
                    }}
                    className="flex flex-col items-center justify-end h-full min-w-[38px] sm:min-w-[44px] group cursor-pointer"
                  >
                    <span
                      className={`text-[10px] font-bold tabular-nums mb-1 transition-colors ${
                        isSelected
                          ? 'text-flag-600 dark:text-emerald-400'
                          : 'text-gray-500 dark:text-slate-400 group-hover:text-gray-900 dark:group-hover:text-white'
                      }`}
                    >
                      {formatNumber(item.count, lang)}
                    </span>
                    <div className="w-6 sm:w-7 h-12 bg-gray-200/80 dark:bg-slate-700/60 rounded-t-md flex items-end overflow-hidden">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-t-md transition-colors ${
                          isSelected
                            ? 'bg-flag-gold-400'
                            : 'bg-flag-600 dark:bg-emerald-500 group-hover:bg-flag-500 dark:group-hover:bg-emerald-400'
                        }`}
                      />
                    </div>
                    <span
                      className={`mt-1 text-[10px] font-semibold tabular-nums ${
                        isSelected
                          ? 'text-gray-950 dark:text-white font-bold'
                          : 'text-gray-500 dark:text-slate-400'
                      }`}
                    >
                      {formatNumber(item.year, lang)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Category Filter Buttons */}
      {availableKinds.length > 1 && (
        <div
          role="tablist"
          aria-label={lang === 'bn' ? 'টাইমলাইন ফিল্টার' : 'Timeline category filter'}
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            onClick={() => {
              setFilter('all');
              setExpanded(false);
            }}
            className={`min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              filter === 'all'
                ? 'bg-flag-600 text-white border-flag-600'
                : 'bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-flag-500'
            }`}
          >
            {lang === 'bn'
              ? `সব (${formatNumber(allEvents.length, 'bn')})`
              : `All (${allEvents.length})`}
          </button>

          {availableKinds.map((kind) => {
            const meta = KIND_META[kind];
            const active = filter === kind;
            return (
              <button
                key={kind}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setFilter(kind);
                  setExpanded(false);
                }}
                className={`min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 border-gray-900 dark:border-slate-100'
                    : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-400'
                }`}
              >
                {lang === 'bn' ? meta.bn : meta.en}
              </button>
            );
          })}
        </div>
      )}

      {/* Vertical Chronological Timeline */}
      {visibleEvents.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-slate-400 py-4 text-center">
          {lang === 'bn'
            ? 'নির্বাচিত ফিল্টারে কোনো মুহূর্ত পাওয়া যায়নি।'
            : 'No career moments match the selected filter.'}
        </p>
      ) : (
        <ol className="relative space-y-0 border-l border-gray-200 dark:border-slate-800 ml-2.5 sm:ml-3">
          {visibleEvents.map((ev: CareerTimelineEvent) => {
            const meta = KIND_META[ev.kind];
            const title = lang === 'bn' ? ev.titleBn : ev.titleEn;
            const detail = lang === 'bn' ? ev.detailBn : ev.detailEn;
            const dateLabel = lang === 'bn' ? ev.dateLabelBn : ev.dateLabelEn;
            const formatLabel = lang === 'bn' ? ev.formatLabelBn : ev.formatLabelEn;

            return (
              <li key={ev.id} className="relative pl-6 sm:pl-7 pb-6 last:pb-1">
                <span
                  aria-hidden="true"
                  className={`absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-white dark:ring-slate-900 ${meta.dotClass}`}
                />

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <span className="font-bold text-gray-900 dark:text-slate-100 tabular-nums">
                      {dateLabel}
                    </span>
                    <span className="text-gray-300 dark:text-slate-700" aria-hidden="true">
                      ·
                    </span>
                    <span className={`font-semibold ${meta.labelClass}`}>
                      {lang === 'bn' ? meta.bn : meta.en}
                    </span>
                    {formatLabel && (
                      <>
                        <span className="text-gray-300 dark:text-slate-700" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-gray-500 dark:text-slate-400">{formatLabel}</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <h3 className="text-sm sm:text-base font-bold text-gray-900 dark:text-slate-100 leading-snug">
                        {title}
                      </h3>
                      {detail && (
                        <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-400 leading-relaxed">
                          {detail}
                        </p>
                      )}
                    </div>

                    {ev.href && (
                      <Link
                        to={ev.href}
                        aria-label={title}
                        className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-gray-400 hover:text-flag-600 dark:hover:text-emerald-400 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                      >
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {/* Expand / Collapse button */}
      {(hiddenCount > 0 || (expanded && filteredEvents.length > MOBILE_INITIAL_VISIBLE)) && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 hover:border-flag-500 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-800 dark:text-slate-200 transition-colors cursor-pointer"
          >
            {expanded ? (
              <>
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
                <span>{lang === 'bn' ? 'সংক্ষিপ্ত দেখুন' : 'Show Fewer Moments'}</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
                <span>
                  {lang === 'bn'
                    ? `আরও ${formatNumber(hiddenCount, 'bn')}টি মুহূর্ত দেখুন`
                    : `Show ${hiddenCount} More Moments`}
                </span>
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
}
