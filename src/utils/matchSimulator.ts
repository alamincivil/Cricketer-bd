import { BANGLADESH_VENUES, VenuePitchArchetype, VenueRecord } from '../data/venues';
import { RIVALRY_DOSSIERS, RivalryDossier } from '../data/rivalries';

export type SimFormat = 'ODI' | 'T20I';
export type VenueContext = 'home' | 'away' | 'neutral';
export type TossWinner = 'bangladesh' | 'opponent';
export type TossDecision = 'bat' | 'bowl';
export type MatchTiming = 'day' | 'day-night' | 'night';
export type RainRisk = 'none' | 'light' | 'heavy';

export interface SimVenueOption {
  id: string;
  labelEn: string;
  labelBn: string;
  cityEn: string;
  cityBn: string;
  contextDefault: VenueContext;
  archetype: VenuePitchArchetype;
  odiPar: number;
  t20Par: number;
  spin: number; // 1-5
  pace: number; // 1-5
  batting: number; // 1-5
  dew: number; // 0-5
  boundaryAvgMeters: number; // 58-78
  isBangladeshVenue: boolean;
  isCustom?: boolean;
}

export interface SimulatorConditions {
  format: SimFormat;
  opponentId: string;
  venueId: string;
  venueContext: VenueContext;
  pitchArchetype: VenuePitchArchetype;
  spin: number; // 1-5
  pace: number; // 1-5
  batting: number; // 1-5
  dew: number; // 0-5
  boundaryAvgMeters: number; // 58-78
  bdFormDelta: number; // -15 to +15
  oppFormDelta: number; // -15 to +15
  bdStrength?: number; // optional 40-95 override for Bangladesh format rating
  oppStrength?: number; // optional 40-95 override for opponent format rating
  pitchWear?: number; // 1-5 surface wear & deterioration (default 3)
  bounce?: number; // 1-5 bounce & carry (default 3)
  tossWinner: TossWinner;
  tossDecision: TossDecision;
  matchTiming: MatchTiming;
  rainRisk: RainRisk;
}

export interface FactorBreakdownItem {
  id: string;
  labelEn: string;
  labelBn: string;
  deltaPct: number; // signed percentage points impact for Bangladesh
  detailEn: string;
  detailBn: string;
}

export interface PredictionSummary {
  bdWinPct: number;
  oppWinPct: number;
  tieNrPct: number;
  expectedBdPar: number;
  expectedOppPar: number;
  bdRange: [number, number];
  oppRange: [number, number];
  effectiveOvers: number;
  batFirstBdWinPct: number;
  bowlFirstBdWinPct: number;
  recommendedToss: TossDecision;
  tossEdgePct: number;
  h2hPlayed: number;
  h2hWon: number;
  h2hLost: number;
  h2hWinRate: number;
  factors: FactorBreakdownItem[];
}

export interface OverPoint {
  over: number;
  phase: 'powerplay' | 'middle' | 'death';
  firstRuns: number;
  secondRuns: number;
  firstWickets: number;
  secondWickets: number;
  firstWicketFell: boolean;
  secondWicketFell: boolean;
  bdWinProb: number;
}

export interface PhaseSplit {
  phase: 'powerplay' | 'middle' | 'death';
  labelEn: string;
  labelBn: string;
  oversLabel: string;
  firstRuns: number;
  firstWickets: number;
  secondRuns: number;
  secondWickets: number;
}

export interface SimulatedMatchResult {
  id: string;
  winner: 'bangladesh' | 'opponent' | 'tie';
  firstBattingTeam: 'bangladesh' | 'opponent';
  firstScore: number;
  firstWickets: number;
  firstOvers: string;
  secondScore: number;
  secondWickets: number;
  secondOvers: string;
  target: number;
  marginTextEn: string;
  marginTextBn: string;
  effectiveOvers: number;
  overSeries: OverPoint[];
  phaseSplits: PhaseSplit[];
  closeness: 'thriller' | 'comfortable' | 'dominant' | 'tie';
}

export interface MonteCarloSummary {
  iterations: number;
  bdWins: number;
  oppWins: number;
  ties: number;
  bdWinPct: number;
  oppWinPct: number;
  tiePct: number;
  avgBdScore: number;
  avgOppScore: number;
  thrillerCount: number;
  comfortableCount: number;
  dominantCount: number;
  scoreBins: Array<{
    range: string;
    midpoint: number;
    count: number;
    bdWinsInBin: number;
  }>;
  latestMatch: SimulatedMatchResult;
}

export interface SavedScenario {
  id: string;
  label: string;
  savedAt: string;
  conditions: SimulatorConditions;
  bdWinPct: number;
  expectedBdPar: number;
  expectedOppPar: number;
}

export interface SimulatorPreset {
  id: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  conditions: SimulatorConditions;
}

export const SIM_OPPONENTS: RivalryDossier[] = RIVALRY_DOSSIERS.filter(
  (r) => r.division === 'men'
);

// Baseline format strength ratings (0-100) reflecting long-term modern white-ball balance
const OPPONENT_STRENGTH: Record<string, { odi: number; t20i: number; spinHandle: number; paceHandle: number }> = {
  india: { odi: 84, t20i: 85, spinHandle: 4.5, paceHandle: 4.2 },
  pakistan: { odi: 75, t20i: 76, spinHandle: 4.0, paceHandle: 4.2 },
  'sri-lanka': { odi: 72, t20i: 72, spinHandle: 4.3, paceHandle: 3.6 },
  england: { odi: 79, t20i: 82, spinHandle: 2.9, paceHandle: 4.4 },
  australia: { odi: 84, t20i: 82, spinHandle: 3.1, paceHandle: 4.6 },
  'new-zealand': { odi: 78, t20i: 77, spinHandle: 3.2, paceHandle: 4.4 },
  'south-africa': { odi: 79, t20i: 80, spinHandle: 3.2, paceHandle: 4.5 },
  'west-indies': { odi: 66, t20i: 76, spinHandle: 2.8, paceHandle: 3.9 },
  zimbabwe: { odi: 58, t20i: 60, spinHandle: 3.0, paceHandle: 3.0 },
  afghanistan: { odi: 71, t20i: 73, spinHandle: 4.6, paceHandle: 3.5 },
  ireland: { odi: 60, t20i: 61, spinHandle: 2.7, paceHandle: 3.4 },
};

