import { Player, PlayerDivision } from '../types/player';
import { computeCareerDeeperStats, getPlayerDivision, IntlFormatKey } from '../services/players';

export type VisualFormatScope = 'All' | 'Test' | 'ODI' | 'T20I';
export type BreakdownMetric = 'runs' | 'wickets' | 'matches' | 'milestones';

export type RadarAxisKey =
  | 'longevity'
  | 'runOutput'
  | 'consistency'
  | 'scoringPace'
  | 'milestones'
  | 'bowling';

export interface FormatBreakdownEntry {
  key: IntlFormatKey;
  format: 'Test' | 'ODI' | 'T20I';
  matches: number;
  runs: number;
  wickets: number;
  hundreds: number;
  fifties: number;
  fiveWickets: number;
  milestones: number;
  battingAvg?: number;
  strikeRate?: number;
  economy?: number;
  hasPlayed: boolean;
}

export interface RadarAxisPoint {
  key: RadarAxisKey;
  /** Normalized 0-100 score for radar plotting */
  score: number;
  /** Underlying real numeric metrics for transparent inspection */
  rawPrimary: number | null;
  rawSecondary?: number | null;
}

export interface PlayerRadarProfile {
  playerId: string;
  scope: VisualFormatScope;
  hasStats: boolean;
  axes: RadarAxisPoint[];
}

interface RadarBenchmarks {
  matches: number;
  runs: number;
  battingAvg: number;
  strikeRate: number;
  milestones: number;
  wickets: number;
  idealEconomy: number;
  ceilingEconomy: number;
}

const MEN_BENCHMARKS: Record<VisualFormatScope, RadarBenchmarks> = {
  All: {
    matches: 320,
    runs: 13000,
    battingAvg: 42,
    strikeRate: 92,
    milestones: 95,
    wickets: 420,
    idealEconomy: 4.1,
    ceilingEconomy: 7.5,
  },
  Test: {
    matches: 75,
    runs: 5200,
    battingAvg: 44,
    strikeRate: 62,
    milestones: 42,
    wickets: 210,
    idealEconomy: 2.8,
    ceilingEconomy: 4.8,
  },
  ODI: {
    matches: 210,
    runs: 7800,
    battingAvg: 40,
    strikeRate: 94,
    milestones: 58,
    wickets: 260,
    idealEconomy: 4.5,
    ceilingEconomy: 6.8,
  },
  T20I: {
    matches: 115,
    runs: 2600,
    battingAvg: 34,
    strikeRate: 138,
    milestones: 22,
    wickets: 145,
    idealEconomy: 6.4,
    ceilingEconomy: 9.8,
  },
};

const WOMEN_BENCHMARKS: Record<VisualFormatScope, RadarBenchmarks> = {
  All: {
    matches: 145,
    runs: 3000,
    battingAvg: 32,
    strikeRate: 96,
    milestones: 24,
    wickets: 150,
    idealEconomy: 4.3,
    ceilingEconomy: 7.2,
  },
  Test: {
    matches: 10,
    runs: 600,
    battingAvg: 35,
    strikeRate: 52,
    milestones: 6,
    wickets: 25,
    idealEconomy: 2.8,
    ceilingEconomy: 4.8,
  },
  ODI: {
    matches: 65,
    runs: 1600,
    battingAvg: 34,
    strikeRate: 76,
    milestones: 14,
    wickets: 75,
    idealEconomy: 3.9,
    ceilingEconomy: 6.2,
  },
  T20I: {
    matches: 95,
    runs: 2000,
    battingAvg: 30,
    strikeRate: 115,
    milestones: 15,
    wickets: 95,
    idealEconomy: 5.2,
    ceilingEconomy: 8.2,
  },
};

