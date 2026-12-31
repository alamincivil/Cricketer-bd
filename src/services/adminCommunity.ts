import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { logAdminAction } from './auditLog';
import { fetchWithCache, invalidateCache, invalidateCacheByPrefix } from './firestoreCache';
import { recordFirestoreOp } from './firestoreMetrics';
import { TROPHY_BY_ID } from '../data/trophyCabinet';
import { JERSEY_BY_ID } from '../data/jerseys';
import { THRILLER_VAULT } from '../data/thrillers';
import { RIVALRY_DOSSIERS } from '../data/rivalries';
import { PARTNERSHIP_VAULT } from '../data/partnerships';
import { HONOR_VAULT } from '../data/honors';
import { TIGRESS_NOMINEES } from '../data/tigresses';
import { CRICKET_DEBATES } from '../data/debateArena';
import { UNBREAKABLE_RECORD_BALLOT } from '../data/recordsBook';
import { UPCOMING_BANGLADESH_FIXTURES } from '../data/fixturesSchedule';

export type PollCollectionKey =
  | 'trophyVotes'
  | 'jerseyVotes'
  | 'thrillerVotes'
  | 'rivalryVotes'
  | 'partnershipVotes'
  | 'honorVotes'
  | 'tigressVotes'
  | 'debateVotes'
  | 'recordVotes'
  | 'matchdayPredictions';

const ADMIN_COMMUNITY_TTL_MS = 3 * 60_000;
const ADMIN_POLLS_CACHE_KEY = 'admin_community_polls';
const ADMIN_ARCADE_CACHE_KEY = 'admin_community_arcade';
const ADMIN_QUIZ_CACHE_KEY = 'admin_community_quiz';
const ADMIN_DAILY_CACHE_KEY = 'admin_community_daily';

export interface PollDocRow {
  id: string;
  collectionName: PollCollectionKey;
  title: string;
  subtitle: string;
  totalVotes: number;
  breakdown: string;
  updatedAtMs: number;
}

export interface PollCollectionSummary {
  key: PollCollectionKey;
  label: string;
  description: string;
  totalVotes: number;
  rows: PollDocRow[];
}

export interface ArcadeScoreRow {
  id: string;
  displayName: string;
  gameMode: string;
  score: number;
  detail: string;
  createdAtMs: number;
}

export interface QuizLeaderboardRow {
  id: string;
  displayName: string;
  category: string;
  mode: string;
  score: number;
  total: number;
  pct: number;
  updatedAtMs: number;
}

export interface DailyChallengeStatRow {
  dateKey: string;
  totalPlays: number;
  totalSolves: number;
  fails: number;
  avgAttempts: number;
  updatedAtMs: number;
}

export const POLL_COLLECTIONS: Array<{
  key: PollCollectionKey;
  label: string;
  description: string;
}> = [
  {
    key: 'trophyVotes',
    label: 'Trophy Cabinet',
    description: 'Greatest Trophy & Greatest Banglawash polls (/cabinet)',
  },
  {
    key: 'jerseyVotes',
    label: 'Iconic Jerseys',
    description: 'All-Time & Modern Jersey votes (/jerseys)',
  },
  {
    key: 'thrillerVotes',
    label: 'Thrillers Vault',
    description: 'Hat-tricks & Last-Over Thrillers (/thrillers)',
  },
  {
    key: 'rivalryVotes',
    label: 'Rivalries Hub',
    description: 'Greatest Rivalry & Confidence Meter (/rivalries)',
  },
  {
    key: 'partnershipVotes',
    label: 'Partnerships Vault',
    description: 'All-Time Iconic Stands votes (/partnerships)',
  },
  {
    key: 'honorVotes',
    label: 'Honors Registry',
    description: 'Greatest Century & Five-Fer votes (/honors)',
  },
  {
    key: 'tigressVotes',
    label: 'Tigresses Hub',
    description: 'Greatest Tigress & Rising Star polls (/tigresses)',
  },
  {
    key: 'debateVotes',
    label: 'Debate Arena',
    description: 'Head-to-head debate battles (/debates)',
  },
  {
    key: 'recordVotes',
    label: 'Records Ballot',
    description: 'Unbreakable Bangladesh Record poll (/records)',
  },
  {
    key: 'matchdayPredictions',
    label: 'Matchday Predictor',
    description: 'Upcoming fixture winner & player polls (/fixtures)',
  },
];