const BANGLADESH_STRENGTH = {
  odi: 68,
  t20i: 66,
  spinSkill: 4.5,
  paceSkill: 3.4,
};

function parseBoundaryAverage(dimensionsEn: string): number {
  const nums = dimensionsEn.match(/\d+/g);
  if (!nums || nums.length === 0) return 68;
  const parsed = nums.map(Number).filter((n) => n >= 55 && n <= 85);
  if (parsed.length === 0) return 68;
  return Math.round(parsed.reduce((a, b) => a + b, 0) / parsed.length);
}

function venueToOption(v: VenueRecord): SimVenueOption {
  return {
    id: v.id,
    labelEn: v.shortNameEn,
    labelBn: v.shortNameBn,
    cityEn: v.cityEn,
    cityBn: v.cityBn,
    contextDefault: 'home',
    archetype: v.pitchArchetype,
    odiPar: v.parScores.odiFirstInnings ?? 255,
    t20Par: v.parScores.t20FirstInnings ?? 160,
    spin: v.pitchRatings.spin,
    pace: v.pitchRatings.pace,
    batting: v.pitchRatings.batting,
    dew: v.pitchRatings.dew,
    boundaryAvgMeters: parseBoundaryAverage(v.dimensionsEn),
    isBangladeshVenue: true,
  };
}

const OVERSEAS_VENUE_OPTIONS: SimVenueOption[] = [
  {
    id: 'overseas-lords',
    labelEn: "Lord's (London)",
    labelBn: 'লর্ডস (লন্ডন)',
    cityEn: 'London, England',
    cityBn: 'লন্ডন, ইংল্যান্ড',
    contextDefault: 'away',
    archetype: 'pace',
    odiPar: 274,
    t20Par: 168,
    spin: 2,
    pace: 5,
    batting: 3,
    dew: 1,
    boundaryAvgMeters: 70,
    isBangladeshVenue: false,
  },
  {
    id: 'overseas-mcg',
    labelEn: 'Melbourne (MCG)',
    labelBn: 'মেলবোর্ন (এমসিজি)',
    cityEn: 'Melbourne, Australia',
    cityBn: 'মেলবোর্ন, অস্ট্রেলিয়া',
    contextDefault: 'away',
    archetype: 'pace',
    odiPar: 278,
    t20Par: 166,
    spin: 2,
    pace: 5,
    batting: 4,
    dew: 2,
    boundaryAvgMeters: 76,
    isBangladeshVenue: false,
  },
  {
    id: 'overseas-dubai',
    labelEn: 'Dubai International',
    labelBn: 'দুবাই আন্তর্জাতিক',
    cityEn: 'Dubai, UAE',
    cityBn: 'দুবাই, সংযুক্ত আরব আমিরাত',
    contextDefault: 'neutral',
    archetype: 'balanced',
    odiPar: 256,
    t20Par: 158,
    spin: 3,
    pace: 3,
    batting: 3,
    dew: 5,
    boundaryAvgMeters: 71,
    isBangladeshVenue: false,
  },
  {
    id: 'overseas-colombo',
    labelEn: 'R. Premadasa (Colombo)',
    labelBn: 'প্রেমাদাসা (কলম্বো)',
    cityEn: 'Colombo, Sri Lanka',
    cityBn: 'কলম্বো, শ্রীলঙ্কা',
    contextDefault: 'away',
    archetype: 'spin',
    odiPar: 252,
    t20Par: 156,
    spin: 5,
    pace: 2,
    batting: 3,
    dew: 4,
    boundaryAvgMeters: 67,
    isBangladeshVenue: false,
  },
  {
    id: 'overseas-bridgetown',
    labelEn: 'Kensington Oval (Barbados)',
    labelBn: 'কেনসিংটন ওভাল (বার্বাডোস)',
    cityEn: 'Bridgetown, West Indies',
    cityBn: 'ব্রিজটাউন, ওয়েস্ট ইন্ডিজ',
    contextDefault: 'away',
    archetype: 'coastal',
    odiPar: 268,
    t20Par: 170,
    spin: 3,
    pace: 4,
    batting: 4,
    dew: 2,
    boundaryAvgMeters: 68,
    isBangladeshVenue: false,
  },
  {
    id: 'custom-venue',
    labelEn: 'Custom Venue Conditions',
    labelBn: 'কাস্টম ভেন্যু ও কন্ডিশন',
    cityEn: 'Tailored Simulation',
    cityBn: 'নিজের মতো সাজানো মাঠ',
    contextDefault: 'neutral',
    archetype: 'balanced',
    odiPar: 265,
    t20Par: 165,
    spin: 3,
    pace: 3,
    batting: 3,
    dew: 2,
    boundaryAvgMeters: 68,
    isBangladeshVenue: false,
    isCustom: true,
  },
];

export const SIM_VENUES: SimVenueOption[] = [
  ...BANGLADESH_VENUES.map(venueToOption),
  ...OVERSEAS_VENUE_OPTIONS,
];

export const DEFAULT_SIM_CONDITIONS: SimulatorConditions = {
  format: 'ODI',
  opponentId: 'india',
  venueId: 'mirpur-sbncs',
  venueContext: 'home',
  pitchArchetype: 'spin',
  spin: 5,
  pace: 2,
  batting: 3,
  dew: 4,
  boundaryAvgMeters: 71,
  bdFormDelta: 2,
  oppFormDelta: 0,
  pitchWear: 3,
  bounce: 3,
  tossWinner: 'bangladesh',
  tossDecision: 'bat',
  matchTiming: 'day-night',
  rainRisk: 'none',
};

