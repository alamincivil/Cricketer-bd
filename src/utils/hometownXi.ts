import { Player } from '../types/player';
import {
  BANGLADESH_DIVISIONS,
  BangladeshDivisionId,
  findDistrictGeo,
} from '../data/bangladeshGeo';
import {
  computeCareerDeeperStats,
  getPlayerDivision,
  getPlayerRoleCategory,
} from '../services/players';

export type LeaderboardSortMetric = 'players' | 'runs' | 'wickets' | 'hundreds' | 'fiveWickets';

export interface RegionLeaderboardRow {
  id: string;
  nameEn: string;
  nameBn: string;
  divisionId?: BangladeshDivisionId;
  playerCount: number;
  menCount: number;
  womenCount: number;
  totalRuns: number;
  totalWickets: number;
  totalHundreds: number;
  totalFiveWickets: number;
  topStar: Player | null;
}

export interface HometownXiSquad {
  scope: 'district' | 'division';
  regionId: string;
  titleEn: string;
  titleBn: string;
  players: Player[];
  captainId: string | null;
  viceCaptainId: string | null;
  totals: {
    runs: number;
    wickets: number;
    hundreds: number;
    fiveWickets: number;
  };
  districtPoolCount: number;
  divisionPoolCount: number;
  isFullSquad: boolean;
}

function getImpactScore(player: Player): number {
  const agg = computeCareerDeeperStats(player.statsSummary);
  return agg.runs + agg.wickets * 24 + agg.matches * 5 + (player.featured ? 800 : 0);
}

function getRoleBucket(player: Player): 'batters' | 'wk' | 'all-rounders' | 'bowlers' {
  const cat = getPlayerRoleCategory(player.role);
  if (cat === 'Wicketkeeper Batsman') return 'wk';
  if (cat === 'All-rounder') return 'all-rounders';
  if (cat === 'Bowler') return 'bowlers';
  return 'batters';
}

function resolveDistrictId(player: Player): string | null {
  if (!player.district || !player.district.trim()) return null;
  const geo = findDistrictGeo(player.district);
  return geo ? geo.id : player.district.trim();
}

export function buildDistrictLeaderboard(allPlayers: Player[]): RegionLeaderboardRow[] {
  const map = new Map<
    string,
    {
      row: RegionLeaderboardRow;
      topScore: number;
    }
  >();

  for (const player of allPlayers) {
    const districtId = resolveDistrictId(player);
    if (!districtId) continue;

    const geo = findDistrictGeo(districtId);
    const agg = computeCareerDeeperStats(player.statsSummary);
    const div = getPlayerDivision(player);
    const score = getImpactScore(player);

    let entry = map.get(districtId);
    if (!entry) {
      entry = {
        row: {
          id: districtId,
          nameEn: geo ? geo.id : districtId,
          nameBn: geo ? geo.nameBn : districtId,
          divisionId: geo?.division,
          playerCount: 0,
          menCount: 0,
          womenCount: 0,
          totalRuns: 0,
          totalWickets: 0,
          totalHundreds: 0,
          totalFiveWickets: 0,
          topStar: null,
        },
        topScore: -1,
      };
      map.set(districtId, entry);
    }

    entry.row.playerCount += 1;
    if (div === 'women') entry.row.womenCount += 1;
    else if (div === 'men') entry.row.menCount += 1;
    entry.row.totalRuns += agg.runs;
    entry.row.totalWickets += agg.wickets;
    entry.row.totalHundreds += agg.hundreds;
    entry.row.totalFiveWickets += agg.fiveWickets;

    if (score > entry.topScore) {
      entry.topScore = score;
      entry.row.topStar = player;
    }
  }

  return Array.from(map.values()).map((e) => e.row);
}

export function buildDivisionLeaderboard(allPlayers: Player[]): RegionLeaderboardRow[] {
  const map = new Map<
    BangladeshDivisionId,
    {
      row: RegionLeaderboardRow;
      topScore: number;
    }
  >();

  for (const divMeta of BANGLADESH_DIVISIONS) {
    map.set(divMeta.id, {
      row: {
        id: divMeta.id,
        nameEn: divMeta.nameEn,
        nameBn: divMeta.nameBn,
        divisionId: divMeta.id,
        playerCount: 0,
        menCount: 0,
        womenCount: 0,
        totalRuns: 0,
        totalWickets: 0,
        totalHundreds: 0,
        totalFiveWickets: 0,
        topStar: null,
      },
      topScore: -1,
    });
  }

  for (const player of allPlayers) {
    const geo = player.district ? findDistrictGeo(player.district) : undefined;
    if (!geo) continue;
    const entry = map.get(geo.division);
    if (!entry) continue;

    const agg = computeCareerDeeperStats(player.statsSummary);
    const pDiv = getPlayerDivision(player);
    const score = getImpactScore(player);

    entry.row.playerCount += 1;
    if (pDiv === 'women') entry.row.womenCount += 1;
    else if (pDiv === 'men') entry.row.menCount += 1;
    entry.row.totalRuns += agg.runs;
    entry.row.totalWickets += agg.wickets;
    entry.row.totalHundreds += agg.hundreds;
    entry.row.totalFiveWickets += agg.fiveWickets;

    if (score > entry.topScore) {
      entry.topScore = score;
      entry.row.topStar = player;
    }
  }

  return Array.from(map.values()).map((e) => e.row);
}

