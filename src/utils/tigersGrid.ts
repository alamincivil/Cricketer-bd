import { Player } from '../types/player';
import { getLocalDateKey } from './cricketMiniGames';

export type GridCriterionId =
  | 'all_rounder'
  | 'batter'
  | 'bowler_or_spin'
  | 'test_cap'
  | 'odi_cap'
  | 't20i_cap'
  | 'women'
  | 'dhaka'
  | 'chittagong'
  | 'khulna'
  | 'non_dhaka'
  | 'era_1990s'
  | 'era_2000s'
  | 'era_2010s'
  | 'era_2020s'
  | 'era_legends'
  | 'era_u19'
  | 'has_100'
  | 'has_5w'
  | 'runs_1000'
  | 'wkts_50'
  | 'matches_50'
  | 'all_3_formats';

export interface GridCriterionDef {
  id: GridCriterionId;
  labelEn: string;
  labelBn: string;
  hintEn: string;
  hintBn: string;
  test: (player: Player) => boolean;
}

export const GRID_CRITERIA: Record<GridCriterionId, GridCriterionDef> = {
  all_rounder: {
    id: 'all_rounder',
    labelEn: 'All-rounder',
    labelBn: 'অলরাউন্ডার',
    hintEn: 'Listed as an all-rounder',
    hintBn: 'অলরাউন্ডার হিসেবে তালিকাভুক্ত',
    test: (p) => p.role.toLowerCase().includes('all-rounder'),
  },
  batter: {
    id: 'batter',
    labelEn: 'Batter / Keeper',
    labelBn: 'ব্যাটার / কিপার',
    hintEn: 'Primary batter or wicketkeeper-batter',
    hintBn: 'ব্যাটার বা উইকেটকিপার-ব্যাটার',
    test: (p) => p.role.toLowerCase().includes('batsman'),
  },
  bowler_or_spin: {
    id: 'bowler_or_spin',
    labelEn: 'Bowler / Spinner',
    labelBn: 'বোলার / স্পিনার',
    hintEn: 'Pace or spin specialist bowler',
    hintBn: 'পেস বা স্পিন বিশেষজ্ঞ বোলার',
    test: (p) => /bowler|spinner/i.test(p.role),
  },
  test_cap: {
    id: 'test_cap',
    labelEn: 'Test Cap',
    labelBn: 'টেস্ট ক্যাপ',
    hintEn: 'Played international Test cricket',
    hintBn: 'আন্তর্জাতিক টেস্ট ক্রিকেট খেলেছেন',
    test: (p) => (p.formats || []).includes('Test'),
  },
  odi_cap: {
    id: 'odi_cap',
    labelEn: 'ODI Cap',
    labelBn: 'ওয়ানডে ক্যাপ',
    hintEn: 'Played international ODI cricket',
    hintBn: 'আন্তর্জাতিক ওয়ানডে ক্রিকেট খেলেছেন',
    test: (p) => (p.formats || []).includes('ODI'),
  },
  t20i_cap: {
    id: 't20i_cap',
    labelEn: 'T20I Cap',
    labelBn: 'টি-টোয়েন্টি ক্যাপ',
    hintEn: 'Played international T20I cricket',
    hintBn: 'আন্তর্জাতিক টি-টোয়েন্টি খেলেছেন',
    test: (p) => (p.formats || []).includes('T20I'),
  },
  women: {
    id: 'women',
    labelEn: 'Tigresses',
    labelBn: 'টাইগ্রেস',
    hintEn: 'Bangladesh Women’s national team',
    hintBn: 'বাংলাদেশ নারী জাতীয় দল',
    test: (p) =>
      p.division === 'women' || (p.eraTags || []).includes("Women's Team"),
  },
  dhaka: {
    id: 'dhaka',
    labelEn: 'Dhaka',
    labelBn: 'ঢাকা',
    hintEn: 'Home district: Dhaka',
    hintBn: 'নিজ জেলা: ঢাকা',
    test: (p) => p.district === 'Dhaka',
  },
  chittagong: {
    id: 'chittagong',
    labelEn: 'Chattogram',
    labelBn: 'চট্টগ্রাম',
    hintEn: 'Home district: Chittagong / Chattogram',
    hintBn: 'নিজ জেলা: চট্টগ্রাম',
    test: (p) => p.district === 'Chittagong',
  },
  khulna: {
    id: 'khulna',
    labelEn: 'Khulna',
    labelBn: 'খুলনা',
    hintEn: 'Home district: Khulna',
    hintBn: 'নিজ জেলা: খুলনা',
    test: (p) => p.district === 'Khulna',
  },
  non_dhaka: {
    id: 'non_dhaka',
    labelEn: 'Outside Dhaka',
    labelBn: 'ঢাকার বাইরে',
    hintEn: 'Any home district outside Dhaka',
    hintBn: 'ঢাকার বাইরের যেকোনো জেলা',
    test: (p) => Boolean(p.district) && p.district !== 'Dhaka',
  },
  era_1990s: {
    id: 'era_1990s',
    labelEn: '1990s Era',
    labelBn: '১৯৯০-এর দশক',
    hintEn: 'Tagged in the 1990s era',
    hintBn: '১৯৯০-এর দশকের খেলোয়াড়',
    test: (p) => (p.eraTags || []).includes('1990s'),
  },
  era_2000s: {
    id: 'era_2000s',
    labelEn: '2000s Era',
    labelBn: '২০০০-এর দশক',
    hintEn: 'Tagged in the 2000s era',
    hintBn: '২০০০-এর দশকের খেলোয়াড়',
    test: (p) => (p.eraTags || []).includes('2000s'),
  },
  era_2010s: {
    id: 'era_2010s',
    labelEn: '2010s Era',
    labelBn: '২০১০-এর দশক',
    hintEn: 'Tagged in the 2010s era',
    hintBn: '২০১০-এর দশকের খেলোয়াড়',
    test: (p) => (p.eraTags || []).includes('2010s'),
  },
  era_2020s: {
    id: 'era_2020s',
    labelEn: '2020s Era',
    labelBn: '২০২০-এর দশক',
    hintEn: 'Tagged in the 2020s era',
    hintBn: '২০২০-এর দশকের খেলোয়াড়',
    test: (p) => (p.eraTags || []).includes('2020s'),
  },
  era_legends: {
    id: 'era_legends',
    labelEn: 'Legends',
    labelBn: 'কিংবদন্তি',
    hintEn: 'Tagged as a Bangladesh Legend',
    hintBn: 'বাংলাদেশের কিংবদন্তি হিসেবে চিহ্নিত',
    test: (p) => (p.eraTags || []).includes('Legends'),
  },
  era_u19: {
    id: 'era_u19',
    labelEn: 'U19 Legends',
    labelBn: 'অনূর্ধ্ব-১৯ তারকা',
    hintEn: 'U19 World Cup standout / graduate',
    hintBn: 'অনূর্ধ্ব-১৯ বিশ্বকাপ তারকা',
    test: (p) => (p.eraTags || []).includes('U19 Legends'),
  },
  has_100: {
    id: 'has_100',
    labelEn: '1+ Int’l 100',
    labelBn: '১+ সেঞ্চুরি',
    hintEn: 'Scored at least one international century',
    hintBn: 'কমপক্ষে একটি আন্তর্জাতিক সেঞ্চুরি আছে',
    test: (p) =>
      (p.statsSummary?.test?.hundreds || 0) +
        (p.statsSummary?.odi?.hundreds || 0) +
        (p.statsSummary?.t20i?.hundreds || 0) >=
      1,
  },
  has_5w: {
    id: 'has_5w',
    labelEn: '1+ Five-for',
    labelBn: '১+ পাঁচ উইকেট',
    hintEn: 'Took a 5-wicket haul internationally',
    hintBn: 'আন্তর্জাতিক ক্রিকেটে ইনিংসে ৫ উইকেট নিয়েছেন',
    test: (p) =>
      (p.statsSummary?.test?.fiveWickets || 0) +
        (p.statsSummary?.odi?.fiveWickets || 0) +
        (p.statsSummary?.t20i?.fiveWickets || 0) >=
      1,
  },
  runs_1000: {
    id: 'runs_1000',
    labelEn: '1,000+ Runs',
    labelBn: '১,০০০+ রান',
    hintEn: '1,000+ combined international runs',
    hintBn: 'সম্মিলিত ১,০০০+ আন্তর্জাতিক রান',
    test: (p) =>
      (p.statsSummary?.test?.runs || 0) +
        (p.statsSummary?.odi?.runs || 0) +
        (p.statsSummary?.t20i?.runs || 0) >=
      1000,
  },
  wkts_50: {
    id: 'wkts_50',
    labelEn: '50+ Wickets',
    labelBn: '৫০+ উইকেট',
    hintEn: '50+ combined international wickets',
    hintBn: 'সম্মিলিত ৫০+ আন্তর্জাতিক উইকেট',
    test: (p) =>
      (p.statsSummary?.test?.wickets || 0) +
        (p.statsSummary?.odi?.wickets || 0) +
        (p.statsSummary?.t20i?.wickets || 0) >=
      50,
  },
  matches_50: {
    id: 'matches_50',
    labelEn: '50+ Matches',
    labelBn: '৫০+ ম্যাচ',
    hintEn: '50+ combined international appearances',
    hintBn: 'সম্মিলিত ৫০+ আন্তর্জাতিক ম্যাচ',
    test: (p) =>
      (p.statsSummary?.test?.matches || 0) +
        (p.statsSummary?.odi?.matches || 0) +
        (p.statsSummary?.t20i?.matches || 0) >=
      50,
  },
  all_3_formats: {
    id: 'all_3_formats',
    labelEn: 'All 3 Formats',
    labelBn: 'তিন ফরম্যাট',
    hintEn: 'Capped in Test, ODI, and T20I',
    hintBn: 'টেস্ট, ওয়ানডে ও টি-টোয়েন্টি তিন ফরম্যাটে খেলেছেন',
    test: (p) => ['Test', 'ODI', 'T20I'].every((f) => (p.formats || []).includes(f)),
  },
};