export const SIMULATOR_PRESETS: SimulatorPreset[] = [
  {
    id: 'mirpur-spin-eng',
    titleEn: 'Mirpur Spin Trap vs England',
    titleBn: 'মিরপুর স্পিন ট্র্যাপ বনাম ইংল্যান্ড',
    subtitleEn: 'T20I · Home · Low gripping deck',
    subtitleBn: 'টি-টোয়েন্টি · হোম · ধীর স্পিন উইকেট',
    conditions: {
      format: 'T20I',
      opponentId: 'england',
      venueId: 'mirpur-sbncs',
      venueContext: 'home',
      pitchArchetype: 'spin',
      spin: 5,
      pace: 2,
      batting: 2,
      dew: 3,
      boundaryAvgMeters: 71,
      bdFormDelta: 4,
      oppFormDelta: 0,
      tossWinner: 'bangladesh',
      tossDecision: 'bowl',
      matchTiming: 'night',
      rainRisk: 'none',
    },
  },
  {
    id: 'chattogram-runfest-ind',
    titleEn: 'Chattogram Run-Fest vs India',
    titleBn: 'চট্টগ্রাম রান-উৎসব বনাম ভারত',
    subtitleEn: 'ODI · Home · True batting surface',
    subtitleBn: 'ওয়ানডে · হোম · ব্যাটিং সহায়ক পিচ',
    conditions: {
      format: 'ODI',
      opponentId: 'india',
      venueId: 'chattogram-zacs',
      venueContext: 'home',
      pitchArchetype: 'batting',
      spin: 3,
      pace: 3,
      batting: 5,
      dew: 4,
      boundaryAvgMeters: 69,
      bdFormDelta: 2,
      oppFormDelta: 0,
      tossWinner: 'bangladesh',
      tossDecision: 'bowl',
      matchTiming: 'day-night',
      rainRisk: 'none',
    },
  },
  {
    id: 'mcg-pace-aus',
    titleEn: 'MCG Bounce Test vs Australia',
    titleBn: 'এমসিজি বাউন্স পরীক্ষা বনাম অস্ট্রেলিয়া',
    subtitleEn: 'ODI · Away · Big boundaries & seam',
    subtitleBn: 'ওয়ানডে · অ্যাওয়ে · বড় বাউন্ডারি ও পেস',
    conditions: {
      format: 'ODI',
      opponentId: 'australia',
      venueId: 'overseas-mcg',
      venueContext: 'away',
      pitchArchetype: 'pace',
      spin: 2,
      pace: 5,
      batting: 4,
      dew: 2,
      boundaryAvgMeters: 76,
      bdFormDelta: 0,
      oppFormDelta: 3,
      tossWinner: 'opponent',
      tossDecision: 'bat',
      matchTiming: 'day-night',
      rainRisk: 'none',
    },
  },
  {
    id: 'sylhet-dew-sl',
    titleEn: 'Sylhet Dew Chase vs Sri Lanka',
    titleBn: 'সিলেট শিশির-চেজ বনাম শ্রীলঙ্কা',
    subtitleEn: 'T20I · Home · Heavy dew & carry',
    subtitleBn: 'টি-টোয়েন্টি · হোম · ভারী শিশির ও ক্যারি',
    conditions: {
      format: 'T20I',
      opponentId: 'sri-lanka',
      venueId: 'sylhet-sics',
      venueContext: 'home',
      pitchArchetype: 'pace',
      spin: 3,
      pace: 4,
      batting: 4,
      dew: 5,
      boundaryAvgMeters: 70,
      bdFormDelta: 3,
      oppFormDelta: -1,
      tossWinner: 'bangladesh',
      tossDecision: 'bowl',
      matchTiming: 'night',
      rainRisk: 'light',
    },
  },
];

export const PITCH_ARCHETYPE_DEFAULTS: Record<
  VenuePitchArchetype,
  { spin: number; pace: number; batting: number }
> = {
  spin: { spin: 5, pace: 2, batting: 3 },
  batting: { spin: 2, pace: 2, batting: 5 },
  pace: { spin: 2, pace: 5, batting: 3 },
  balanced: { spin: 3, pace: 3, batting: 4 },
  coastal: { spin: 4, pace: 4, batting: 3 },
  academy: { spin: 3, pace: 4, batting: 4 },
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

function logit(p: number): number {
  const safe = clamp(p, 0.04, 0.96);
  return Math.log(safe / (1 - safe));
}

const BN_DIGIT_MAP = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBnDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BN_DIGIT_MAP[Number(d)] ?? d);
}

export function getOpponentById(id: string): RivalryDossier {
  return SIM_OPPONENTS.find((o) => o.id === id) ?? SIM_OPPONENTS[0];
}

export function getVenueById(id: string): SimVenueOption {
  return SIM_VENUES.find((v) => v.id === id) ?? SIM_VENUES[0];
}

export function getBaselineTeamStrength(
  format: SimFormat,
  opponentId: string
): { bd: number; opp: number } {
  const oppStrength = OPPONENT_STRENGTH[opponentId] ?? {
    odi: 70,
    t20i: 70,
    spinHandle: 3.5,
    paceHandle: 3.5,
  };
  return {
    bd: format === 'ODI' ? BANGLADESH_STRENGTH.odi : BANGLADESH_STRENGTH.t20i,
    opp: format === 'ODI' ? oppStrength.odi : oppStrength.t20i,
  };
}

function computeDewChaseAdvantagePct(conditions: SimulatorConditions): number {
  const timingMultiplier =
    conditions.matchTiming === 'day' ? 0.25 : conditions.matchTiming === 'day-night' ? 0.85 : 1.15;
  const formatMultiplier = conditions.format === 'T20I' ? 1.15 : 0.95;
  // Dew helps chasing significantly; dry gripping afternoon pitch slightly favors batting first
  const raw = (conditions.dew - 2.1) * 1.95 * timingMultiplier * formatMultiplier;
  const drySpinDefend = conditions.spin >= 4 && conditions.dew <= 2 ? -2.2 : 0;
  return clamp(raw + drySpinDefend, -5.5, 8.5);
}

function getEffectiveOvers(format: SimFormat, rainRisk: RainRisk): number {
  if (format === 'ODI') {
    if (rainRisk === 'heavy') return 32;
    if (rainRisk === 'light') return 44;
    return 50;
  }
  if (rainRisk === 'heavy') return 11;
  if (rainRisk === 'light') return 16;
  return 20;
}

