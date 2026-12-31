import { Player } from '../types/player';
import {
  computeCareerDeeperStats,
  parseBestBowling,
  parseHighScore,
} from '../services/players';
import {
  Language,
  formatDecimal,
  formatNumber,
  getLocalizedPlayerName,
  localizeStatFigure,
  translateFormat,
} from '../i18n/translations';

export type ComparisonFormat = 'All' | 'Test' | 'ODI' | 'T20I';
export type SlotKey = 'A' | 'B' | 'C';

export interface VerdictStats {
  matches: number;
  runs: number;
  battingAvg: number | null;
  strikeRate: number | null;
  highScore: string | null;
  hundreds: number;
  fifties: number;
  wickets: number;
  economy: number | null;
  fiveWickets: number;
  bestBowling: string | null;
}

export interface VerdictEntry {
  slot: SlotKey;
  player: Player;
  stats: VerdictStats | null;
}

export interface CategoryEdge {
  key: 'batting' | 'bowling' | 'peak' | 'longevity';
  labelEn: string;
  labelBn: string;
  winnerSlot: SlotKey | 'tie' | null;
  winnerNameEn: string;
  winnerNameBn: string;
  detailEn: string;
  detailBn: string;
}

export interface FormatLeaderItem {
  format: 'Test' | 'ODI' | 'T20I';
  winnerSlot: SlotKey | 'tie';
  winnerNameEn: string;
  winnerNameBn: string;
  scoreLineEn: string;
  scoreLineBn: string;
}

export interface TaleOfTheTapeVerdictResult {
  overallWinner: SlotKey | 'tie' | null;
  winnerPlayer: Player | null;
  headlineEn: string;
  headlineBn: string;
  summaryEn: string;
  summaryBn: string;
  posterLineEn: string;
  posterLineBn: string;
  scores: { scoreA: number; scoreB: number; scoreC: number; ties: number };
  edges: CategoryEdge[];
  formatLeaders: FormatLeaderItem[];
}

interface StatRowRule {
  key: keyof VerdictStats;
  kind?: 'number' | 'decimal' | 'highScore' | 'bestBowling';
  isLowerBetter?: boolean;
}

const ALL_RULES: StatRowRule[] = [
  { key: 'matches', kind: 'number' },
  { key: 'runs', kind: 'number' },
  { key: 'battingAvg', kind: 'decimal' },
  { key: 'strikeRate', kind: 'decimal' },
  { key: 'highScore', kind: 'highScore' },
  { key: 'hundreds', kind: 'number' },
  { key: 'fifties', kind: 'number' },
  { key: 'wickets', kind: 'number' },
  { key: 'economy', kind: 'decimal', isLowerBetter: true },
  { key: 'fiveWickets', kind: 'number' },
  { key: 'bestBowling', kind: 'bestBowling' },
];

const BATTING_RULES: StatRowRule[] = [
  { key: 'runs', kind: 'number' },
  { key: 'battingAvg', kind: 'decimal' },
  { key: 'strikeRate', kind: 'decimal' },
  { key: 'hundreds', kind: 'number' },
  { key: 'fifties', kind: 'number' },
  { key: 'highScore', kind: 'highScore' },
];

const BOWLING_RULES: StatRowRule[] = [
  { key: 'wickets', kind: 'number' },
  { key: 'economy', kind: 'decimal', isLowerBetter: true },
  { key: 'fiveWickets', kind: 'number' },
  { key: 'bestBowling', kind: 'bestBowling' },
];

function getNumericRank(rule: StatRowRule, val: string | number | null | undefined): number | null {
  if (val === null || val === undefined) return null;
  if (rule.kind === 'highScore') {
    const parsed = parseHighScore(typeof val === 'string' ? val : null);
    if (!parsed) return null;
    return parsed.runs + (parsed.notOut ? 0.5 : 0);
  }
  if (rule.kind === 'bestBowling') {
    const parsed = parseBestBowling(typeof val === 'string' ? val : null);
    if (!parsed) return null;
    return parsed.wickets * 1000 + Math.max(0, 999 - Math.min(parsed.runs, 999));
  }
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  return rule.kind === 'decimal' ? Math.round(val * 100) / 100 : val;
}

