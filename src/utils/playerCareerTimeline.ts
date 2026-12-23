import { CAP_FORMAT_META, CapWallEntry } from '../data/capWall';
import { HONOR_VAULT } from '../data/honors';
import { getHistoricMatchesForPlayer } from '../data/historicMatches';
import { THRILLER_VAULT } from '../data/thrillers';
import { translateFormat } from '../i18n/translations';
import { Player } from '../types/player';

export type CareerTimelineKind =
  | 'debut'
  | 'honor'
  | 'match'
  | 'thriller'
  | 'milestone'
  | 'captaincy'
  | 'award';

export interface CareerTimelineCaptaincyInput {
  id: string;
  format: string;
  tenure: string;
  matches: number;
  won: number;
  lost: number;
  drawn?: number;
  winPercentage?: number;
}

export interface CareerTimelineMilestoneInput {
  id: string;
  date: string;
  title: string;
  titleBn?: string;
  description: string;
  descriptionBn?: string;
  era?: string;
}

export interface CareerTimelineEvent {
  id: string;
  kind: CareerTimelineKind;
  year: number;
  sortDate: string;
  dateLabelEn: string;
  dateLabelBn: string;
  formatLabelEn?: string;
  formatLabelBn?: string;
  titleEn: string;
  titleBn: string;
  detailEn?: string;
  detailBn?: string;
  highlightEn?: string;
  highlightBn?: string;
  href?: string;
}

export interface CareerYearActivity {
  year: number;
  count: number;
  kinds: CareerTimelineKind[];
}

function extractYear(raw: string | undefined): number {
  if (!raw) return 0;
  const match = /\b(19\d{2}|20\d{2})\b/.exec(raw);
  return match ? Number(match[1]) : 0;
}

function formatDateLabel(rawIso: string, lang: 'en' | 'bn'): string {
  if (!rawIso) return '';
  if (/^\d{4}$/.test(rawIso.trim())) {
    return lang === 'bn' ? rawIso.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]) : rawIso;
  }
  const d = new Date(rawIso);
  if (Number.isNaN(d.getTime())) return rawIso;
  try {
    return d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return rawIso;
  }
}