function computeBdWinPctForTossChoice(
  conditions: SimulatorConditions,
  bdBatsFirst: boolean
): {
  bdWinPct: number;
  baseLogit: number;
  factors: FactorBreakdownItem[];
  h2hPlayed: number;
  h2hWon: number;
  h2hLost: number;
  h2hWinRate: number;
  dewChaseEdge: number;
} {
  const opponent = getOpponentById(conditions.opponentId);
  const oppStrength = OPPONENT_STRENGTH[opponent.id] ?? {
    odi: 70,
    t20i: 70,
    spinHandle: 3.5,
    paceHandle: 3.5,
  };
  const h2h = conditions.format === 'ODI' ? opponent.formats.odi : opponent.formats.t20i;
  const h2hPlayed = h2h.played;
  const h2hWon = h2h.won;
  const h2hLost = h2h.lost;
  const decided = h2hWon + h2hLost;
  const h2hWinRate = decided > 0 ? Math.round((h2hWon / decided) * 100) : 50;

  // Bayesian-smoothed H2H blended with baseline or custom team strength ratings
  const smoothedH2H = (h2hWon + 8) / (decided + 16);
  const baselineStrength = getBaselineTeamStrength(conditions.format, opponent.id);
  const bdBase = clamp(conditions.bdStrength ?? baselineStrength.bd, 40, 95);
  const oppBase = clamp(conditions.oppStrength ?? baselineStrength.opp, 40, 95);
  const strengthProb = sigmoid((bdBase - oppBase) / 17.5);
  const baseProb = clamp(smoothedH2H * 0.48 + strengthProb * 0.52, 0.14, 0.86);
  const basePct = Math.round(baseProb * 100);

  // Venue context (home / neutral / away)
  const venueEdgeRaw =
    conditions.venueContext === 'home'
      ? 10.5
      : conditions.venueContext === 'neutral'
        ? 0.5
        : -8.5;

  // Pitch spin vs pace matchup edge for Bangladesh (including surface wear & bounce)
  const pitchWear = clamp(conditions.pitchWear ?? 3, 1, 5);
  const bounce = clamp(conditions.bounce ?? 3, 1, 5);
  const spinEdge =
    (conditions.spin - 3 + (pitchWear - 3) * 0.45) *
    (BANGLADESH_STRENGTH.spinSkill - oppStrength.spinHandle) *
    2.1;
  const paceEdge =
    (conditions.pace - 3 + (bounce - 3) * 0.4) *
    (BANGLADESH_STRENGTH.paceSkill - oppStrength.paceHandle) *
    2.1;
  // Slightly smaller grounds aid power-hitting opponents slightly; larger fields reward Bangladesh running & spin
  const boundaryEdge = (conditions.boundaryAvgMeters - 68) * 0.25;
  const pitchMatchupPct = clamp(spinEdge + paceEdge + boundaryEdge, -16, 16);

  // Toss & dew effect
  const dewChaseEdge = computeDewChaseAdvantagePct(conditions);
  const bdChasing = !bdBatsFirst;
  const tossDewPct = bdChasing ? dewChaseEdge : -dewChaseEdge;

  // Team form delta
  const formPct = clamp((conditions.bdFormDelta - conditions.oppFormDelta) * 0.68, -16, 16);

  // Rain/DLS variance slightly pulls win probability closer to 50%
  const rainPull =
    conditions.rainRisk === 'heavy' ? 0.16 : conditions.rainRisk === 'light' ? 0.08 : 0;

  const preRainLogit =
    logit(baseProb) +
    venueEdgeRaw * 0.041 +
    pitchMatchupPct * 0.04 +
    tossDewPct * 0.042 +
    formPct * 0.041;

  const finalLogit = preRainLogit * (1 - rainPull);
  const rawPct = sigmoid(finalLogit) * 100;
  const bdWinPct = clamp(Math.round(rawPct), 6, 94);

  const rainDelta = Math.round((sigmoid(finalLogit) - sigmoid(preRainLogit)) * 100);

  const factors: FactorBreakdownItem[] = [
    {
      id: 'h2h-base',
      labelEn: 'H2H & Team Strength Base',
      labelBn: 'মুখোমুখি রেকর্ড ও দলীয় শক্তি',
      deltaPct: basePct - 50,
      detailEn: `Strength BD ${bdBase} vs ${opponent.code} ${oppBase} · H2H ${h2hWon}W–${h2hLost}L (${h2hWinRate}%)`,
      detailBn: `শক্তি বাংলা. ${toBnDigits(bdBase)} বনাম ${opponent.opponentBn} ${toBnDigits(oppBase)} · ${toBnDigits(h2hWon)} জয়–${toBnDigits(h2hLost)} হার (${toBnDigits(h2hWinRate)}%)`,
    },
    {
      id: 'venue-edge',
      labelEn: 'Venue Home/Away Edge',
      labelBn: 'ভেন্যু হোম/অ্যাওয়ে সুবিধা',
      deltaPct: Math.round(venueEdgeRaw),
      detailEn:
        conditions.venueContext === 'home'
          ? 'Home crowd & familiar conditions'
          : conditions.venueContext === 'neutral'
            ? 'Balanced neutral setting'
            : 'Overseas away challenge',
      detailBn:
        conditions.venueContext === 'home'
          ? 'ঘরের মাঠ ও চেনা পরিবেশ'
          : conditions.venueContext === 'neutral'
            ? 'নিরপেক্ষ ভেন্যুতে সমান সুযোগ'
            : 'বিদেশের মাটিতে বাড়তি চ্যালেঞ্জ',
    },
    {
      id: 'pitch-matchup',
      labelEn: 'Pitch & Boundary Matchup',
      labelBn: 'পিচ ও বাউন্ডারি ম্যাচআপ',
      deltaPct: Math.round(pitchMatchupPct),
      detailEn: `Spin ${conditions.spin}/5 · Pace ${conditions.pace}/5 · Wear ${pitchWear}/5 · Bounce ${bounce}/5`,
      detailBn: `স্পিন ${toBnDigits(conditions.spin)}/৫ · পেস ${toBnDigits(conditions.pace)}/৫ · ক্ষয় ${toBnDigits(pitchWear)}/৫ · বাউন্স ${toBnDigits(bounce)}/৫`,
    },
    {
      id: 'dew-toss',
      labelEn: 'Toss & Dew Impact',
      labelBn: 'টস ও শিশিরের প্রভাব',
      deltaPct: Math.round(tossDewPct),
      detailEn: bdChasing
        ? `Chasing with dew ${conditions.dew}/5`
        : `Defending with dew ${conditions.dew}/5`,
      detailBn: bdChasing
        ? `রান তাড়ায় শিশির ${toBnDigits(conditions.dew)}/৫`
        : `ডিফেন্ডে শিশির ${toBnDigits(conditions.dew)}/৫`,
    },
    {
      id: 'form-delta',
      labelEn: 'Recent Form Adjustment',
      labelBn: 'সাম্প্রতিক ফর্ম প্রভাব',
      deltaPct: Math.round(formPct),
      detailEn: `BD ${conditions.bdFormDelta >= 0 ? '+' : ''}${conditions.bdFormDelta}% vs ${opponent.code} ${conditions.oppFormDelta >= 0 ? '+' : ''}${conditions.oppFormDelta}%`,
      detailBn: `বাংলাদেশ ${conditions.bdFormDelta >= 0 ? '+' : ''}${toBnDigits(conditions.bdFormDelta)}% বনাম ${opponent.opponentBn} ${conditions.oppFormDelta >= 0 ? '+' : ''}${toBnDigits(conditions.oppFormDelta)}%`,
    },
  ];

  if (conditions.rainRisk !== 'none') {
    factors.push({
      id: 'rain-dls',
      labelEn: 'Rain / DLS Shortened Match',
      labelBn: 'বৃষ্টি ও ডিএলএস অনিশ্চয়তা',
      deltaPct: rainDelta,
      detailEn:
        conditions.rainRisk === 'heavy'
          ? 'Heavy interruption raises variance'
          : 'Light shower shortens innings slightly',
      detailBn:
        conditions.rainRisk === 'heavy'
          ? 'তীব্র বৃষ্টিতে ম্যাচের অনিশ্চয়তা বেশি'
          : 'হালকা বৃষ্টিতে ওভার কিছুটা কমতে পারে',
    });
  }

  return {
    bdWinPct,
    baseLogit: finalLogit,
    factors,
    h2hPlayed,
    h2hWon,
    h2hLost,
    h2hWinRate,
    dewChaseEdge,
  };
}

