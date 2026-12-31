import { Player } from '../types/player';
import { getPlayerDivision } from '../services/players';
import { formatDecimal, formatNumber, translateFormat } from '../i18n/translations';

export type ChaseFormat = 'Test' | 'ODI' | 'T20I' | 'International';
export type ChaseMetric =
  | 'runs'
  | 'wickets'
  | 'matches'
  | 'hundreds'
  | 'fifties'
  | 'fiveWickets';
export type ChaseUrgency = 'imminent' | 'closing' | 'building';
export type ChaseDivision = 'men' | 'women';

export interface MilestoneChaseItem {
  id: string;
  player: Player;
  division: ChaseDivision;
  format: ChaseFormat;
  metric: ChaseMetric;
  current: number;
  matchesPlayed: number;
  target: number;
  remaining: number;
  progressPct: number;
  urgency: ChaseUrgency;
  ratePerMatch: number | null;
  estMatches: number | null;
}

export interface RecordOvertakeItem {
  id: string;
  chaser: Player;
  targetPlayer: Player;
  recordHolder: Player;
  division: ChaseDivision;
  format: ChaseFormat;
  metric: ChaseMetric;
  current: number;
  matchesPlayed: number;
  targetValue: number; // next player's stat + 1 to overtake (or tie marker uses targetStat)
  targetStat: number;
  gapToOvertake: number; // targetStat - current + 1
  gapToTie: number; // targetStat - current
  currentRank: number;
  targetRank: number;
  isChasingCrown: boolean;
  progressPct: number; // current / targetStat %
  urgency: ChaseUrgency;
  ratePerMatch: number | null;
  estMatches: number | null;
}

const RUN_THRESHOLDS = [
  500, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000,
  12000, 14000, 15000, 16000, 17000, 18000,
];
const WICKET_THRESHOLDS = [
  25, 50, 75, 100, 125, 150, 175, 200, 225, 250, 300, 350, 400, 500, 600, 750,
];
const MATCH_THRESHOLDS = [25, 50, 75, 100, 125, 150, 200, 250, 300, 350, 400, 450, 500];
const HUNDRED_THRESHOLDS = [5, 10, 15, 20, 25, 30, 35];
const FIFTY_THRESHOLDS = [10, 15, 20, 25, 30, 40, 50, 60, 75, 100];
const FIVE_WKT_THRESHOLDS = [3, 5, 10, 15, 20, 25, 30];

const FORMAT_KEYS: Array<{ label: 'Test' | 'ODI' | 'T20I'; key: 'test' | 'odi' | 't20i' }> = [
  { label: 'Test', key: 'test' },
  { label: 'ODI', key: 'odi' },
  { label: 'T20I', key: 't20i' },
];

export function isActiveInternational(player: Player): boolean {
  const div = getPlayerDivision(player);
  if (div === 'domestic') return false;
  return Array.isArray(player.eraTags) && player.eraTags.includes('2020s');
}

function getStatValues(
  player: Player,
  format: ChaseFormat
): {
  matches: number;
  runs: number;
  wickets: number;
  hundreds: number;
  fifties: number;
  fiveWickets: number;
} {
  if (format === 'International') {
    let matches = 0;
    let runs = 0;
    let wickets = 0;
    let hundreds = 0;
    let fifties = 0;
    let fiveWickets = 0;
    for (const fmt of FORMAT_KEYS) {
      const s = player.statsSummary?.[fmt.key];
      if (!s) continue;
      matches += s.matches || 0;
      runs += s.runs || 0;
      wickets += s.wickets || 0;
      hundreds += s.hundreds || 0;
      fifties += s.fifties || 0;
      fiveWickets += s.fiveWickets || 0;
    }
    return { matches, runs, wickets, hundreds, fifties, fiveWickets };
  }

  const key = format.toLowerCase() as 'test' | 'odi' | 't20i';
  const s = player.statsSummary?.[key];
  return {
    matches: s?.matches || 0,
    runs: s?.runs || 0,
    wickets: s?.wickets || 0,
    hundreds: s?.hundreds || 0,
    fifties: s?.fifties || 0,
    fiveWickets: s?.fiveWickets || 0,
  };
}