function evalRule(
  rule: StatRowRule,
  entries: VerdictEntry[]
): { status: 'winner' | 'tie' | 'zero'; winners: SlotKey[] } {
  const ranked: Array<{ slot: SlotKey; cmpScore: number }> = [];
  for (const e of entries) {
    if (!e.stats) continue;
    const raw = getNumericRank(rule, e.stats[rule.key]);
    if (raw === null || raw <= 0) continue;
    ranked.push({ slot: e.slot, cmpScore: rule.isLowerBetter ? -raw : raw });
  }
  if (ranked.length === 0) return { status: 'zero', winners: [] };
  const best = Math.max(...ranked.map((r) => r.cmpScore));
  const winners = ranked.filter((r) => Math.abs(r.cmpScore - best) < 1e-6).map((r) => r.slot);
  return winners.length > 1 ? { status: 'tie', winners } : { status: 'winner', winners };
}

function tallyRules(
  rules: StatRowRule[],
  entries: VerdictEntry[]
): { A: number; B: number; C: number; ties: number; leader: SlotKey | 'tie' | null } {
  const counts: Record<SlotKey, number> = { A: 0, B: 0, C: 0 };
  let ties = 0;
  let activeRows = 0;

  for (const rule of rules) {
    const res = evalRule(rule, entries);
    if (res.status === 'winner') {
      counts[res.winners[0]] += 1;
      activeRows += 1;
    } else if (res.status === 'tie') {
      ties += 1;
      activeRows += 1;
    }
  }

  if (activeRows === 0) {
    return { A: 0, B: 0, C: 0, ties: 0, leader: null };
  }

  const activeSlots = entries.map((e) => e.slot);
  const maxScore = Math.max(...activeSlots.map((s) => counts[s]));
  if (maxScore === 0) {
    return { A: 0, B: 0, C: 0, ties, leader: 'tie' };
  }
  const topSlots = activeSlots.filter((s) => counts[s] === maxScore);
  return {
    A: counts.A,
    B: counts.B,
    C: counts.C,
    ties,
    leader: topSlots.length === 1 ? topSlots[0] : 'tie',
  };
}

function extractStatsForFormat(player: Player, format: ComparisonFormat): VerdictStats | null {
  const agg = computeCareerDeeperStats(
    player.statsSummary,
    format === 'All' ? undefined : format
  );
  if (agg.matches === 0 && agg.runs === 0 && agg.wickets === 0) return null;
  const hasBatting = agg.runs > 0 || (typeof agg.battingAvg === 'number' && agg.battingAvg > 0);
  const hasBowling = agg.wickets > 0 || (typeof agg.economy === 'number' && agg.economy > 0);
  return {
    matches: agg.matches,
    runs: agg.runs,
    battingAvg: hasBatting && typeof agg.battingAvg === 'number' ? agg.battingAvg : null,
    strikeRate: hasBatting && typeof agg.strikeRate === 'number' ? agg.strikeRate : null,
    highScore: agg.highScore ?? null,
    hundreds: agg.hundreds,
    fifties: agg.fifties,
    wickets: agg.wickets,
    economy: hasBowling && typeof agg.economy === 'number' && agg.economy > 0 ? agg.economy : null,
    fiveWickets: agg.fiveWickets,
    bestBowling: agg.bestBowling ?? null,
  };
}

function getShortName(player: Player | null | undefined, lang: Language): string {
  if (!player) return '';
  return getLocalizedPlayerName(player, lang, 'short');
}