export function getFirstBattingTeam(conditions: SimulatorConditions): 'bangladesh' | 'opponent' {
  if (conditions.tossWinner === 'bangladesh') {
    return conditions.tossDecision === 'bat' ? 'bangladesh' : 'opponent';
  }
  return conditions.tossDecision === 'bat' ? 'opponent' : 'bangladesh';
}

export function predictMatchConditions(conditions: SimulatorConditions): PredictionSummary {
  const venue = getVenueById(conditions.venueId);
  const opponent = getOpponentById(conditions.opponentId);
  const oppStrength = OPPONENT_STRENGTH[opponent.id] ?? {
    odi: 70,
    t20i: 70,
    spinHandle: 3.5,
    paceHandle: 3.5,
  };

  const firstBattingTeam = getFirstBattingTeam(conditions);
  const bdBatsFirst = firstBattingTeam === 'bangladesh';

  const currentEval = computeBdWinPctForTossChoice(conditions, bdBatsFirst);
  const batFirstEval = computeBdWinPctForTossChoice(conditions, true);
  const bowlFirstEval = computeBdWinPctForTossChoice(conditions, false);

  const recommendedToss: TossDecision =
    bowlFirstEval.bdWinPct >= batFirstEval.bdWinPct ? 'bowl' : 'bat';
  const tossEdgePct = Math.abs(bowlFirstEval.bdWinPct - batFirstEval.bdWinPct);

  const tieNrPct =
    conditions.rainRisk === 'heavy'
      ? 6
      : conditions.rainRisk === 'light'
        ? 3
        : conditions.format === 'T20I'
          ? 2
          : 1;

  const remaining = 100 - tieNrPct;
  const bdWinPct = clamp(Math.round((currentEval.bdWinPct / 100) * remaining), 4, remaining - 4);
  const oppWinPct = remaining - bdWinPct;

  // Expected par score model
  const fullOvers = conditions.format === 'ODI' ? 50 : 20;
  const effectiveOvers = getEffectiveOvers(conditions.format, conditions.rainRisk);
  const overRatio = effectiveOvers / fullOvers;
  // Slightly higher run rate in shortened matches
  const dlsBoost = 1 + (1 - overRatio) * 0.22;

  const venueBasePar = conditions.format === 'ODI' ? venue.odiPar : venue.t20Par;
  const pitchWear = clamp(conditions.pitchWear ?? 3, 1, 5);
  const bounce = clamp(conditions.bounce ?? 3, 1, 5);
  const batAdj = conditions.format === 'ODI' ? (conditions.batting - 3) * 16 : (conditions.batting - 3) * 9.5;
  const spinDrag = conditions.format === 'ODI' ? (conditions.spin - 3) * -6.5 : (conditions.spin - 3) * -4;
  const paceDrag = conditions.format === 'ODI' ? (conditions.pace - 3) * -4.5 : (conditions.pace - 3) * -2.8;
  const wearDrag = conditions.format === 'ODI' ? (pitchWear - 3) * -7.5 : (pitchWear - 3) * -4.2;
  const bounceAdj = conditions.format === 'ODI' ? (bounce - 3) * 4.5 : (bounce - 3) * 3.0;
  const boundaryAdj =
    conditions.format === 'ODI'
      ? (68 - conditions.boundaryAvgMeters) * 1.65
      : (68 - conditions.boundaryAvgMeters) * 1.05;
  const dewChaseBoost =
    conditions.dew >= 3 && conditions.matchTiming !== 'day'
      ? conditions.format === 'ODI'
        ? (conditions.dew - 2) * 4.5
        : (conditions.dew - 2) * 3.0
      : 0;

  const rawPar =
    (venueBasePar + batAdj + spinDrag + paceDrag + wearDrag + bounceAdj + boundaryAdj) *
    overRatio *
    dlsBoost;

  const baselineStrength = getBaselineTeamStrength(conditions.format, opponent.id);
  const bdBase = clamp(conditions.bdStrength ?? baselineStrength.bd, 40, 95);
  const oppBase = clamp(conditions.oppStrength ?? baselineStrength.opp, 40, 95);
  const bdHomeBonus = conditions.venueContext === 'home' ? 1.03 : conditions.venueContext === 'away' ? 0.96 : 1;
  const oppAwayDrag = conditions.venueContext === 'home' ? 0.97 : conditions.venueContext === 'away' ? 1.03 : 1;

  const bdScale = (1 + (bdBase - 70) * 0.003 + conditions.bdFormDelta * 0.004) * bdHomeBonus;
  const oppScale = (1 + (oppBase - 70) * 0.003 + conditions.oppFormDelta * 0.004) * oppAwayDrag;

  const expectedBdPar = Math.round(rawPar * bdScale + (!bdBatsFirst ? dewChaseBoost : 0));
  const expectedOppPar = Math.round(rawPar * oppScale + (bdBatsFirst ? dewChaseBoost : 0));

  const spread = conditions.format === 'ODI' ? Math.round(34 * Math.sqrt(overRatio)) : Math.round(21 * Math.sqrt(overRatio));

  return {
    bdWinPct,
    oppWinPct,
    tieNrPct,
    expectedBdPar,
    expectedOppPar,
    bdRange: [Math.max(conditions.format === 'ODI' ? 110 : 85, expectedBdPar - spread), expectedBdPar + spread],
    oppRange: [Math.max(conditions.format === 'ODI' ? 110 : 85, expectedOppPar - spread), expectedOppPar + spread],
    effectiveOvers,
    batFirstBdWinPct: batFirstEval.bdWinPct,
    bowlFirstBdWinPct: bowlFirstEval.bdWinPct,
    recommendedToss,
    tossEdgePct,
    h2hPlayed: currentEval.h2hPlayed,
    h2hWon: currentEval.h2hWon,
    h2hLost: currentEval.h2hLost,
    h2hWinRate: currentEval.h2hWinRate,
    factors: currentEval.factors,
  };
}

