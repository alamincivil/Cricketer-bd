import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Player } from '../types/player';
import { setPlayersCache } from '../services/players';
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
import playersJson from '../data/players.json';
import captainsJson from '../data/captains.json';
import erasJson from '../data/eras.json';
import milestonesJson from '../data/milestones.json';

const CACHE_STORAGE_KEY = 'cricketer_bd_catalog_v1';

interface CachedCatalog {
  version: number;
  savedAt: number;
  players: Player[];
  captains: CaptainRecord[];
  eras: EraRecord[];
  milestones: MilestoneRecord[];
  tournaments?: TournamentCampaign[];
  fixtures?: BangladeshFixture[];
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
      setQuizQuestions(qList);
      setDataSource(next.players.length > 0 ? source : 'static-fallback');
      setCatalogVersion(version);
      setLastSyncedAt(syncedAt);
    },
    []
  );

  const refreshCatalog = useCallback(
    async (forceFetch: boolean = false) => {
      setLoading(true);
      setCatalogError(null);
      const cached = readCachedCatalog();

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (cached) {
          applyCatalogState(cached, 'firestore-cache', cached.version, cached.savedAt);
        }
        setLoading(false);
        return;
      }

      try {
        const meta = await getCatalogMeta();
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
              quizQuestions: DEFAULT_QUIZ_QUESTIONS,
            },
            'static-fallback',
            0,
            null
          );
          return;
        }

        // Check localStorage cache to avoid burning Spark free reads when version matches
        if (!forceFetch && cached && cached.version === meta.version) {
          applyCatalogState(cached, 'firestore-cache', meta.version, cached.savedAt);
          return;
        }

        const live = await fetchAllFirestoreCollections();
        const savedAt = Date.now();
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
