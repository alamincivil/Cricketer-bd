import Fuse from 'fuse.js';
import playersData from '../data/players.json';
import { findDistrictGeo } from '../data/bangladeshGeo';
import {
  getLocalizedPlayerName,
  Language,
  translateDistrict,
  translateRole,
} from '../i18n/translations';
import { FormatStats, LeaderStat, Player, PlayerDivision, StatsSummary } from '../types/player';

interface SearchablePlayer {
  player: Player;
  fullName: string;
  knownAs: string;
  nameBn: string;
  fullNameBn: string;
  role: string;
  roleBn: string;
  district: string;
  districtBn: string;
  birthPlace: string;
  bioBn: string;
}

function buildFuseIndex(list: Player[]): Fuse<SearchablePlayer> {
  const entries: SearchablePlayer[] = list.map((player) => ({
    player,
    fullName: player.fullName,
    knownAs: player.knownAs,
    nameBn: getLocalizedPlayerName(player, 'bn', 'short'),
    fullNameBn: getLocalizedPlayerName(player, 'bn', 'full'),
    role: player.role,
    roleBn: translateRole(player.role, 'bn'),
    district: player.district || '',
    districtBn: player.district ? translateDistrict(player.district, 'bn') : '',
    birthPlace: player.birthPlace || '',
    bioBn: player.bioBn || '',
  }));
  return new Fuse(entries, {
    keys: [
      { name: 'fullName', weight: 2 },
      { name: 'knownAs', weight: 2 },
      { name: 'nameBn', weight: 2 },
      { name: 'fullNameBn', weight: 2 },
      { name: 'district', weight: 1.5 },
      { name: 'districtBn', weight: 1.5 },
      { name: 'role', weight: 1.2 },
      { name: 'roleBn', weight: 1.2 },
      'birthPlace',
      { name: 'bioBn', weight: 0.6 },
    ],
    threshold: 0.3,
    ignoreLocation: true,
  });
}

let players: Player[] = playersData as Player[];
let fuse = buildFuseIndex(players);

export const DIVISION_LABELS: Record<PlayerDivision, string> = {
  men: "Men's National",
  women: "Women's Tigresses",
  domestic: 'Domestic Circuit',
};

export const getPlayerDivision = (player: Player): PlayerDivision => {
  if (player.division === 'men' || player.division === 'women' || player.division === 'domestic') {
    return player.division;
  }
  if ((player.eraTags || []).some((tag) => /women/i.test(tag))) {
    return 'women';
  }
  const intlMatches =
    (player.statsSummary?.test?.matches || 0) +
    (player.statsSummary?.odi?.matches || 0) +
    (player.statsSummary?.t20i?.matches || 0);
  if (intlMatches === 0 || (player.formats?.length === 1 && player.formats[0] === 'Domestic')) {
    return 'domestic';
  }
  return 'men';
};

export const getDivisionCounts = (): Record<'all' | PlayerDivision, number> => {
  const counts: Record<'all' | PlayerDivision, number> = {
    all: players.length,
    men: 0,
    women: 0,
    domestic: 0,
  };
  players.forEach((p) => {
    counts[getPlayerDivision(p)] += 1;
  });
  return counts;
};

export const getAwardWinnerCount = (): number => {
  return players.filter((p) => Array.isArray(p.awards) && p.awards.length > 0).length;
};

export const setPlayersCache = (nextPlayers: Player[]) => {
  players = nextPlayers;
  fuse = buildFuseIndex(players);
};

export interface AggregatedFormatStats {
  matches: number;
  runs: number;
  wickets: number;
  battingAvg?: number;
  strikeRate?: number;
  highScore?: string;
  hundreds: number;
  fifties: number;
  economy?: number;
  fiveWickets: number;
  bestBowling?: string;
}

export function parseHighScore(hs?: string | null): { runs: number; notOut: boolean } | null {
  const clean = (hs || '').trim();
  const match = /^(\d{1,3})(\*)?$/.exec(clean);
  if (!match) return null;
  return {
    runs: Number(match[1]),
    notOut: Boolean(match[2]),
  };
}

export function compareHighScores(a?: string | null, b?: string | null): 'A' | 'B' | 'tie' | null {
  const parsedA = parseHighScore(a);
  const parsedB = parseHighScore(b);
  if (!parsedA && !parsedB) return null;
  if (parsedA && !parsedB) return 'A';
  if (!parsedA && parsedB) return 'B';
  if (!parsedA || !parsedB) return null;
  if (parsedA.runs !== parsedB.runs) return parsedA.runs > parsedB.runs ? 'A' : 'B';
  if (parsedA.notOut !== parsedB.notOut) return parsedA.notOut ? 'A' : 'B';
  return 'tie';
}