export function sortRegionLeaderboard(
  rows: RegionLeaderboardRow[],
  metric: LeaderboardSortMetric
): RegionLeaderboardRow[] {
  return [...rows].sort((a, b) => {
    switch (metric) {
      case 'runs':
        return b.totalRuns - a.totalRuns || b.playerCount - a.playerCount;
      case 'wickets':
        return b.totalWickets - a.totalWickets || b.playerCount - a.playerCount;
      case 'hundreds':
        return b.totalHundreds - a.totalHundreds || b.totalRuns - a.totalRuns;
      case 'fiveWickets':
        return b.totalFiveWickets - a.totalFiveWickets || b.totalWickets - a.totalWickets;
      default:
        return b.playerCount - a.playerCount || b.totalRuns - a.totalRuns;
    }
  });
}

export function getRegionMetricValue(
  row: RegionLeaderboardRow,
  metric: LeaderboardSortMetric
): number {
  switch (metric) {
    case 'runs':
      return row.totalRuns;
    case 'wickets':
      return row.totalWickets;
    case 'hundreds':
      return row.totalHundreds;
    case 'fiveWickets':
      return row.totalFiveWickets;
    default:
      return row.playerCount;
  }
}

function selectBalancedXi(pool: Player[]): Player[] {
  const sorted = [...pool].sort((a, b) => getImpactScore(b) - getImpactScore(a));
  const selectedIds = new Set<string>();
  const picks: Player[] = [];

  const take = (bucket: 'batters' | 'wk' | 'all-rounders' | 'bowlers', target: number) => {
    let count = picks.filter((p) => getRoleBucket(p) === bucket).length;
    for (const candidate of sorted) {
      if (picks.length >= 11 || count >= target) break;
      if (selectedIds.has(candidate.id)) continue;
      if (getRoleBucket(candidate) !== bucket) continue;
      selectedIds.add(candidate.id);
      picks.push(candidate);
      count += 1;
    }
  };

  // Ideal balanced cricket XI: 4 Batters, 1 WK, 2 All-rounders, 4 Bowlers
  take('batters', 4);
  take('wk', 1);
  take('all-rounders', 2);
  take('bowlers', 4);

  // Fill remaining slots with highest-impact players from pool
  for (const candidate of sorted) {
    if (picks.length >= 11) break;
    if (!selectedIds.has(candidate.id)) {
      selectedIds.add(candidate.id);
      picks.push(candidate);
    }
  }

  // Order into natural batting order
  return [
    ...picks.filter((p) => getRoleBucket(p) === 'batters'),
    ...picks.filter((p) => getRoleBucket(p) === 'wk'),
    ...picks.filter((p) => getRoleBucket(p) === 'all-rounders'),
    ...picks.filter((p) => getRoleBucket(p) === 'bowlers'),
  ].slice(0, 11);
}

export function buildHometownXi(
  allPlayers: Player[],
  selectedDistrict: string,
  requestedScope: 'district' | 'division'
): HometownXiSquad {
  const geo = findDistrictGeo(selectedDistrict);
  const canonicalId = geo ? geo.id : selectedDistrict;
  const divisionMeta = geo
    ? BANGLADESH_DIVISIONS.find((d) => d.id === geo.division) || null
    : null;

  const districtPlayers = allPlayers.filter((p) => resolveDistrictId(p) === canonicalId);
  const divisionPlayers = geo
    ? allPlayers.filter((p) => findDistrictGeo(p.district || '')?.division === geo.division)
    : districtPlayers;

  const activeScope: 'district' | 'division' =
    requestedScope === 'division' && geo ? 'division' : 'district';
  const sourcePool = activeScope === 'division' ? divisionPlayers : districtPlayers;
  const squad = selectBalancedXi(sourcePool);

  const totals = squad.reduce(
    (acc, p) => {
      const agg = computeCareerDeeperStats(p.statsSummary);
      return {
        runs: acc.runs + agg.runs,
        wickets: acc.wickets + agg.wickets,
        hundreds: acc.hundreds + agg.hundreds,
        fiveWickets: acc.fiveWickets + agg.fiveWickets,
      };
    },
    { runs: 0, wickets: 0, hundreds: 0, fiveWickets: 0 }
  );

  // Pick highest-impact player as captain, second highest as vice-captain
  const impactOrdered = [...squad].sort((a, b) => getImpactScore(b) - getImpactScore(a));
  const captainId = impactOrdered[0]?.id || null;
  const viceCaptainId = impactOrdered[1]?.id || null;

  const districtNameEn = geo ? geo.id : canonicalId;
  const districtNameBn = geo ? geo.nameBn : canonicalId;

  const titleEn =
    activeScope === 'division' && divisionMeta
      ? `${divisionMeta.nameEn} Division XI`
      : `${districtNameEn} Hometown XI`;
  const titleBn =
    activeScope === 'division' && divisionMeta
      ? `${divisionMeta.nameBn} বিভাগীয় একাদশ`
      : `${districtNameBn} সেরা একাদশ`;

  return {
    scope: activeScope,
    regionId: activeScope === 'division' && divisionMeta ? divisionMeta.id : canonicalId,
    titleEn,
    titleBn,
    players: squad,
    captainId,
    viceCaptainId,
    totals,
    districtPoolCount: districtPlayers.length,
    divisionPoolCount: divisionPlayers.length,
    isFullSquad: squad.length === 11,
  };
}
