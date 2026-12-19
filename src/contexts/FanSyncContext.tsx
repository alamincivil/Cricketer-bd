import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from './AuthContext';
import { useFavoritesContext } from './FavoritesContext';
import {
  OFFLINE_EVENT,
  readStoredOfflineIds,
  writeStoredOfflineIds,
} from '../hooks/useOfflineReading';
import {
  DREAM_XI_CHANGED_EVENT,
  DraftStore,
  SavedDreamXiSquad,
  mergeDraftStores,
  mergeSavedSquads,
  normalizeDraftStore,
  normalizeSavedSquads,
  readDraftStore,
  readSavedSquads,
  writeDraftStore,
  writeSavedSquads,
} from '../utils/dreamXiStorage';
import {
  QUIZ_BEST_CHANGED_EVENT,
  QuizBestMap,
  QuizCategoryFilter,
  QuizDifficulty,
  QuizMode,
  deleteAllUserLeaderboardEntries,
  mergeQuizBestMaps,
  readQuizBestScores,
  sanitizeQuizBestMap,
  upsertQuizLeaderboardEntry,
  writeQuizBestScores,
} from '../utils/quizStorage';
import {
  FanPassportProfile,
  PASSPORT_CHANGED_EVENT,
  collectLocalActivityForSync,
  mergePassportProfiles,
  normalizePassportProfile,
  readStoredPassport,
  writeStoredPassport,
} from '../utils/fanPassport';

export type FanSyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

interface FanProfileSnapshot {
  displayName: string;
  leaderboardOptIn: boolean;
  favoriteIds: string[];
  offlineIds: string[];
  dreamXis: DraftStore;
  savedSquads: SavedDreamXiSquad[];
  quizBest: QuizBestMap;
  passport: FanPassportProfile;
}

export interface PublishQuizScoreParams {
  category: QuizCategoryFilter;
  mode: QuizMode;
  difficulty: QuizDifficulty;
  score: number;
  total: number;
  pct: number;
  forceOptIn?: boolean;
}

export type FanPassportPatch = Partial<
  Pick<FanPassportProfile, 'fanName' | 'homeDistrict' | 'favoriteFormat' | 'favoriteLegendId'>
>;

interface FanSyncContextValue {
  isSignedIn: boolean;
  displayName: string;
  leaderboardOptIn: boolean;
  syncStatus: FanSyncStatus;
  lastSyncedAt: number | null;
  syncError: string | null;
  savedSquadsCount: number;
  quizRecordsCount: number;
  passport: FanPassportProfile;
  syncNow: () => Promise<void>;
  updateDisplayName: (nextName: string) => Promise<boolean>;
  updatePassport: (patch: FanPassportPatch) => Promise<boolean>;
  setLeaderboardOptIn: (optIn: boolean) => Promise<boolean>;
  publishQuizScore: (params: PublishQuizScoreParams) => Promise<boolean>;
  removeMyLeaderboardEntries: () => Promise<number>;
}

const FanSyncContext = createContext<FanSyncContextValue | undefined>(undefined);

const SYNC_DEBOUNCE_MS = 1200;

function sanitizeIdList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw
        .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
        .map((id) => id.trim().slice(0, 128))
    )
  ).slice(0, 200);
}

function sanitizeDisplayName(raw: unknown, fallback = 'Tiger Fan'): string {
  if (typeof raw === 'string') {
    const trimmed = raw.trim().slice(0, 60);
    if (trimmed.length > 0) return trimmed;
  }
  const fb = fallback.trim().slice(0, 60);
  return fb.length > 0 ? fb : 'Tiger Fan';
}

function serializeSnapshot(snap: FanProfileSnapshot): string {
  return JSON.stringify({
    displayName: snap.displayName,
    leaderboardOptIn: snap.leaderboardOptIn,
    favoriteIds: snap.favoriteIds,
    offlineIds: snap.offlineIds,
    dreamXis: snap.dreamXis,
    savedSquads: snap.savedSquads,
    quizBest: snap.quizBest,
    passport: snap.passport,
  });
}