export function parseBestBowling(bbi?: string | null): { wickets: number; runs: number } | null {
  const clean = (bbi || '').trim();
  const match = /^(\d{1,2})\/(\d{1,3})$/.exec(clean);
  if (!match) return null;
  return {
    wickets: Number(match[1]),
    runs: Number(match[2]),
  };
}

export function compareBestBowling(a?: string | null, b?: string | null): 'A' | 'B' | 'tie' | null {
  const parsedA = parseBestBowling(a);
  const parsedB = parseBestBowling(b);
  if (!parsedA && !parsedB) return null;
  if (parsedA && !parsedB) return 'A';
  if (!parsedA && parsedB) return 'B';
  if (!parsedA || !parsedB) return null;
  if (parsedA.wickets !== parsedB.wickets) return parsedA.wickets > parsedB.wickets ? 'A' : 'B';
  if (parsedA.runs !== parsedB.runs) return parsedA.runs < parsedB.runs ? 'A' : 'B';
  return 'tie';
}

export function computeCareerDeeperStats(
  statsSummary: StatsSummary,
  format?: 'Test' | 'ODI' | 'T20I'
): AggregatedFormatStats {
  const formatKey = format?.toLowerCase() as IntlFormatKey | undefined;
  const entries: FormatStats[] = formatKey
    ? statsSummary[formatKey]
      ? [statsSummary[formatKey]!]
      : []
    : (['test', 'odi', 't20i'] as const)
        .map((k) => statsSummary[k])
        .filter((s): s is FormatStats => Boolean(s));

  if (entries.length === 0) {
    return {
      matches: 0,
      runs: 0,
      wickets: 0,
      hundreds: 0,
      fifties: 0,
      fiveWickets: 0,
    };
  }

  if (entries.length === 1) {
    const s = entries[0];
    return {
      matches: s.matches || 0,
      runs: s.runs || 0,
      wickets: s.wickets || 0,
      battingAvg: s.battingAvg,
      strikeRate: s.strikeRate,
      highScore: s.highScore,
      hundreds: s.hundreds || 0,
      fifties: s.fifties || 0,
      economy: s.economy,
      fiveWickets: s.fiveWickets || 0,
      bestBowling: s.bestBowling,
    };
  }

  let matches = 0;
  let runs = 0;
  let wickets = 0;
  let hundreds = 0;
  let fifties = 0;
  let fiveWickets = 0;
  let bestHighScore: string | undefined;
  let bestBowling: string | undefined;

  let avgWeightedSum = 0;
  let avgWeight = 0;
  let srWeightedSum = 0;
  let srWeight = 0;
  let econWeightedSum = 0;
  let econWeight = 0;

  entries.forEach((s) => {
    matches += s.matches || 0;
    runs += s.runs || 0;
    wickets += s.wickets || 0;
    hundreds += s.hundreds || 0;
    fifties += s.fifties || 0;
    fiveWickets += s.fiveWickets || 0;

    if (s.highScore) {
      if (!bestHighScore || compareHighScores(s.highScore, bestHighScore) === 'A') {
        bestHighScore = s.highScore;
      }
    }
    if (s.bestBowling) {
      if (!bestBowling || compareBestBowling(s.bestBowling, bestBowling) === 'A') {
        bestBowling = s.bestBowling;
      }
    }

    const batWeight = (s.runs || 0) > 0 ? s.runs : s.matches || 0;
    if (typeof s.battingAvg === 'number' && s.battingAvg > 0 && batWeight > 0) {
      avgWeightedSum += s.battingAvg * batWeight;
      avgWeight += batWeight;
    }
    if (typeof s.strikeRate === 'number' && s.strikeRate > 0 && batWeight > 0) {
      srWeightedSum += s.strikeRate * batWeight;
      srWeight += batWeight;
    }

    const bowlWeight = (s.wickets || 0) > 0 ? s.wickets : s.matches || 0;
    if (typeof s.economy === 'number' && s.economy > 0 && bowlWeight > 0 && ((s.wickets || 0) > 0 || (s.matches || 0) > 0)) {
      econWeightedSum += s.economy * bowlWeight;
      econWeight += bowlWeight;
    }
  });

  return {
    matches,
    runs,
    wickets,
    battingAvg: avgWeight > 0 ? Math.round((avgWeightedSum / avgWeight) * 100) / 100 : undefined,
    strikeRate: srWeight > 0 ? Math.round((srWeightedSum / srWeight) * 100) / 100 : undefined,
    highScore: bestHighScore,
    hundreds,
    fifties,
    economy: econWeight > 0 ? Math.round((econWeightedSum / econWeight) * 100) / 100 : undefined,
    fiveWickets,
    bestBowling,
  };
}

export type PlayerSortOption =
  | 'default'
  | 'runs'
  | 'wickets'
  | 'matches'
  | 'battingAvg'
  | 'strikeRate'
  | 'economy'
  | 'nameAsc';

