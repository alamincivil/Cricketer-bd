import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  FolderOpen,
  ImageDown,
  LayoutGrid,
  ListOrdered,
  MessageCircle,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useFavorites } from '../hooks/useFavorites';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatDecimal,
  formatNumber,
  translateCaptainName,
  translateDistrict,
  translateRole,
} from '../i18n/translations';
import {
  computeCareerDeeperStats,
  getPlayerDivision,
  getPlayerRoleCategory,
} from '../services/players';
import { Player } from '../types/player';
import { useTrackEvent } from '../hooks/useTrackEvent';
import PlayerAvatar from './PlayerAvatar';
import DreamXIPitchBoard from './DreamXIPitchBoard';
import StatCardModal from './StatCardModal';
import {
  DREAM_XI_CHANGED_EVENT,
  DreamXIDraft,
  DreamXIMode,
  DraftStore,
  EMPTY_DREAM_XI_DRAFT,
  MAX_SAVED_SQUADS,
  SavedDreamXiSquad,
  normalizeDreamXiDraft,
  readDraftStore,
  readSavedSquads,
  writeDraftStore,
  writeSavedSquads,
} from '../utils/dreamXiStorage';

export type { DreamXIMode } from '../utils/dreamXiStorage';
type RoleFilter = 'all' | 'batters' | 'wk' | 'all-rounders' | 'bowlers';
type PoolSortKey = 'impact' | 'runs' | 'wickets' | 'matches';
type SquadViewMode = 'pitch' | 'list';

interface CuratedPreset {
  id: string;
  mode: DreamXIMode;
  labelEn: string;
  labelBn: string;
  squadNameEn: string;
  squadNameBn: string;
  playerIds: string[];
  captainId: string;
  viceCaptainId: string;
}

const CURATED_PRESETS: CuratedPreset[] = [
  {
    id: 'golden-era',
    mode: 'all-time',
    labelEn: 'Golden Era XI',
    labelBn: 'সোনালী প্রজন্ম XI',
    squadNameEn: 'Golden Era Tigers XI',
    squadNameBn: 'সোনালী প্রজন্মের টাইগার একাদশ',
    playerIds: [
      'tamim-iqbal',
      'habibul-bashar',
      'mominul-haque',
      'mohammad-ashraful',
      'shakib-al-hasan',
      'mushfiqur-rahim',
      'mahmudullah-riyad',
      'mehidy-hasan-miraz',
      'mashrafe-mortaza',
      'taijul-islam',
      'mustafizur-rahman',
    ],
    captainId: 'mashrafe-mortaza',
    viceCaptainId: 'shakib-al-hasan',
  },
  {
    id: 'wc-2019',
    mode: 'odi',
    labelEn: '2019 WC Heroes',
    labelBn: '২০১৯ বিশ্বকাপ একাদশ',
    squadNameEn: '2019 World Cup Heroes XI',
    squadNameBn: '২০১৯ বিশ্বকাপ হিরোজ একাদশ',
    playerIds: [
      'tamim-iqbal',
      'soumya-sarkar',
      'shakib-al-hasan',
      'mushfiqur-rahim',
      'litton-das',
      'mahmudullah-riyad',
      'mosaddek-hossain',
      'mehidy-hasan-miraz',
      'mashrafe-mortaza',
      'rubel-hossain',
      'mustafizur-rahman',
    ],
    captainId: 'mashrafe-mortaza',
    viceCaptainId: 'shakib-al-hasan',
  },
  {
    id: 'rawalpindi-2024',
    mode: 'all-time',
    labelEn: '2024 Test Core',
    labelBn: '২০২৪ টেস্ট একাদশ',
    squadNameEn: 'Rawalpindi 2024 Test XI',
    squadNameBn: 'রাওয়ালপিন্ডি ২০২৪ টেস্ট একাদশ',
    playerIds: [
      'shadman-islam',
      'zakir-hasan',
      'najmul-hossain-shanto',
      'mominul-haque',
      'mushfiqur-rahim',
      'shakib-al-hasan',
      'litton-das',
      'mehidy-hasan-miraz',
      'taskin-ahmed',
      'hasan-mahmud',
      'nahid-rana',
    ],
    captainId: 'najmul-hossain-shanto',
    viceCaptainId: 'mehidy-hasan-miraz',
  },
  {
    id: 'tigresses-power',
    mode: 'women',
    labelEn: 'Tigresses Power XI',
    labelBn: 'টাইগ্রেস পাওয়ার XI',
    squadNameEn: 'Tigresses All-Time XI',
    squadNameBn: 'টাইগ্রেস সর্বকালের একাদশ',
    playerIds: [
      'shamima-sultana',
      'murshida-khatun',
      'fargana-hoque',
      'nigar-sultana',
      'sharmin-akhter',
      'rumana-ahmed',
      'salma-khatun',
      'ritu-moni',
      'nahida-akter',
      'jahanara-alam',
      'marufa-akter',
    ],
    captainId: 'nigar-sultana',
    viceCaptainId: 'salma-khatun',
  },
];

function parseMode(raw: string | null): DreamXIMode | null {
  if (!raw) return null;
  const v = raw.trim().toLowerCase();
  if (v === 'all-time' || v === 'alltime') return 'all-time';
  if (v === 'odi') return 'odi';
  if (v === 't20i') return 't20i';
  if (v === 'women') return 'women';
  return null;
}

function getRoleBucket(player: Player): Exclude<RoleFilter, 'all'> {
  const cat = getPlayerRoleCategory(player.role);
  if (cat === 'Wicketkeeper Batsman') return 'wk';
  if (cat === 'All-rounder') return 'all-rounders';
  if (cat === 'Bowler') return 'bowlers';
  return 'batters';
}

function getModeFormatKey(mode: DreamXIMode): 'ODI' | 'T20I' | undefined {
  if (mode === 'odi') return 'ODI';
  if (mode === 't20i') return 'T20I';
  return undefined;
}

function getImpactScore(player: Player, mode: DreamXIMode): number {
  const format = getModeFormatKey(mode);
  const agg = computeCareerDeeperStats(player.statsSummary, format);
  return agg.runs + agg.wickets * 24 + agg.matches * 5 + (player.featured ? 800 : 0);
}