// Fast Gaussian sample (Box-Muller)
function gaussian(mean: number, stdDev: number, rng: () => number): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return mean + z * stdDev;
}

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getPhase(over: number, format: SimFormat, effectiveOvers: number): 'powerplay' | 'middle' | 'death' {
  const ratio = over / effectiveOvers;
  if (format === 'T20I') {
    if (ratio <= 0.3) return 'powerplay';
    if (ratio <= 0.75) return 'middle';
    return 'death';
  }
  if (ratio <= 0.2) return 'powerplay';
  if (ratio <= 0.8) return 'middle';
  return 'death';
}

export function simulateSingleMatch(
  conditions: SimulatorConditions,
  prediction: PredictionSummary,
  seed?: number
): SimulatedMatchResult {
  const rng = seed !== undefined ? createMulberry32(seed) : Math.random;
  const effectiveOvers = prediction.effectiveOvers;
  const firstBattingTeam = getFirstBattingTeam(conditions);
  const bdBatsFirst = firstBattingTeam === 'bangladesh';

  const firstMean = bdBatsFirst ? prediction.expectedBdPar : prediction.expectedOppPar;
  const secondMeanBase = bdBatsFirst ? prediction.expectedOppPar : prediction.expectedBdPar;
  const scoreStd =
    conditions.format === 'ODI'
      ? 36 * Math.sqrt(effectiveOvers / 50)
      : 21 * Math.sqrt(effectiveOvers / 20);

  // Sample realistic first innings total
  const minFloor = conditions.format === 'ODI' ? Math.round(95 * (effectiveOvers / 50)) : Math.round(78 * (effectiveOvers / 20));
  const firstScore = Math.max(minFloor, Math.round(gaussian(firstMean, scoreStd, rng)));
  const firstWicketsRaw = Math.round(
    clamp(
      gaussian(
        conditions.format === 'ODI' ? 7.2 : 6.4,
        1.9,
        rng
      ) +
        (firstMean - firstScore) / (conditions.format === 'ODI' ? 42 : 24),
      2,
      10
    )
  );
  const firstWickets = firstWicketsRaw;
  const firstOversNum =
    firstWickets === 10
      ? clamp(Math.round((effectiveOvers - 0.5 - rng() * (conditions.format === 'ODI' ? 9 : 3)) * 10) / 10, effectiveOvers * 0.55, effectiveOvers)
      : effectiveOvers;
  const firstOversStr = firstOversNum % 1 === 0 ? `${firstOversNum}.0` : `${Math.floor(firstOversNum)}.${Math.min(5, Math.max(1, Math.round((firstOversNum % 1) * 6)))}`;

  // Sample win outcome aligned with prediction probabilities
  const roll = rng() * 100;
  let winner: 'bangladesh' | 'opponent' | 'tie';
  if (roll < prediction.bdWinPct) {
    winner = 'bangladesh';
  } else if (roll < prediction.bdWinPct + prediction.oppWinPct) {
    winner = 'opponent';
  } else {
    winner = 'tie';
  }

  const target = firstScore + 1;
  let secondScore: number;
  let secondWickets: number;
  let secondOversStr: string;
  let marginTextEn: string;
  let marginTextBn: string;
  let closeness: 'thriller' | 'comfortable' | 'dominant' | 'tie';

  const chaserWins = winner !== firstBattingTeam && winner !== 'tie';

  if (winner === 'tie') {
    secondScore = firstScore;
    secondWickets = clamp(Math.round(gaussian(7.5, 1.5, rng)), 4, 10);
    secondOversStr = `${effectiveOvers}.0`;
    marginTextEn = 'Match Tied (Super Over decider)';
    marginTextBn = 'ম্যাচ টাই (সুপার ওভারে নিষ্পত্তি)';
    closeness = 'tie';
  } else if (chaserWins) {
    // Chasing team wins by wickets
    const wktsLost = clamp(Math.round(gaussian(5.2, 1.9, rng)), 1, 9);
    const wktsLeft = 10 - wktsLost;
    secondWickets = wktsLost;
    const bonusHit = Math.floor(rng() * 5) + 1;
    secondScore = firstScore + bonusHit;
    const ballsLeft = Math.round(
      clamp(
        gaussian(
          conditions.format === 'ODI' ? 28 : 11,
          conditions.format === 'ODI' ? 22 : 9,
          rng
        ) + (wktsLeft - 5) * (conditions.format === 'ODI' ? 6 : 2),
        1,
        effectiveOvers * 3
      )
    );
    const totalBallsUsed = Math.max(effectiveOvers * 2, effectiveOvers * 6 - ballsLeft);
    const ov = Math.floor(totalBallsUsed / 6);
    const b = totalBallsUsed % 6;
    secondOversStr = `${ov}.${b}`;
    marginTextEn = `won by ${wktsLeft} wicket${wktsLeft === 1 ? '' : 's'} (${ballsLeft} ball${ballsLeft === 1 ? '' : 's'} left)`;
    marginTextBn = `${wktsLeft} উইকেটে জয়ী (${ballsLeft} বল বাকি)`;
    closeness =
      wktsLeft <= 3 || ballsLeft <= (conditions.format === 'ODI' ? 12 : 6)
        ? 'thriller'
        : wktsLeft <= 6
          ? 'comfortable'
          : 'dominant';
  } else {
    // Batting first team wins by runs
    const runSpread = conditions.format === 'ODI' ? 38 : 20;
    const marginRuns = Math.max(
      1,
      Math.round(Math.abs(gaussian(runSpread * 0.72 + (firstScore - secondMeanBase) * 0.15, runSpread * 0.65, rng)))
    );
    secondScore = Math.max(Math.round(firstScore * 0.42), firstScore - marginRuns);
    const actualMargin = firstScore - secondScore;
    secondWickets = actualMargin > (conditions.format === 'ODI' ? 50 : 25) ? 10 : clamp(Math.round(gaussian(8.2, 1.4, rng)), 5, 10);
    if (secondWickets === 10) {
      const ovUsed = clamp(
        Math.round((effectiveOvers - (actualMargin / (conditions.format === 'ODI' ? 26 : 14)) - rng() * 1.5) * 10) / 10,
        effectiveOvers * 0.55,
        effectiveOvers - 0.2
      );
      secondOversStr = `${Math.floor(ovUsed)}.${Math.min(5, Math.max(1, Math.round((ovUsed % 1) * 6)))}`;
    } else {
      secondOversStr = `${effectiveOvers}.0`;
    }
    marginTextEn = `won by ${actualMargin} run${actualMargin === 1 ? '' : 's'}`;
    marginTextBn = `${actualMargin} রানে জয়ী`;
    closeness =
      actualMargin <= (conditions.format === 'ODI' ? 18 : 10)
        ? 'thriller'
        : actualMargin <= (conditions.format === 'ODI' ? 55 : 28)
          ? 'comfortable'
          : 'dominant';
  }

  // Generate realistic over-by-over progression curves matching exact final scores & wickets
  const buildTrajectory = (totalRuns: number, totalWkts: number): { runs: number[]; wkts: number[]; falls: boolean[] } => {
    const weights: number[] = [];
    for (let o = 1; o <= effectiveOvers; o++) {
      const ph = getPhase(o, conditions.format, effectiveOvers);
      const base = ph === 'powerplay' ? 1.12 : ph === 'middle' ? 0.88 : 1.48;
      weights.push(base * (0.65 + rng() * 0.72));
    }
    const wSum = weights.reduce((a, b) => a + b, 0);
    const runs: number[] = [];
    let running = 0;
    for (let o = 0; o < effectiveOvers; o++) {
      running += (weights[o] / wSum) * totalRuns;
      runs.push(o === effectiveOvers - 1 ? totalRuns : Math.min(totalRuns, Math.round(running)));
    }
    // Distribute wickets over the innings
    const fallSet = new Set<number>();
    while (fallSet.size < Math.min(totalWkts, effectiveOvers)) {
      const bias = rng();
      const idx =
        bias < 0.22
          ? Math.floor(rng() * Math.max(1, effectiveOvers * 0.25))
          : bias < 0.65
            ? Math.floor(rng() * effectiveOvers)
            : Math.floor(effectiveOvers * 0.65 + rng() * Math.max(1, effectiveOvers * 0.35));
      fallSet.add(clamp(idx, 0, effectiveOvers - 1));
    }
    const wkts: number[] = [];
    const falls: boolean[] = [];
    let wCount = 0;
    for (let o = 0; o < effectiveOvers; o++) {
      const fell = fallSet.has(o);
      if (fell) wCount++;
      wkts.push(wCount);
      falls.push(fell);
    }
    return { runs, wkts, falls };
  };

  const t1 = buildTrajectory(firstScore, firstWickets);
  const t2 = buildTrajectory(secondScore, secondWickets);

  const overSeries: OverPoint[] = [];
  for (let o = 1; o <= effectiveOvers; o++) {
    const idx = o - 1;
    const progress = o / effectiveOvers;
    const ph = getPhase(o, conditions.format, effectiveOvers);
    const parNow = firstScore * progress;
    const leadForSecond = t2.runs[idx] - parNow;
    const wicketDiff = t1.wkts[idx] - t2.wkts[idx]; // positive helps chasing team
    const noise = (rng() - 0.5) * 6;
    const targetWinForBd = winner === 'bangladesh' ? 98 : winner === 'opponent' ? 2 : 50;
    const rawChaseBdProb = bdBatsFirst
      ? 50 - leadForSecond * (conditions.format === 'ODI' ? 0.55 : 1.05) - wicketDiff * 4.5 + noise
      : 50 + leadForSecond * (conditions.format === 'ODI' ? 0.55 : 1.05) + wicketDiff * 4.5 + noise;
    const blendedBdProb = clamp(
      Math.round(
        prediction.bdWinPct * (1 - progress) * 0.55 +
          rawChaseBdProb * 0.45 +
          (targetWinForBd - 50) * Math.pow(progress, 1.8) * 0.92
      ),
      2,
      98
    );

    overSeries.push({
      over: o,
      phase: ph,
      firstRuns: t1.runs[idx],
      secondRuns: t2.runs[idx],
      firstWickets: t1.wkts[idx],
      secondWickets: t2.wkts[idx],
      firstWicketFell: t1.falls[idx],
      secondWicketFell: t2.falls[idx],
      bdWinProb: o === effectiveOvers ? (winner === 'bangladesh' ? 100 : winner === 'opponent' ? 0 : 50) : blendedBdProb,
    });
  }

  // Compute phase splits (Powerplay / Middle / Death)
  const ppEnd = Math.max(1, Math.round(effectiveOvers * (conditions.format === 'T20I' ? 0.3 : 0.2)));
  const midEnd = Math.max(ppEnd + 1, Math.round(effectiveOvers * (conditions.format === 'T20I' ? 0.75 : 0.8)));

  const buildSplit = (
    phase: 'powerplay' | 'middle' | 'death',
    labelEn: string,
    labelBn: string,
    startOver: number,
    endOver: number
  ): PhaseSplit => {
    const prev = startOver > 1 ? overSeries[startOver - 2] : null;
    const curr = overSeries[Math.min(endOver - 1, overSeries.length - 1)];
    return {
      phase,
      labelEn,
      labelBn,
      oversLabel: `${startOver}–${endOver}`,
      firstRuns: curr.firstRuns - (prev?.firstRuns ?? 0),
      firstWickets: curr.firstWickets - (prev?.firstWickets ?? 0),
      secondRuns: curr.secondRuns - (prev?.secondRuns ?? 0),
      secondWickets: curr.secondWickets - (prev?.secondWickets ?? 0),
    };
  };

  const phaseSplits: PhaseSplit[] = [
    buildSplit('powerplay', 'Powerplay', 'পাওয়ারপ্লে', 1, ppEnd),
    buildSplit('middle', 'Middle Overs', 'মাঝের ওভার', ppEnd + 1, midEnd),
    buildSplit('death', 'Death Overs', 'ডেথ ওভার', midEnd + 1, effectiveOvers),
  ];

  return {
    id: `sim-${Date.now()}-${Math.floor(rng() * 10000)}`,
    winner,
    firstBattingTeam,
    firstScore,
    firstWickets,
    firstOvers: firstOversStr,
    secondScore,
    secondWickets,
    secondOvers: secondOversStr,
    target,
    marginTextEn,
    marginTextBn,
    effectiveOvers,
    overSeries,
    phaseSplits,
    closeness,
  };
}