export const PLAYER_SORT_OPTIONS: readonly PlayerSortOption[] = [
  'default',
  'runs',
  'wickets',
  'matches',
  'battingAvg',
  'strikeRate',
  'economy',
  'nameAsc',
] as const;

const INTL_FORMAT_MAP: Record<string, IntlFormatKey> = {
  Test: 'test',
  ODI: 'odi',
  T20I: 't20i',
};

/**
 * Computes aggregated career stats scoped to the selected international format filters
 * (or across Test + ODI + T20I when no specific international formats are selected).
 */
export function computeScopedCareerStats(
  statsSummary: StatsSummary,
  selectedFormats: string[] = []
): AggregatedFormatStats {
  const scopedKeys = selectedFormats
    .map((f) => INTL_FORMAT_MAP[f])
    .filter((k): k is IntlFormatKey => Boolean(k));

  if (scopedKeys.length === 0 || scopedKeys.length === 3) {
    return computeCareerDeeperStats(statsSummary);
  }

  if (scopedKeys.length === 1) {
    const keyToFormat: Record<IntlFormatKey, 'Test' | 'ODI' | 'T20I'> = {
      test: 'Test',
      odi: 'ODI',
      t20i: 'T20I',
    };
    return computeCareerDeeperStats(statsSummary, keyToFormat[scopedKeys[0]]);
  }

  const subsetSummary: StatsSummary = {};
  scopedKeys.forEach((k) => {
    if (statsSummary[k]) {
      subsetSummary[k] = statsSummary[k];
    }
  });
  return computeCareerDeeperStats(subsetSummary);
}

export function sortPlayersDirectory(
  list: Player[],
  sortBy: PlayerSortOption,
  selectedFormats: string[] = [],
  lang: Language = 'en'
): Player[] {
  if (sortBy === 'default') return list;

  const locale = lang === 'bn' ? 'bn' : undefined;
  const compareNames = (a: Player, b: Player) =>
    getLocalizedPlayerName(a, lang, 'short').localeCompare(
      getLocalizedPlayerName(b, lang, 'short'),
      locale,
      { sensitivity: 'base' }
    );

  if (sortBy === 'nameAsc') {
    return [...list].sort(compareNames);
  }

  const statsCache = new Map<string, AggregatedFormatStats>();
  const getStats = (player: Player): AggregatedFormatStats => {
    let cached = statsCache.get(player.id);
    if (!cached) {
      cached = computeScopedCareerStats(player.statsSummary, selectedFormats);
      statsCache.set(player.id, cached);
    }
    return cached;
  };

  return [...list].sort((a, b) => {
    const sa = getStats(a);
    const sb = getStats(b);

    switch (sortBy) {
      case 'runs': {
        if (sb.runs !== sa.runs) return sb.runs - sa.runs;
        if (sb.matches !== sa.matches) return sb.matches - sa.matches;
        return compareNames(a, b);
      }
      case 'wickets': {
        if (sb.wickets !== sa.wickets) return sb.wickets - sa.wickets;
        if (sb.matches !== sa.matches) return sb.matches - sa.matches;
        return compareNames(a, b);
      }
      case 'matches': {
        if (sb.matches !== sa.matches) return sb.matches - sa.matches;
        if (sb.runs !== sa.runs) return sb.runs - sa.runs;
        return compareNames(a, b);
      }
      case 'battingAvg': {
        const aHas = typeof sa.battingAvg === 'number' && sa.battingAvg > 0;
        const bHas = typeof sb.battingAvg === 'number' && sb.battingAvg > 0;
        if (aHas && !bHas) return -1;
        if (!aHas && bHas) return 1;
        if (aHas && bHas && sb.battingAvg! !== sa.battingAvg!) {
          return sb.battingAvg! - sa.battingAvg!;
        }
        if (sb.runs !== sa.runs) return sb.runs - sa.runs;
        return compareNames(a, b);
      }
      case 'strikeRate': {
        const aHas = typeof sa.strikeRate === 'number' && sa.strikeRate > 0;
        const bHas = typeof sb.strikeRate === 'number' && sb.strikeRate > 0;
        if (aHas && !bHas) return -1;
        if (!aHas && bHas) return 1;
        if (aHas && bHas && sb.strikeRate! !== sa.strikeRate!) {
          return sb.strikeRate! - sa.strikeRate!;
        }
        if (sb.runs !== sa.runs) return sb.runs - sa.runs;
        return compareNames(a, b);
      }
      case 'economy': {
        const aHas = typeof sa.economy === 'number' && sa.economy > 0;
        const bHas = typeof sb.economy === 'number' && sb.economy > 0;
        if (aHas && !bHas) return -1;
        if (!aHas && bHas) return 1;
        if (aHas && bHas && sa.economy! !== sb.economy!) {
          return sa.economy! - sb.economy!;
        }
        if (sb.wickets !== sa.wickets) return sb.wickets - sa.wickets;
        return compareNames(a, b);
      }
      default:
        return 0;
    }
  });
}