function clampScore(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function softScale(value: number, benchmark: number): number {
  if (value <= 0 || benchmark <= 0) return 0;
  // Slightly curved (power 0.85) so meaningful career numbers read distinctly without crushing mid-tier players
  const ratio = Math.min(value / benchmark, 1.15);
  return clampScore(Math.pow(Math.min(ratio, 1), 0.85) * 100);
}

export function getFormatBreakdown(player: Player): FormatBreakdownEntry[] {
  const specs: Array<{ key: IntlFormatKey; format: 'Test' | 'ODI' | 'T20I' }> = [
    { key: 'test', format: 'Test' },
    { key: 'odi', format: 'ODI' },
    { key: 't20i', format: 'T20I' },
  ];

  return specs.map(({ key, format }) => {
    const s = player.statsSummary?.[key];
    const matches = s?.matches || 0;
    const runs = s?.runs || 0;
    const wickets = s?.wickets || 0;
    const hundreds = s?.hundreds || 0;
    const fifties = s?.fifties || 0;
    const fiveWickets = s?.fiveWickets || 0;

    return {
      key,
      format,
      matches,
      runs,
      wickets,
      hundreds,
      fifties,
      fiveWickets,
      milestones: hundreds + fifties,
      battingAvg: s?.battingAvg,
      strikeRate: s?.strikeRate,
      economy: s?.economy,
      hasPlayed: matches > 0 || runs > 0 || wickets > 0,
    };
  });
}

export function getBreakdownMetricValue(
  entry: FormatBreakdownEntry,
  metric: BreakdownMetric
): number {
  switch (metric) {
    case 'runs':
      return entry.runs;
    case 'wickets':
      return entry.wickets;
    case 'matches':
      return entry.matches;
    case 'milestones':
      return entry.milestones;
  }
}

export function computeImpactRadar(
  player: Player,
  scope: VisualFormatScope = 'All',
  overrideDivision?: PlayerDivision
): PlayerRadarProfile {
  const division = overrideDivision ?? getPlayerDivision(player);
  const bench = (division === 'women' ? WOMEN_BENCHMARKS : MEN_BENCHMARKS)[scope];
  const agg = computeCareerDeeperStats(
    player.statsSummary,
    scope === 'All' ? undefined : scope
  );

  const hasStats = agg.matches > 0 || agg.runs > 0 || agg.wickets > 0;

  if (!hasStats) {
    return {
      playerId: player.id,
      scope,
      hasStats: false,
      axes: [
        { key: 'longevity', score: 0, rawPrimary: 0 },
        { key: 'runOutput', score: 0, rawPrimary: 0 },
        { key: 'consistency', score: 0, rawPrimary: null },
        { key: 'scoringPace', score: 0, rawPrimary: null },
        { key: 'milestones', score: 0, rawPrimary: 0, rawSecondary: 0 },
        { key: 'bowling', score: 0, rawPrimary: 0, rawSecondary: null },
      ],
    };
  }

  const longevityScore = softScale(agg.matches, bench.matches);
  const runOutputScore = softScale(agg.runs, bench.runs);

  // Guard consistency & strike rate for bowlers with tiny sample sizes so a tailender with 12 runs at SR 150 doesn't max out
  const battingSampleFactor = Math.min(1, Math.max(0.2, agg.runs / (division === 'women' ? 120 : 250)));
  const consistencyRaw = typeof agg.battingAvg === 'number' && agg.battingAvg > 0 ? agg.battingAvg : null;
  const consistencyScore =
    consistencyRaw !== null && agg.runs > 0
      ? clampScore((consistencyRaw / bench.battingAvg) * 100 * battingSampleFactor)
      : 0;

  const paceRaw = typeof agg.strikeRate === 'number' && agg.strikeRate > 0 ? agg.strikeRate : null;
  const paceScore =
    paceRaw !== null && agg.runs > 0
      ? clampScore((paceRaw / bench.strikeRate) * 100 * battingSampleFactor)
      : 0;

  const weightedMilestones = agg.hundreds * 3 + agg.fifties + agg.fiveWickets * 3;
  const milestonesScore = softScale(weightedMilestones, bench.milestones);

  // Bowling combines wicket volume (75%) + economy control (25%) when player has meaningful wickets
  const wicketScore = softScale(agg.wickets, bench.wickets);
  const econRaw = typeof agg.economy === 'number' && agg.economy > 0 ? agg.economy : null;
  let economyControl = 0;
  if (econRaw !== null && agg.wickets > 0) {
    const span = Math.max(0.5, bench.ceilingEconomy - bench.idealEconomy);
    const econRatio = (bench.ceilingEconomy - econRaw) / span;
    const bowlSampleFactor = Math.min(1, Math.max(0.2, agg.wickets / (division === 'women' ? 8 : 15)));
    economyControl = clampScore(Math.max(0, Math.min(1, econRatio)) * 100 * bowlSampleFactor);
  }
  const bowlingScore =
    agg.wickets > 0
      ? clampScore(wicketScore * 0.78 + economyControl * 0.22)
      : 0;

  return {
    playerId: player.id,
    scope,
    hasStats: true,
    axes: [
      { key: 'longevity', score: longevityScore, rawPrimary: agg.matches },
      { key: 'runOutput', score: runOutputScore, rawPrimary: agg.runs },
      { key: 'consistency', score: consistencyScore, rawPrimary: consistencyRaw },
      { key: 'scoringPace', score: paceScore, rawPrimary: paceRaw },
      {
        key: 'milestones',
        score: milestonesScore,
        rawPrimary: agg.hundreds,
        rawSecondary: agg.fifties + agg.fiveWickets,
      },
      {
        key: 'bowling',
        score: bowlingScore,
        rawPrimary: agg.wickets,
        rawSecondary: econRaw,
      },
    ],
  };
}
