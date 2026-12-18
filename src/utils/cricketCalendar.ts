import { Player } from '../types/player';
import { MilestoneRecord } from '../services/firestoreData';

export interface DateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

export interface BirthdayCalendarItem {
  player: Player;
  birthYear: number;
  month: number;
  day: number;
  ageOnReferenceYear: number;
  daysUntil: number;
}

export interface MilestoneCalendarItem {
  milestone: MilestoneRecord;
  year: number;
  month: number;
  day: number;
  yearsAgo: number;
  daysUntil: number;
}

export interface CalendarDaySummary {
  day: number;
  month: number;
  birthdays: BirthdayCalendarItem[];
  milestones: MilestoneCalendarItem[];
  total: number;
}

export interface MonthCalendarSummary {
  month: number; // 1-12
  birthdayCount: number;
  milestoneCount: number;
  total: number;
  days: Record<number, CalendarDaySummary>;
  birthdays: BirthdayCalendarItem[];
  milestones: MilestoneCalendarItem[];
}

export interface CricketCalendarIndex {
  today: DateParts;
  todayBirthdays: BirthdayCalendarItem[];
  todayMilestones: MilestoneCalendarItem[];
  upcomingBirthdays: BirthdayCalendarItem[];
  upcomingMilestones: MilestoneCalendarItem[];
  months: MonthCalendarSummary[]; // 12 items (month 1..12)
  totalBirthdays: number;
  totalMilestones: number;
}

export function parseIsoDateParts(raw?: string | null): DateParts | null {
  if (!raw) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

export function getLocalTodayParts(referenceDate: Date = new Date()): DateParts {
  return {
    year: referenceDate.getFullYear(),
    month: referenceDate.getMonth() + 1,
    day: referenceDate.getDate(),
  };
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function computeDaysUntilAnnualDate(
  month: number,
  day: number,
  today: DateParts
): number {
  if (month === today.month && day === today.day) return 0;

  const todayUtc = Date.UTC(today.year, today.month - 1, today.day);
  const clampedThisYearDay = Math.min(day, getDaysInMonth(today.year, month));
  let targetUtc = Date.UTC(today.year, month - 1, clampedThisYearDay);

  if (targetUtc < todayUtc) {
    const nextYear = today.year + 1;
    const clampedNextYearDay = Math.min(day, getDaysInMonth(nextYear, month));
    targetUtc = Date.UTC(nextYear, month - 1, clampedNextYearDay);
  }

  return Math.round((targetUtc - todayUtc) / 86_400_000);
}

function getPlayerCareerMatches(player: Player): number {
  return (
    (player.statsSummary?.test?.matches || 0) +
    (player.statsSummary?.odi?.matches || 0) +
    (player.statsSummary?.t20i?.matches || 0)
  );
}

export function getMonthGridCells(year: number, month: number): Array<number | null> {
  const firstWeekday = new Date(year, month - 1, 1).getDay(); // 0 = Sun
  const totalDays = getDaysInMonth(year, month);
  const cells: Array<number | null> = [];
  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= totalDays; day += 1) {
    cells.push(day);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

export function buildCricketCalendarIndex(
  players: Player[],
  milestones: MilestoneRecord[],
  referenceDate: Date = new Date()
): CricketCalendarIndex {
  const today = getLocalTodayParts(referenceDate);

  const months: MonthCalendarSummary[] = Array.from({ length: 12 }, (_, idx) => ({
    month: idx + 1,
    birthdayCount: 0,
    milestoneCount: 0,
    total: 0,
    days: {},
    birthdays: [],
    milestones: [],
  }));

  const allBirthdays: BirthdayCalendarItem[] = [];
  const allMilestones: MilestoneCalendarItem[] = [];

  for (const player of players) {
    const parts = parseIsoDateParts(player.dob);
    if (!parts) continue;

    const daysUntil = computeDaysUntilAnnualDate(parts.month, parts.day, today);
    const targetYear =
      parts.month < today.month || (parts.month === today.month && parts.day < today.day)
        ? today.year + 1
        : today.year;

    const item: BirthdayCalendarItem = {
      player,
      birthYear: parts.year,
      month: parts.month,
      day: parts.day,
      ageOnReferenceYear: Math.max(0, targetYear - parts.year),
      daysUntil,
    };
    allBirthdays.push(item);

    const bucket = months[parts.month - 1];
    bucket.birthdays.push(item);
    bucket.birthdayCount += 1;
    bucket.total += 1;

    if (!bucket.days[parts.day]) {
      bucket.days[parts.day] = {
        day: parts.day,
        month: parts.month,
        birthdays: [],
        milestones: [],
        total: 0,
      };
    }
    bucket.days[parts.day].birthdays.push(item);
    bucket.days[parts.day].total += 1;
  }

  for (const milestone of milestones) {
    const parts = parseIsoDateParts(milestone.date);
    if (!parts) continue;

    const daysUntil = computeDaysUntilAnnualDate(parts.month, parts.day, today);
    const item: MilestoneCalendarItem = {
      milestone,
      year: parts.year,
      month: parts.month,
      day: parts.day,
      yearsAgo: Math.max(0, today.year - parts.year),
      daysUntil,
    };
    allMilestones.push(item);

    const bucket = months[parts.month - 1];
    bucket.milestones.push(item);
    bucket.milestoneCount += 1;
    bucket.total += 1;

    if (!bucket.days[parts.day]) {
      bucket.days[parts.day] = {
        day: parts.day,
        month: parts.month,
        birthdays: [],
        milestones: [],
        total: 0,
      };
    }
    bucket.days[parts.day].milestones.push(item);
    bucket.days[parts.day].total += 1;
  }

  // Sort month lists chronologically (and within a day, stars / earlier milestones first)
  for (const bucket of months) {
    bucket.birthdays.sort(
      (a, b) =>
        a.day - b.day ||
        getPlayerCareerMatches(b.player) - getPlayerCareerMatches(a.player) ||
        a.player.knownAs.localeCompare(b.player.knownAs)
    );
    bucket.milestones.sort((a, b) => a.day - b.day || a.year - b.year);

    Object.values(bucket.days).forEach((dayBucket) => {
      dayBucket.birthdays.sort(
        (a, b) =>
          getPlayerCareerMatches(b.player) - getPlayerCareerMatches(a.player) ||
          a.player.knownAs.localeCompare(b.player.knownAs)
      );
      dayBucket.milestones.sort((a, b) => a.year - b.year);
    });
  }

  const todayBirthdays = allBirthdays
    .filter((b) => b.daysUntil === 0)
    .sort(
      (a, b) =>
        getPlayerCareerMatches(b.player) - getPlayerCareerMatches(a.player) ||
        a.player.knownAs.localeCompare(b.player.knownAs)
    );

  const todayMilestones = allMilestones
    .filter((m) => m.daysUntil === 0)
    .sort((a, b) => a.year - b.year);

  const upcomingBirthdays = allBirthdays
    .filter((b) => b.daysUntil > 0)
    .sort(
      (a, b) =>
        a.daysUntil - b.daysUntil ||
        getPlayerCareerMatches(b.player) - getPlayerCareerMatches(a.player)
    );

  const upcomingMilestones = allMilestones
    .filter((m) => m.daysUntil > 0)
    .sort((a, b) => a.daysUntil - b.daysUntil || a.year - b.year);

  return {
    today,
    todayBirthdays,
    todayMilestones,
    upcomingBirthdays,
    upcomingMilestones,
    months,
    totalBirthdays: allBirthdays.length,
    totalMilestones: allMilestones.length,
  };
}