export type LeaderboardCategory =
  | 'runs'
  | 'wickets'
  | 'hundreds'
  | 'highScore'
  | 'bestBowling'
  | 'battingAvg'
  | 'strikeRate'
  | 'economy'
  | 'fiveWickets'
  | 'matches';

export type LeaderboardDiscipline = 'batting' | 'bowling' | 'career';

export const LEADERBOARD_CATEGORIES: readonly LeaderboardCategory[] = [
  'runs',
  'hundreds',
  'highScore',
  'battingAvg',
  'strikeRate',
  'wickets',
  'bestBowling',
  'fiveWickets',
  'economy',
  'matches',
] as const;

export function getLeaderboardDiscipline(category: LeaderboardCategory): LeaderboardDiscipline {
  if (category === 'matches') return 'career';
  if (
    category === 'wickets' ||
    category === 'bestBowling' ||
    category === 'fiveWickets' ||
    category === 'economy'
  ) {
    return 'bowling';
  }
  return 'batting';
}

export interface LeaderboardQualification {
  minMatches: number;
  minRuns?: number;
  minWickets?: number;
}

export function getLeaderboardQualification(
  category: LeaderboardCategory,
  format?: 'Test' | 'ODI' | 'T20I',
  division: 'all' | PlayerDivision = 'all'
): LeaderboardQualification | null {
  if (category === 'battingAvg' || category === 'strikeRate') {
    if (division === 'women') {
      return { minMatches: 10, minRuns: 150 };
    }
    if (!format) return { minMatches: 15, minRuns: 500 };
    if (format === 'Test') return { minMatches: 10, minRuns: 300 };
    if (format === 'T20I') return { minMatches: 10, minRuns: 200 };
    return { minMatches: 10, minRuns: 250 };
  }
  if (category === 'economy') {
    if (division === 'women') {
      return { minMatches: 10, minWickets: 10 };
    }
    if (!format) return { minMatches: 15, minWickets: 25 };
    if (format === 'T20I') return { minMatches: 10, minWickets: 12 };
    return { minMatches: 10, minWickets: 15 };
  }
  return null;
}

function resolveBestFigureFormat(
  statsSummary: StatsSummary,
  kind: 'highScore' | 'bestBowling',
  scopedFormat?: 'Test' | 'ODI' | 'T20I'
): 'Test' | 'ODI' | 'T20I' | undefined {
  if (scopedFormat) {
    const key = scopedFormat.toLowerCase() as IntlFormatKey;
    const val = statsSummary[key]?.[kind];
    return val ? scopedFormat : undefined;
  }

  const pairs: Array<{ format: 'Test' | 'ODI' | 'T20I'; key: IntlFormatKey }> = [
    { format: 'Test', key: 'test' },
    { format: 'ODI', key: 'odi' },
    { format: 'T20I', key: 't20i' },
  ];

  let bestVal: string | undefined;
  let bestFmt: 'Test' | 'ODI' | 'T20I' | undefined;

  pairs.forEach(({ format, key }) => {
    const val = statsSummary[key]?.[kind];
    if (!val) return;
    const isBetter =
      !bestVal ||
      (kind === 'highScore'
        ? compareHighScores(val, bestVal) === 'A'
        : compareBestBowling(val, bestVal) === 'A');
    if (isBetter) {
      bestVal = val;
      bestFmt = format;
    }
  });

  return bestFmt;
}