export interface TigersGridBoard {
  id: string;
  titleEn: string;
  titleBn: string;
  rows: [GridCriterionId, GridCriterionId, GridCriterionId];
  cols: [GridCriterionId, GridCriterionId, GridCriterionId];
}

// All 7 boards are programmatically verified solvable with 9 unique players from players.json
export const TIGERS_GRID_BOARDS: TigersGridBoard[] = [
  {
    id: 'classic-roles',
    titleEn: 'Classic Formats × Roles',
    titleBn: 'ফরম্যাট × ভূমিকা',
    rows: ['test_cap', 'odi_cap', 't20i_cap'],
    cols: ['batter', 'all_rounder', 'bowler_or_spin'],
  },
  {
    id: 'divisions-eras',
    titleEn: 'Eras × Origin & Strike',
    titleBn: 'যুগ × জেলা ও ৫ উইকেট',
    rows: ['era_2000s', 'era_2010s', 'era_2020s'],
    cols: ['dhaka', 'non_dhaka', 'has_5w'],
  },
  {
    id: 'district-pride',
    titleEn: 'Districts × Formats',
    titleBn: 'জেলা × ফরম্যাট',
    rows: ['dhaka', 'khulna', 'chittagong'],
    cols: ['test_cap', 'odi_cap', 't20i_cap'],
  },
  {
    id: 'milestone-club',
    titleEn: 'Milestones × Decades',
    titleBn: 'মাইলফলক × দশক',
    rows: ['runs_1000', 'wkts_50', 'all_3_formats'],
    cols: ['era_2000s', 'era_2010s', 'era_2020s'],
  },
  {
    id: 'tigresses-and-men',
    titleEn: 'Tigresses, Legends & U19',
    titleBn: 'টাইগ্রেস, কিংবদন্তি ও অনূর্ধ্ব-১৯',
    rows: ['women', 'era_legends', 'era_u19'],
    cols: ['batter', 'all_rounder', 'bowler_or_spin'],
  },
  {
    id: 'legends-matrix',
    titleEn: 'Centuries, 5-Fers & Veterans',
    titleBn: 'সেঞ্চুরি, ৫ উইকেট ও অভিজ্ঞ',
    rows: ['has_100', 'has_5w', 'matches_50'],
    cols: ['dhaka', 'non_dhaka', 'era_2010s'],
  },
  {
    id: 'format-stars',
    titleEn: 'Pioneers & Multi-Format Stars',
    titleBn: 'অগ্রদূত ও তিন ফরম্যাটের তারকা',
    rows: ['test_cap', 'all_3_formats', 'era_1990s'],
    cols: ['dhaka', 'non_dhaka', 'era_legends'],
  },
];

