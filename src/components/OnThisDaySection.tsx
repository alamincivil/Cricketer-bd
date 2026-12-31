import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Cake,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Search,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  getLocalizedMilestone,
  getLocalizedPlayerName,
  translateCaptainName,
  translateDistrict,
  translateEraTag,
  translateRole,
} from '../i18n/translations';
import {
  BirthdayCalendarItem,
  MilestoneCalendarItem,
  buildCricketCalendarIndex,
  getMonthGridCells,
} from '../utils/cricketCalendar';
import PlayerAvatar from './PlayerAvatar';

type ViewMode = 'spotlight' | 'calendar';
type EventFilter = 'all' | 'birthdays' | 'milestones';

type CombinedCalendarEvent =
  | { kind: 'milestone'; day: number; item: MilestoneCalendarItem }
  | { kind: 'birthday'; day: number; item: BirthdayCalendarItem };

export default function OnThisDaySection() {
  const { players, milestones } = useData();
  const { lang, t } = useLanguage();

  const calendar = useMemo(
    () => buildCricketCalendarIndex(players, milestones),
    [players, milestones]
  );

  const playerMap = useMemo(() => {
    const map = new Map(players.map((p) => [p.id, p]));
    return map;
  }, [players]);

  const [viewMode, setViewMode] = useState<ViewMode>('spotlight');
  const [activeMonth, setActiveMonth] = useState<number>(calendar.today.month);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [eventFilter, setEventFilter] = useState<EventFilter>('all');
  const [eventQuery, setEventQuery] = useState('');

  const ot = t.onThisDay;

  const formatDayMonth = (month: number, day: number, shortMonth = false) => {
    const monthLabel = shortMonth ? ot.monthsShort[month - 1] : ot.monthsFull[month - 1];
    return `${formatNumber(day, lang)} ${monthLabel}`;
  };

  const formatCountdown = (daysUntil: number) => {
    if (daysUntil === 0) return ot.todayLabel;
    if (daysUntil === 1) return ot.tomorrowLabel;
    const count = formatNumber(daysUntil, lang);
    return ot.inDaysPrefix ? `${ot.inDaysPrefix} ${count} ${ot.inDaysSuffix}` : `${count} ${ot.inDaysSuffix}`;
  };

  const todayFormatted = formatDayMonth(calendar.today.month, calendar.today.day);

  const activeMonthSummary = calendar.months[activeMonth - 1];
  const monthGridCells = useMemo(
    () => getMonthGridCells(calendar.today.year, activeMonth),
    [calendar.today.year, activeMonth]
  );

  const activeMonthEvents = useMemo<CombinedCalendarEvent[]>(() => {
    if (!activeMonthSummary) return [];

    const sourceMilestones =
      selectedDay !== null
        ? activeMonthSummary.days[selectedDay]?.milestones ?? []
        : activeMonthSummary.milestones;

    const sourceBirthdays =
      selectedDay !== null
        ? activeMonthSummary.days[selectedDay]?.birthdays ?? []
        : activeMonthSummary.birthdays;

    const combined: CombinedCalendarEvent[] = [];

    const q = eventQuery.trim().toLowerCase();

    if (eventFilter === 'all' || eventFilter === 'milestones') {
      for (const item of sourceMilestones) {
        if (q) {
          const loc = getLocalizedMilestone(item.milestone, lang);
          const hay = `${loc.title} ${loc.description} ${item.milestone.title} ${item.year} ${item.milestone.era}`.toLowerCase();
          if (!hay.includes(q)) continue;
        }
        combined.push({ kind: 'milestone', day: item.day, item });
      }
    }
    if (eventFilter === 'all' || eventFilter === 'birthdays') {
      for (const item of sourceBirthdays) {
        if (q) {
          const locName = getLocalizedPlayerName(item.player, lang).toLowerCase();
          const bnDist = translateDistrict(item.player.district, 'bn').toLowerCase();
          const hay = `${locName} ${item.player.knownAs} ${item.player.fullName} ${item.player.district || ''} ${bnDist} ${item.birthYear}`.toLowerCase();
          if (!hay.includes(q)) continue;
        }
        combined.push({ kind: 'birthday', day: item.day, item });
      }
    }

    combined.sort((a, b) => {
      if (a.day !== b.day) return a.day - b.day;
      if (a.kind !== b.kind) return a.kind === 'milestone' ? -1 : 1;
      if (a.kind === 'milestone' && b.kind === 'milestone') {
        return a.item.year - b.item.year;
      }
      return 0;
    });

    return combined;
  }, [activeMonthSummary, selectedDay, eventFilter, eventQuery, lang]);

  const handleSelectMonth = (month: number) => {
    setActiveMonth(month);
    setSelectedDay(null);
  };

  const handleStepMonth = (delta: number) => {
    const next = ((activeMonth - 1 + delta + 12) % 12) + 1;
    setActiveMonth(next);
    setSelectedDay(null);
  };

  const handleJumpToToday = () => {
    setActiveMonth(calendar.today.month);
    setSelectedDay(calendar.today.day);
  };

  const spotlightBirthdays =
    calendar.todayBirthdays.length > 0
      ? calendar.todayBirthdays
      : calendar.upcomingBirthdays.slice(0, 4);

  const spotlightMilestones =
    calendar.todayMilestones.length > 0
      ? calendar.todayMilestones
      : calendar.upcomingMilestones.slice(0, 3);

  const hasTodayBirthdays = calendar.todayBirthdays.length > 0;
  const hasTodayMilestones = calendar.todayMilestones.length > 0;

  const extraUpcomingBirthdays = useMemo(() => {
    if (!hasTodayBirthdays || calendar.todayBirthdays.length >= 4) return [];
    const todayIds = new Set(calendar.todayBirthdays.map((item) => item.player.id));
    return calendar.upcomingBirthdays
      .filter((item) => !todayIds.has(item.player.id))
      .slice(0, 4 - calendar.todayBirthdays.length);
  }, [hasTodayBirthdays, calendar.todayBirthdays, calendar.upcomingBirthdays]);

  const renderBirthdayRow = (item: BirthdayCalendarItem, isTodayRow: boolean) => {
    const localizedName = getLocalizedPlayerName(item.player, lang, 'short');
    const ageText = isTodayRow
      ? `${ot.turnsLabel} ${formatNumber(item.ageOnReferenceYear, lang)}`
      : `${ot.turningLabel} ${formatNumber(item.ageOnReferenceYear, lang)}`;

    return (
      <Link
        key={item.player.id}
        to={`/players/${item.player.id}`}
        className="group flex items-center justify-between gap-4 px-6 py-4 hover:bg-gray-50/80 dark:hover:bg-slate-800/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-flag-500"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <PlayerAvatar
            name={item.player.fullName}
            imageUrl={item.player.imageUrl}
            division={item.player.division}
            size="sm"
          />
          <div className="min-w-0">
            <p className="text-sm sm:text-base font-bold text-gray-900 dark:text-slate-100 group-hover:text-flag-600 dark:group-hover:text-emerald-400 transition-colors truncate">
              {localizedName}
            </p>
            <p className="text-xs text-gray-500 dark:text-slate-400 font-medium mt-0.5 truncate tabular-nums">
              {ot.bornLabel} {formatNumber(item.birthYear, lang)} &middot;{' '}
              {translateRole(item.player.role, lang)} &middot;{' '}
              {translateDistrict(item.player.district, lang)}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0 flex items-center gap-3">
          <div>
            <p className="text-xs sm:text-sm font-extrabold text-flag-600 dark:text-emerald-400 tabular-nums whitespace-nowrap">
              {isTodayRow
                ? ageText
                : formatDayMonth(item.month, item.day, true)}
            </p>
            <p className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
              {isTodayRow
                ? ot.todayLabel
                : `${formatCountdown(item.daysUntil)} · ${ageText}`}
            </p>
          </div>
          <ArrowRight
            className="w-4 h-4 text-gray-300 dark:text-slate-600 group-hover:text-flag-500 dark:group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all shrink-0"
            aria-hidden="true"
          />
        </div>
      </Link>
    );
  };

  const renderMilestonePlayers = (playerIds: string[]) => {
    if (!playerIds || playerIds.length === 0) return null;
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2.5 text-xs">
        {playerIds.slice(0, 4).map((playerId) => {
          const matched = playerMap.get(playerId);
          const fallbackEn = playerId.replace(/-/g, ' ');
          const displayName = matched
            ? getLocalizedPlayerName(matched, lang, 'short')
            : translateCaptainName(fallbackEn, lang, playerId);

          if (!matched) {
            return (
              <span
                key={playerId}
                className="font-semibold text-gray-600 dark:text-slate-400 capitalize"
              >
                {displayName}
              </span>
            );
          }

          return (
            <Link
              key={playerId}
              to={`/players/${matched.id}`}
              className="inline-flex items-center gap-1 font-semibold text-flag-600 dark:text-emerald-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-flag-500 rounded"
            >
              <span>{displayName}</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </Link>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Editorial Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-flag-600 dark:text-emerald-400 tabular-nums mb-1.5">
            {todayFormatted} &middot; {ot.almanacLabel}
          </p>
          <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight">
            {ot.titlePrefix}{' '}
            <span className="text-flag-500 dark:text-emerald-400">{ot.titleHighlight}</span>
          </h2>
          <p className="text-gray-600 dark:text-slate-400 font-medium mt-1.5 max-w-2xl">
            {ot.subtitle}
          </p>
        </div>

        {/* Mode Switcher */}
        <div
          role="tablist"
          aria-label={ot.almanacLabel}
          className="inline-flex items-center p-1 rounded-xl bg-gray-100 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 self-start md:self-auto shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'spotlight'}
            onClick={() => setViewMode('spotlight')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-flag-500 ${
              viewMode === 'spotlight'
                ? 'bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 shadow-sm'
                : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            {ot.spotlightTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'calendar'}
            onClick={() => setViewMode('calendar')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-flag-500 ${
              viewMode === 'calendar'
                ? 'bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 shadow-sm'
                : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" aria-hidden="true" />
            {ot.calendarTab}
          </button>
        </div>
      </div>

      {/* SPOTLIGHT VIEW */}
      {viewMode === 'spotlight' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Left Card: Tiger Birthdays */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
              <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Cake
                    className="w-5 h-5 text-flag-600 dark:text-emerald-400 shrink-0"
                    aria-hidden="true"
                  />
                  <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-slate-100 tracking-tight truncate">
                    {hasTodayBirthdays ? ot.birthdaysToday : ot.upcomingBirthdays}
                  </h3>
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 tabular-nums shrink-0">
                  {hasTodayBirthdays
                    ? `${formatNumber(calendar.todayBirthdays.length, lang)} · ${todayFormatted}`
                    : todayFormatted}
                </span>
              </div>

              {!hasTodayBirthdays && (
                <div className="px-6 py-2.5 bg-gray-50/80 dark:bg-slate-950/60 border-b border-gray-100 dark:border-slate-800 text-xs font-medium text-gray-600 dark:text-slate-400">
                  {ot.noBirthdaysToday}
                </div>
              )}

              <div className="divide-y divide-gray-100 dark:divide-slate-800/80 flex-1">
                {spotlightBirthdays.map((item) => renderBirthdayRow(item, hasTodayBirthdays))}
                {extraUpcomingBirthdays.length > 0 && (
                  <>
                    <div className="px-6 py-2.5 bg-gray-50/80 dark:bg-slate-950/60 border-t border-b border-gray-100 dark:border-slate-800 text-xs font-medium text-gray-600 dark:text-slate-400">
                      {ot.upcomingBirthdays}
                    </div>
                    {extraUpcomingBirthdays.map((item) => renderBirthdayRow(item, false))}
                  </>
                )}
              </div>
            </div>

            {/* Right Card: Historic Anniversaries */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
              <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Trophy
                    className="w-5 h-5 text-flag-red-600 dark:text-rose-400 shrink-0"
                    aria-hidden="true"
                  />
                  <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-slate-100 tracking-tight truncate">
                    {hasTodayMilestones ? ot.milestonesToday : ot.upcomingMilestones}
                  </h3>
                </div>
                <Link
                  to="/milestones"
                  className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                >
                  {ot.viewTimeline}
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              {!hasTodayMilestones && (
                <div className="px-6 py-2.5 bg-gray-50/80 dark:bg-slate-950/60 border-b border-gray-100 dark:border-slate-800 text-xs font-medium text-gray-600 dark:text-slate-400">
                  {ot.noMilestonesToday}
                </div>
              )}

              <div className="divide-y divide-gray-100 dark:divide-slate-800/80 flex-1">
                {spotlightMilestones.map((item) => {
                  const localized = getLocalizedMilestone(item.milestone, lang);
                  const dateMeta = hasTodayMilestones
                    ? `${formatNumber(item.year, lang)} · ${formatNumber(item.yearsAgo, lang)} ${ot.yearsAgoSuffix}`
                    : `${formatDayMonth(item.month, item.day, true)} ${formatNumber(item.year, lang)} · ${formatCountdown(item.daysUntil)}`;

                  return (
                    <article key={item.milestone.id} className="px-6 py-4">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-flag-red-600 dark:text-rose-400 tabular-nums">
                        {dateMeta}
                        <span className="text-gray-400 dark:text-slate-500 font-semibold">
                          {' '}
                          &middot; {translateEraTag(item.milestone.era, lang)}
                        </span>
                      </p>
                      <h4 className="text-sm sm:text-base font-extrabold text-gray-900 dark:text-slate-100 mt-1 leading-snug">
                        {localized.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300 mt-1 leading-relaxed line-clamp-2">
                        {localized.description}
                      </p>
                      {renderMilestonePlayers(item.milestone.players)}
                    </article>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Subtle Almanac Footer Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 rounded-xl bg-gray-50 dark:bg-slate-900/70 border border-gray-200/80 dark:border-slate-800">
            <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-slate-400 tabular-nums">
              {formatNumber(calendar.totalBirthdays, lang)} {ot.birthdaysCountLabel} &middot;{' '}
              {formatNumber(calendar.totalMilestones, lang)} {ot.milestonesCountLabel}
            </p>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-flag-500 rounded"
            >
              <CalendarIcon className="w-3.5 h-3.5" aria-hidden="true" />
              {ot.exploreCalendarCta}
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* MONTHLY CALENDAR VIEW */}
      {viewMode === 'calendar' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
          {/* Top Bar: Month Stepper + Event Filter */}
          <div className="px-5 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="inline-flex items-center border border-gray-200 dark:border-slate-700 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => handleStepMonth(-1)}
                  aria-label={ot.prevMonthAria}
                  className="p-2 text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-flag-500"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-4 py-1.5 text-sm sm:text-base font-extrabold text-gray-900 dark:text-slate-100 min-w-[132px] text-center">
                  {ot.monthsFull[activeMonth - 1]}
                </span>
                <button
                  type="button"
                  onClick={() => handleStepMonth(1)}
                  aria-label={ot.nextMonthAria}
                  className="p-2 text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-flag-500"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {(activeMonth !== calendar.today.month || selectedDay !== calendar.today.day) && (
                <button
                  type="button"
                  onClick={handleJumpToToday}
                  className="px-3 py-2 text-xs font-bold text-flag-600 dark:text-emerald-400 hover:bg-flag-50 dark:hover:bg-emerald-950/50 rounded-xl border border-flag-200 dark:border-emerald-900/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-flag-500"
                >
                  {ot.jumpToToday}
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Quick Event Search */}
              <div className="relative w-full sm:w-52">
                <Search
                  className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={eventQuery}
                  onChange={(e) => setEventQuery(e.target.value)}
                  placeholder={lang === 'bn' ? 'খেলোয়াড় বা ঘটনা খুঁজুন...' : 'Filter events...'}
                  aria-label={lang === 'bn' ? 'খেলোয়াড় বা ঘটনা খুঁজুন' : 'Filter calendar events'}
                  className="w-full min-h-[38px] pl-8 pr-8 py-1.5 rounded-xl bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 text-xs font-medium text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-flag-500/30 focus:border-flag-500"
                />
                {eventQuery && (
                  <button
                    type="button"
                    onClick={() => setEventQuery('')}
                    aria-label={lang === 'bn' ? 'খোঁজ মুছুন' : 'Clear search'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Event Type Filter */}
              <div className="inline-flex items-center p-1 rounded-xl bg-gray-100 dark:bg-slate-950 border border-gray-200 dark:border-slate-800">
                {(
                  [
                    { id: 'all', label: ot.filterAll },
                    { id: 'birthdays', label: ot.filterBirthdays },
                    { id: 'milestones', label: ot.filterMilestones },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={eventFilter === option.id}
                    onClick={() => setEventFilter(option.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-flag-500 ${
                      eventFilter === option.id
                        ? 'bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 shadow-sm'
                        : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 12-Month Quick Selector */}
          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5 px-5 sm:px-6 py-3 bg-gray-50/80 dark:bg-slate-950/60 border-y border-gray-100 dark:border-slate-800">
            {calendar.months.map((monthData) => {
              const isSelectedMonth = monthData.month === activeMonth;
              const isCurrentMonth = monthData.month === calendar.today.month;
              const monthEventCount =
                eventFilter === 'birthdays'
                  ? monthData.birthdayCount
                  : eventFilter === 'milestones'
                    ? monthData.milestoneCount
                    : monthData.total;

              return (
                <button
                  key={monthData.month}
                  type="button"
                  aria-pressed={isSelectedMonth}
                  onClick={() => handleSelectMonth(monthData.month)}
                  className={`px-2 py-2 rounded-lg text-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-flag-500 ${
                    isSelectedMonth
                      ? 'bg-flag-600 dark:bg-emerald-600 text-white shadow-sm'
                      : isCurrentMonth
                        ? 'bg-white dark:bg-slate-900 text-flag-700 dark:text-emerald-300 border border-flag-300 dark:border-emerald-800 hover:bg-flag-50 dark:hover:bg-slate-800'
                        : 'bg-white/70 dark:bg-slate-900/70 text-gray-700 dark:text-slate-300 border border-gray-200/70 dark:border-slate-800 hover:border-gray-300 dark:hover:border-slate-700'
                  }`}
                >
                  <span className="block text-xs font-bold leading-tight whitespace-nowrap">
                    {ot.monthsShort[monthData.month - 1]}
                  </span>
                  <span
                    className={`block text-[10px] font-semibold tabular-nums mt-0.5 ${
                      isSelectedMonth
                        ? 'text-white/85'
                        : 'text-gray-500 dark:text-slate-400'
                    }`}
                  >
                    {formatNumber(monthEventCount, lang)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Calendar Grid + Chronological Detail Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* 7-Column Calendar Grid */}
            <div className="lg:col-span-7 p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 dark:border-slate-800">
              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-1.5 mb-2">
                {ot.weekdaysShort.map((weekday) => (
                  <div
                    key={weekday}
                    className="text-center text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 py-1"
                  >
                    {weekday}
                  </div>
                ))}
              </div>

              {/* Day Cells */}
              <div className="grid grid-cols-7 gap-1.5">
                {monthGridCells.map((dayNumber, idx) => {
                  if (dayNumber === null) {
                    return <div key={`empty-${idx}`} className="min-h-[54px] sm:min-h-[64px]" />;
                  }

                  const daySummary = activeMonthSummary?.days[dayNumber];
                  const bCount =
                    eventFilter === 'milestones' ? 0 : daySummary?.birthdays.length || 0;
                  const mCount =
                    eventFilter === 'birthdays' ? 0 : daySummary?.milestones.length || 0;
                  const hasEvents = bCount + mCount > 0;
                  const isTodayCell =
                    activeMonth === calendar.today.month && dayNumber === calendar.today.day;
                  const isSelectedCell = selectedDay === dayNumber;

                  const ariaSummaryParts = [formatDayMonth(activeMonth, dayNumber)];
                  if (bCount > 0) {
                    ariaSummaryParts.push(`${formatNumber(bCount, lang)} ${ot.birthdaysCountLabel}`);
                  }
                  if (mCount > 0) {
                    ariaSummaryParts.push(
                      `${formatNumber(mCount, lang)} ${ot.milestonesCountLabel}`
                    );
                  }

                  return (
                    <button
                      key={`day-${dayNumber}`}
                      type="button"
                      aria-pressed={isSelectedCell}
                      aria-label={ariaSummaryParts.join(', ')}
                      onClick={() =>
                        setSelectedDay((prev) => (prev === dayNumber ? null : dayNumber))
                      }
                      className={`min-h-[54px] sm:min-h-[64px] p-1.5 sm:p-2 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-flag-500 ${
                        isSelectedCell
                          ? 'bg-flag-600 dark:bg-emerald-600 border-flag-600 dark:border-emerald-500 text-white shadow-sm'
                          : isTodayCell
                            ? 'bg-flag-50/70 dark:bg-emerald-950/35 border-flag-400 dark:border-emerald-600 text-gray-900 dark:text-slate-100'
                            : hasEvents
                              ? 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700/80 text-gray-900 dark:text-slate-100 hover:border-flag-400 dark:hover:border-emerald-700'
                              : 'bg-gray-50/50 dark:bg-slate-950/30 border-transparent text-gray-400 dark:text-slate-600 hover:bg-gray-100/70 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`text-xs sm:text-sm font-bold tabular-nums leading-none ${
                            isSelectedCell
                              ? 'text-white'
                              : isTodayCell
                                ? 'text-flag-700 dark:text-emerald-300'
                                : hasEvents
                                  ? 'text-gray-900 dark:text-slate-100'
                                  : 'text-gray-400 dark:text-slate-500'
                          }`}
                        >
                          {formatNumber(dayNumber, lang)}
                        </span>
                        {isTodayCell && (
                          <span
                            className={`text-[9px] font-extrabold uppercase tracking-wider leading-none ${
                              isSelectedCell
                                ? 'text-white/90'
                                : 'text-flag-600 dark:text-emerald-400'
                            }`}
                          >
                            {ot.todayLabel}
                          </span>
                        )}
                      </div>

                      {hasEvents && (
                        <div className="flex items-center flex-wrap gap-1.5 mt-1">
                          {bCount > 0 && (
                            <span
                              className={`inline-flex items-center gap-0.5 text-[10px] font-bold tabular-nums ${
                                isSelectedCell
                                  ? 'text-white'
                                  : 'text-flag-600 dark:text-emerald-400'
                              }`}
                            >
                              <Cake className="w-3 h-3 shrink-0" aria-hidden="true" />
                              {formatNumber(bCount, lang)}
                            </span>
                          )}
                          {mCount > 0 && (
                            <span
                              className={`inline-flex items-center gap-0.5 text-[10px] font-bold tabular-nums ${
                                isSelectedCell
                                  ? 'text-white'
                                  : 'text-flag-red-600 dark:text-rose-400'
                              }`}
                            >
                              <Trophy className="w-3 h-3 shrink-0" aria-hidden="true" />
                              {formatNumber(mCount, lang)}
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Legend & Month Totals */}
              <div className="mt-5 pt-4 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-600 dark:text-slate-400">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Cake
                      className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                    {ot.legendBirthday}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Trophy
                      className="w-3.5 h-3.5 text-flag-red-600 dark:text-rose-400"
                      aria-hidden="true"
                    />
                    {ot.legendMilestone}
                  </span>
                </div>
                <span className="font-semibold tabular-nums">
                  {formatNumber(activeMonthSummary?.birthdayCount || 0, lang)}{' '}
                  {ot.birthdaysCountLabel} &middot;{' '}
                  {formatNumber(activeMonthSummary?.milestoneCount || 0, lang)}{' '}
                  {ot.milestonesCountLabel}
                </span>
              </div>
            </div>

            {/* Chronological Almanac List */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="px-5 sm:px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-gray-50/50 dark:bg-slate-950/40">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                    {selectedDay !== null ? ot.eventsOn : ot.allEventsIn}
                  </p>
                  <h3 className="text-base font-extrabold text-gray-900 dark:text-slate-100 truncate">
                    {selectedDay !== null
                      ? formatDayMonth(activeMonth, selectedDay)
                      : ot.monthsFull[activeMonth - 1]}
                  </h3>
                </div>
                {selectedDay !== null && (
                  <button
                    type="button"
                    onClick={() => setSelectedDay(null)}
                    className="text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-flag-500 rounded"
                  >
                    {ot.showFullMonth}
                  </button>
                )}
              </div>

              <div className="divide-y divide-gray-100 dark:divide-slate-800/80 max-h-[460px] overflow-y-auto flex-1">
                {activeMonthEvents.length === 0 ? (
                  <div className="px-6 py-12 text-center space-y-3">
                    <p className="text-sm font-medium text-gray-500 dark:text-slate-400">
                      {eventQuery.trim()
                        ? lang === 'bn'
                          ? 'এই খোঁজের সাথে মিল পাওয়া যায়নি'
                          : 'No events match your search in this view'
                        : selectedDay !== null
                          ? ot.noEventsOnDate
                          : ot.noFilteredEventsInMonth}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {selectedDay !== null && (
                        <button
                          type="button"
                          onClick={() => setSelectedDay(null)}
                          className="text-xs font-bold uppercase tracking-wider text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer"
                        >
                          {ot.showFullMonth}
                        </button>
                      )}
                      {(eventQuery.trim() || eventFilter !== 'all') && (
                        <button
                          type="button"
                          onClick={() => {
                            setEventQuery('');
                            setEventFilter('all');
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-flag-600 hover:bg-flag-700 text-white text-xs font-bold cursor-pointer transition-colors"
                        >
                          {lang === 'bn' ? 'ফিল্টার রিসেট' : 'Reset filters'}
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  activeMonthEvents.map((entry) => {
                    if (entry.kind === 'milestone') {
                      const mItem = entry.item;
                      const localized = getLocalizedMilestone(mItem.milestone, lang);
                      return (
                        <article key={`m-${mItem.milestone.id}`} className="px-5 sm:px-6 py-4">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-flag-red-600 dark:text-rose-400 tabular-nums">
                            <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {formatDayMonth(mItem.month, mItem.day, true)}{' '}
                              {formatNumber(mItem.year, lang)}
                            </span>
                            <span className="text-gray-400 dark:text-slate-500 font-semibold">
                              &middot; {translateEraTag(mItem.milestone.era, lang)}
                            </span>
                          </div>
                          <h4 className="text-sm font-extrabold text-gray-900 dark:text-slate-100 mt-1 leading-snug">
                            {localized.title}
                          </h4>
                          <p className="text-xs text-gray-600 dark:text-slate-300 mt-1 leading-relaxed line-clamp-2">
                            {localized.description}
                          </p>
                          {renderMilestonePlayers(mItem.milestone.players)}
                        </article>
                      );
                    }

                    const bItem = entry.item;
                    const localizedName = getLocalizedPlayerName(bItem.player, lang, 'short');
                    return (
                      <Link
                        key={`b-${bItem.player.id}`}
                        to={`/players/${bItem.player.id}`}
                        className="group flex items-center justify-between gap-3 px-5 sm:px-6 py-3.5 hover:bg-gray-50/80 dark:hover:bg-slate-800/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-flag-500"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <PlayerAvatar
                            name={bItem.player.fullName}
                            imageUrl={bItem.player.imageUrl}
                            division={bItem.player.division}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-flag-600 dark:text-emerald-400 tabular-nums">
                              <Cake className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span>{formatDayMonth(bItem.month, bItem.day, true)}</span>
                              <span className="text-gray-400 dark:text-slate-500 font-semibold">
                                &middot; {ot.bornLabel} {formatNumber(bItem.birthYear, lang)}
                              </span>
                            </div>
                            <p className="text-sm font-bold text-gray-900 dark:text-slate-100 group-hover:text-flag-600 dark:group-hover:text-emerald-400 transition-colors truncate mt-0.5">
                              {localizedName}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-slate-400 truncate">
                              {translateRole(bItem.player.role, lang)} &middot;{' '}
                              {translateDistrict(bItem.player.district, lang)}
                            </p>
                          </div>
                        </div>
                        <ArrowRight
                          className="w-4 h-4 text-gray-300 dark:text-slate-600 group-hover:text-flag-500 dark:group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all shrink-0"
                          aria-hidden="true"
                        />
                      </Link>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