export const getLeaders = (
  stat: LeaderboardCategory,
  format?: 'Test' | 'ODI' | 'T20I',
  division: 'all' | PlayerDivision = 'all'
): LeaderStat[] => {
  const scopedPlayers =
    division === 'all' ? players : players.filter((p) => getPlayerDivision(p) === division);
  const discipline = getLeaderboardDiscipline(stat);
  const qual = getLeaderboardQualification(stat, format, division);

  const mapped: LeaderStat[] = scopedPlayers.map((player) => {
    const agg = computeCareerDeeperStats(player.statsSummary, format);
    return {
      player,
      matches: agg.matches,
      runs: agg.runs,
      wickets: agg.wickets,
      perMatch:
        agg.matches > 0
          ? discipline === 'bowling'
            ? agg.wickets / agg.matches
            : agg.runs / agg.matches
          : 0,
      battingAvg: agg.battingAvg,
      strikeRate: agg.strikeRate,
      highScore: agg.highScore,
      highScoreFormat: resolveBestFigureFormat(player.statsSummary, 'highScore', format),
      hundreds: agg.hundreds,
      fifties: agg.fifties,
      economy: agg.economy,
      fiveWickets: agg.fiveWickets,
      bestBowling: agg.bestBowling,
      bestBowlingFormat: resolveBestFigureFormat(player.statsSummary, 'bestBowling', format),
    };
  });

  const baseFilter = (l: LeaderStat, enforceQualification: boolean): boolean => {
    switch (stat) {
      case 'runs':
        return (l.runs || 0) > 0;
      case 'wickets':
        return (l.wickets || 0) > 0;
      case 'hundreds':
        return (l.hundreds || 0) > 0;
      case 'highScore':
        return Boolean(parseHighScore(l.highScore));
      case 'bestBowling':
        return Boolean(parseBestBowling(l.bestBowling));
      case 'fiveWickets':
        return (l.fiveWickets || 0) > 0;
      case 'matches':
        return l.matches > 0;
      case 'battingAvg':
        if (typeof l.battingAvg !== 'number' || l.battingAvg <= 0) return false;
        if (!enforceQualification || !qual) return l.matches >= 5 && (l.runs || 0) > 0;
        return l.matches >= qual.minMatches && (l.runs || 0) >= (qual.minRuns || 0);
      case 'strikeRate':
        if (typeof l.strikeRate !== 'number' || l.strikeRate <= 0) return false;
        if (!enforceQualification || !qual) return l.matches >= 5 && (l.runs || 0) > 0;
        return l.matches >= qual.minMatches && (l.runs || 0) >= (qual.minRuns || 0);
      case 'economy':
        if (typeof l.economy !== 'number' || l.economy <= 0) return false;
        if (!enforceQualification || !qual) return l.matches >= 5 && (l.wickets || 0) > 0;
        return l.matches >= qual.minMatches && (l.wickets || 0) >= (qual.minWickets || 0);
      default:
        return false;
    }
  };

  let filtered = mapped.filter((l) => baseFilter(l, true));
  if (filtered.length < 3 && qual) {
    const relaxed = mapped.filter((l) => baseFilter(l, false));
    if (relaxed.length > filtered.length) {
      filtered = relaxed;
    }
  }

  const sorted = [...filtered].sort((a, b) => {
    switch (stat) {
      case 'runs':
        return (b.runs || 0) - (a.runs || 0) || (b.battingAvg || 0) - (a.battingAvg || 0);
      case 'wickets':
        return (b.wickets || 0) - (a.wickets || 0) || (a.economy || 99) - (b.economy || 99);
      case 'hundreds':
        return (
          (b.hundreds || 0) - (a.hundreds || 0) ||
          (b.fifties || 0) - (a.fifties || 0) ||
          (b.runs || 0) - (a.runs || 0)
        );
      case 'highScore': {
        const cmp = compareHighScores(b.highScore, a.highScore);
        if (cmp === 'A') return 1;
        if (cmp === 'B') return -1;
        return (b.runs || 0) - (a.runs || 0);
      }
      case 'bestBowling': {
        const cmp = compareBestBowling(b.bestBowling, a.bestBowling);
        if (cmp === 'A') return 1;
        if (cmp === 'B') return -1;
        return (b.wickets || 0) - (a.wickets || 0);
      }
      case 'battingAvg':
        return (b.battingAvg || 0) - (a.battingAvg || 0) || (b.runs || 0) - (a.runs || 0);
      case 'strikeRate':
        return (b.strikeRate || 0) - (a.strikeRate || 0) || (b.runs || 0) - (a.runs || 0);
      case 'economy':
        return (a.economy || 99) - (b.economy || 99) || (b.wickets || 0) - (a.wickets || 0);
      case 'fiveWickets':
        return (
          (b.fiveWickets || 0) - (a.fiveWickets || 0) ||
          (b.wickets || 0) - (a.wickets || 0) ||
          (a.economy || 99) - (b.economy || 99)
        );
      case 'matches':
        return (
          b.matches - a.matches ||
          (b.runs || 0) + (b.wickets || 0) * 20 - ((a.runs || 0) + (a.wickets || 0) * 20)
        );
      default:
        return 0;
    }
  });

  const seen = new Set<string>();
  const deduplicated = sorted.filter((l) => {
    if (seen.has(l.player.id)) return false;
    seen.add(l.player.id);
    return true;
  });
  return deduplicated.slice(0, 20);
};

export const getPlayersByDistrict = (district: string): Player[] => {
  const geo = findDistrictGeo(district);
  if (!geo) {
    const q = district.trim().toLowerCase();
    return players.filter((p) => (p.district || '').trim().toLowerCase() === q);
  }
  const accepted = new Set([
    geo.id.toLowerCase(),
    geo.nameEn.toLowerCase(),
    ...(geo.aliases || []).map((a) => a.toLowerCase()),
  ]);
  return players.filter((p) => accepted.has((p.district || '').trim().toLowerCase()));
};