const THRILLER_BY_ID = new Map(THRILLER_VAULT.map((t) => [t.id, t]));
const RIVALRY_BY_ID = new Map(RIVALRY_DOSSIERS.map((r) => [r.id, r]));
const PARTNERSHIP_BY_ID = new Map(PARTNERSHIP_VAULT.map((p) => [p.id, p]));
const HONOR_BY_ID = new Map(HONOR_VAULT.map((h) => [h.id, h]));
const TIGRESS_BY_ID = new Map(TIGRESS_NOMINEES.map((n) => [n.id, n]));
const DEBATE_BY_ID = new Map(CRICKET_DEBATES.map((d) => [d.id, d]));
const RECORD_BY_ID = new Map<string, (typeof UNBREAKABLE_RECORD_BALLOT)[number]>(
  UNBREAKABLE_RECORD_BALLOT.map((r) => [r.id, r])
);
const FIXTURE_BY_ID = new Map(UPCOMING_BANGLADESH_FIXTURES.map((f) => [f.id, f]));

function toNum(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : 0;
}

function toMs(v: unknown): number {
  if (v && typeof v === 'object' && 'toMillis' in v && typeof (v as { toMillis: () => number }).toMillis === 'function') {
    return (v as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function describePollDoc(
  collectionKey: PollCollectionKey,
  id: string,
  data: Record<string, unknown>,
  fixtureTitleMap: Map<string, string>
): Omit<PollDocRow, 'updatedAtMs'> {
  if (collectionKey === 'trophyVotes') {
    const tr = TROPHY_BY_ID.get(id);
    const votes = toNum(data.votes);
    return {
      id,
      collectionName: collectionKey,
      title: tr ? tr.titleEn : id,
      subtitle: tr ? `${tr.year} · ${tr.pollGroup === 'banglawash' ? 'Banglawash' : 'Global Trophy'}` : 'Trophy vote',
      totalVotes: votes,
      breakdown: `${votes} votes`,
    };
  }
  if (collectionKey === 'jerseyVotes') {
    const j = JERSEY_BY_ID.get(id);
    const votes = toNum(data.votes);
    return {
      id,
      collectionName: collectionKey,
      title: j ? j.titleEn : id,
      subtitle: j ? `${j.year} · ${j.pollGroup}` : 'Jersey vote',
      totalVotes: votes,
      breakdown: `${votes} votes`,
    };
  }
  if (collectionKey === 'thrillerVotes') {
    const th = THRILLER_BY_ID.get(id);
    const votes = toNum(data.votes);
    return {
      id,
      collectionName: collectionKey,
      title: th ? th.titleEn : id,
      subtitle: th ? `${th.heroNameEn} · ${th.yearEn}` : 'Thriller vote',
      totalVotes: votes,
      breakdown: `${votes} votes`,
    };
  }
  if (collectionKey === 'partnershipVotes') {
    const p = PARTNERSHIP_BY_ID.get(id);
    const votes = toNum(data.votes);
    return {
      id,
      collectionName: collectionKey,
      title: p ? p.titleEn : id,
      subtitle: p ? `${p.format} · ${p.headlineStatEn}` : 'Partnership vote',
      totalVotes: votes,
      breakdown: `${votes} votes`,
    };
  }
  if (collectionKey === 'honorVotes') {
    const h = HONOR_BY_ID.get(id);
    const votes = toNum(data.votes);
    return {
      id,
      collectionName: collectionKey,
      title: h ? `${h.playerNameEn}: ${h.figureEn}` : id,
      subtitle: h ? `${h.format} vs ${h.opponentEn}` : 'Honor vote',
      totalVotes: votes,
      breakdown: `${votes} votes`,
    };
  }
  if (collectionKey === 'tigressVotes') {
    const n = TIGRESS_BY_ID.get(id);
    const votes = toNum(data.votes);
    return {
      id,
      collectionName: collectionKey,
      title: n ? n.nameEn : id,
      subtitle: n ? `${n.pollGroup === 'rising' ? 'Rising Star' : 'Greatest Tigress'}` : 'Tigress vote',
      totalVotes: votes,
      breakdown: `${votes} votes`,
    };
  }
  if (collectionKey === 'recordVotes') {
    const r = RECORD_BY_ID.get(id);
    const votes = toNum(data.votes);
    return {
      id,
      collectionName: collectionKey,
      title: r ? r.titleEn : id,
      subtitle: r ? `${r.format} · ${r.figure}` : 'Record vote',
      totalVotes: votes,
      breakdown: `${votes} votes`,
    };
  }
  if (collectionKey === 'debateVotes') {
    const d = DEBATE_BY_ID.get(id);
    const sideA = toNum(data.sideAVotes);
    const sideB = toNum(data.sideBVotes);
    return {
      id,
      collectionName: collectionKey,
      title: d ? d.titleEn : id,
      subtitle: d ? `${d.sideA.nameEn} vs ${d.sideB.nameEn}` : 'Debate tally',
      totalVotes: sideA + sideB,
      breakdown: `Side A: ${sideA} · Side B: ${sideB}`,
    };
  }
  if (collectionKey === 'rivalryVotes') {
    const r = RIVALRY_BY_ID.get(id);
    const g = toNum(data.greatestVotes);
    const c = toNum(data.confidentVotes);
    const ca = toNum(data.cautiousVotes);
    return {
      id,
      collectionName: collectionKey,
      title: r ? r.rivalryTitleEn : id,
      subtitle: r ? `vs ${r.opponentEn}` : 'Rivalry poll',
      totalVotes: g + c + ca,
      breakdown: `Greatest: ${g} · Confident: ${c} · Cautious: ${ca}`,
    };
  }
  // matchdayPredictions
  const ban = toNum(data.banVotes);
  const opp = toNum(data.oppVotes);
  const draw = toNum(data.drawVotes);
  const s1 = toNum(data.star1Votes);
  const s2 = toNum(data.star2Votes);
  const s3 = toNum(data.star3Votes);
  const staticFix = FIXTURE_BY_ID.get(id);
  const label = fixtureTitleMap.get(id) || staticFix?.matchLabelEn || id;
  return {
    id,
    collectionName: collectionKey,
    title: label,
    subtitle: staticFix ? staticFix.seriesEn : 'Fixture prediction',
    totalVotes: ban + opp + draw + s1 + s2 + s3,
    breakdown: `BAN: ${ban} · OPP: ${opp} · Draw: ${draw} · Stars: ${s1}/${s2}/${s3}`,
  };
}

export async function fetchAllCommunityPolls(
  liveFixtures: Array<{ id: string; matchLabelEn: string }> = [],
  force = false
): Promise<PollCollectionSummary[]> {
  return fetchWithCache(
    ADMIN_POLLS_CACHE_KEY,
    async () => {
      const fixtureTitleMap = new Map(liveFixtures.map((f) => [f.id, f.matchLabelEn]));
      const results = await Promise.all(
        POLL_COLLECTIONS.map(async (meta): Promise<PollCollectionSummary> => {
          try {
            const snap = await getDocs(query(collection(db, meta.key), limit(40)));
            const rows = snap.docs
              .map((d) => {
                const raw = d.data() as Record<string, unknown>;
                const described = describePollDoc(meta.key, d.id, raw, fixtureTitleMap);
                return {
                  ...described,
                  updatedAtMs: toMs(raw.updatedAt),
                };
              })
              .sort((a, b) => b.totalVotes - a.totalVotes || b.updatedAtMs - a.updatedAtMs);

            const totalVotes = rows.reduce((sum, r) => sum + r.totalVotes, 0);
            return {
              ...meta,
              totalVotes,
              rows,
            };
          } catch (err) {
            console.warn(`[AdminCommunity] Could not load ${meta.key}:`, err);
            return {
              ...meta,
              totalVotes: 0,
              rows: [],
            };
          }
        })
      );
      const totalDocs = results.reduce((sum, r) => sum + r.rows.length, 0);
      recordFirestoreOp({
        component: 'AdminCommunity / Polls',
        category: 'Admin',
        op: 'read',
        count: totalDocs,
        detail: `${POLL_COLLECTIONS.length} poll collections`,
      });
      return results;
    },
    {
      ttlMs: ADMIN_COMMUNITY_TTL_MS,
      force,
      metricComponent: 'AdminCommunity / Polls',
      metricCategory: 'Admin',
      estimatedDocs: 80,
    }
  );
}

export async function fetchArcadeScoresAdmin(force = false): Promise<ArcadeScoreRow[]> {
  return fetchWithCache(
    ADMIN_ARCADE_CACHE_KEY,
    async () => {
      try {
        const snap = await getDocs(query(collection(db, 'arcadeScores'), limit(60)));
        recordFirestoreOp({
          component: 'AdminCommunity / Arcade',
          category: 'Admin',
          op: 'read',
          count: snap.docs.length,
          detail: 'arcadeScores (limit 60)',
        });
        return snap.docs
          .map((d) => {
            const raw = d.data() as Record<string, unknown>;
            return {
              id: d.id,
              displayName: String(raw.displayName || raw.playerName || 'Anonymous'),
              gameMode: String(raw.game || raw.mode || raw.gameMode || 'arcade'),
              score: toNum(raw.score),
              detail: raw.streak
                ? `Streak: ${toNum(raw.streak)}`
                : raw.total
                  ? `${toNum(raw.score)}/${toNum(raw.total)}`
                  : '',
              createdAtMs: toMs(raw.createdAt || raw.updatedAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs || b.score - a.score);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'arcadeScores');
      }
    },
    {
      ttlMs: ADMIN_COMMUNITY_TTL_MS,
      force,
      metricComponent: 'AdminCommunity / Arcade',
      metricCategory: 'Admin',
      estimatedDocs: 30,
    }
  );
}

export async function fetchQuizLeaderboardAdmin(force = false): Promise<QuizLeaderboardRow[]> {
  return fetchWithCache(
    ADMIN_QUIZ_CACHE_KEY,
    async () => {
      try {
        const snap = await getDocs(query(collection(db, 'quizLeaderboard'), limit(60)));
        recordFirestoreOp({
          component: 'AdminCommunity / Quiz',
          category: 'Admin',
          op: 'read',
          count: snap.docs.length,
          detail: 'quizLeaderboard (limit 60)',
        });
        return snap.docs
          .map((d) => {
            const raw = d.data() as Record<string, unknown>;
            return {
              id: d.id,
              displayName: String(raw.displayName || 'Fan'),
              category: String(raw.category || 'all'),
              mode: String(raw.mode || 'standard'),
              score: toNum(raw.score),
              total: toNum(raw.total),
              pct: toNum(raw.pct),
              updatedAtMs: toMs(raw.updatedAt || raw.createdAt),
            };
          })
          .sort((a, b) => b.updatedAtMs - a.updatedAtMs || b.pct - a.pct);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'quizLeaderboard');
      }
    },
    {
      ttlMs: ADMIN_COMMUNITY_TTL_MS,
      force,
      metricComponent: 'AdminCommunity / Quiz',
      metricCategory: 'Admin',
      estimatedDocs: 30,
    }
  );
}

export async function fetchDailyChallengeStatsAdmin(force = false): Promise<DailyChallengeStatRow[]> {
  return fetchWithCache(
    ADMIN_DAILY_CACHE_KEY,
    async () => {
      try {
        const snap = await getDocs(query(collection(db, 'dailyChallengeStats'), limit(30)));
        recordFirestoreOp({
          component: 'AdminCommunity / DailyStats',
          category: 'Admin',
          op: 'read',
          count: snap.docs.length,
          detail: 'dailyChallengeStats (limit 30)',
        });
        return snap.docs
          .map((d) => {
            const raw = d.data() as Record<string, unknown>;
            const totalSolves = toNum(raw.totalSolves);
            const totalAttemptsOnSolves = toNum(raw.totalAttemptsOnSolves);
            return {
              dateKey: d.id,
              totalPlays: toNum(raw.totalPlays),
              totalSolves,
              fails: toNum(raw.fails),
              avgAttempts: totalSolves > 0 ? totalAttemptsOnSolves / totalSolves : 0,
              updatedAtMs: toMs(raw.updatedAt),
            };
          })
          .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'dailyChallengeStats');
      }
    },
    {
      ttlMs: ADMIN_COMMUNITY_TTL_MS,
      force,
      metricComponent: 'AdminCommunity / DailyStats',
      metricCategory: 'Admin',
      estimatedDocs: 20,
    }
  );
}

export async function deleteCommunityDocument(
  collectionName:
    | PollCollectionKey
    | 'arcadeScores'
    | 'quizLeaderboard'
    | 'dailyChallengeStats',
  docId: string
): Promise<void> {
  const path = `${collectionName}/${docId}`;
  try {
    await deleteDoc(doc(db, collectionName, docId));
    recordFirestoreOp({
      component: 'AdminCommunity / Moderation',
      category: 'Admin',
      op: 'delete',
      count: 1,
      detail: path,
    });
    if (collectionName === 'arcadeScores') {
      invalidateCache(ADMIN_ARCADE_CACHE_KEY);
      invalidateCache('arcade_leaderboard_top60');
    } else if (collectionName === 'quizLeaderboard') {
      invalidateCache(ADMIN_QUIZ_CACHE_KEY);
    } else if (collectionName === 'dailyChallengeStats') {
      invalidateCache(ADMIN_DAILY_CACHE_KEY);
      invalidateCacheByPrefix('daily_challenge_stats_');
    } else {
      invalidateCache(ADMIN_POLLS_CACHE_KEY);
      invalidateCacheByPrefix('poll_');
    }
    void logAdminAction({
      action: 'moderate',
      resourceType: 'community',
      resourceId: docId,
      resourceLabel: collectionName,
      summary: `Moderated/deleted entry "${docId}" from ${collectionName}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