export function runMonteCarlo(
  conditions: SimulatorConditions,
  prediction: PredictionSummary,
  iterations: number,
  seed?: number
): MonteCarloSummary {
  const rng = seed !== undefined ? createMulberry32(seed) : Math.random;
  const bdBatsFirst = getFirstBattingTeam(conditions) === 'bangladesh';
  const effectiveOvers = prediction.effectiveOvers;
  const scoreStd =
    conditions.format === 'ODI'
      ? 36 * Math.sqrt(effectiveOvers / 50)
      : 21 * Math.sqrt(effectiveOvers / 20);
  const binSize = conditions.format === 'ODI' ? 25 : 15;
  const binsMap = new Map<number, { count: number; bdWinsInBin: number }>();

  let bdWins = 0;
  let oppWins = 0;
  let ties = 0;
  let bdScoreSum = 0;
  let oppScoreSum = 0;
  let thrillerCount = 0;
  let comfortableCount = 0;
  let dominantCount = 0;

  for (let i = 0; i < iterations; i++) {
    const roll = rng() * 100;
    const isBdWin = roll < prediction.bdWinPct;
    const isTie = !isBdWin && roll >= prediction.bdWinPct + prediction.oppWinPct;

    if (isBdWin) bdWins++;
    else if (isTie) ties++;
    else oppWins++;

    const bdScore = Math.max(
      conditions.format === 'ODI' ? 90 : 70,
      Math.round(gaussian(prediction.expectedBdPar, scoreStd, rng))
    );
    const oppScore = Math.max(
      conditions.format === 'ODI' ? 90 : 70,
      Math.round(gaussian(prediction.expectedOppPar, scoreStd, rng))
    );

    bdScoreSum += bdScore;
    oppScoreSum += oppScore;

    const diff = Math.abs(bdScore - oppScore);
    if (isTie || diff <= (conditions.format === 'ODI' ? 18 : 10)) thrillerCount++;
    else if (diff <= (conditions.format === 'ODI' ? 55 : 28)) comfortableCount++;
    else dominantCount++;

    const firstTeamScore = bdBatsFirst ? bdScore : oppScore;
    const bucketStart = Math.floor(firstTeamScore / binSize) * binSize;
    const prev = binsMap.get(bucketStart) ?? { count: 0, bdWinsInBin: 0 };
    prev.count++;
    if (isBdWin) prev.bdWinsInBin++;
    binsMap.set(bucketStart, prev);
  }

  const scoreBins = Array.from(binsMap.entries())
    .sort((a, b) => a[0] - b[0])
    .slice(0, 12)
    .map(([start, data]) => ({
      range: `${start}–${start + binSize - 1}`,
      midpoint: start + Math.round(binSize / 2),
      count: data.count,
      bdWinsInBin: data.bdWinsInBin,
    }));

  const latestMatch = simulateSingleMatch(conditions, prediction, seed ? seed + 7919 : undefined);

  return {
    iterations,
    bdWins,
    oppWins,
    ties,
    bdWinPct: Math.round((bdWins / iterations) * 100),
    oppWinPct: Math.round((oppWins / iterations) * 100),
    tiePct: Math.round((ties / iterations) * 100),
    avgBdScore: Math.round(bdScoreSum / iterations),
    avgOppScore: Math.round(oppScoreSum / iterations),
    thrillerCount,
    comfortableCount,
    dominantCount,
    scoreBins,
    latestMatch,
  };
}

