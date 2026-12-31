import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Player } from '../types/player';
import { setPlayersCache } from '../services/players';
import { recordFirestoreOp } from '../services/firestoreMetrics';
import {
  CaptainRecord,
  EraRecord,
  MilestoneRecord,
  fetchAllFirestoreCollections,
  getCatalogMeta,
} from '../services/firestoreData';
import { QuizQuestionItem, DEFAULT_QUIZ_QUESTIONS } from '../data/defaultQuiz';
import { TOURNAMENT_CAMPAIGNS, TournamentCampaign } from '../data/tournaments';
import {
  BangladeshFixture,
  UPCOMING_BANGLADESH_FIXTURES,
} from '../data/fixturesSchedule';
import { TROPHY_ENTRIES, TrophyEntry } from '../data/trophyCabinet';
import { HISTORIC_MATCHES, HistoricMatch } from '../data/historicMatches';
import { CRICKET_DEBATES, CricketDebate } from '../data/debateArena';
import playersJson from '../data/players.json';
import captainsJson from '../data/captains.json';
import erasJson from '../data/eras.json';
import milestonesJson from '../data/milestones.json';

const CACHE_STORAGE_KEY = 'cricketer_bd_catalog_v1';
const META_CHECK_STORAGE_KEY = 'cricketer_bd_catalog_meta_checked_v1';
const META_CHECK_TTL_MS = 30 * 60 * 1000; // 30 minutes

function readLastMetaCheckAt(): number {
  try {
    const raw = localStorage.getItem(META_CHECK_STORAGE_KEY);
    const ts = raw ? Number(raw) : 0;
    return Number.isFinite(ts) && ts > 0 ? ts : 0;
  } catch {
    return 0;
  }
}

function writeLastMetaCheckAt(ts: number): void {
  try {
    localStorage.setItem(META_CHECK_STORAGE_KEY, String(ts));
  } catch {
    // ignore storage errors
  }
}

function mergeById<T extends { id: string }>(defaults: T[], overrides?: T[]): T[] {
  if (!Array.isArray(overrides) || overrides.length === 0) return defaults;
  const overrideMap = new Map(overrides.map((item) => [item.id, item]));
  const merged = defaults.map((item) => overrideMap.get(item.id) ?? item);
  const defaultIds = new Set(defaults.map((item) => item.id));
  const extras = overrides.filter((item) => !defaultIds.has(item.id));
  return [...extras, ...merged];
}

interface CachedCatalog {
  version: number;
  savedAt: number;
  players: Player[];
  captains: CaptainRecord[];
  eras: EraRecord[];
  milestones: MilestoneRecord[];
  tournaments?: TournamentCampaign[];
  fixtures?: BangladeshFixture[];
  trophies?: TrophyEntry[];
  historicMatches?: HistoricMatch[];
  debates?: CricketDebate[];
  quizQuestions: QuizQuestionItem[];
}