export const getDistrictStats = (): { district: string; count: number }[] => {
  const stats: Record<string, number> = {};
  players.forEach((p) => {
    if (p.district) {
      stats[p.district] = (stats[p.district] || 0) + 1;
    }
  });
  return Object.entries(stats)
    .map(([district, count]) => ({ district, count }))
    .sort((a, b) => b.count - a.count);
};

export const getDistricts = (): string[] => {
  const districts = new Set<string>();
  players.forEach((p) => {
    if (p.district) {
      districts.add(p.district);
    }
  });
  return Array.from(districts).sort();
};

export const getPlayersByEra = (eraTags: string[]): Player[] => {
  return players.filter((p) => p.eraTags.some((tag) => eraTags.includes(tag)));
};

export const getEraStats = (
  eraTags: string[]
): { mostMatches: number; mostRuns: number; mostWickets: number } => {
  let mostMatches = 0;
  let mostRuns = 0;
  let mostWickets = 0;

  players.forEach((p) => {
    if (p.eraTags.some((tag) => eraTags.includes(tag))) {
      let playerMatches = 0;
      let playerRuns = 0;
      let playerWickets = 0;

      Object.values(p.statsSummary).forEach((stats) => {
        if (stats) {
          playerMatches += stats.matches;
          playerRuns += stats.runs;
          playerWickets += stats.wickets;
        }
      });

      if (playerMatches > mostMatches) mostMatches = playerMatches;
      if (playerRuns > mostRuns) mostRuns = playerRuns;
      if (playerWickets > mostWickets) mostWickets = playerWickets;
    }
  });

  return { mostMatches, mostRuns, mostWickets };
};

export const getAllPlayers = (): Player[] => {
  return players;
};

export const getPlayerById = (id: string): Player | undefined => {
  return players.find((p) => p.id === id);
};

export const searchPlayers = (query: string): Player[] => {
  const trimmed = query.trim();
  if (!trimmed) return players;
  return fuse.search(trimmed).map((result) => result.item.player);
};

export const ROLE_FILTER_OPTIONS = [
  'Batsman',
  'Bowler',
  'All-rounder',
  'Wicketkeeper Batsman',
] as const;

export function getPlayerRoleCategory(role: string): (typeof ROLE_FILTER_OPTIONS)[number] | string {
  const normalized = role.trim().toLowerCase();
  if (!normalized) return role;
  if (normalized.includes('wicketkeeper')) return 'Wicketkeeper Batsman';
  if (normalized.includes('all-rounder') || normalized.includes('allrounder')) return 'All-rounder';
  if (normalized.includes('bowler') || normalized.includes('spinner')) return 'Bowler';
  if (normalized.includes('batsman') || normalized.includes('batter')) return 'Batsman';
  return role;
}

export function matchesRoleFilter(playerRole: string, selectedRoles: string[]): boolean {
  if (selectedRoles.length === 0) return true;
  const normalizedRole = playerRole.trim().toLowerCase();
  const category = getPlayerRoleCategory(playerRole).toLowerCase();

  return selectedRoles.some((filterRole) => {
    const target = filterRole.trim().toLowerCase();
    return normalizedRole === target || category === target;
  });
}

export const searchAndFilter = (
  query: string,
  filters: {
    formats: string[];
    roles: string[];
    eras: string[];
    division?: 'all' | PlayerDivision;
    awardsOnly?: boolean;
  }
): Player[] => {
  const trimmed = query.trim();
  let results = trimmed ? fuse.search(trimmed).map((r) => r.item.player) : players;

  if (filters.division && filters.division !== 'all') {
    results = results.filter((p) => getPlayerDivision(p) === filters.division);
  }

  if (filters.awardsOnly) {
    results = results.filter((p) => Array.isArray(p.awards) && p.awards.length > 0);
  }

  if (filters.formats.length > 0) {
    results = results.filter((p) => filters.formats.some((f) => p.formats.includes(f)));
  }

  if (filters.roles.length > 0) {
    results = results.filter((p) => matchesRoleFilter(p.role, filters.roles));
  }

  if (filters.eras.length > 0) {
    results = results.filter((p) => filters.eras.some((e) => p.eraTags.includes(e)));
  }

  return results;
};

const PIONEER_TAGS = new Set(['1980s', '1990s', 'pre-2000 pioneers']);

export function resolveEraTagSlug(
  tag: string,
  eras: Array<{ slug: string; eraTags: string[] }>
): string | null {
  const normalized = tag.trim().toLowerCase();
  if (!normalized) return null;

  const directSlug = eras.find((e) => e.slug.toLowerCase() === normalized);
  if (directSlug) return directSlug.slug;

  const tagMatch = eras.find((e) =>
    e.eraTags.some((eraTag) => eraTag.trim().toLowerCase() === normalized)
  );
  if (tagMatch) return tagMatch.slug;

  if (PIONEER_TAGS.has(normalized)) {
    const pioneers = eras.find((e) => e.slug === 'pioneers');
    if (pioneers) return pioneers.slug;
  }

  return null;
}