export function computeFormatLeaders(
  selectedPlayers: Array<{ slot: SlotKey; player: Player }>
): FormatLeaderItem[] {
  if (selectedPlayers.length < 2) return [];
  const results: FormatLeaderItem[] = [];
  const formats: Array<'Test' | 'ODI' | 'T20I'> = ['Test', 'ODI', 'T20I'];

  for (const fmt of formats) {
    const entries: VerdictEntry[] = selectedPlayers.map(({ slot, player }) => ({
      slot,
      player,
      stats: extractStatsForFormat(player, fmt),
    }));
    const populated = entries.filter((e) => e.stats !== null);
    if (populated.length < 2) continue;

    const tally = tallyRules(ALL_RULES, populated);
    if (!tally.leader) continue;

    const isTrio = populated.length === 3;
    const scoreLineEn = isTrio
      ? `${tally.A}–${tally.B}–${tally.C}`
      : `${tally.A}–${tally.B}`;
    const scoreLineBn = isTrio
      ? `${formatNumber(tally.A, 'bn')}–${formatNumber(tally.B, 'bn')}–${formatNumber(tally.C, 'bn')}`
      : `${formatNumber(tally.A, 'bn')}–${formatNumber(tally.B, 'bn')}`;

    const winnerEntry =
      tally.leader === 'tie' ? null : populated.find((e) => e.slot === tally.leader) || null;

    results.push({
      format: fmt,
      winnerSlot: tally.leader,
      winnerNameEn: winnerEntry ? getShortName(winnerEntry.player, 'en') : 'Even',
      winnerNameBn: winnerEntry ? getShortName(winnerEntry.player, 'bn') : 'সমতা',
      scoreLineEn,
      scoreLineBn,
    });
  }

  return results;
}