function estimateMatchesRemaining(
  metric: ChaseMetric,
  current: number,
  remaining: number,
  matchesPlayed: number
): { ratePerMatch: number | null; estMatches: number | null } {
  if (remaining <= 0) return { ratePerMatch: null, estMatches: 0 };
  if (metric === 'matches') {
    return { ratePerMatch: 1, estMatches: remaining };
  }
  if (matchesPlayed < 3 || current <= 0) {
    return { ratePerMatch: null, estMatches: null };
  }
  const rate = current / matchesPlayed;
  if (!Number.isFinite(rate) || rate <= 0) {
    return { ratePerMatch: null, estMatches: null };
  }
  const rawEst = Math.ceil(remaining / rate);
  return {
    ratePerMatch: Number(rate.toFixed(metric === 'runs' ? 1 : 2)),
    estMatches: rawEst > 250 ? null : Math.max(1, rawEst),
  };
}

function classifyUrgency(
  metric: ChaseMetric,
  remaining: number,
  progressPct: number
): ChaseUrgency {
  if (progressPct >= 92) return 'imminent';
  if (metric === 'runs' && remaining <= 120) return 'imminent';
  if (metric === 'wickets' && remaining <= 8) return 'imminent';
  if (metric === 'matches' && remaining <= 5) return 'imminent';
  if ((metric === 'hundreds' || metric === 'fiveWickets') && remaining <= 1) return 'imminent';
  if (metric === 'fifties' && remaining <= 2) return 'imminent';
  if (progressPct >= 82) return 'closing';
  return 'building';
}

function findNextThreshold(
  current: number,
  thresholds: number[],
  minPct: number
): { target: number; remaining: number; progressPct: number } | null {
  if (current <= 0) return null;
  for (const target of thresholds) {
    if (current < target) {
      const progressPct = Math.min(99, Math.round((current / target) * 100));
      if (progressPct >= minPct) {
        return { target, remaining: target - current, progressPct };
      }
      return null;
    }
  }
  return null;
}

export function computeMilestoneChases(players: Player[]): MilestoneChaseItem[] {
  const results: MilestoneChaseItem[] = [];

  for (const player of players) {
    if (!isActiveInternational(player)) continue;
    const division = getPlayerDivision(player) as ChaseDivision;

    const formatsToCheck: ChaseFormat[] =
      division === 'women'
        ? ['ODI', 'T20I', 'International']
        : ['Test', 'ODI', 'T20I', 'International'];

    for (const format of formatsToCheck) {
      const stats = getStatValues(player, format);
      if (stats.matches === 0) continue;

      const checks: Array<{
        metric: ChaseMetric;
        current: number;
        thresholds: number[];
        minPct: number;
        maxRemaining?: number;
        minTarget?: number;
      }> = [
        {
          metric: 'runs',
          current: stats.runs,
          thresholds: format === 'International' ? [3000, 5000, 7500, 10000, 12000, 15000, 16000, 17000] : RUN_THRESHOLDS,
          minPct: 70,
          minTarget: format === 'International' ? 3000 : division === 'women' ? 500 : 1000,
        },
        {
          metric: 'wickets',
          current: stats.wickets,
          thresholds:
            format === 'International'
              ? [100, 150, 200, 250, 300, 350, 400, 500, 600, 750]
              : WICKET_THRESHOLDS,
          minPct: 70,
          minTarget: format === 'International' ? 100 : division === 'women' ? 25 : 50,
        },
        {
          metric: 'matches',
          current: stats.matches,
          thresholds:
            format === 'International'
              ? [100, 150, 200, 250, 300, 400, 500]
              : MATCH_THRESHOLDS,
          minPct: 72,
          minTarget: format === 'International' ? 100 : division === 'women' ? 25 : 50,
        },
        {
          metric: 'hundreds',
          current: stats.hundreds,
          thresholds: HUNDRED_THRESHOLDS,
          minPct: 70,
          maxRemaining: 4,
          minTarget: 5,
        },
        {
          metric: 'fifties',
          current: stats.fifties,
          thresholds: FIFTY_THRESHOLDS,
          minPct: 74,
          maxRemaining: 6,
          minTarget: format === 'International' ? 20 : 10,
        },
        {
          metric: 'fiveWickets',
          current: stats.fiveWickets,
          thresholds: FIVE_WKT_THRESHOLDS,
          minPct: 70,
          maxRemaining: 2,
          minTarget: 5,
        },
      ];

      for (const check of checks) {
        if (check.current <= 0) continue;
        const hit = findNextThreshold(check.current, check.thresholds, check.minPct);
        if (!hit) continue;
        if (check.minTarget && hit.target < check.minTarget) continue;
        if (check.maxRemaining && hit.remaining > check.maxRemaining) continue;

        const { ratePerMatch, estMatches } = estimateMatchesRemaining(
          check.metric,
          check.current,
          hit.remaining,
          stats.matches
        );

        results.push({
          id: `${player.id}-${format.toLowerCase()}-${check.metric}-${hit.target}`,
          player,
          division,
          format,
          metric: check.metric,
          current: check.current,
          matchesPlayed: stats.matches,
          target: hit.target,
          remaining: hit.remaining,
          progressPct: hit.progressPct,
          urgency: classifyUrgency(check.metric, hit.remaining, hit.progressPct),
          ratePerMatch,
          estMatches,
        });
      }
    }
  }

  return results.sort(
    (a, b) =>
      b.progressPct - a.progressPct ||
      (a.estMatches ?? 999) - (b.estMatches ?? 999) ||
      a.remaining - b.remaining
  );
}