export function resolveEraTagRoute(
  tag: string,
  eras: Array<{ slug: string; eraTags: string[] }>
): string {
  const matchedSlug = resolveEraTagSlug(tag, eras);
  if (matchedSlug) {
    return `/era/${matchedSlug}`;
  }

  const normalized = tag.trim().toLowerCase();
  if (normalized === "women's team") {
    return '/players?division=women';
  }
  if (normalized === 'domestic heroes') {
    return '/players?division=domestic';
  }

  return `/players?era=${encodeURIComponent(tag.trim())}`;
}

export type IntlFormatKey = 'test' | 'odi' | 't20i';

const FORMAT_BENCHMARKS: Record<
  'men' | 'women',
  Record<IntlFormatKey, { runs: number; wickets: number }>
> = {
  men: {
    test: { runs: 8000, wickets: 300 },
    odi: { runs: 9000, wickets: 350 },
    t20i: { runs: 3000, wickets: 200 },
  },
  women: {
    test: { runs: 2000, wickets: 100 },
    odi: { runs: 2000, wickets: 100 },
    t20i: { runs: 2500, wickets: 150 },
  },
};

export function getCareerBenchmark(
  format: IntlFormatKey,
  metric: 'runs' | 'wickets',
  division: PlayerDivision = 'men',
  currentValue = 0
): number {
  const tier = division === 'women' ? 'women' : 'men';
  const baseTarget = FORMAT_BENCHMARKS[tier][format][metric];
  if (currentValue <= baseTarget) return baseTarget;
  const step = metric === 'runs' ? 1000 : 50;
  return Math.ceil(currentValue / step) * step;
}

export function getHistoryYearsSpan(milestones: ReadonlyArray<{ date?: string }>): number {
  const years = milestones
    .map((m) => Number(m.date?.slice(0, 4)))
    .filter((y) => Number.isFinite(y) && y >= 1900);
  if (years.length < 2) return 30;
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);
  return Math.max(1, maxYear - minYear + 1);
}

export function getCanonicalDistrictKey(district?: string | null): string {
  const clean = (district || '').trim();
  if (!clean) return '';
  const geo = findDistrictGeo(clean);
  return geo ? geo.id.toLowerCase() : clean.toLowerCase();
}

export function getCanonicalDistrictDisplay(district?: string | null): string {
  const clean = (district || '').trim();
  if (!clean) return '';
  const geo = findDistrictGeo(clean);
  return geo ? geo.id : clean;
}

export type PlayerConnectionReason = 'milestone' | 'district' | 'eraRole' | 'era' | 'similar';

export interface ConnectedPlayerItem {
  player: Player;
  sameDistrict: boolean;
  sharedMilestoneIds: string[];
  sharedEraTags: string[];
  sameRoleCategory: boolean;
  primaryReason: PlayerConnectionReason;
  score: number;
}

export interface ConnectedPlayersBundle {
  sameDistrict: ConnectedPlayerItem[];
  teammatesAndSimilar: ConnectedPlayerItem[];
  combined: ConnectedPlayerItem[];
  totalSameDistrictCount: number;
}

function getCareerProminenceScore(player: Player): number {
  const agg = computeCareerDeeperStats(player.statsSummary);
  return agg.matches * 2 + Math.floor(agg.runs / 120) + agg.wickets * 1.5;
}

/**
 * Computes related cricketers for any player profile:
 * - Same-district Tigers (using canonical geo alias matching)
 * - Era teammates & similar Tigers (shared historic milestones, same division, shared eras, role, formats)
 * - Combined curated highlights list
 */