interface DataContextValue {
  players: Player[];
  allPlayers: Player[];
  captains: CaptainRecord[];
  eras: EraRecord[];
  milestones: MilestoneRecord[];
  tournaments: TournamentCampaign[];
  tournamentsLiveCount: number;
  fixtures: BangladeshFixture[];
  fixturesLiveCount: number;
  trophies: TrophyEntry[];
  trophyLiveIds: string[];
  historicMatches: HistoricMatch[];
  historicMatchLiveIds: string[];
  debates: CricketDebate[];
  debateLiveIds: string[];
  quizQuestions: QuizQuestionItem[];
  loading: boolean;
  dataSource: 'static-fallback' | 'firestore-live' | 'firestore-cache';
  catalogVersion: number;
  lastSyncedAt: number | null;
  catalogError: string | null;
  refreshCatalog: (forceFetch?: boolean) => Promise<void>;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

const fallbackPlayers = playersJson as Player[];
const fallbackCaptains = captainsJson as CaptainRecord[];
const fallbackEras = erasJson as EraRecord[];
const fallbackMilestones = milestonesJson as MilestoneRecord[];

function readCachedCatalog(): CachedCatalog | null {
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedCatalog;
    if (Array.isArray(parsed.players) && parsed.players.length > 0) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const initialCache = readCachedCatalog();
  const initialAllPlayers = initialCache?.players?.length ? initialCache.players : fallbackPlayers;

  const [allPlayers, setAllPlayers] = useState<Player[]>(initialAllPlayers);
  const [players, setPlayers] = useState<Player[]>(
    initialAllPlayers.filter((p) => p.status !== 'draft')
  );
  const [captains, setCaptains] = useState<CaptainRecord[]>(
    initialCache?.captains?.length ? initialCache.captains : fallbackCaptains
  );
  const [eras, setEras] = useState<EraRecord[]>(
    initialCache?.eras?.length ? initialCache.eras : fallbackEras
  );
  const [milestones, setMilestones] = useState<MilestoneRecord[]>(
    initialCache?.milestones?.length ? initialCache.milestones : fallbackMilestones
  );
  const [tournaments, setTournaments] = useState<TournamentCampaign[]>(
    initialCache?.tournaments?.length ? initialCache.tournaments : TOURNAMENT_CAMPAIGNS
  );
  const [tournamentsLiveCount, setTournamentsLiveCount] = useState<number>(
    initialCache?.tournaments?.length ?? 0
  );
  const [fixtures, setFixtures] = useState<BangladeshFixture[]>(
    initialCache?.fixtures?.length
      ? [...initialCache.fixtures].sort(
          (a, b) => new Date(a.startTimeIso).getTime() - new Date(b.startTimeIso).getTime()
        )
      : UPCOMING_BANGLADESH_FIXTURES
  );
  const [fixturesLiveCount, setFixturesLiveCount] = useState<number>(
    initialCache?.fixtures?.length ?? 0
  );
  const [trophies, setTrophies] = useState<TrophyEntry[]>(() =>
    mergeById(TROPHY_ENTRIES, initialCache?.trophies)
  );
  const [trophyLiveIds, setTrophyLiveIds] = useState<string[]>(
    () => (initialCache?.trophies || []).map((t) => t.id)
  );
  const [historicMatches, setHistoricMatches] = useState<HistoricMatch[]>(() =>
    mergeById(HISTORIC_MATCHES, initialCache?.historicMatches)
  );
  const [historicMatchLiveIds, setHistoricMatchLiveIds] = useState<string[]>(
    () => (initialCache?.historicMatches || []).map((m) => m.id)
  );
  const [debates, setDebates] = useState<CricketDebate[]>(() =>
    mergeById(CRICKET_DEBATES, initialCache?.debates)
  );
  const [debateLiveIds, setDebateLiveIds] = useState<string[]>(
    () => (initialCache?.debates || []).map((d) => d.id)
  );
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestionItem[]>(
    initialCache?.quizQuestions?.length ? initialCache.quizQuestions : DEFAULT_QUIZ_QUESTIONS
  );
  const [loading, setLoading] = useState(true);
  const [dataSource, setDataSource] = useState<'static-fallback' | 'firestore-live' | 'firestore-cache'>(
    initialCache ? 'firestore-cache' : 'static-fallback'
  );
  const [catalogVersion, setCatalogVersion] = useState(initialCache?.version ?? 0);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(initialCache?.savedAt ?? null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const refreshInFlightRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    setPlayersCache(initialAllPlayers.filter((p) => p.status !== 'draft'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyCatalogState = useCallback(
    (
      next: {
        players: Player[];
        captains: CaptainRecord[];
        eras: EraRecord[];
        milestones: MilestoneRecord[];
        tournaments?: TournamentCampaign[];
        fixtures?: BangladeshFixture[];
        trophies?: TrophyEntry[];
        historicMatches?: HistoricMatch[];
        debates?: CricketDebate[];
        quizQuestions: QuizQuestionItem[];
      },
      source: 'static-fallback' | 'firestore-live' | 'firestore-cache',
      version: number,
      syncedAt: number | null
    ) => {
      const allPList = next.players.length > 0 ? next.players : fallbackPlayers;
      const publishedPList = allPList.filter((p) => p.status !== 'draft');
      const cList = next.captains.length > 0 ? next.captains : fallbackCaptains;
      const eList = next.eras.length > 0 ? next.eras : fallbackEras;
      const mList = next.milestones.length > 0 ? next.milestones : fallbackMilestones;
      const rawTList = Array.isArray(next.tournaments) ? next.tournaments : [];
      const tList = rawTList.length > 0 ? rawTList : TOURNAMENT_CAMPAIGNS;
      const rawFList = Array.isArray(next.fixtures) ? next.fixtures : [];
      const fList =
        rawFList.length > 0
          ? [...rawFList].sort(
              (a, b) =>
                new Date(a.startTimeIso).getTime() - new Date(b.startTimeIso).getTime()
            )
          : UPCOMING_BANGLADESH_FIXTURES;
      const rawTrophies = Array.isArray(next.trophies) ? next.trophies : [];
      const rawMatches = Array.isArray(next.historicMatches) ? next.historicMatches : [];
      const rawDebates = Array.isArray(next.debates) ? next.debates : [];
      const qList = next.quizQuestions.length > 0 ? next.quizQuestions : DEFAULT_QUIZ_QUESTIONS;

      setPlayersCache(publishedPList);
      setAllPlayers(allPList);
      setPlayers(publishedPList);
      setCaptains(cList);
      setEras(eList);
      setMilestones(mList);
      setTournaments(tList);
      setTournamentsLiveCount(rawTList.length);
      setFixtures(fList);
      setFixturesLiveCount(rawFList.length);
      setTrophies(mergeById(TROPHY_ENTRIES, rawTrophies));
      setTrophyLiveIds(rawTrophies.map((t) => t.id));
      setHistoricMatches(mergeById(HISTORIC_MATCHES, rawMatches));
      setHistoricMatchLiveIds(rawMatches.map((m) => m.id));
      setDebates(mergeById(CRICKET_DEBATES, rawDebates));
      setDebateLiveIds(rawDebates.map((d) => d.id));
      setQuizQuestions(qList);
      setDataSource(next.players.length > 0 ? source : 'static-fallback');
      setCatalogVersion(version);
      setLastSyncedAt(syncedAt);
    },
    []
  );

  const refreshCatalog = useCallback(
    async (forceFetch: boolean = false) => {
      if (!forceFetch && refreshInFlightRef.current) {
        recordFirestoreOp({
          component: 'DataContext / Catalog',
          category: 'Catalog',
          op: 'dedupe_hit',
          estimatedSavedReads: 1,
          detail: 'Deduped concurrent refreshCatalog()',
        });
        return refreshInFlightRef.current;
      }

      const run = (async () => {
        setCatalogError(null);
        const cached = readCachedCatalog();

        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          if (cached) {
            recordFirestoreOp({
              component: 'DataContext / Catalog',
              category: 'Catalog',
              op: 'cache_hit',
              estimatedSavedReads: cached.players.length + cached.captains.length + cached.milestones.length,
              detail: 'Served offline from localStorage',
            });
            applyCatalogState(cached, 'firestore-cache', cached.version, cached.savedAt);
          }
          setLoading(false);
          return;
        }

        // Skip hitting meta/catalog if we already verified it within the TTL cooldown
        if (!forceFetch && cached) {
          const lastCheckedAt = readLastMetaCheckAt();
          if (lastCheckedAt > 0 && Date.now() - lastCheckedAt < META_CHECK_TTL_MS) {
            recordFirestoreOp({
              component: 'DataContext / Catalog',
              category: 'Catalog',
              op: 'cache_hit',
              estimatedSavedReads: 1,
              detail: 'Skipped meta/catalog (30m cooldown)',
            });
            applyCatalogState(cached, 'firestore-cache', cached.version, cached.savedAt);
            setLoading(false);
            return;
          }
        }

        setLoading(true);
        try {
          const meta = await getCatalogMeta();
          recordFirestoreOp({
            component: 'DataContext / CatalogMeta',
            category: 'Catalog',
            op: 'read',
            count: 1,
            detail: 'getDoc(meta/catalog)',
          });
          const now = Date.now();
          writeLastMetaCheckAt(now);

          if (!meta) {
            if (cached) {
              applyCatalogState(cached, 'firestore-cache', cached.version, cached.savedAt);
              return;
            }
            // Firestore has not been seeded yet — keep static JSON fallback (0 extra reads)
            applyCatalogState(
              {
                players: fallbackPlayers,
                captains: fallbackCaptains,
                eras: fallbackEras,
                milestones: fallbackMilestones,
                tournaments: [],
                fixtures: [],
                trophies: [],
                historicMatches: [],
                debates: [],
                quizQuestions: DEFAULT_QUIZ_QUESTIONS,
              },
              'static-fallback',
              0,
              null
            );
            return;
          }

          // Check localStorage cache to avoid burning free-tier reads when version matches
          if (!forceFetch && cached && cached.version === meta.version) {
            recordFirestoreOp({
              component: 'DataContext / FullCatalog',
              category: 'Catalog',
              op: 'cache_hit',
              estimatedSavedReads:
                cached.players.length +
                cached.captains.length +
                cached.eras.length +
                cached.milestones.length +
                (cached.tournaments?.length || 0) +
                (cached.fixtures?.length || 0) +
                (cached.trophies?.length || 0) +
                (cached.historicMatches?.length || 0) +
                (cached.debates?.length || 0) +
                cached.quizQuestions.length,
              detail: `Version v${meta.version} matched localStorage`,
            });
            applyCatalogState(cached, 'firestore-cache', meta.version, cached.savedAt);
            return;
          }

          const live = await fetchAllFirestoreCollections();
          const totalDocs =
            live.players.length +
            live.captains.length +
            live.eras.length +
            live.milestones.length +
            live.tournaments.length +
            live.fixtures.length +
            live.trophies.length +
            live.historicMatches.length +
            live.debates.length +
            live.quizQuestions.length;
          recordFirestoreOp({
            component: 'DataContext / FullCatalog',
            category: 'Catalog',
            op: 'read',
            count: totalDocs,
            detail: `10 collections (v${meta.version})`,
          });
          const savedAt = Date.now();
          writeLastMetaCheckAt(savedAt);
          applyCatalogState(live, 'firestore-live', meta.version, savedAt);

          try {
            const toCache: CachedCatalog = {
              version: meta.version,
              savedAt,
              ...live,
            };
            localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(toCache));
          } catch {
            // ignore localStorage quota errors
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unable to reach live catalog';
          setCatalogError(msg);
          if (cached) {
            applyCatalogState(cached, 'firestore-cache', cached.version, cached.savedAt);
          } else {
            console.warn('[DataProvider] Falling back to static JSON:', err);
          }
        } finally {
          setLoading(false);
        }
      })();

      if (!forceFetch) {
        refreshInFlightRef.current = run;
        run.finally(() => {
          if (refreshInFlightRef.current === run) {
            refreshInFlightRef.current = null;
          }
        });
      }

      return run;
    },
    [applyCatalogState]
  );

  useEffect(() => {
    void refreshCatalog(false);
  }, [refreshCatalog]);

  useEffect(() => {
    const handleReconnect = () => {
      void refreshCatalog(false);
    };
    window.addEventListener('online', handleReconnect);
    return () => window.removeEventListener('online', handleReconnect);
  }, [refreshCatalog]);

  return (
    <DataContext.Provider
      value={{
        players,
        allPlayers,
        captains,
        eras,
        milestones,
        tournaments,
        tournamentsLiveCount,
        fixtures,
        fixturesLiveCount,
        trophies,
        trophyLiveIds,
        historicMatches,
        historicMatchLiveIds,
        debates,
        debateLiveIds,
        quizQuestions,
        loading,
        dataSource,
        catalogVersion,
        lastSyncedAt,
        catalogError,
        refreshCatalog,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error('useData must be used within DataProvider');
  }
  return ctx;
}