export function computeRecordOvertakes(players: Player[]): RecordOvertakeItem[] {
  const results: RecordOvertakeItem[] = [];
  const divisions: ChaseDivision[] = ['men', 'women'];
  const metrics: ChaseMetric[] = ['runs', 'wickets', 'matches', 'hundreds', 'fifties', 'fiveWickets'];

  for (const division of divisions) {
    const divPlayers = players.filter((p) => getPlayerDivision(p) === division);
    if (divPlayers.length < 2) continue;

    const formatsToCheck: ChaseFormat[] =
      division === 'women'
        ? ['ODI', 'T20I', 'International']
        : ['Test', 'ODI', 'T20I', 'International'];

    for (const format of formatsToCheck) {
      for (const metric of metrics) {
        const ranked = divPlayers
          .map((player) => {
            const s = getStatValues(player, format);
            return {
              player,
              matchesPlayed: s.matches,
              value: s[metric],
            };
          })
          .filter((entry) => entry.value > 0)
          .sort((a, b) => b.value - a.value || b.matchesPlayed - a.matchesPlayed);

        if (ranked.length < 2) continue;
        const recordHolder = ranked[0].player;

        const maxRankToScan = Math.min(ranked.length, 15);
        for (let idx = 1; idx < maxRankToScan; idx += 1) {
          const chaser = ranked[idx];
          if (!isActiveInternational(chaser.player)) continue;

          // Find nearest strictly higher entry above chaser (handles ties gracefully)
          let higherIdx = idx - 1;
          while (higherIdx >= 0 && ranked[higherIdx].value === chaser.value) {
            higherIdx -= 1;
          }
          if (higherIdx < 0) continue;

          const target = ranked[higherIdx];
          const targetStat = target.value;
          const gapToTie = targetStat - chaser.value;
          const gapToOvertake = gapToTie + 1;
          if (gapToOvertake <= 0) continue;

          const progressPct = Math.min(99, Math.round((chaser.value / targetStat) * 100));
          const currentRank = idx + 1;
          const targetRank = higherIdx + 1;
          const isChasingCrown = targetRank === 1;

          // Show chases that are meaningfully close (higher threshold for crown chases)
          const minPct = isChasingCrown ? 55 : 70;
          if (progressPct < minPct) continue;

          // Filter out tiny low-volume noises
          if (metric === 'hundreds' && targetStat < 3) continue;
          if (metric === 'fiveWickets' && targetStat < 3) continue;
          if (metric === 'fifties' && targetStat < 5) continue;
          if (metric === 'runs' && targetStat < (division === 'women' ? 300 : 1000)) continue;
          if (metric === 'wickets' && targetStat < (division === 'women' ? 20 : 40)) continue;

          const { ratePerMatch, estMatches } = estimateMatchesRemaining(
            metric,
            chaser.value,
            gapToOvertake,
            chaser.matchesPlayed
          );

          results.push({
            id: `overtake-${division}-${format.toLowerCase()}-${metric}-${chaser.player.id}-vs-${target.player.id}`,
            chaser: chaser.player,
            targetPlayer: target.player,
            recordHolder,
            division,
            format,
            metric,
            current: chaser.value,
            matchesPlayed: chaser.matchesPlayed,
            targetValue: targetStat + 1,
            targetStat,
            gapToOvertake,
            gapToTie,
            currentRank,
            targetRank,
            isChasingCrown,
            progressPct,
            urgency: classifyUrgency(metric, gapToOvertake, progressPct),
            ratePerMatch,
            estMatches,
          });
        }
      }
    }
  }

  return results.sort((a, b) => {
    if (a.isChasingCrown !== b.isChasingCrown && (a.progressPct >= 75 || b.progressPct >= 75)) {
      if (a.isChasingCrown && a.progressPct >= 75) return -1;
      if (b.isChasingCrown && b.progressPct >= 75) return 1;
    }
    return (
      b.progressPct - a.progressPct ||
      (a.estMatches ?? 999) - (b.estMatches ?? 999) ||
      a.gapToOvertake - b.gapToOvertake
    );
  });
}