export function getConnectedPlayers(
  target: Player,
  allPlayers: Player[],
  milestones: ReadonlyArray<{ id: string; players: string[] }>,
  options: { maxDistrict?: number; maxTeammates?: number; maxCombined?: number } = {}
): ConnectedPlayersBundle {
  const maxDistrict = options.maxDistrict ?? 6;
  const maxTeammates = options.maxTeammates ?? 6;
  const maxCombined = options.maxCombined ?? 6;

  const targetDivision = getPlayerDivision(target);
  const targetRoleCategory = getPlayerRoleCategory(target.role);
  const targetDistrictKey = getCanonicalDistrictKey(target.district);
  const targetEraSet = new Set((target.eraTags || []).map((t) => t.trim().toLowerCase()));
  const targetFormatSet = new Set((target.formats || []).map((f) => f.trim().toLowerCase()));

  // Map other player IDs to shared historic milestone IDs
  const sharedMilestonesMap = new Map<string, string[]>();
  milestones.forEach((m) => {
    if (!Array.isArray(m.players) || !m.players.includes(target.id)) return;
    m.players.forEach((pid) => {
      if (pid === target.id) return;
      const list = sharedMilestonesMap.get(pid) || [];
      if (!list.includes(m.id)) list.push(m.id);
      sharedMilestonesMap.set(pid, list);
    });
  });

  const scored: ConnectedPlayerItem[] = [];

  allPlayers.forEach((candidate) => {
    if (candidate.id === target.id) return;

    const candDistrictKey = getCanonicalDistrictKey(candidate.district);
    const sameDistrict = Boolean(targetDistrictKey && candDistrictKey && targetDistrictKey === candDistrictKey);
    const sharedMilestoneIds = sharedMilestonesMap.get(candidate.id) || [];
    const candDivision = getPlayerDivision(candidate);
    const sameDivision = candDivision === targetDivision;
    const sameRoleCategory = getPlayerRoleCategory(candidate.role) === targetRoleCategory;

    const sharedEraTags = (candidate.eraTags || []).filter((tag) =>
      targetEraSet.has(tag.trim().toLowerCase())
    );
    const sharedFormatsCount = (candidate.formats || []).filter((f) =>
      targetFormatSet.has(f.trim().toLowerCase())
    ).length;

    let score = 0;
    if (sharedMilestoneIds.length > 0) score += 65 + Math.min(sharedMilestoneIds.length - 1, 3) * 20;
    if (sameDivision) score += 32;
    if (sameDistrict) score += 28;
    if (sharedEraTags.length > 0) score += Math.min(sharedEraTags.length, 3) * 18;
    if (sameRoleCategory) score += 14;
    if (sharedFormatsCount > 0) score += Math.min(sharedFormatsCount, 3) * 6;
    // Slight tie-break toward notable national careers (capped so relevance always wins)
    score += Math.min(getCareerProminenceScore(candidate) / 50, 12);

    let primaryReason: PlayerConnectionReason = 'similar';
    if (sharedMilestoneIds.length > 0) {
      primaryReason = 'milestone';
    } else if (sameDistrict) {
      primaryReason = 'district';
    } else if (sharedEraTags.length > 0 && sameRoleCategory) {
      primaryReason = 'eraRole';
    } else if (sharedEraTags.length > 0) {
      primaryReason = 'era';
    }

    scored.push({
      player: candidate,
      sameDistrict,
      sharedMilestoneIds,
      sharedEraTags,
      sameRoleCategory,
      primaryReason,
      score,
    });
  });

  const allSameDistrict = scored
    .filter((item) => item.sameDistrict)
    .sort((a, b) => {
      const divA = getPlayerDivision(a.player) === targetDivision ? 1 : 0;
      const divB = getPlayerDivision(b.player) === targetDivision ? 1 : 0;
      if (divB !== divA) return divB - divA;
      const promDiff = getCareerProminenceScore(b.player) - getCareerProminenceScore(a.player);
      if (Math.abs(promDiff) > 0.01) return promDiff;
      return b.score - a.score;
    });

  const teammatesAndSimilar = scored
    .filter(
      (item) =>
        item.sharedMilestoneIds.length > 0 ||
        item.sharedEraTags.length > 0 ||
        getPlayerDivision(item.player) === targetDivision
    )
    .sort((a, b) => {
      // Prioritize non-district teammates/similar slightly lower only if they lack milestones/era,
      // while keeping shared-milestone teammates at the very top
      if (b.sharedMilestoneIds.length !== a.sharedMilestoneIds.length) {
        return b.sharedMilestoneIds.length - a.sharedMilestoneIds.length;
      }
      return b.score - a.score;
    })
    .slice(0, maxTeammates);

  // Curated combined list: weave top milestone teammates + top same-district Tigers + similar era stars without duplicates
  const seen = new Set<string>();
  const combined: ConnectedPlayerItem[] = [];
  const pushUnique = (item: ConnectedPlayerItem) => {
    if (seen.has(item.player.id) || combined.length >= maxCombined) return;
    seen.add(item.player.id);
    combined.push(item);
  };

  // Up to 2 milestone teammates first
  teammatesAndSimilar
    .filter((item) => item.sharedMilestoneIds.length > 0)
    .slice(0, 2)
    .forEach(pushUnique);

  // Up to 2 same-district Tigers next
  allSameDistrict.slice(0, 2).forEach(pushUnique);

  // Fill remaining slots by overall score
  [...teammatesAndSimilar, ...allSameDistrict, ...scored.sort((a, b) => b.score - a.score)].forEach(
    pushUnique
  );

  return {
    sameDistrict: allSameDistrict.slice(0, maxDistrict),
    teammatesAndSimilar,
    combined,
    totalSameDistrictCount: allSameDistrict.length,
  };
}