export const MAX_GRID_GUESSES = 9;

export function getDailyGridBoard(): TigersGridBoard {
  const key = getLocalDateKey();
  const [y, m, d] = key.split('-').map((n) => Number(n) || 0);
  const seed = Math.floor(Date.UTC(y, Math.max(0, m - 1), Math.max(1, d)) / 86400000);
  const idx = Math.abs(seed) % TIGERS_GRID_BOARDS.length;
  return TIGERS_GRID_BOARDS[idx];
}

export function getCellMatches(
  players: Player[],
  rowId: GridCriterionId,
  colId: GridCriterionId
): Player[] {
  const rTest = GRID_CRITERIA[rowId].test;
  const cTest = GRID_CRITERIA[colId].test;
  return players.filter((p) => rTest(p) && cTest(p));
}

export function evaluateGridPick(
  player: Player,
  rowId: GridCriterionId,
  colId: GridCriterionId
): boolean {
  return GRID_CRITERIA[rowId].test(player) && GRID_CRITERIA[colId].test(player);
}

/**
 * Rarity-informed score for a correct cell placement (100–220 pts).
 * Fewer matching players in the archive = higher reward!
 */
export function computeCellPoints(matchCount: number): number {
  if (matchCount <= 5) return 200;
  if (matchCount <= 10) return 160;
  if (matchCount <= 20) return 130;
  return 100;
}