export const SAVED_SCENARIOS_KEY = 'cricketer_bd_predictor_scenarios_v1';
export const PREDICTOR_STATE_KEY = 'cricketer_bd_predictor_state_v1';

export interface PersistedPredictorState {
  conditions: SimulatorConditions;
  simIterations: 200 | 500 | 1000;
  simSeed: number;
  singleSeed: number;
}

export function loadPredictorState(): PersistedPredictorState | null {
  try {
    const raw = localStorage.getItem(PREDICTOR_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.conditions) return null;
    const merged: SimulatorConditions = {
      ...DEFAULT_SIM_CONDITIONS,
      ...parsed.conditions,
    };
    const validIterations =
      parsed.simIterations === 200 || parsed.simIterations === 500 || parsed.simIterations === 1000
        ? parsed.simIterations
        : 500;
    return {
      conditions: merged,
      simIterations: validIterations,
      simSeed: typeof parsed.simSeed === 'number' ? parsed.simSeed : 20261224,
      singleSeed: typeof parsed.singleSeed === 'number' ? parsed.singleSeed : 99173,
    };
  } catch {
    return null;
  }
}

export function savePredictorState(state: PersistedPredictorState): void {
  try {
    localStorage.setItem(PREDICTOR_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedScenarios(): SavedScenario[] {
  try {
    const raw = localStorage.getItem(SAVED_SCENARIOS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 8);
  } catch {
    return [];
  }
}

export function saveScenariosToStorage(scenarios: SavedScenario[]): void {
  try {
    localStorage.setItem(SAVED_SCENARIOS_KEY, JSON.stringify(scenarios.slice(0, 8)));
  } catch {
    // Ignore storage quota errors
  }
}