export default function DreamXIBuilder() {
  const { players: allPlayers } = useData();
  const { favoriteIds } = useFavorites();
  const { lang, t } = useLanguage();
  const { track } = useTrackEvent();
  const [searchParams, setSearchParams] = useSearchParams();

  const [store, setStore] = useState<DraftStore>(() => readDraftStore());
  const [savedSquads, setSavedSquads] = useState<SavedDreamXiSquad[]>(() => readSavedSquads());
  const [mode, setMode] = useState<DreamXIMode>(() => parseMode(searchParams.get('xi')) || 'all-time');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [poolSort, setPoolSort] = useState<PoolSortKey>('impact');
  const [hideDrafted, setHideDrafted] = useState(false);
  const [poolQuery, setPoolQuery] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sharedLoaded, setSharedLoaded] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [viewMode, setViewMode] = useState<SquadViewMode>('pitch');
  const [saveFeedback, setSaveFeedback] = useState<'saved' | 'limit' | null>(null);

  const copyTimerRef = useRef<number | null>(null);
  const saveFeedbackTimerRef = useRef<number | null>(null);
  const selfEmitRef = useRef(false);
  const appliedSharedSignatureRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (saveFeedbackTimerRef.current !== null) {
        window.clearTimeout(saveFeedbackTimerRef.current);
      }
    };
  }, []);

  // Listen for cross-device cloud sync or cross-tab localStorage updates
  useEffect(() => {
    const syncFromStorage = () => {
      if (selfEmitRef.current) return;
      setStore(readDraftStore());
      setSavedSquads(readSavedSquads());
    };
    window.addEventListener(DREAM_XI_CHANGED_EVENT, syncFromStorage);
    window.addEventListener('storage', syncFromStorage);
    return () => {
      window.removeEventListener(DREAM_XI_CHANGED_EVENT, syncFromStorage);
      window.removeEventListener('storage', syncFromStorage);
    };
  }, []);

  const persistStore = (updater: (prev: DraftStore) => DraftStore) => {
    setStore((prev) => {
      const next = updater(prev);
      selfEmitRef.current = true;
      writeDraftStore(next, true);
      selfEmitRef.current = false;
      return next;
    });
  };

  const persistSavedSquads = (next: SavedDreamXiSquad[]) => {
    selfEmitRef.current = true;
    writeSavedSquads(next, true);
    selfEmitRef.current = false;
    setSavedSquads(readSavedSquads());
  };

  const playerMap = useMemo(() => {
    const map = new Map<string, Player>();
    allPlayers.forEach((p) => map.set(p.id, p));
    return map;
  }, [allPlayers]);

  // Apply shared squad URL (?xi=...&p=id1,id2,...) when present
  useEffect(() => {
    const xiParam = parseMode(searchParams.get('xi'));
    const pParam = searchParams.get('p');
    if (!xiParam || !pParam || allPlayers.length === 0) return;

    const cParam = searchParams.get('c') || '';
    const vcParam = searchParams.get('vc') || '';
    const nameParam = searchParams.get('name') || '';
    const signature = `${xiParam}|${pParam}|${cParam}|${vcParam}|${nameParam}`;
    if (appliedSharedSignatureRef.current === signature) return;

    const validIds = Array.from(
      new Set(
        pParam
          .split(',')
          .map((id) => id.trim())
          .filter((id) => playerMap.has(id))
      )
    ).slice(0, 11);

    if (validIds.length === 0) return;
    appliedSharedSignatureRef.current = signature;

    const captainId = validIds.includes(cParam) ? cParam : null;
    const viceCaptainId =
      validIds.includes(vcParam) && vcParam !== captainId ? vcParam : null;

    setMode(xiParam);
    persistStore((prev) => ({
      ...prev,
      [xiParam]: {
        playerIds: validIds,
        captainId,
        viceCaptainId,
        customName: nameParam.trim().slice(0, 60),
      },
    }));
    setSharedLoaded(true);
  }, [searchParams, allPlayers.length, playerMap]);

  const currentDraft = store[mode];

  const updateCurrentDraft = (updater: (prev: DreamXIDraft) => DreamXIDraft) => {
    persistStore((prev) => ({
      ...prev,
      [mode]: normalizeDreamXiDraft(updater(prev[mode])),
    }));
  };

  const defaultSquadName = useMemo(() => {
    if (mode === 'odi') return t.dreamXI.squadNameDefaultOdi;
    if (mode === 't20i') return t.dreamXI.squadNameDefaultT20i;
    if (mode === 'women') return t.dreamXI.squadNameDefaultWomen;
    return t.dreamXI.squadNameDefaultAllTime;
  }, [mode, t]);

  const eligiblePlayers = useMemo(() => {
    const filtered = allPlayers.filter((player) => {
      if (mode === 'women') {
        return getPlayerDivision(player) === 'women';
      }
      if (mode === 'odi') {
        return (player.statsSummary.odi?.matches || 0) > 0;
      }
      if (mode === 't20i') {
        return (player.statsSummary.t20i?.matches || 0) > 0;
      }
      const intlCaps =
        (player.statsSummary.test?.matches || 0) +
        (player.statsSummary.odi?.matches || 0) +
        (player.statsSummary.t20i?.matches || 0);
      return intlCaps > 0;
    });

    return [...filtered].sort((a, b) => getImpactScore(b, mode) - getImpactScore(a, mode));
  }, [allPlayers, mode]);

  const roleCountsInPool = useMemo(() => {
    const counts: Record<RoleFilter, number> = {
      all: eligiblePlayers.length,
      batters: 0,
      wk: 0,
      'all-rounders': 0,
      bowlers: 0,
    };
    eligiblePlayers.forEach((p) => {
      counts[getRoleBucket(p)] += 1;
    });
    return counts;
  }, [eligiblePlayers]);

  const filteredPool = useMemo(() => {
    const q = poolQuery.trim().toLowerCase();
    const format = getModeFormatKey(mode);
    const list = eligiblePlayers.filter((player) => {
      if (hideDrafted && currentDraft.playerIds.includes(player.id)) return false;
      if (favoritesOnly && !favoriteIds.includes(player.id)) return false;
      if (roleFilter !== 'all' && getRoleBucket(player) !== roleFilter) return false;
      if (!q) return true;

      const bnName = translateCaptainName(player.knownAs, 'bn', player.id).toLowerCase();
      const bnDistrict = player.district ? translateDistrict(player.district, 'bn').toLowerCase() : '';
      const bnRole = translateRole(player.role, 'bn').toLowerCase();

      return (
        player.knownAs.toLowerCase().includes(q) ||
        player.fullName.toLowerCase().includes(q) ||
        bnName.includes(q) ||
        (player.district || '').toLowerCase().includes(q) ||
        bnDistrict.includes(q) ||
        player.role.toLowerCase().includes(q) ||
        bnRole.includes(q) ||
        (player.bioBn || '').slice(0, 120).toLowerCase().includes(q)
      );
    });

    if (poolSort === 'impact') return list;
    return [...list].sort((a, b) => {
      const sa = computeCareerDeeperStats(a.statsSummary, format);
      const sb = computeCareerDeeperStats(b.statsSummary, format);
      if (poolSort === 'runs') return sb.runs - sa.runs;
      if (poolSort === 'wickets') return sb.wickets - sa.wickets;
      return sb.matches - sa.matches;
    });
  }, [eligiblePlayers, hideDrafted, currentDraft.playerIds, favoritesOnly, favoriteIds, roleFilter, poolQuery, poolSort, mode]);

  const draftedPlayers = useMemo(() => {
    return currentDraft.playerIds
      .map((id) => playerMap.get(id))
      .filter((p): p is Player => Boolean(p));
  }, [currentDraft.playerIds, playerMap]);

  const validation = useMemo(() => {
    const counts = {
      total: draftedPlayers.length,
      batters: 0,
      wk: 0,
      allRounders: 0,
      bowlers: 0,
    };

    draftedPlayers.forEach((p) => {
      const b = getRoleBucket(p);
      if (b === 'batters') counts.batters += 1;
      else if (b === 'wk') counts.wk += 1;
      else if (b === 'all-rounders') counts.allRounders += 1;
      else counts.bowlers += 1;
    });

    const bowlingOptions = counts.allRounders + counts.bowlers;
    const issues: string[] = [];

    if (counts.total < 11) {
      issues.push(
        t.dreamXI.needMorePlayers.replace('{count}', formatNumber(11 - counts.total, lang))
      );
    }
    if (counts.batters < 3) {
      issues.push(
        t.dreamXI.needBatters.replace('{count}', formatNumber(3 - counts.batters, lang))
      );
    }
    if (counts.wk < 1) {
      issues.push(t.dreamXI.needWk);
    } else if (counts.wk > 2) {
      issues.push(t.dreamXI.tooManyWk);
    }
    if (counts.allRounders < 1) {
      issues.push(t.dreamXI.needAllRounders);
    }
    if (counts.bowlers < 3) {
      issues.push(
        t.dreamXI.needBowlers.replace('{count}', formatNumber(3 - counts.bowlers, lang))
      );
    }
    if (counts.total > 0 && !currentDraft.captainId) {
      issues.push(t.dreamXI.needCaptain);
    }

    const isRoleBalanced =
      counts.total === 11 &&
      counts.batters >= 3 &&
      counts.wk >= 1 &&
      counts.allRounders >= 1 &&
      counts.bowlers >= 3;

    return {
      counts,
      bowlingOptions,
      issues,
      isRoleBalanced,
    };
  }, [draftedPlayers, currentDraft.captainId, lang, t]);

  const squadTotals = useMemo(() => {
    const format = getModeFormatKey(mode);
    return draftedPlayers.reduce(
      (acc, p) => {
        const agg = computeCareerDeeperStats(p.statsSummary, format);
        return {
          runs: acc.runs + agg.runs,
          wickets: acc.wickets + agg.wickets,
          hundreds: acc.hundreds + agg.hundreds,
          fiveWickets: acc.fiveWickets + agg.fiveWickets,
        };
      },
      { runs: 0, wickets: 0, hundreds: 0, fiveWickets: 0 }
    );
  }, [draftedPlayers, mode]);

  const handleToggleDraft = (playerId: string) => {
    setSharedLoaded(false);
    updateCurrentDraft((prev) => {
      if (prev.playerIds.includes(playerId)) {
        const nextIds = prev.playerIds.filter((id) => id !== playerId);
        return {
          ...prev,
          playerIds: nextIds,
          captainId: prev.captainId === playerId ? null : prev.captainId,
          viceCaptainId: prev.viceCaptainId === playerId ? null : prev.viceCaptainId,
        };
      }
      if (prev.playerIds.length >= 11) return prev;
      return {
        ...prev,
        playerIds: [...prev.playerIds, playerId],
      };
    });
  };

  const handleMoveSlot = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= currentDraft.playerIds.length) return;
    updateCurrentDraft((prev) => {
      const next = [...prev.playerIds];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return { ...prev, playerIds: next };
    });
  };

  const handleSetCaptain = (playerId: string) => {
    updateCurrentDraft((prev) => ({
      ...prev,
      captainId: prev.captainId === playerId ? null : playerId,
      viceCaptainId: prev.viceCaptainId === playerId ? null : prev.viceCaptainId,
    }));
  };

  const handleSetViceCaptain = (playerId: string) => {
    updateCurrentDraft((prev) => ({
      ...prev,
      viceCaptainId: prev.viceCaptainId === playerId ? null : playerId,
      captainId: prev.captainId === playerId ? null : prev.captainId,
    }));
  };

  const handleSwapLeadership = () => {
    updateCurrentDraft((prev) => {
      if (!prev.captainId || !prev.viceCaptainId) return prev;
      return {
        ...prev,
        captainId: prev.viceCaptainId,
        viceCaptainId: prev.captainId,
      };
    });
  };

  const handleLoadPreset = (preset: CuratedPreset) => {
    setSharedLoaded(false);
    const validIds = preset.playerIds.filter((id) => playerMap.has(id)).slice(0, 11);
    if (validIds.length === 0) return;
    setMode(preset.mode);
    setViewMode('pitch');
    persistStore((prev) => ({
      ...prev,
      [preset.mode]: normalizeDreamXiDraft({
        playerIds: validIds,
        captainId: validIds.includes(preset.captainId) ? preset.captainId : validIds[0] || null,
        viceCaptainId:
          validIds.includes(preset.viceCaptainId) && preset.viceCaptainId !== preset.captainId
            ? preset.viceCaptainId
            : validIds[1] || null,
        customName: lang === 'bn' ? preset.squadNameBn : preset.squadNameEn,
      }),
    }));
  };

  const handleAutoPick = () => {
    setSharedLoaded(false);
    const existing = draftedPlayers;
    const selectedIds = new Set(existing.map((p) => p.id));

    const currentCounts = {
      batters: existing.filter((p) => getRoleBucket(p) === 'batters').length,
      wk: existing.filter((p) => getRoleBucket(p) === 'wk').length,
      'all-rounders': existing.filter((p) => getRoleBucket(p) === 'all-rounders').length,
      bowlers: existing.filter((p) => getRoleBucket(p) === 'bowlers').length,
    };

    const picks = [...existing];
    const takeFromBucket = (bucket: Exclude<RoleFilter, 'all'>, targetMin: number) => {
      for (const candidate of eligiblePlayers) {
        if (picks.length >= 11 || currentCounts[bucket] >= targetMin) break;
        if (selectedIds.has(candidate.id)) continue;
        if (getRoleBucket(candidate) !== bucket) continue;
        selectedIds.add(candidate.id);
        picks.push(candidate);
        currentCounts[bucket] += 1;
      }
    };

    // Fill ideal balanced quota: 4 batters, 1 WK, 2 all-rounders, 4 bowlers
    takeFromBucket('batters', 4);
    takeFromBucket('wk', 1);
    takeFromBucket('all-rounders', 2);
    takeFromBucket('bowlers', 4);

    // Top up remaining slots up to 11 with highest impact available players
    for (const candidate of eligiblePlayers) {
      if (picks.length >= 11) break;
      if (!selectedIds.has(candidate.id)) {
        selectedIds.add(candidate.id);
        picks.push(candidate);
      }
    }

    // Order into natural cricket batting order when building from empty, or keep order if topping up
    const ordered =
      existing.length === 0
        ? [
            ...picks.filter((p) => getRoleBucket(p) === 'batters'),
            ...picks.filter((p) => getRoleBucket(p) === 'wk'),
            ...picks.filter((p) => getRoleBucket(p) === 'all-rounders'),
            ...picks.filter((p) => getRoleBucket(p) === 'bowlers'),
          ]
        : picks;

    const finalIds = ordered.slice(0, 11).map((p) => p.id);
    const defaultCap =
      currentDraft.captainId && finalIds.includes(currentDraft.captainId)
        ? currentDraft.captainId
        : finalIds[0] || null;
    const defaultVc =
      currentDraft.viceCaptainId &&
      finalIds.includes(currentDraft.viceCaptainId) &&
      currentDraft.viceCaptainId !== defaultCap
        ? currentDraft.viceCaptainId
        : finalIds.find((id) => id !== defaultCap) || null;

    updateCurrentDraft((prev) => ({
      ...prev,
      playerIds: finalIds,
      captainId: defaultCap,
      viceCaptainId: defaultVc,
    }));
  };

  const handleClearXI = () => {
    setSharedLoaded(false);
    if (searchParams.has('xi') || searchParams.has('p')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('xi');
      nextParams.delete('p');
      nextParams.delete('c');
      nextParams.delete('vc');
      nextParams.delete('name');
      setSearchParams(nextParams, { replace: true });
    }
    updateCurrentDraft(() => ({ ...EMPTY_DREAM_XI_DRAFT }));
  };

  const showSaveFeedback = (kind: 'saved' | 'limit') => {
    setSaveFeedback(kind);
    if (saveFeedbackTimerRef.current !== null) {
      window.clearTimeout(saveFeedbackTimerRef.current);
    }
    saveFeedbackTimerRef.current = window.setTimeout(() => {
      setSaveFeedback(null);
      saveFeedbackTimerRef.current = null;
    }, 2600);
  };

  const handleSaveCurrentSquad = () => {
    if (currentDraft.playerIds.length === 0) return;
    const squadName = (currentDraft.customName.trim() || defaultSquadName).slice(0, 60);
    const existingIdx = savedSquads.findIndex(
      (s) => s.mode === mode && s.name.trim().toLowerCase() === squadName.toLowerCase()
    );

    if (existingIdx === -1 && savedSquads.length >= MAX_SAVED_SQUADS) {
      showSaveFeedback('limit');
      return;
    }

    const now = Date.now();
    const squadEntry: SavedDreamXiSquad = {
      id:
        existingIdx !== -1
          ? savedSquads[existingIdx].id
          : `sq_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: squadName,
      mode,
      playerIds: currentDraft.playerIds,
      captainId: currentDraft.captainId,
      viceCaptainId: currentDraft.viceCaptainId,
      updatedAtMs: now,
    };

    const next =
      existingIdx !== -1
        ? [squadEntry, ...savedSquads.filter((_, idx) => idx !== existingIdx)]
        : [squadEntry, ...savedSquads];

    persistSavedSquads(next);
    showSaveFeedback('saved');
  };

  const handleLoadSavedSquad = (squad: SavedDreamXiSquad) => {
    setSharedLoaded(false);
    setMode(squad.mode);
    persistStore((prev) => ({
      ...prev,
      [squad.mode]: normalizeDreamXiDraft({
        playerIds: squad.playerIds,
        captainId: squad.captainId,
        viceCaptainId: squad.viceCaptainId,
        customName: squad.name,
      }),
    }));
  };

  const handleDeleteSavedSquad = (squadId: string) => {
    persistSavedSquads(savedSquads.filter((s) => s.id !== squadId));
  };

  const getModeLabel = (m: DreamXIMode): string => {
    if (m === 'odi') return t.dreamXI.modeOdi;
    if (m === 't20i') return t.dreamXI.modeT20i;
    if (m === 'women') return t.dreamXI.modeWomen;
    return t.dreamXI.modeAllTime;
  };

  const buildShareUrl = (): string => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://cricketer.bd';
    if (currentDraft.playerIds.length === 0) {
      return `${origin}/fanzone#dream-xi`;
    }
    const params = new URLSearchParams();
    params.set('xi', mode);
    params.set('p', currentDraft.playerIds.join(','));
    if (currentDraft.captainId) params.set('c', currentDraft.captainId);
    if (currentDraft.viceCaptainId) params.set('vc', currentDraft.viceCaptainId);
    if (currentDraft.customName.trim()) params.set('name', currentDraft.customName.trim());
    return `${origin}/fanzone?${params.toString()}#dream-xi`;
  };

  const handleCopySquadLink = async () => {
    if (currentDraft.playerIds.length === 0) return;

    const shareUrl = buildShareUrl();

    const markCopied = () => {
      const squadSig = `${mode}_${[...currentDraft.playerIds].sort().join('_').slice(0, 30)}`;
      track('dream_xi_share', {
        mode,
        playerCount: currentDraft.playerIds.length,
        squadKey: squadSig,
      });
      setCopiedLink(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedLink(false);
        copyTimerRef.current = null;
      }, 2500);
    };

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
        markCopied();
        return;
      }
    } catch {
      // Fallback below
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      if (ok) markCopied();
    } catch {
      // Ignore clipboard error
    }
  };

  const buildWhatsAppShareUrl = (): string => {
    const shareUrl = buildShareUrl();
    const squadTitle = currentDraft.customName.trim() || defaultSquadName;
    const capPlayer = draftedPlayers.find((p) => p.id === currentDraft.captainId);
    const vcPlayer = draftedPlayers.find((p) => p.id === currentDraft.viceCaptainId);
    const lineNames = draftedPlayers.map((p, idx) => {
      const name = lang === 'bn' ? translateCaptainName(p.knownAs, 'bn', p.id) : p.knownAs;
      const badge = p.id === currentDraft.captainId ? ' (C)' : p.id === currentDraft.viceCaptainId ? ' (VC)' : '';
      return `${formatNumber(idx + 1, lang)}. ${name}${badge}`;
    });
    const header =
      lang === 'bn'
        ? `🏏 আমার ${squadTitle} (Cricketer.bd)`
        : `🏏 My ${squadTitle} on Cricketer.bd`;
    const leadersLine =
      capPlayer || vcPlayer
        ? `\n${capPlayer ? `${t.dreamXI.captainShort}: ${lang === 'bn' ? translateCaptainName(capPlayer.knownAs, 'bn', capPlayer.id) : capPlayer.knownAs}` : ''}${capPlayer && vcPlayer ? ' · ' : ''}${vcPlayer ? `${t.dreamXI.viceCaptainShort}: ${lang === 'bn' ? translateCaptainName(vcPlayer.knownAs, 'bn', vcPlayer.id) : vcPlayer.knownAs}` : ''}`
        : '';
    const cta =
      lang === 'bn'
        ? `\n\nআমার একাদশ দেখুন ও নিজের দল সাজান:\n${shareUrl}`
        : `\n\nView my squad & build yours:\n${shareUrl}`;
    const text = `${header}${leadersLine}\n\n${lineNames.join('\n')}${cta}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  const formatStatLine = (player: Player): string => {
    const format = getModeFormatKey(mode);
    const agg = computeCareerDeeperStats(player.statsSummary, format);
    const cat = getPlayerRoleCategory(player.role);
    if (cat === 'Bowler') {
      const parts = [`${formatNumber(agg.wickets, lang)} ${t.common.wickets}`];
      if (agg.economy !== undefined) {
        parts.push(`${t.common.econShort} ${formatDecimal(agg.economy, lang, 2)}`);
      }
      return parts.join(' · ');
    }
    if (cat === 'All-rounder') {
      return `${formatNumber(agg.runs, lang)} ${t.common.runs} · ${formatNumber(agg.wickets, lang)} ${t.common.wickets}`;
    }
    const parts = [`${formatNumber(agg.runs, lang)} ${t.common.runs}`];
    if (agg.battingAvg !== undefined) {
      parts.push(`${t.common.avgShort} ${formatDecimal(agg.battingAvg, lang, 2)}`);
    }
    return parts.join(' · ');
  };

  const modes: { key: DreamXIMode; label: string }[] = [
    { key: 'all-time', label: t.dreamXI.modeAllTime },
    { key: 'odi', label: t.dreamXI.modeOdi },
    { key: 't20i', label: t.dreamXI.modeT20i },
    { key: 'women', label: t.dreamXI.modeWomen },
  ];

  const roleTabs: { key: RoleFilter; label: string; count: number }[] = [
    { key: 'all', label: t.dreamXI.roleAll, count: roleCountsInPool.all },
    { key: 'batters', label: t.dreamXI.roleBatters, count: roleCountsInPool.batters },
    { key: 'wk', label: t.dreamXI.roleWk, count: roleCountsInPool.wk },
    { key: 'all-rounders', label: t.dreamXI.roleAllRounders, count: roleCountsInPool['all-rounders'] },
    { key: 'bowlers', label: t.dreamXI.roleBowlers, count: roleCountsInPool.bowlers },
  ];

  const quotas = [
    {
      label: t.dreamXI.roleBatters,
      count: validation.counts.batters,
      min: 3,
      ok: validation.counts.batters >= 3,
    },
    {
      label: t.dreamXI.roleWk,
      count: validation.counts.wk,
      min: 1,
      ok: validation.counts.wk >= 1,
    },
    {
      label: t.dreamXI.roleAllRounders,
      count: validation.counts.allRounders,
      min: 1,
      ok: validation.counts.allRounders >= 1,
    },
    {
      label: t.dreamXI.roleBowlers,
      count: validation.counts.bowlers,
      min: 3,
      ok: validation.counts.bowlers >= 3,
    },
  ];

  return (
    <section id="dream-xi" className="scroll-mt-24">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-gray-100 dark:border-slate-800 overflow-hidden">
        {/* Top Editorial Header */}
        <div className="p-6 sm:p-8 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-flag-600 dark:text-emerald-400 mb-1.5">
                {t.dreamXI.sectionBadge}
              </p>
              <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-slate-100 tracking-tight">
                {t.dreamXI.title}
              </h2>
              <p className="text-sm text-gray-600 dark:text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
                {t.dreamXI.subtitle}
              </p>
            </div>

            {/* Format / Era Squad Mode Switcher */}
            <div className="flex flex-wrap gap-1.5 bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-gray-200 dark:border-slate-700 self-start lg:self-auto">
              {modes.map((m) => {
                const active = mode === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => {
                      setMode(m.key);
                      setSharedLoaded(false);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-flag-500 text-white shadow-xs'
                        : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* One-Tap Curated Legend XI Presets */}
          <div className="mt-4 pt-3.5 border-t border-gray-200/70 dark:border-slate-800/80 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 whitespace-nowrap shrink-0 mr-1">
              {lang === 'bn' ? 'দ্রুত একাদশ:' : 'Quick Load:'}
            </span>
            {CURATED_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleLoadPreset(preset)}
                className="min-h-[34px] px-3 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-400 text-xs font-bold text-gray-700 dark:text-slate-200 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {lang === 'bn' ? preset.labelBn : preset.labelEn}
              </button>
            ))}
          </div>

          {sharedLoaded && (
            <div className="mt-4 flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-flag-50 dark:bg-emerald-950/60 border border-flag-200 dark:border-emerald-800/70 text-xs font-medium text-flag-700 dark:text-emerald-300">
              <span>{t.dreamXI.sharedLoadedNotice}</span>
              <button
                type="button"
                onClick={() => setSharedLoaded(false)}
                aria-label={t.pwa.dismissNotice}
                className="p-1 text-flag-600 dark:text-emerald-400 hover:text-flag-800 dark:hover:text-emerald-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Two-Column Builder Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-gray-100 dark:divide-slate-800">
          {/* Left Column: Eligible Player Pool */}
          <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-slate-400">
                {t.dreamXI.playerPoolTitle}
              </h3>
              <span className="text-xs font-semibold text-gray-400 dark:text-slate-400 tabular-nums">
                {formatNumber(filteredPool.length, lang)} {t.dreamXI.playersAvailable}
              </span>
            </div>

            {/* Search & Favorites Toggle */}
            <div className="flex items-center gap-2 mb-3">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-gray-400 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={poolQuery}
                  onChange={(e) => setPoolQuery(e.target.value)}
                  placeholder={t.dreamXI.searchPoolPlaceholder}
                  className="w-full pl-9 pr-8 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm font-medium text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-flag-500/20 dark:focus:ring-emerald-400/25 focus:border-flag-500 dark:focus:border-emerald-400"
                />
                {poolQuery && (
                  <button
                    type="button"
                    onClick={() => setPoolQuery('')}
                    aria-label={t.a11y.clearSearch}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
              {favoriteIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setFavoritesOnly((prev) => !prev)}
                  aria-pressed={favoritesOnly}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    favoritesOnly
                      ? 'bg-flag-red-50 dark:bg-rose-950/60 border-flag-red-200 dark:border-rose-800 text-flag-red-600 dark:text-rose-300'
                      : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 hover:border-gray-300 dark:hover:border-slate-600'
                  }`}
                >
                  {t.dreamXI.favoritesOnly}
                </button>
              )}
            </div>

            {/* Role Filter Tabs */}
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {roleTabs.map((tab) => {
                const active = roleFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setRoleFilter(tab.key)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      active
                        ? 'bg-gray-900 dark:bg-emerald-500 text-white dark:text-slate-950'
                        : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {tab.label} ({formatNumber(tab.count, lang)})
                  </button>
                );
              })}
            </div>

            {/* Sort & Hide Drafted Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-500 dark:text-slate-400">
                <span>{lang === 'bn' ? 'সাজান:' : 'Sort:'}</span>
                <select
                  value={poolSort}
                  onChange={(e) => setPoolSort(e.target.value as PoolSortKey)}
                  aria-label={lang === 'bn' ? 'খেলোয়াড় তালিকা সাজান' : 'Sort player pool'}
                  className="px-2 py-1 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-[11px] font-bold text-gray-800 dark:text-slate-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-flag-500/30"
                >
                  <option value="impact">{lang === 'bn' ? 'প্রভাব' : 'Impact'}</option>
                  <option value="runs">{lang === 'bn' ? 'সর্বোচ্চ রান' : 'Most Runs'}</option>
                  <option value="wickets">{lang === 'bn' ? 'সর্বোচ্চ উইকেট' : 'Most Wickets'}</option>
                  <option value="matches">{lang === 'bn' ? 'সর্বোচ্চ ম্যাচ' : 'Most Matches'}</option>
                </select>
              </div>
              {currentDraft.playerIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHideDrafted((prev) => !prev)}
                  aria-pressed={hideDrafted}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    hideDrafted
                      ? 'bg-flag-50 dark:bg-emerald-950/60 border-flag-500 text-flag-700 dark:text-emerald-300'
                      : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 hover:border-gray-400'
                  }`}
                >
                  {lang === 'bn' ? 'নির্বাচিত লুকান' : 'Hide drafted'}
                </button>
              )}
            </div>

            {/* Scrollable Pool List */}
            <div className="border border-gray-200 dark:border-slate-800 rounded-2xl divide-y divide-gray-100 dark:divide-slate-800 overflow-y-auto max-h-[540px] flex-1">
              {filteredPool.length > 0 ? (
                filteredPool.map((player) => {
                  const isDrafted = currentDraft.playerIds.includes(player.id);
                  const isFull = currentDraft.playerIds.length >= 11;
                  const displayName =
                    lang === 'bn'
                      ? translateCaptainName(player.knownAs, 'bn', player.id)
                      : player.knownAs;

                  return (
                    <div
                      key={player.id}
                      className={`p-3 flex items-center justify-between gap-3 transition-colors ${
                        isDrafted
                          ? 'bg-flag-50/60 dark:bg-emerald-950/40'
                          : 'hover:bg-gray-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <PlayerAvatar
                          name={player.fullName}
                          imageUrl={player.imageUrl}
                          division={getPlayerDivision(player)}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/players/${player.id}`}
                            className="text-sm font-bold text-gray-900 dark:text-slate-100 hover:text-flag-600 dark:hover:text-emerald-400 truncate block"
                          >
                            {displayName}
                          </Link>
                          <p className="text-[11px] text-gray-500 dark:text-slate-400 truncate mt-0.5 tabular-nums">
                            {translateRole(player.role, lang)}
                            {player.district ? ` · ${translateDistrict(player.district, lang)}` : ''}
                          </p>
                          <p className="text-[11px] font-semibold text-gray-600 dark:text-slate-300 truncate tabular-nums">
                            {formatStatLine(player)}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleDraft(player.id)}
                        disabled={!isDrafted && isFull}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          isDrafted
                            ? 'bg-flag-500 text-white hover:bg-flag-600'
                            : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-400 hover:text-flag-600 dark:hover:text-emerald-400'
                        }`}
                      >
                        {isDrafted ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.dreamXI.draftedBtn}</span>
                          </>
                        ) : isFull ? (
                          <span>{t.dreamXI.squadFullBtn}</span>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.dreamXI.draftBtn}</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="py-12 px-4 text-center space-y-2.5">
                  <p className="text-xs font-medium text-gray-500 dark:text-slate-400">
                    {t.dreamXI.noPoolMatch}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPoolQuery('');
                      setRoleFilter('all');
                      setFavoritesOnly(false);
                      setHideDrafted(false);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-flag-600 hover:bg-flag-700 text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    {lang === 'bn' ? 'ফিল্টার রিসেট' : 'Reset filters'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Starting XI, Role Validation & Share */}
          <div className="lg:col-span-7 p-5 sm:p-6 space-y-5">
            {/* Squad Name + Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="flex-1 min-w-0">
                <label
                  htmlFor="dream-xi-name"
                  className="block text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-slate-400 mb-1"
                >
                  {t.dreamXI.squadNameLabel}
                </label>
                <input
                  id="dream-xi-name"
                  type="text"
                  maxLength={60}
                  value={currentDraft.customName}
                  onChange={(e) =>
                    updateCurrentDraft((prev) => ({ ...prev, customName: e.target.value }))
                  }
                  placeholder={defaultSquadName}
                  className="w-full px-3.5 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-sm font-bold text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-flag-500/20 dark:focus:ring-emerald-400/25 focus:border-flag-500 dark:focus:border-emerald-400"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleAutoPick}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.dreamXI.autoPickBtn}</span>
                </button>
                {currentDraft.playerIds.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={handleSaveCurrentSquad}
                      aria-live="polite"
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        saveFeedback === 'saved'
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-400 hover:text-flag-600 dark:hover:text-emerald-400'
                      }`}
                    >
                      {saveFeedback === 'saved' ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {saveFeedback === 'saved'
                          ? t.fanSync.squadSavedMsg
                          : t.fanSync.saveSquadBtn}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPosterOpen(true)}
                      aria-label={t.dreamXI.exportPosterAria}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gray-900 dark:bg-emerald-500 hover:bg-black dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                    >
                      <ImageDown className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.dreamXI.exportPosterBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopySquadLink}
                      aria-live="polite"
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        copiedLink
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-400 hover:text-flag-600 dark:hover:text-emerald-400'
                      }`}
                    >
                      {copiedLink ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {copiedLink ? t.dreamXI.squadLinkCopied : t.dreamXI.copySquadLink}
                      </span>
                    </button>
                    <a
                      href={buildWhatsAppShareUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleClearXI}
                      aria-label={t.dreamXI.clearXiBtn}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-600 dark:text-slate-300 hover:border-flag-red-300 dark:hover:border-rose-500/60 hover:text-flag-red-600 dark:hover:text-rose-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.dreamXI.clearXiBtn}</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Role Balance & Validation Strip */}
            <div className="border border-gray-200 dark:border-slate-800 rounded-2xl p-4 bg-gray-50/60 dark:bg-slate-800/50 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400">
                  {t.dreamXI.validationTitle}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold tabular-nums ${
                    validation.isRoleBalanced
                      ? 'text-flag-600 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {validation.isRoleBalanced ? (
                    <CheckCircle2 className="w-4 h-4 text-flag-600 dark:text-emerald-400" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  )}
                  <span>
                    {validation.isRoleBalanced
                      ? t.dreamXI.balancedBadge
                      : `${t.dreamXI.incompleteBadge} (${formatNumber(validation.counts.total, lang)}/${formatNumber(11, lang)})`}
                  </span>
                </span>
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-gray-200/70 dark:border-slate-700/80 tabular-nums">
                {quotas.map((q) => (
                  <div key={q.label}>
                    <dt className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      {q.label}
                    </dt>
                    <dd
                      className={`text-sm font-black mt-0.5 flex items-center gap-1 ${
                        q.ok
                          ? 'text-gray-900 dark:text-slate-100'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      <span>
                        {formatNumber(q.count, lang)}/{formatNumber(q.min, lang)}+
                      </span>
                      {q.ok && (
                        <Check className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400" aria-hidden="true" />
                      )}
                    </dd>
                  </div>
                ))}
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                    {t.dreamXI.bowlingOptionsLabel}
                  </dt>
                  <dd
                    className={`text-sm font-black mt-0.5 ${
                      validation.bowlingOptions >= 5
                        ? 'text-gray-900 dark:text-slate-100'
                        : 'text-gray-600 dark:text-slate-300'
                    }`}
                  >
                    {formatNumber(validation.bowlingOptions, lang)}
                  </dd>
                </div>
              </dl>

              {validation.issues.length > 0 && (
                <ul className="pt-2 border-t border-gray-200/70 dark:border-slate-700/80 space-y-1 text-xs text-gray-600 dark:text-slate-300">
                  {validation.issues.slice(0, 3).map((issue, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-amber-600 dark:text-amber-400 font-bold" aria-hidden="true">
                        ·
                      </span>
                      <span>{issue}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Starting XI: Pitch Formation View vs Batting Order List View */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
                  <span>{t.dreamXI.startingXiTitle}</span>
                  <span className="text-gray-700 dark:text-slate-200 tabular-nums ml-1">
                    ({formatNumber(draftedPlayers.length, lang)}/{formatNumber(11, lang)})
                  </span>
                </h3>

                <div
                  className="inline-flex items-center p-1 rounded-xl bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                  role="tablist"
                  aria-label={lang === 'bn' ? 'একাদশ দেখার ধরন' : 'Squad view mode'}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'pitch'}
                    onClick={() => setViewMode('pitch')}
                    className={`inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      viewMode === 'pitch'
                        ? 'bg-flag-500 text-white shadow-xs'
                        : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'পিচ ভিউ' : 'Pitch'}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'list'}
                    onClick={() => setViewMode('list')}
                    className={`inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      viewMode === 'list'
                        ? 'bg-flag-500 text-white shadow-xs'
                        : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    <ListOrdered className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'ব্যাটিং অর্ডার' : 'Order'}</span>
                  </button>
                </div>
              </div>

              {viewMode === 'pitch' ? (
                <DreamXIPitchBoard
                  players={draftedPlayers}
                  mode={mode}
                  captainId={currentDraft.captainId}
                  viceCaptainId={currentDraft.viceCaptainId}
                  onSetCaptain={handleSetCaptain}
                  onSetViceCaptain={handleSetViceCaptain}
                  onSwapLeadership={handleSwapLeadership}
                  onRemovePlayer={handleToggleDraft}
                />
              ) : (
              <div className="border border-gray-200 dark:border-slate-800 rounded-2xl divide-y divide-gray-100 dark:divide-slate-800 overflow-hidden">
                {Array.from({ length: 11 }, (_, idx) => {
                  const player = draftedPlayers[idx];
                  const slotNumber = String(idx + 1).padStart(2, '0');
                  const localizedSlot = lang === 'bn'
                    ? slotNumber.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])
                    : slotNumber;

                  if (!player) {
                    return (
                      <div
                        key={`empty-${idx}`}
                        className="px-3.5 py-2.5 flex items-center gap-3 bg-gray-50/40 dark:bg-slate-800/35 text-gray-400 dark:text-slate-500"
                      >
                        <span className="w-6 text-xs font-mono font-bold tabular-nums shrink-0">
                          {localizedSlot}.
                        </span>
                        <span className="text-xs font-medium italic">
                          {t.dreamXI.emptySlotHint}
                        </span>
                      </div>
                    );
                  }

                  const isCap = currentDraft.captainId === player.id;
                  const isVc = currentDraft.viceCaptainId === player.id;
                  const displayName =
                    lang === 'bn'
                      ? translateCaptainName(player.knownAs, 'bn', player.id)
                      : player.knownAs;

                  return (
                    <div
                      key={player.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-white dark:bg-slate-900 hover:bg-gray-50/60 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span className="w-6 text-xs font-mono font-black text-gray-400 dark:text-slate-500 tabular-nums shrink-0">
                          {localizedSlot}.
                        </span>
                        <PlayerAvatar
                          name={player.fullName}
                          imageUrl={player.imageUrl}
                          division={getPlayerDivision(player)}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/players/${player.id}`}
                            className="text-sm font-bold text-gray-900 dark:text-slate-100 hover:text-flag-600 dark:hover:text-emerald-400 truncate block"
                          >
                            {displayName}
                          </Link>
                          <p className="text-[11px] text-gray-500 dark:text-slate-400 truncate tabular-nums">
                            {translateRole(player.role, lang)} · {formatStatLine(player)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleSetCaptain(player.id)}
                          aria-pressed={isCap}
                          aria-label={`${t.dreamXI.setCaptainAria}: ${displayName}`}
                          className={`px-2 py-1 rounded-md text-[11px] font-black transition-colors cursor-pointer ${
                            isCap
                              ? 'bg-flag-500 text-white'
                              : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          {t.dreamXI.captainShort}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetViceCaptain(player.id)}
                          aria-pressed={isVc}
                          aria-label={`${t.dreamXI.setViceCaptainAria}: ${displayName}`}
                          className={`px-2 py-1 rounded-md text-[11px] font-black transition-colors cursor-pointer ${
                            isVc
                              ? 'bg-amber-500 text-white'
                              : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          {t.dreamXI.viceCaptainShort}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveSlot(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`${t.dreamXI.moveUpAria}: ${displayName}`}
                          className="p-1.5 rounded-md text-gray-400 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveSlot(idx, 1)}
                          disabled={idx === draftedPlayers.length - 1}
                          aria-label={`${t.dreamXI.moveDownAria}: ${displayName}`}
                          className="p-1.5 rounded-md text-gray-400 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleDraft(player.id)}
                          aria-label={`${t.dreamXI.removeFromXiAria}: ${displayName}`}
                          className="p-1.5 rounded-md text-gray-400 dark:text-slate-400 hover:text-flag-red-600 dark:hover:text-rose-400 hover:bg-flag-red-50 dark:hover:bg-rose-950/60 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              )}
            </div>

            {/* Combined Squad Stats Strip */}
            {draftedPlayers.length > 0 && (
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-gray-100 dark:border-slate-800 tabular-nums">
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-400">
                    {t.dreamXI.combinedRuns}
                  </dt>
                  <dd className="text-lg font-black text-gray-900 dark:text-slate-100 mt-0.5">
                    {formatNumber(squadTotals.runs, lang)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-400">
                    {t.dreamXI.combinedWickets}
                  </dt>
                  <dd className="text-lg font-black text-flag-red-500 dark:text-rose-400 mt-0.5">
                    {formatNumber(squadTotals.wickets, lang)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-400">
                    {t.dreamXI.combinedHundreds}
                  </dt>
                  <dd className="text-lg font-black text-gray-900 dark:text-slate-100 mt-0.5">
                    {formatNumber(squadTotals.hundreds, lang)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-400">
                    {t.dreamXI.combinedFiveWi}
                  </dt>
                  <dd className="text-lg font-black text-gray-900 dark:text-slate-100 mt-0.5">
                    {formatNumber(squadTotals.fiveWickets, lang)}
                  </dd>
                </div>
              </dl>
            )}

            {/* Saved Dream XI Squads Shelf (synced across devices when signed in) */}
            <div className="pt-4 border-t border-gray-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Bookmark className="w-3.5 h-3.5 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
                  <span>{t.fanSync.savedSquadsTitle}</span>
                </h3>
                <span className="text-xs font-bold text-gray-500 dark:text-slate-400 tabular-nums">
                  {formatNumber(savedSquads.length, lang)} / {formatNumber(MAX_SAVED_SQUADS, lang)}
                </span>
              </div>

              {saveFeedback === 'limit' && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900/70 rounded-xl px-3.5 py-2"
                >
                  {t.fanSync.maxSquadsReached}
                </p>
              )}

              {savedSquads.length === 0 ? (
                <p className="text-xs text-gray-500 dark:text-slate-400 bg-gray-50/70 dark:bg-slate-800/40 rounded-xl px-4 py-3 border border-dashed border-gray-200 dark:border-slate-700">
                  {t.fanSync.savedSquadsEmpty}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {savedSquads.map((squad) => (
                    <div
                      key={squad.id}
                      className="rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/60 dark:bg-slate-800/50 px-3.5 py-2.5 flex items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-900 dark:text-slate-100 truncate">
                          {squad.name}
                        </p>
                        <p className="text-[11px] text-gray-500 dark:text-slate-400 mt-0.5 tabular-nums truncate">
                          {getModeLabel(squad.mode)} · {formatNumber(squad.playerIds.length, lang)}{' '}
                          {t.fanSync.playersUnit}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleLoadSavedSquad(squad)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-400 text-[11px] font-bold text-gray-700 dark:text-slate-200 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <FolderOpen className="w-3 h-3" aria-hidden="true" />
                          <span>{t.fanSync.loadSquadBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSavedSquad(squad.id)}
                          aria-label={`${t.fanSync.deleteSquadAria}: ${squad.name}`}
                          className="p-1.5 rounded-lg text-gray-400 dark:text-slate-400 hover:text-flag-red-600 dark:hover:text-rose-400 hover:bg-flag-red-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <StatCardModal
        mode="dream-xi"
        isOpen={posterOpen && draftedPlayers.length > 0}
        onClose={() => setPosterOpen(false)}
        players={draftedPlayers}
        squadMode={mode}
        squadName={currentDraft.customName.trim() || defaultSquadName}
        captainId={currentDraft.captainId}
        viceCaptainId={currentDraft.viceCaptainId}
        totals={squadTotals}
        shareUrl={buildShareUrl()}
      />
    </section>
  );
}