export function computeGridFinalScore(params: {
  correctPointsSum: number;
  correctCount: number;
  remainingGuesses: number;
}): number {
  const immaculateBonus = params.correctCount === 9 ? 300 : 0;
  const efficiencyBonus = params.correctCount === 9 ? params.remainingGuesses * 50 : 0;
  return params.correctPointsSum + immaculateBonus + efficiencyBonus;
}

export interface TigersGridLocalStats {
  bestScore: number;
  immaculateCount: number;
  gamesPlayed: number;
  totalCorrectCells: number;
}

const GRID_STATS_KEY = 'cricketer_bd_tigers_grid_v1';

export function loadTigersGridStats(): TigersGridLocalStats {
  if (typeof window === 'undefined') {
    return { bestScore: 0, immaculateCount: 0, gamesPlayed: 0, totalCorrectCells: 0 };
  }
  try {
    const raw = window.localStorage.getItem(GRID_STATS_KEY);
    if (!raw) return { bestScore: 0, immaculateCount: 0, gamesPlayed: 0, totalCorrectCells: 0 };
    const parsed = JSON.parse(raw) as Partial<TigersGridLocalStats>;
    return {
      bestScore: typeof parsed.bestScore === 'number' && parsed.bestScore >= 0 ? Math.round(parsed.bestScore) : 0,
      immaculateCount:
        typeof parsed.immaculateCount === 'number' && parsed.immaculateCount >= 0
          ? Math.round(parsed.immaculateCount)
          : 0,
      gamesPlayed:
        typeof parsed.gamesPlayed === 'number' && parsed.gamesPlayed >= 0 ? Math.round(parsed.gamesPlayed) : 0,
      totalCorrectCells:
        typeof parsed.totalCorrectCells === 'number' && parsed.totalCorrectCells >= 0
          ? Math.round(parsed.totalCorrectCells)
          : 0,
    };
  } catch {
    return { bestScore: 0, immaculateCount: 0, gamesPlayed: 0, totalCorrectCells: 0 };
  }
}

export function recordTigersGridFinish(params: {
  score: number;
  correctCount: number;
}): TigersGridLocalStats {
  const prev = loadTigersGridStats();
  const next: TigersGridLocalStats = {
    bestScore: Math.max(prev.bestScore, Math.round(params.score)),
    immaculateCount: prev.immaculateCount + (params.correctCount === 9 ? 1 : 0),
    gamesPlayed: prev.gamesPlayed + 1,
    totalCorrectCells: prev.totalCorrectCells + Math.max(0, Math.min(9, params.correctCount)),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(GRID_STATS_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }
  return next;
}