export function computeTaleOfTheTapeVerdict(
  entries: VerdictEntry[],
  format: ComparisonFormat
): TaleOfTheTapeVerdictResult | null {
  const populated = entries.filter((e) => e.stats !== null);
  if (populated.length < 2) return null;

  const isTrio = entries.length === 3;
  const overall = tallyRules(ALL_RULES, entries);
  const batting = tallyRules(BATTING_RULES, entries);
  const bowling = tallyRules(BOWLING_RULES, entries);

  const bySlot = new Map<SlotKey, VerdictEntry>();
  entries.forEach((e) => bySlot.set(e.slot, e));

  const formatLabelEn = format === 'All' ? 'career' : `${format}s`;
  const formatLabelBn = format === 'All' ? 'সব ফরম্যাটে' : translateFormat(format, 'bn');

  const getWinnerLabels = (slot: SlotKey | 'tie' | null) => {
    if (!slot) return { en: 'No Data', bn: 'তথ্য নেই' };
    if (slot === 'tie') return { en: 'Even', bn: 'সমতা' };
    const p = bySlot.get(slot)?.player;
    return {
      en: getShortName(p, 'en'),
      bn: getShortName(p, 'bn'),
    };
  };

  // Batting Edge detail
  const batWinner = getWinnerLabels(batting.leader);
  const batWinnerEntry = batting.leader && batting.leader !== 'tie' ? bySlot.get(batting.leader) : null;
  const batDetailEn = batWinnerEntry?.stats
    ? `${formatNumber(batWinnerEntry.stats.runs, 'en')} runs${
        batWinnerEntry.stats.battingAvg
          ? ` · ${formatDecimal(batWinnerEntry.stats.battingAvg, 'en', 1)} avg`
          : ''
      }`
    : batting.leader === 'tie'
      ? `Split ${batting.A}–${batting.B}${isTrio ? `–${batting.C}` : ''} batting stats`
      : 'No batting figures';
  const batDetailBn = batWinnerEntry?.stats
    ? `${formatNumber(batWinnerEntry.stats.runs, 'bn')} রান${
        batWinnerEntry.stats.battingAvg
          ? ` · গড় ${formatDecimal(batWinnerEntry.stats.battingAvg, 'bn', 1)}`
          : ''
      }`
    : batting.leader === 'tie'
      ? `ব্যাটিংয়ে সমতা (${formatNumber(batting.A, 'bn')}–${formatNumber(batting.B, 'bn')}${
          isTrio ? `–${formatNumber(batting.C, 'bn')}` : ''
        })`
      : 'ব্যাটিং তথ্য নেই';

  // Bowling Edge detail
  const bowlWinner = getWinnerLabels(bowling.leader);
  const bowlWinnerEntry = bowling.leader && bowling.leader !== 'tie' ? bySlot.get(bowling.leader) : null;
  const bowlDetailEn = bowlWinnerEntry?.stats
    ? `${formatNumber(bowlWinnerEntry.stats.wickets, 'en')} wkts${
        bowlWinnerEntry.stats.economy
          ? ` · ${formatDecimal(bowlWinnerEntry.stats.economy, 'en', 2)} econ`
          : ''
      }`
    : bowling.leader === 'tie'
      ? 'Level with the ball'
      : 'No bowling figures';
  const bowlDetailBn = bowlWinnerEntry?.stats
    ? `${formatNumber(bowlWinnerEntry.stats.wickets, 'bn')} উইকেট${
        bowlWinnerEntry.stats.economy
          ? ` · ইকোনমি ${formatDecimal(bowlWinnerEntry.stats.economy, 'bn', 2)}`
          : ''
      }`
    : bowling.leader === 'tie'
      ? 'বোলিংয়ে সমতা'
      : 'বোলিং তথ্য নেই';

  // Peak Factor (highest single innings score or best bowling haul compared by category dominance)
  const hsRes = evalRule({ key: 'highScore', kind: 'highScore' }, entries);
  const bbRes = evalRule({ key: 'bestBowling', kind: 'bestBowling' }, entries);
  const peakEntry = (() => {
    // Score peak factor across highScore, hundreds, fiveWickets, bestBowling
    const peakTally = tallyRules(
      [
        { key: 'highScore', kind: 'highScore' },
        { key: 'hundreds', kind: 'number' },
        { key: 'fiveWickets', kind: 'number' },
        { key: 'bestBowling', kind: 'bestBowling' },
      ],
      entries
    );
    return peakTally.leader;
  })();
  const peakLabels = getWinnerLabels(peakEntry);
  const peakPlayerStats =
    peakEntry && peakEntry !== 'tie' ? bySlot.get(peakEntry)?.stats : null;
  const peakDetailEn = (() => {
    if (peakPlayerStats) {
      const parts: string[] = [];
      if (peakPlayerStats.highScore && hsRes.winners.includes(peakEntry as SlotKey)) {
        parts.push(`HS ${peakPlayerStats.highScore}`);
      }
      if (peakPlayerStats.bestBowling && bbRes.winners.includes(peakEntry as SlotKey)) {
        parts.push(`Best ${peakPlayerStats.bestBowling}`);
      }
      if (parts.length > 0) return parts.join(' · ');
      if (peakPlayerStats.highScore) return `HS ${peakPlayerStats.highScore}`;
      if (peakPlayerStats.bestBowling) return `Best ${peakPlayerStats.bestBowling}`;
    }
    return peakEntry === 'tie' ? 'Matched peak moments' : 'No peak markers';
  })();
  const peakDetailBn = (() => {
    if (peakPlayerStats) {
      const parts: string[] = [];
      if (peakPlayerStats.highScore && hsRes.winners.includes(peakEntry as SlotKey)) {
        parts.push(`সর্বোচ্চ ${localizeStatFigure(peakPlayerStats.highScore, 'bn')}`);
      }
      if (peakPlayerStats.bestBowling && bbRes.winners.includes(peakEntry as SlotKey)) {
        parts.push(`সেরা ${localizeStatFigure(peakPlayerStats.bestBowling, 'bn')}`);
      }
      if (parts.length > 0) return parts.join(' · ');
      if (peakPlayerStats.highScore) {
        return `সর্বোচ্চ ${localizeStatFigure(peakPlayerStats.highScore, 'bn')}`;
      }
      if (peakPlayerStats.bestBowling) {
        return `সেরা ${localizeStatFigure(peakPlayerStats.bestBowling, 'bn')}`;
      }
    }
    return peakEntry === 'tie' ? 'সেরা পারফরম্যান্সে সমতা' : 'তথ্য নেই';
  })();

  // Longevity (matches played)
  const matchRes = evalRule({ key: 'matches', kind: 'number' }, entries);
  const longevitySlot: SlotKey | 'tie' | null =
    matchRes.status === 'winner'
      ? matchRes.winners[0]
      : matchRes.status === 'tie'
        ? 'tie'
        : null;
  const longLabels = getWinnerLabels(longevitySlot);
  const longStats =
    longevitySlot && longevitySlot !== 'tie' ? bySlot.get(longevitySlot)?.stats : null;
  const longDetailEn = longStats
    ? `${formatNumber(longStats.matches, 'en')} matches`
    : longevitySlot === 'tie' && populated[0]?.stats
      ? `${formatNumber(populated[0].stats.matches, 'en')} matches each`
      : 'No match count';
  const longDetailBn = longStats
    ? `${formatNumber(longStats.matches, 'bn')} ম্যাচ`
    : longevitySlot === 'tie' && populated[0]?.stats
      ? `প্রত্যেকে ${formatNumber(populated[0].stats.matches, 'bn')} ম্যাচ`
      : 'তথ্য নেই';

  const edges: CategoryEdge[] = [
    {
      key: 'batting',
      labelEn: 'Batting Edge',
      labelBn: 'ব্যাটিংয়ে এগিয়ে',
      winnerSlot: batting.leader,
      winnerNameEn: batWinner.en,
      winnerNameBn: batWinner.bn,
      detailEn: batDetailEn,
      detailBn: batDetailBn,
    },
    {
      key: 'bowling',
      labelEn: 'Bowling Edge',
      labelBn: 'বোলিংয়ে এগিয়ে',
      winnerSlot: bowling.leader,
      winnerNameEn: bowlWinner.en,
      winnerNameBn: bowlWinner.bn,
      detailEn: bowlDetailEn,
      detailBn: bowlDetailBn,
    },
    {
      key: 'peak',
      labelEn: 'Peak Factor',
      labelBn: 'সেরা পারফরম্যান্স',
      winnerSlot: peakEntry,
      winnerNameEn: peakLabels.en,
      winnerNameBn: peakLabels.bn,
      detailEn: peakDetailEn,
      detailBn: peakDetailBn,
    },
    {
      key: 'longevity',
      labelEn: 'Longevity',
      labelBn: 'অভিজ্ঞতা ও ম্যাচ',
      winnerSlot: longevitySlot,
      winnerNameEn: longLabels.en,
      winnerNameBn: longLabels.bn,
      detailEn: longDetailEn,
      detailBn: longDetailBn,
    },
  ];

  // Build overall headline & sports-broadcast summary
  const winnerPlayer =
    overall.leader && overall.leader !== 'tie' ? bySlot.get(overall.leader)?.player || null : null;
  const scoreNumsEn = isTrio
    ? `${overall.A}–${overall.B}–${overall.C}`
    : `${overall.A}–${overall.B}`;
  const scoreNumsBn = isTrio
    ? `${formatNumber(overall.A, 'bn')}–${formatNumber(overall.B, 'bn')}–${formatNumber(overall.C, 'bn')}`
    : `${formatNumber(overall.A, 'bn')}–${formatNumber(overall.B, 'bn')}`;

  let headlineEn = '';
  let headlineBn = '';
  let summaryEn = '';
  let summaryBn = '';
  let posterLineEn = '';
  let posterLineBn = '';

  if (overall.leader === 'tie') {
    headlineEn = `Dead Heat (${scoreNumsEn})`;
    headlineBn = `হাড্ডাহাড্ডি সমতা (${scoreNumsBn})`;
    summaryEn =
      batting.leader && bowling.leader && batting.leader !== bowling.leader && batting.leader !== 'tie' && bowling.leader !== 'tie'
        ? `${batWinner.en} leads with the bat while ${bowlWinner.en} counters with the ball in ${formatLabelEn}.`
        : `Neither side pulls away across the key categories in ${formatLabelEn}.`;
    summaryBn =
      batting.leader && bowling.leader && batting.leader !== bowling.leader && batting.leader !== 'tie' && bowling.leader !== 'tie'
        ? `${formatLabelBn} ব্যাটিংয়ে এগিয়ে ${batWinner.bn}, তবে বোলিংয়ে সমতা ফিরিয়েছেন ${bowlWinner.bn}।`
        : `${formatLabelBn} সব মূল পরিসংখ্যানে দুজনেই প্রায় সমানে সমান।`;
    posterLineEn = `VERDICT: EVEN MATCHUP (${scoreNumsEn})`;
    posterLineBn = `রায়: হাড্ডাহাড্ডি সমতা (${scoreNumsBn})`;
  } else if (winnerPlayer && overall.leader) {
    const winEn = getShortName(winnerPlayer, 'en');
    const winBn = getShortName(winnerPlayer, 'bn');
    const sortedScores = (isTrio ? [overall.A, overall.B, overall.C] : [overall.A, overall.B]).sort(
      (x, y) => y - x
    );
    const margin = sortedScores[0] - sortedScores[1];
    const verbEn = margin >= 4 ? 'dominates' : margin >= 2 ? 'beats' : 'edges';
    const verbBn = margin >= 4 ? 'বড় ব্যবধানে এগিয়ে' : margin >= 2 ? 'এগিয়ে' : 'সামান্য এগিয়ে';

    const winBat = batting.leader === overall.leader;
    const winBowl = bowling.leader === overall.leader;
    const reasonEn =
      winBat && winBowl
        ? 'All-round superiority with both bat and ball'
        : winBat
          ? 'Stronger batting output'
          : winBowl
            ? 'Superior bowling numbers'
            : 'Balanced edge across categories';
    const reasonBn =
      winBat && winBowl
        ? 'ব্যাট ও বল দুই বিভাগেই শ্রেষ্ঠত্ব'
        : winBat
          ? 'শক্তিশালী ব্যাটিং পারফরম্যান্স'
          : winBowl
            ? 'ধারালো বোলিং পরিসংখ্যান'
            : 'সর্বাধিক বিভাগে ধারাবাহিকতা';

    if (isTrio) {
      headlineEn = `${winEn} tops the trio (${scoreNumsEn})`;
      headlineBn = `ত্রিমুখী লড়াইয়ে ${winBn} এগিয়ে (${scoreNumsBn})`;
    } else {
      const other = entries.find((e) => e.slot !== overall.leader)?.player;
      const otherEn = getShortName(other, 'en');
      const otherBn = getShortName(other, 'bn');
      headlineEn = `${winEn} ${verbEn} ${otherEn} (${scoreNumsEn})`;
      headlineBn = `${otherBn}-এর চেয়ে ${winBn} ${verbBn} (${scoreNumsBn})`;
    }

    summaryEn = `${reasonEn} tilts the tape in ${formatLabelEn}.`;
    summaryBn = `${formatLabelBn} ${reasonBn} তাঁকে এগিয়ে রেখেছে।`;
    posterLineEn = `VERDICT: ${winEn.toUpperCase()} LEADS ${scoreNumsEn} · ${reasonEn.toUpperCase()}`;
    posterLineBn = `রায়: ${winBn} এগিয়ে (${scoreNumsBn}) · ${reasonBn}`;
  } else {
    headlineEn = `Head-to-Head Snapshot`;
    headlineBn = `মুখোমুখি পরিসংখ্যান`;
    summaryEn = `Add or switch formats to generate a verdict.`;
    summaryBn = `রায় দেখতে অন্য ফরম্যাট বেছে নিন।`;
    posterLineEn = 'TALE OF THE TAPE';
    posterLineBn = 'টেল অব দ্য টেপ';
  }

  const formatLeaders = computeFormatLeaders(
    entries.map(({ slot, player }) => ({ slot, player }))
  );

  return {
    overallWinner: overall.leader,
    winnerPlayer,
    headlineEn,
    headlineBn,
    summaryEn,
    summaryBn,
    posterLineEn,
    posterLineBn,
    scores: {
      scoreA: overall.A,
      scoreB: overall.B,
      scoreC: overall.C,
      ties: overall.ties,
    },
    edges,
    formatLeaders,
  };
}