function extractReadableError(err: unknown): string {
  if (err instanceof Error) {
    try {
      const parsed = JSON.parse(err.message) as { error?: string };
      if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
        return parsed.error;
      }
    } catch {
      // Plain error message
    }
    return err.message;
  }
  return 'Sync failed. Your local changes are still saved on this device.';
}

export function FanSyncProvider({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useAuth();
  const { favoriteIds, replaceFavorites } = useFavoritesContext();

  const isSignedIn = Boolean(authReady && user && user.emailVerified);
  const defaultGoogleName = sanitizeDisplayName(user?.displayName, 'Tiger Fan');

  const [displayName, setDisplayName] = useState<string>(defaultGoogleName);
  const [leaderboardOptIn, setLeaderboardOptInState] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<FanSyncStatus>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [savedSquadsCount, setSavedSquadsCount] = useState<number>(() => readSavedSquads().length);
  const [quizRecordsCount, setQuizRecordsCount] = useState<number>(
    () => Object.keys(readQuizBestScores()).length
  );
  const [passport, setPassport] = useState<FanPassportProfile>(() =>
    readStoredPassport(defaultGoogleName)
  );

  const favoriteIdsRef = useRef<string[]>(favoriteIds);
  const displayNameRef = useRef<string>(displayName);
  const optInRef = useRef<boolean>(leaderboardOptIn);
  const passportRef = useRef<FanPassportProfile>(passport);
  const docExistsRef = useRef<boolean>(false);
  const initialSyncDoneRef = useRef<boolean>(false);
  const applyingCloudRef = useRef<boolean>(false);
  const lastSyncedJsonRef = useRef<string | null>(null);
  const debounceTimerRef = useRef<number | null>(null);
  const activeUidRef = useRef<string | null>(null);

  useEffect(() => {
    favoriteIdsRef.current = favoriteIds;
  }, [favoriteIds]);

  useEffect(() => {
    displayNameRef.current = displayName;
  }, [displayName]);

  useEffect(() => {
    optInRef.current = leaderboardOptIn;
  }, [leaderboardOptIn]);

  useEffect(() => {
    passportRef.current = passport;
  }, [passport]);

  const clearPendingDebounce = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, []);

  const buildLocalPassportWithActivity = useCallback(
    (baseProfile?: FanPassportProfile): FanPassportProfile => {
      const current = baseProfile ?? readStoredPassport(displayNameRef.current || defaultGoogleName);
      const localAct = collectLocalActivityForSync();
      return normalizePassportProfile(
        {
          ...current,
          syncedActivity: {
            dailySolves: Math.max(current.syncedActivity.dailySolves, localAct.dailySolves),
            dailyBestStreak: Math.max(
              current.syncedActivity.dailyBestStreak,
              localAct.dailyBestStreak
            ),
            duelBestStreak: Math.max(
              current.syncedActivity.duelBestStreak,
              localAct.duelBestStreak
            ),
            debateVotesCount: Math.max(
              current.syncedActivity.debateVotesCount,
              localAct.debateVotesCount
            ),
            matchdayVotesCount: Math.max(
              current.syncedActivity.matchdayVotesCount,
              localAct.matchdayVotesCount
            ),
            hasRecordVote: current.syncedActivity.hasRecordVote || localAct.hasRecordVote,
          },
        },
        displayNameRef.current || defaultGoogleName
      );
    },
    [defaultGoogleName]
  );

  const buildLocalSnapshot = useCallback(
    (overrides?: {
      displayName?: string;
      leaderboardOptIn?: boolean;
      passport?: FanPassportProfile;
    }): FanProfileSnapshot => {
      return {
        displayName: sanitizeDisplayName(
          overrides?.displayName ?? displayNameRef.current,
          defaultGoogleName
        ),
        leaderboardOptIn: overrides?.leaderboardOptIn ?? optInRef.current,
        favoriteIds: sanitizeIdList(favoriteIdsRef.current),
        offlineIds: sanitizeIdList(readStoredOfflineIds()),
        dreamXis: normalizeDraftStore(readDraftStore()),
        savedSquads: normalizeSavedSquads(readSavedSquads()),
        quizBest: sanitizeQuizBestMap(readQuizBestScores()),
        passport: buildLocalPassportWithActivity(overrides?.passport ?? passportRef.current),
      };
    },
    [defaultGoogleName, buildLocalPassportWithActivity]
  );

  const persistSnapshotToCloud = useCallback(
    async (uid: string, snap: FanProfileSnapshot, force = false): Promise<boolean> => {
      const json = serializeSnapshot(snap);
      if (!force && lastSyncedJsonRef.current === json) {
        setSyncStatus('synced');
        return true;
      }

      const path = `fanProfiles/${uid}`;
      const ref = doc(db, 'fanProfiles', uid);
      setSyncStatus('syncing');
      setSyncError(null);

      try {
        try {
          if (docExistsRef.current) {
            await updateDoc(ref, {
              displayName: snap.displayName,
              leaderboardOptIn: snap.leaderboardOptIn,
              favoriteIds: snap.favoriteIds,
              offlineIds: snap.offlineIds,
              dreamXis: snap.dreamXis,
              savedSquads: snap.savedSquads,
              quizBest: snap.quizBest,
              passport: snap.passport,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(ref, {
              uid,
              displayName: snap.displayName,
              leaderboardOptIn: snap.leaderboardOptIn,
              favoriteIds: snap.favoriteIds,
              offlineIds: snap.offlineIds,
              dreamXis: snap.dreamXis,
              savedSquads: snap.savedSquads,
              quizBest: snap.quizBest,
              passport: snap.passport,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            docExistsRef.current = true;
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }

        if (activeUidRef.current === uid) {
          lastSyncedJsonRef.current = json;
          setLastSyncedAt(Date.now());
          setSyncStatus('synced');
        }
        return true;
      } catch (err) {
        if (activeUidRef.current === uid) {
          setSyncStatus('error');
          setSyncError(extractReadableError(err));
        }
        return false;
      }
    },
    []
  );

  const pullAndMergeCloudProfile = useCallback(
    async (uid: string, googleDisplayName: string) => {
      clearPendingDebounce();
      setSyncStatus('syncing');
      setSyncError(null);

      const path = `fanProfiles/${uid}`;
      const ref = doc(db, 'fanProfiles', uid);

      try {
        let snapDoc;
        try {
          snapDoc = await getDoc(ref);
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, path);
        }

        if (activeUidRef.current !== uid) return;

        const localFavorites = sanitizeIdList(favoriteIdsRef.current);
        const localOffline = sanitizeIdList(readStoredOfflineIds());
        const localDrafts = normalizeDraftStore(readDraftStore());
        const localSquads = normalizeSavedSquads(readSavedSquads());
        const localQuizBest = sanitizeQuizBestMap(readQuizBestScores());
        const localPassport = buildLocalPassportWithActivity();

        if (snapDoc.exists()) {
          docExistsRef.current = true;
          const data = snapDoc.data();

          const cloudDisplayName = sanitizeDisplayName(data.displayName, googleDisplayName);
          const cloudPassport = data.passport
            ? normalizePassportProfile(data.passport, cloudDisplayName)
            : normalizePassportProfile({ fanName: cloudDisplayName }, cloudDisplayName);

          const cloudSnapshot: FanProfileSnapshot = {
            displayName: cloudDisplayName,
            leaderboardOptIn: Boolean(data.leaderboardOptIn),
            favoriteIds: sanitizeIdList(data.favoriteIds),
            offlineIds: sanitizeIdList(data.offlineIds),
            dreamXis: normalizeDraftStore(data.dreamXis as Partial<DraftStore> | undefined),
            savedSquads: normalizeSavedSquads(data.savedSquads),
            quizBest: sanitizeQuizBestMap(data.quizBest),
            passport: cloudPassport,
          };

          const mergedPassport = mergePassportProfiles(localPassport, cloudPassport);

          const mergedSnapshot: FanProfileSnapshot = {
            displayName: cloudSnapshot.displayName,
            leaderboardOptIn: cloudSnapshot.leaderboardOptIn,
            favoriteIds: Array.from(
              new Set([...localFavorites, ...cloudSnapshot.favoriteIds])
            ).slice(0, 200),
            offlineIds: Array.from(new Set([...localOffline, ...cloudSnapshot.offlineIds])).slice(
              0,
              200
            ),
            dreamXis: mergeDraftStores(localDrafts, cloudSnapshot.dreamXis),
            savedSquads: mergeSavedSquads(localSquads, cloudSnapshot.savedSquads),
            quizBest: mergeQuizBestMaps(localQuizBest, cloudSnapshot.quizBest),
            passport: mergedPassport,
          };

          const cloudJson = serializeSnapshot(cloudSnapshot);
          const mergedJson = serializeSnapshot(mergedSnapshot);

          applyingCloudRef.current = true;
          try {
            displayNameRef.current = mergedSnapshot.displayName;
            optInRef.current = mergedSnapshot.leaderboardOptIn;
            favoriteIdsRef.current = mergedSnapshot.favoriteIds;
            passportRef.current = mergedSnapshot.passport;
            setDisplayName(mergedSnapshot.displayName);
            setLeaderboardOptInState(mergedSnapshot.leaderboardOptIn);
            setPassport(mergedSnapshot.passport);
            replaceFavorites(mergedSnapshot.favoriteIds);
            writeStoredOfflineIds(mergedSnapshot.offlineIds, true);
            writeDraftStore(mergedSnapshot.dreamXis, true);
            writeSavedSquads(mergedSnapshot.savedSquads, true);
            writeQuizBestScores(mergedSnapshot.quizBest, true);
            writeStoredPassport(mergedSnapshot.passport, true);
            setSavedSquadsCount(mergedSnapshot.savedSquads.length);
            setQuizRecordsCount(Object.keys(mergedSnapshot.quizBest).length);
          } finally {
            window.setTimeout(() => {
              applyingCloudRef.current = false;
            }, 0);
          }

          if (!data.passport || mergedJson !== cloudJson) {
            await persistSnapshotToCloud(uid, mergedSnapshot, true);
          } else {
            lastSyncedJsonRef.current = mergedJson;
            setLastSyncedAt(Date.now());
            setSyncStatus('synced');
          }
        } else {
          docExistsRef.current = false;
          const initialName = sanitizeDisplayName(googleDisplayName, 'Tiger Fan');
          const initialPassport = normalizePassportProfile(
            {
              ...localPassport,
              fanName:
                localPassport.fanName === 'Tiger Supporter' || localPassport.fanName === 'Tiger Fan'
                  ? initialName
                  : localPassport.fanName,
            },
            initialName
          );
          displayNameRef.current = initialName;
          optInRef.current = false;
          passportRef.current = initialPassport;
          setDisplayName(initialName);
          setLeaderboardOptInState(false);
          setPassport(initialPassport);
          writeStoredPassport(initialPassport, true);

          const initialSnapshot: FanProfileSnapshot = {
            displayName: initialName,
            leaderboardOptIn: false,
            favoriteIds: localFavorites,
            offlineIds: localOffline,
            dreamXis: localDrafts,
            savedSquads: localSquads,
            quizBest: localQuizBest,
            passport: initialPassport,
          };

          await persistSnapshotToCloud(uid, initialSnapshot, true);
        }

        if (activeUidRef.current === uid) {
          initialSyncDoneRef.current = true;
        }
      } catch (err) {
        if (activeUidRef.current === uid) {
          setSyncStatus('error');
          setSyncError(extractReadableError(err));
          initialSyncDoneRef.current = true;
        }
      }
    },
    [clearPendingDebounce, persistSnapshotToCloud, replaceFavorites, buildLocalPassportWithActivity]
  );

  // Trigger initial cloud pull & merge whenever a verified user signs in or signs out
  useEffect(() => {
    if (!authReady) return;

    if (!user || !user.emailVerified) {
      activeUidRef.current = null;
      docExistsRef.current = false;
      initialSyncDoneRef.current = false;
      lastSyncedJsonRef.current = null;
      clearPendingDebounce();
      setSyncStatus('idle');
      setLastSyncedAt(null);
      setSyncError(null);
      setLeaderboardOptInState(false);
      setDisplayName('Tiger Fan');
      return;
    }

    activeUidRef.current = user.uid;
    initialSyncDoneRef.current = false;
    const googleName = sanitizeDisplayName(user.displayName, 'Tiger Fan');
    void pullAndMergeCloudProfile(user.uid, googleName);

    return () => {
      clearPendingDebounce();
    };
  }, [authReady, user, clearPendingDebounce, pullAndMergeCloudProfile]);

  const scheduleDebouncedPush = useCallback(() => {
    if (!isSignedIn || !user || !initialSyncDoneRef.current || applyingCloudRef.current) {
      return;
    }
    const uid = user.uid;
    clearPendingDebounce();
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      if (activeUidRef.current !== uid) return;
      const snap = buildLocalSnapshot();
      void persistSnapshotToCloud(uid, snap);
    }, SYNC_DEBOUNCE_MS);
  }, [isSignedIn, user, clearPendingDebounce, buildLocalSnapshot, persistSnapshotToCloud]);

  // Watch favorites changes
  useEffect(() => {
    if (!isSignedIn || !initialSyncDoneRef.current || applyingCloudRef.current) return;
    scheduleDebouncedPush();
  }, [favoriteIds, isSignedIn, scheduleDebouncedPush]);

  // Watch offline shelf, Dream XI, and Quiz best score events
  useEffect(() => {
    const handleDreamXiChanged = () => {
      setSavedSquadsCount(readSavedSquads().length);
      scheduleDebouncedPush();
    };
    const handleQuizBestChanged = () => {
      setQuizRecordsCount(Object.keys(readQuizBestScores()).length);
      scheduleDebouncedPush();
    };
    const handleOfflineChanged = () => {
      scheduleDebouncedPush();
    };
    const handlePassportChanged = () => {
      const latest = buildLocalPassportWithActivity();
      passportRef.current = latest;
      setPassport(latest);
      scheduleDebouncedPush();
    };

    window.addEventListener(DREAM_XI_CHANGED_EVENT, handleDreamXiChanged);
    window.addEventListener(QUIZ_BEST_CHANGED_EVENT, handleQuizBestChanged);
    window.addEventListener(OFFLINE_EVENT, handleOfflineChanged);
    window.addEventListener(PASSPORT_CHANGED_EVENT, handlePassportChanged);
    return () => {
      window.removeEventListener(DREAM_XI_CHANGED_EVENT, handleDreamXiChanged);
      window.removeEventListener(QUIZ_BEST_CHANGED_EVENT, handleQuizBestChanged);
      window.removeEventListener(OFFLINE_EVENT, handleOfflineChanged);
      window.removeEventListener(PASSPORT_CHANGED_EVENT, handlePassportChanged);
    };
  }, [scheduleDebouncedPush, buildLocalPassportWithActivity]);

  const syncNow = useCallback(async () => {
    if (!isSignedIn || !user) return;
    await pullAndMergeCloudProfile(user.uid, sanitizeDisplayName(user.displayName, 'Tiger Fan'));
  }, [isSignedIn, user, pullAndMergeCloudProfile]);

  const updateDisplayName = useCallback(
    async (nextName: string): Promise<boolean> => {
      if (!isSignedIn || !user) return false;
      const clean = sanitizeDisplayName(nextName, defaultGoogleName);
      displayNameRef.current = clean;
      setDisplayName(clean);
      clearPendingDebounce();
      const snap = buildLocalSnapshot({ displayName: clean });
      const ok = await persistSnapshotToCloud(user.uid, snap, true);

      // Keep any existing public leaderboard entries aligned with the updated public fan name
      if (ok && optInRef.current) {
        try {
          const q = query(
            collection(db, 'quizLeaderboard'),
            where('uid', '==', user.uid),
            limit(50)
          );
          const entriesSnap = await getDocs(q);
          await Promise.all(
            entriesSnap.docs.map((entryDoc) =>
              updateDoc(entryDoc.ref, {
                displayName: clean,
                updatedAt: serverTimestamp(),
              })
            )
          );
        } catch {
          // Non-fatal: leaderboard entries will still update on next score post
        }
      }

      return ok;
    },
    [isSignedIn, user, defaultGoogleName, clearPendingDebounce, buildLocalSnapshot, persistSnapshotToCloud]
  );

  const setLeaderboardOptIn = useCallback(
    async (optIn: boolean): Promise<boolean> => {
      if (!isSignedIn || !user) return false;
      optInRef.current = optIn;
      setLeaderboardOptInState(optIn);
      clearPendingDebounce();
      const snap = buildLocalSnapshot({ leaderboardOptIn: optIn });
      return persistSnapshotToCloud(user.uid, snap, true);
    },
    [isSignedIn, user, clearPendingDebounce, buildLocalSnapshot, persistSnapshotToCloud]
  );

  const publishQuizScore = useCallback(
    async (params: PublishQuizScoreParams): Promise<boolean> => {
      if (!isSignedIn || !user) return false;

      if (params.forceOptIn && !optInRef.current) {
        const optOk = await setLeaderboardOptIn(true);
        if (!optOk) return false;
      }

      if (!optInRef.current && !params.forceOptIn) {
        return false;
      }

      try {
        await upsertQuizLeaderboardEntry({
          uid: user.uid,
          displayName: sanitizeDisplayName(displayNameRef.current, defaultGoogleName),
          category: params.category,
          mode: params.mode,
          difficulty: params.difficulty,
          score: params.score,
          total: params.total,
          pct: params.pct,
        });
        return true;
      } catch (err) {
        setSyncError(extractReadableError(err));
        return false;
      }
    },
    [isSignedIn, user, defaultGoogleName, setLeaderboardOptIn]
  );

  const updatePassport = useCallback(
    async (patch: FanPassportPatch): Promise<boolean> => {
      const next = buildLocalPassportWithActivity({
        ...passportRef.current,
        ...patch,
        updatedAtMs: Date.now(),
      });
      passportRef.current = next;
      setPassport(next);
      writeStoredPassport(next, true);

      if (!isSignedIn || !user) {
        return true;
      }

      clearPendingDebounce();
      const snap = buildLocalSnapshot({ passport: next });
      return persistSnapshotToCloud(user.uid, snap, true);
    },
    [
      isSignedIn,
      user,
      buildLocalPassportWithActivity,
      clearPendingDebounce,
      buildLocalSnapshot,
      persistSnapshotToCloud,
    ]
  );

  const removeMyLeaderboardEntries = useCallback(async (): Promise<number> => {
    if (!isSignedIn || !user) return 0;
    try {
      const removed = await deleteAllUserLeaderboardEntries(user.uid);
      if (optInRef.current) {
        await setLeaderboardOptIn(false);
      }
      return removed;
    } catch (err) {
      setSyncError(extractReadableError(err));
      return 0;
    }
  }, [isSignedIn, user, setLeaderboardOptIn]);

  return (
    <FanSyncContext.Provider
      value={{
        isSignedIn,
        displayName,
        leaderboardOptIn,
        syncStatus,
        lastSyncedAt,
        syncError,
        savedSquadsCount,
        quizRecordsCount,
        passport,
        syncNow,
        updateDisplayName,
        updatePassport,
        setLeaderboardOptIn,
        publishQuizScore,
        removeMyLeaderboardEntries,
      }}
    >
      {children}
    </FanSyncContext.Provider>
  );
}

export function useFanSync(): FanSyncContextValue {
  const ctx = useContext(FanSyncContext);
  if (!ctx) {
    throw new Error('useFanSync must be used within FanSyncProvider');
  }
  return ctx;
}