export function getChaseFormatLabel(format: ChaseFormat, lang: 'en' | 'bn'): string {
  if (format === 'International') {
    return lang === 'bn' ? 'সব ফরম্যাট' : 'All Formats';
  }
  return translateFormat(format, lang);
}

export function getChaseMetricLabel(metric: ChaseMetric, lang: 'en' | 'bn'): string {
  switch (metric) {
    case 'runs':
      return lang === 'bn' ? 'রান' : 'Runs';
    case 'wickets':
      return lang === 'bn' ? 'উইকেট' : 'Wickets';
    case 'matches':
      return lang === 'bn' ? 'ম্যাচ' : 'Matches';
    case 'hundreds':
      return lang === 'bn' ? 'সেঞ্চুরি' : 'Centuries';
    case 'fifties':
      return lang === 'bn' ? 'ফিফটি' : 'Fifties';
    case 'fiveWickets':
      return lang === 'bn' ? '৫ উইকেট' : '5-Wkt Hauls';
  }
}

export function getUrgencyLabel(urgency: ChaseUrgency, lang: 'en' | 'bn'): string {
  switch (urgency) {
    case 'imminent':
      return lang === 'bn' ? 'খুবই কাছে' : 'Imminent';
    case 'closing':
      return lang === 'bn' ? 'কাছাকাছি' : 'Closing In';
    case 'building':
      return lang === 'bn' ? 'অগ্রসরমান' : 'On Track';
  }
}

export function formatEstimatedPaceLine(
  metric: ChaseMetric,
  format: ChaseFormat,
  ratePerMatch: number | null,
  estMatches: number | null,
  lang: 'en' | 'bn'
): string | null {
  if (estMatches === null) return null;

  const fmtUnitEn =
    format === 'Test'
      ? estMatches === 1
        ? 'Test'
        : 'Tests'
      : format === 'ODI'
        ? estMatches === 1
          ? 'ODI'
          : 'ODIs'
        : format === 'T20I'
          ? estMatches === 1
            ? 'T20I'
            : 'T20Is'
          : estMatches === 1
            ? 'match'
            : 'matches';

  const fmtUnitBn =
    format === 'Test'
      ? 'টেস্ট'
      : format === 'ODI'
        ? 'ওয়ানডে'
        : format === 'T20I'
          ? 'টি-টোয়েন্টি'
          : 'ম্যাচ';

  if (metric === 'matches') {
    return lang === 'bn'
      ? `আর ${formatNumber(estMatches, 'bn')} ${fmtUnitBn} খেললেই পূর্ণ`
      : `${estMatches} more ${fmtUnitEn} to reach mark`;
  }

  if (ratePerMatch === null) {
    return lang === 'bn'
      ? `আনুমানিক ~${formatNumber(estMatches, 'bn')} ${fmtUnitBn}`
      : `~${estMatches} ${fmtUnitEn} away`;
  }

  const rateStr = formatDecimal(ratePerMatch, lang, metric === 'runs' ? 1 : 2);
  return lang === 'bn'
    ? `বর্তমান হারে ~${formatNumber(estMatches, 'bn')} ${fmtUnitBn} (${rateStr}/ম্যাচ)`
    : `~${estMatches} ${fmtUnitEn} at career pace (${rateStr}/match)`;
}