export function buildPlayerCareerTimeline(params: {
  player: Player;
  officialCaps: CapWallEntry[];
  captaincy: CareerTimelineCaptaincyInput[];
  milestones: CareerTimelineMilestoneInput[];
}): CareerTimelineEvent[] {
  const { player, officialCaps, captaincy, milestones } = params;
  const events: CareerTimelineEvent[] = [];

  // 1. Official international debut caps
  for (const cap of officialCaps) {
    const meta = CAP_FORMAT_META[cap.formatKey];
    const year = extractYear(cap.debutDate);
    if (!year) continue;
    events.push({
      id: `cap-${cap.id}`,
      kind: 'debut',
      year,
      sortDate: cap.debutDate || `${year}-01-01`,
      dateLabelEn: formatDateLabel(cap.debutDate, 'en'),
      dateLabelBn: formatDateLabel(cap.debutDate, 'bn'),
      formatLabelEn: meta.shortLabelEn,
      formatLabelBn: meta.shortLabelBn,
      titleEn: `${meta.shortLabelEn} #${cap.capNumber} Debut vs ${cap.opponentEn}`,
      titleBn: `${meta.shortLabelBn} #${String(cap.capNumber).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])} অভিষেক (${cap.opponentBn})`,
      detailEn: cap.debutHighlightEn || cap.venueEn,
      detailBn: cap.debutHighlightBn || cap.venueBn,
      href: `/caps?format=${cap.formatKey}&cap=${cap.capNumber}`,
    });
  }

  // 2. Captaincy tenures
  for (const cap of captaincy) {
    const year = extractYear(cap.tenure);
    if (!year) continue;
    const fmt = cap.format as 'Test' | 'ODI' | 'T20I';
    events.push({
      id: `captain-${cap.id}-${cap.format}-${cap.tenure}`,
      kind: 'captaincy',
      year,
      sortDate: `${year}-02-01`,
      dateLabelEn: cap.tenure,
      dateLabelBn: cap.tenure
        .replace(/present/gi, 'বর্তমান')
        .replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]),
      formatLabelEn: cap.format,
      formatLabelBn: translateFormat(fmt, 'bn'),
      titleEn: `Named ${cap.format} Captain (${cap.tenure})`,
      titleBn: `${translateFormat(fmt, 'bn')} অধিনায়ক (${cap.tenure.replace(/present/gi, 'বর্তমান').replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])})`,
      detailEn: `${cap.matches} matches · ${cap.won} won${typeof cap.winPercentage === 'number' ? ` (${cap.winPercentage.toFixed(0)}% win rate)` : ''}`,
      detailBn: `${String(cap.matches).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])} ম্যাচ · ${String(cap.won).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])} জয়`,
      href: '/captains',
    });
  }

  // 3. Historic match scorecards
  const historicMatches = getHistoricMatchesForPlayer(player.id);
  for (const m of historicMatches) {
    const year = m.year || extractYear(m.date);
    if (!year) continue;
    events.push({
      id: `match-${m.id}`,
      kind: 'match',
      year,
      sortDate: m.date || `${year}-06-01`,
      dateLabelEn: formatDateLabel(m.date, 'en'),
      dateLabelBn: formatDateLabel(m.date, 'bn'),
      formatLabelEn: m.format,
      formatLabelBn:
        m.format === 'Test' || m.format === 'ODI' || m.format === 'T20I'
          ? translateFormat(m.format, 'bn')
          : m.format,
      titleEn: m.titleEn,
      titleBn: m.titleBn || m.titleEn,
      detailEn: m.resultEn,
      detailBn: m.resultBn || m.resultEn,
      href: `/matches/${m.id}`,
    });
  }

  // 4. Honors vault (double tons, iconic hundreds, 5-fors, Tigresses landmarks)
  const playerHonors = HONOR_VAULT.filter((h) => h.playerId === player.id);
  for (const h of playerHonors) {
    const year = extractYear(h.yearLabelEn);
    if (!year) continue;
    events.push({
      id: `honor-${h.id}`,
      kind: 'honor',
      year,
      sortDate: `${year}-07-01`,
      dateLabelEn: h.yearLabelEn,
      dateLabelBn: h.yearLabelBn,
      formatLabelEn: h.format,
      formatLabelBn: h.format,
      titleEn: `${h.figureEn} ${h.opponentEn} — ${h.headlineEn}`,
      titleBn: `${h.figureBn} ${h.opponentBn} — ${h.headlineBn}`,
      detailEn: h.venueEn,
      detailBn: h.venueBn,
      highlightEn: h.figureEn,
      highlightBn: h.figureBn,
      href: `/honors#${h.id}`,
    });
  }

  // 5. Hat-tricks & Thrillers
  const playerThrillers = THRILLER_VAULT.filter((th) => th.heroPlayerId === player.id);
  for (const th of playerThrillers) {
    const year = extractYear(th.yearEn);
    if (!year) continue;
    events.push({
      id: `thriller-${th.id}`,
      kind: 'thriller',
      year,
      sortDate: `${year}-08-01`,
      dateLabelEn: th.yearEn,
      dateLabelBn: th.yearBn,
      formatLabelEn: th.format,
      formatLabelBn: th.format,
      titleEn: th.titleEn,
      titleBn: th.titleBn,
      detailEn: th.resultLineEn,
      detailBn: th.resultLineBn,
      highlightEn: th.badgeFigureEn,
      highlightBn: th.badgeFigureBn,
      href: `/thrillers#${th.id}`,
    });
  }

  // 6. Milestones
  for (const ms of milestones) {
    const year = extractYear(ms.date);
    if (!year) continue;
    events.push({
      id: `milestone-${ms.id}`,
      kind: 'milestone',
      year,
      sortDate: ms.date || `${year}-05-01`,
      dateLabelEn: formatDateLabel(ms.date, 'en'),
      dateLabelBn: formatDateLabel(ms.date, 'bn'),
      titleEn: ms.title,
      titleBn: ms.titleBn || ms.title,
      detailEn: ms.description,
      detailBn: ms.descriptionBn || ms.description,
      href: '/milestones',
    });
  }

  // 7. Individual Awards
  if (Array.isArray(player.awards)) {
    player.awards.forEach((award, idx) => {
      const year = award.year || 0;
      if (!year) return;
      events.push({
        id: `award-${player.id}-${year}-${idx}`,
        kind: 'award',
        year,
        sortDate: `${year}-11-01`,
        dateLabelEn: String(year),
        dateLabelBn: String(year).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]),
        titleEn: award.name,
        titleBn: award.nameBn || award.name,
        detailEn: award.significance,
        detailBn: award.significanceBn || award.significance,
      });
    });
  }

  // Sort chronologically (oldest -> newest so career arc reads naturally left-to-right / top-to-bottom)
  return events.sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    return a.sortDate.localeCompare(b.sortDate);
  });
}

export function buildCareerYearActivity(events: CareerTimelineEvent[]): CareerYearActivity[] {
  const byYear = new Map<number, { count: number; kinds: Set<CareerTimelineKind> }>();
  for (const ev of events) {
    const existing = byYear.get(ev.year);
    if (existing) {
      existing.count += 1;
      existing.kinds.add(ev.kind);
    } else {
      byYear.set(ev.year, { count: 1, kinds: new Set([ev.kind]) });
    }
  }
  return Array.from(byYear.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([year, val]) => ({ year, count: val.count, kinds: Array.from(val.kinds) }));
}
