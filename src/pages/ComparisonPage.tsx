import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  Flame,
  History,
  Info,
  Search,
  X,
  Crown,
  User,
  GitCompare,
  ImageDown,
  MessageCircle,
  Plus,
  Radar,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTrackEvent } from '../hooks/useTrackEvent';
import {
  computeCareerDeeperStats,
  getPlayerDivision,
  matchesRoleFilter,
  parseBestBowling,
  parseHighScore,
} from '../services/players';
import {
  formatDecimal,
  formatNumber,
  getLocalizedPlayerName,
  localizeStatFigure,
  translateDistrict,
  translateDivision,
  translateDivisionShort,
  translateFormat,
  translateRole,
} from '../i18n/translations';
import { Player, PlayerDivision } from '../types/player';
import PlayerAvatar from '../components/PlayerAvatar';
import SEOHead from '../components/SEOHead';
import StatCardModal from '../components/StatCardModal';
import ImpactRadarChart from '../components/ImpactRadarChart';
import ComparisonFormatChart from '../components/ComparisonFormatChart';
import TaleOfTheTapeVerdict from '../components/TaleOfTheTapeVerdict';
import { computeTaleOfTheTapeVerdict } from '../utils/comparisonVerdict';
import {
  COMPARE_TRAY_EVENT,
  StoredComparison,
  buildComparePath,
  clearRecentComparisons,
  loadRecentComparisons,
  loadSavedComparisons,
  makeComparisonKey,
  recordRecentComparison,
  removeSavedComparison,
  toggleSavedComparison,
} from '../services/compareTray';

type Format = 'All' | 'Test' | 'ODI' | 'T20I';
type SlotKey = 'A' | 'B' | 'C';
type StatGroupFilter = 'all' | 'batting' | 'bowling';
type PresetFilter = 'all' | 'duel' | 'trio' | 'tigresses';
type StatMode = 'totals' | 'perMatch';
type PickerRoleFilter = 'all' | 'Batsman' | 'Bowler' | 'All-rounder' | 'Wicketkeeper Batsman';

interface ComparisonStats {
  matches: number;
  runs: number;
  battingAvg: number | null;
  strikeRate: number | null;
  highScore: string | null;
  hundreds: number;
  fifties: number;
  wickets: number;
  economy: number | null;
  fiveWickets: number;
  bestBowling: string | null;
}

type ComparisonCommonLabelKey =
  | 'matches'
  | 'runs'
  | 'battingAvg'
  | 'strikeRate'
  | 'highScore'
  | 'hundreds'
  | 'fifties'
  | 'wickets'
  | 'economy'
  | 'fiveWickets'
  | 'bestBowling';

interface StatRow {
  key: keyof ComparisonStats;
  labelKey: ComparisonCommonLabelKey;
  group: 'core' | 'batting' | 'bowling';
  kind?: 'number' | 'decimal' | 'highScore' | 'bestBowling';
  isLowerBetter?: boolean;
}

interface RivalryPreset {
  id: string;
  idA: string;
  idB: string;
  idC?: string;
  defaultFormat: Format;
  labelEn: string;
  labelBn: string;
  tagEn: string;
  tagBn: string;
}

const RIVALRY_PRESETS: RivalryPreset[] = [
  {
    id: 'golden-trio',
    idA: 'shakib-al-hasan',
    idB: 'tamim-iqbal',
    idC: 'mushfiqur-rahim',
    defaultFormat: 'ODI',
    labelEn: 'Shakib vs Tamim vs Mushfiq',
    labelBn: 'সাকিব বনাম তামিম বনাম মুশফিক',
    tagEn: 'Golden Era Trio',
    tagBn: 'সোনালী প্রজন্মের ত্রয়ী',
  },
  {
    id: 'pace-triad',
    idA: 'mashrafe-mortaza',
    idB: 'mustafizur-rahman',
    idC: 'taskin-ahmed',
    defaultFormat: 'ODI',
    labelEn: 'Mashrafe vs Mustafiz vs Taskin',
    labelBn: 'মাশরাফি বনাম মুস্তাফিজ বনাম তাসকিন',
    tagEn: 'Pace Triad',
    tagBn: 'পেস ত্রয়ী',
  },
  {
    id: 'tigresses-trio',
    idA: 'nigar-sultana',
    idB: 'salma-khatun',
    idC: 'jahanara-alam',
    defaultFormat: 'T20I',
    labelEn: 'Nigar vs Salma vs Jahanara',
    labelBn: 'নিগার বনাম সালমা বনাম জাহানারা',
    tagEn: 'Tigresses Icons',
    tagBn: 'টাইগ্রেস কিংবদন্তি',
  },
  {
    id: 'shakib-tamim',
    idA: 'shakib-al-hasan',
    idB: 'tamim-iqbal',
    defaultFormat: 'ODI',
    labelEn: 'Shakib vs Tamim',
    labelBn: 'সাকিব বনাম তামিম',
    tagEn: 'Golden Era Duel',
    tagBn: 'সোনালী দ্বৈরথ',
  },
  {
    id: 'mashrafe-mustafiz',
    idA: 'mashrafe-mortaza',
    idB: 'mustafizur-rahman',
    defaultFormat: 'ODI',
    labelEn: 'Mashrafe vs Mustafiz',
    labelBn: 'মাশরাফি বনাম মুস্তাফিজ',
    tagEn: 'Pace Leaders',
    tagBn: 'পেস তারকা',
  },
  {
    id: 'mushfiq-mahmudullah',
    idA: 'mushfiqur-rahim',
    idB: 'mahmudullah-riyad',
    defaultFormat: 'ODI',
    labelEn: 'Mushfiq vs Mahmudullah',
    labelBn: 'মুশফিক বনাম মাহমুদউল্লাহ',
    tagEn: 'Middle-Order Pillars',
    tagBn: 'মিডল-অর্ডার স্তম্ভ',
  },
];

const STAT_ROWS: StatRow[] = [
  { key: 'matches', labelKey: 'matches', group: 'core', kind: 'number' },
  { key: 'runs', labelKey: 'runs', group: 'batting', kind: 'number' },
  { key: 'battingAvg', labelKey: 'battingAvg', group: 'batting', kind: 'decimal' },
  { key: 'strikeRate', labelKey: 'strikeRate', group: 'batting', kind: 'decimal' },
  { key: 'highScore', labelKey: 'highScore', group: 'batting', kind: 'highScore' },
  { key: 'hundreds', labelKey: 'hundreds', group: 'batting', kind: 'number' },
  { key: 'fifties', labelKey: 'fifties', group: 'batting', kind: 'number' },
  { key: 'wickets', labelKey: 'wickets', group: 'bowling', kind: 'number' },
  { key: 'economy', labelKey: 'economy', group: 'bowling', kind: 'decimal', isLowerBetter: true },
  { key: 'fiveWickets', labelKey: 'fiveWickets', group: 'bowling', kind: 'number' },
  { key: 'bestBowling', labelKey: 'bestBowling', group: 'bowling', kind: 'bestBowling' },
];

const SLOT_THEME: Record<
  SlotKey,
  {
    labelText: string;
    valueText: string;
    barBg: string;
    dotBg: string;
    hoverBorder: string;
    hoverIcon: string;
  }
> = {
  A: {
    labelText: 'text-[#006a4e] dark:text-emerald-400',
    valueText: 'text-[#006a4e] dark:text-emerald-400',
    barBg: 'bg-[#006a4e] dark:bg-emerald-400',
    dotBg: 'bg-[#006a4e] dark:bg-emerald-400',
    hoverBorder: 'hover:border-[#006a4e] dark:hover:border-emerald-400',
    hoverIcon: 'hover:text-[#006a4e] dark:hover:text-emerald-400',
  },
  B: {
    labelText: 'text-[#f42a41] dark:text-rose-400',
    valueText: 'text-[#f42a41] dark:text-rose-400',
    barBg: 'bg-[#f42a41] dark:bg-rose-400',
    dotBg: 'bg-[#f42a41] dark:bg-rose-400',
    hoverBorder: 'hover:border-[#f42a41] dark:hover:border-rose-400',
    hoverIcon: 'hover:text-[#f42a41] dark:hover:text-rose-400',
  },
  C: {
    labelText: 'text-amber-600 dark:text-amber-400',
    valueText: 'text-amber-600 dark:text-amber-400',
    barBg: 'bg-amber-500 dark:bg-amber-400',
    dotBg: 'bg-amber-500 dark:bg-amber-400',
    hoverBorder: 'hover:border-amber-500 dark:hover:border-amber-400',
    hoverIcon: 'hover:text-amber-600 dark:hover:text-amber-400',
  },
};

function parseFormatParam(raw: string | null): Format | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'all') return 'All';
  if (normalized === 'test') return 'Test';
  if (normalized === 'odi') return 'ODI';
  if (normalized === 't20i') return 'T20I';
  return null;
}

function getNumericRankValue(row: StatRow, val: string | number | null | undefined): number | null {
  if (val === null || val === undefined) return null;

  if (row.kind === 'highScore') {
    const parsed = parseHighScore(typeof val === 'string' ? val : null);
    if (!parsed) return null;
    return parsed.runs + (parsed.notOut ? 0.5 : 0);
  }

  if (row.kind === 'bestBowling') {
    const parsed = parseBestBowling(typeof val === 'string' ? val : null);
    if (!parsed) return null;
    return parsed.wickets * 1000 + Math.max(0, 999 - Math.min(parsed.runs, 999));
  }

  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  if (row.kind === 'decimal') {
    return Math.round(val * 100) / 100;
  }
  return val;
}

interface MultiRowOutcome {
  status: 'winner' | 'tie' | 'zero' | 'none';
  winners: SlotKey[];
}

function evaluateMultiRowOutcome(
  row: StatRow,
  entries: Array<{ slot: SlotKey; stats: ComparisonStats | null }>
): MultiRowOutcome {
  const populated = entries.filter((e) => e.stats !== null);
  if (populated.length < 2) {
    return { status: 'none', winners: [] };
  }

  const ranked: Array<{ slot: SlotKey; raw: number; cmpScore: number }> = [];

  populated.forEach(({ slot, stats }) => {
    const val = stats ? stats[row.key] : null;
    const raw = getNumericRankValue(row, val);
    if (raw === null) return;
    if (row.isLowerBetter && raw <= 0) return;
    if (!row.isLowerBetter && raw <= 0) return;
    const cmpScore = row.isLowerBetter ? -raw : raw;
    ranked.push({ slot, raw, cmpScore });
  });

  if (ranked.length === 0) {
    return { status: 'zero', winners: [] };
  }

  const bestScore = Math.max(...ranked.map((r) => r.cmpScore));
  const winners = ranked
    .filter((r) => Math.abs(r.cmpScore - bestScore) < 1e-6)
    .map((r) => r.slot);

  if (winners.length > 1) {
    return { status: 'tie', winners };
  }
  return { status: 'winner', winners };
}

function computeSlotBarWidths(
  row: StatRow,
  valuesBySlot: Partial<Record<SlotKey, string | number | null | undefined>>,
  activeSlots: SlotKey[]
): Record<SlotKey, number> {
  const result: Record<SlotKey, number> = { A: 0, B: 0, C: 0 };
  const magnitudes: Partial<Record<SlotKey, number>> = {};

  activeSlots.forEach((slot) => {
    const raw = getNumericRankValue(row, valuesBySlot[slot]);
    if (raw === null || raw <= 0) {
      magnitudes[slot] = 0;
      return;
    }
    if (row.isLowerBetter) {
      magnitudes[slot] = 1 / raw;
    } else if (row.kind === 'bestBowling') {
      // Scale wickets smoothly so 5/20 vs 4/18 reads cleanly on the bar
      magnitudes[slot] = raw / 1000;
    } else {
      magnitudes[slot] = raw;
    }
  });

  if (activeSlots.length === 2) {
    const [s1, s2] = activeSlots;
    const m1 = magnitudes[s1] || 0;
    const m2 = magnitudes[s2] || 0;
    const total = m1 + m2;
    if (total > 0) {
      result[s1] = (m1 / total) * 100;
      result[s2] = (m2 / total) * 100;
    }
    return result;
  }

  const maxMag = Math.max(...activeSlots.map((s) => magnitudes[s] || 0), 0);
  if (maxMag > 0) {
    activeSlots.forEach((slot) => {
      result[slot] = ((magnitudes[slot] || 0) / maxMag) * 100;
    });
  }
  return result;
}

export default function ComparisonPage() {
  const { players: allPlayers } = useData();
  const { lang, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const { track } = useTrackEvent();
  const [playerA, setPlayerA] = useState<Player | null>(null);
  const [playerB, setPlayerB] = useState<Player | null>(null);
  const [playerC, setPlayerC] = useState<Player | null>(null);
  const [format, setFormat] = useState<Format>(
    () => parseFormatParam(searchParams.get('f')) || 'ODI'
  );
  const [divisionFilter, setDivisionFilter] = useState<'all' | PlayerDivision>('all');
  const [roleFilter, setRoleFilter] = useState<PickerRoleFilter>('all');
  const [presetFilter, setPresetFilter] = useState<PresetFilter>('all');
  const [statMode, setStatMode] = useState<StatMode>('totals');
  const [hideEmptyRows, setHideEmptyRows] = useState(false);
  const [edgesOnly, setEdgesOnly] = useState(false);
  const [recentMatchups, setRecentMatchups] = useState<StoredComparison[]>(() =>
    loadRecentComparisons()
  );
  const [savedMatchups, setSavedMatchups] = useState<StoredComparison[]>(() =>
    loadSavedComparisons()
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSelector, setActiveSelector] = useState<SlotKey | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [statCardOpen, setStatCardOpen] = useState(false);

  useEffect(() => {
    const sync = () => {
      setRecentMatchups(loadRecentComparisons());
      setSavedMatchups(loadSavedComparisons());
    };
    window.addEventListener(COMPARE_TRAY_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(COMPARE_TRAY_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const rawViewParam = searchParams.get('view');
  const statGroup: StatGroupFilter =
    rawViewParam === 'batting' || rawViewParam === 'bowling' ? rawViewParam : 'all';

  const updateStatGroup = (nextGroup: StatGroupFilter) => {
    const next = new URLSearchParams(searchParams);
    if (nextGroup === 'all') next.delete('view');
    else next.set('view', nextGroup);
    setSearchParams(next, { replace: true });
  };

  const handleClearAll = () => {
    setPlayerA(null);
    setPlayerB(null);
    setPlayerC(null);
    setActiveSelector(null);
    setSearchQuery('');
    const next = new URLSearchParams(searchParams);
    next.delete('a');
    next.delete('b');
    next.delete('c');
    setSearchParams(next, { replace: true });
  };

  const handleRandomMatchup = () => {
    const pool = allPlayers.filter((p) => getPlayerDivision(p) === 'men' && (p.statsSummary.odi?.matches || 0) >= 20);
    const source = pool.length >= 2 ? pool : allPlayers;
    if (source.length < 2) return;
    const idxA = Math.floor(Math.random() * source.length);
    let idxB = Math.floor(Math.random() * source.length);
    if (idxB === idxA) idxB = (idxA + 1) % source.length;
    const pA = source[idxA];
    const pB = source[idxB];
    setPlayerA(pA);
    setPlayerB(pB);
    setPlayerC(null);
    setActiveSelector(null);
    setSearchQuery('');
    const next = new URLSearchParams(searchParams);
    next.set('a', pA.id);
    next.set('b', pB.id);
    next.delete('c');
    setSearchParams(next, { replace: true });
  };

  const dropdownRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const paramA = searchParams.get('a');
    const paramB = searchParams.get('b');
    const paramC = searchParams.get('c');
    const paramF = parseFormatParam(searchParams.get('f'));
    const foundA = paramA ? allPlayers.find((p) => p.id === paramA) || null : null;
    const foundB = paramB ? allPlayers.find((p) => p.id === paramB) || null : null;
    const foundC = paramC ? allPlayers.find((p) => p.id === paramC) || null : null;
    setPlayerA((prev) => (prev?.id === foundA?.id ? prev : foundA));
    setPlayerB((prev) => (prev?.id === foundB?.id ? prev : foundB));
    setPlayerC((prev) => (prev?.id === foundC?.id ? prev : foundC));
    if (paramF) {
      setFormat((prev) => (prev === paramF ? prev : paramF));
    }
  }, [searchParams, allPlayers]);

  const updateFormat = (nextFormat: Format) => {
    setFormat(nextFormat);
    const next = new URLSearchParams(searchParams);
    next.set('f', nextFormat);
    setSearchParams(next, { replace: true });
  };

  const updateSelection = (slot: SlotKey, selected: Player | null) => {
    if (slot === 'A') setPlayerA(selected);
    else if (slot === 'B') setPlayerB(selected);
    else setPlayerC(selected);

    const next = new URLSearchParams(searchParams);
    const key = slot.toLowerCase();
    if (selected) next.set(key, selected.id);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const applyRivalryPreset = (preset: RivalryPreset) => {
    const foundA = allPlayers.find((p) => p.id === preset.idA) || null;
    const foundB = allPlayers.find((p) => p.id === preset.idB) || null;
    const foundC = preset.idC ? allPlayers.find((p) => p.id === preset.idC) || null : null;
    if (!foundA || !foundB) return;

    setPlayerA(foundA);
    setPlayerB(foundB);
    setPlayerC(foundC);
    setFormat(preset.defaultFormat);
    setActiveSelector(null);
    setSearchQuery('');

    const next = new URLSearchParams();
    next.set('a', foundA.id);
    next.set('b', foundB.id);
    if (foundC) next.set('c', foundC.id);
    next.set('f', preset.defaultFormat);
    setSearchParams(next, { replace: true });
  };

  const handleSwapOrRotatePlayers = () => {
    if (!playerA && !playerB && !playerC) return;

    if (playerC) {
      // Rotate A -> B -> C -> A
      const nextA = playerC;
      const nextB = playerA;
      const nextC = playerB;
      setPlayerA(nextA);
      setPlayerB(nextB);
      setPlayerC(nextC);

      const next = new URLSearchParams(searchParams);
      if (nextA) next.set('a', nextA.id);
      else next.delete('a');
      if (nextB) next.set('b', nextB.id);
      else next.delete('b');
      if (nextC) next.set('c', nextC.id);
      else next.delete('c');
      setSearchParams(next, { replace: true });
      return;
    }

    const nextA = playerB;
    const nextB = playerA;
    setPlayerA(nextA);
    setPlayerB(nextB);

    const next = new URLSearchParams(searchParams);
    if (nextA) next.set('a', nextA.id);
    else next.delete('a');
    if (nextB) next.set('b', nextB.id);
    else next.delete('b');
    setSearchParams(next, { replace: true });
  };

  const handleCopyComparisonLink = async () => {
    const params = new URLSearchParams();
    if (playerA) params.set('a', playerA.id);
    if (playerB) params.set('b', playerB.id);
    if (playerC) params.set('c', playerC.id);
    params.set('f', format);
    const shareUrl = `${window.location.origin}/compare?${params.toString()}`;

    const markCopied = () => {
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
      // Fall back to execCommand below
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
      // Clipboard blocked by browser policy
    }
  };

  useEffect(() => {
    if (playerA && playerB) {
      const ids = [playerA.id, playerB.id, ...(playerC ? [playerC.id] : [])];
      recordRecentComparison(ids, format);
      track('compare_players', {
        playerA: playerA.id,
        playerB: playerB.id,
        ...(playerC ? { playerC: playerC.id } : {}),
      });
    }
  }, [playerA, playerB, playerC, format, track]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setActiveSelector(null);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveSelector(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const availablePresets = useMemo(() => {
    const playerIds = new Set(allPlayers.map((p) => p.id));
    return RIVALRY_PRESETS.filter(
      (preset) =>
        playerIds.has(preset.idA) &&
        playerIds.has(preset.idB) &&
        (!preset.idC || playerIds.has(preset.idC))
    );
  }, [allPlayers]);

  const filteredPresets = useMemo(() => {
    if (presetFilter === 'all') return availablePresets;
    if (presetFilter === 'trio') return availablePresets.filter((p) => Boolean(p.idC));
    if (presetFilter === 'duel') return availablePresets.filter((p) => !p.idC);
    return availablePresets.filter((p) => p.id.includes('tigress'));
  }, [availablePresets, presetFilter]);

  const visibleStatRows = useMemo(() => {
    if (statGroup === 'all') return STAT_ROWS;
    return STAT_ROWS.filter((r) => r.group === 'core' || r.group === statGroup);
  }, [statGroup]);

  const selectedSeries = useMemo(() => {
    const list: Array<{ slot: SlotKey; player: Player }> = [];
    if (playerA) list.push({ slot: 'A', player: playerA });
    if (playerB) list.push({ slot: 'B', player: playerB });
    if (playerC) list.push({ slot: 'C', player: playerC });
    return list;
  }, [playerA, playerB, playerC]);

  const isTrioMode = Boolean(playerC);

  const availableFormats = useMemo<Format[]>(() => {
    const selected = selectedSeries.map((s) => s.player);
    if (selected.length === 0) {
      return divisionFilter === 'women' || divisionFilter === 'domestic'
        ? ['All', 'ODI', 'T20I']
        : ['All', 'Test', 'ODI', 'T20I'];
    }

    const hasTest = selected.some((p) => Boolean(p.statsSummary.test?.matches));
    const hasOdi = selected.some((p) => Boolean(p.statsSummary.odi?.matches));
    const hasT20i = selected.some((p) => Boolean(p.statsSummary.t20i?.matches));

    const tabs: Format[] = ['All'];
    if (hasTest) tabs.push('Test');
    if (hasOdi || (!hasTest && !hasT20i)) tabs.push('ODI');
    if (hasT20i) tabs.push('T20I');
    return tabs;
  }, [selectedSeries, divisionFilter]);

  useEffect(() => {
    if (!availableFormats.includes(format)) {
      setFormat(availableFormats.includes('ODI') ? 'ODI' : 'All');
    }
  }, [availableFormats, format]);

  const filteredPlayers = useMemo(() => {
    const excludedIds = new Set<string>();
    if (activeSelector !== 'A' && playerA) excludedIds.add(playerA.id);
    if (activeSelector !== 'B' && playerB) excludedIds.add(playerB.id);
    if (activeSelector !== 'C' && playerC) excludedIds.add(playerC.id);

    const q = searchQuery.trim().toLowerCase();
    return allPlayers
      .filter((p) => !excludedIds.has(p.id))
      .filter((p) => divisionFilter === 'all' || getPlayerDivision(p) === divisionFilter)
      .filter((p) => roleFilter === 'all' || matchesRoleFilter(p.role, [roleFilter]))
      .filter((p) => {
        if (!q) return true;
        const nameBnShort = getLocalizedPlayerName(p, 'bn', 'short').toLowerCase();
        const nameBnFull = getLocalizedPlayerName(p, 'bn', 'full').toLowerCase();
        const districtBn = p.district ? translateDistrict(p.district, 'bn').toLowerCase() : '';
        const roleBn = translateRole(p.role, 'bn').toLowerCase();
        return (
          p.fullName.toLowerCase().includes(q) ||
          p.knownAs.toLowerCase().includes(q) ||
          nameBnShort.includes(q) ||
          nameBnFull.includes(q) ||
          p.role.toLowerCase().includes(q) ||
          roleBn.includes(q) ||
          (p.district || '').toLowerCase().includes(q) ||
          districtBn.includes(q)
        );
      });
  }, [allPlayers, searchQuery, divisionFilter, roleFilter, activeSelector, playerA, playerB, playerC]);

  const getPlayerStats = (player: Player | null, currentFormat: Format): ComparisonStats | null => {
    if (!player) return null;

    const agg = computeCareerDeeperStats(
      player.statsSummary,
      currentFormat === 'All' ? undefined : currentFormat
    );

    if (agg.matches === 0 && agg.runs === 0 && agg.wickets === 0) {
      return null;
    }

    const hasBatting = agg.runs > 0 || (typeof agg.battingAvg === 'number' && agg.battingAvg > 0);
    const hasBowling = agg.wickets > 0 || (typeof agg.economy === 'number' && agg.economy > 0);

    return {
      matches: agg.matches,
      runs: agg.runs,
      battingAvg: hasBatting && typeof agg.battingAvg === 'number' ? agg.battingAvg : null,
      strikeRate: hasBatting && typeof agg.strikeRate === 'number' ? agg.strikeRate : null,
      highScore: agg.highScore ?? null,
      hundreds: agg.hundreds,
      fifties: agg.fifties,
      wickets: agg.wickets,
      economy: hasBowling && typeof agg.economy === 'number' && agg.economy > 0 ? agg.economy : null,
      fiveWickets: agg.fiveWickets,
      bestBowling: agg.bestBowling ?? null,
    };
  };

  const statsA = useMemo(() => getPlayerStats(playerA, format), [playerA, format]);
  const statsB = useMemo(() => getPlayerStats(playerB, format), [playerB, format]);
  const statsC = useMemo(() => getPlayerStats(playerC, format), [playerC, format]);

  const toRateStats = (s: ComparisonStats | null): ComparisonStats | null => {
    if (!s || s.matches <= 0) return s;
    return {
      ...s,
      runs: s.runs / s.matches,
      wickets: s.wickets / s.matches,
      hundreds: (s.hundreds / s.matches) * 100,
      fifties: (s.fifties / s.matches) * 100,
      fiveWickets: (s.fiveWickets / s.matches) * 100,
    };
  };

  const displayStatsA = useMemo(
    () => (statMode === 'perMatch' ? toRateStats(statsA) : statsA),
    [statsA, statMode]
  );
  const displayStatsB = useMemo(
    () => (statMode === 'perMatch' ? toRateStats(statsB) : statsB),
    [statsB, statMode]
  );
  const displayStatsC = useMemo(
    () => (statMode === 'perMatch' ? toRateStats(statsC) : statsC),
    [statsC, statMode]
  );

  const isRateCountingRow = (rowKey: keyof ComparisonStats): boolean =>
    statMode === 'perMatch' &&
    (rowKey === 'runs' ||
      rowKey === 'wickets' ||
      rowKey === 'hundreds' ||
      rowKey === 'fifties' ||
      rowKey === 'fiveWickets');

  const getRowDisplayLabel = (row: StatRow): string => {
    const base = t.common[row.labelKey];
    if (!isRateCountingRow(row.key)) return base;
    if (row.key === 'runs' || row.key === 'wickets') {
      return `${base} ${lang === 'bn' ? '/ ম্যাচ' : '/ Match'}`;
    }
    return `${base} ${lang === 'bn' ? '(প্রতি ১০০)' : '/ 100M'}`;
  };

  const filteredStatRows = useMemo(() => {
    if ((!hideEmptyRows && !edgesOnly) || selectedSeries.length === 0) return visibleStatRows;
    return visibleStatRows.filter((row) => {
      const outcome = evaluateMultiRowOutcome(row, [
        { slot: 'A', stats: displayStatsA },
        { slot: 'B', stats: displayStatsB },
        ...(isTrioMode ? [{ slot: 'C' as SlotKey, stats: displayStatsC }] : []),
      ]);
      if (hideEmptyRows && outcome.status === 'zero') return false;
      if (edgesOnly && (outcome.status === 'zero' || outcome.status === 'tie')) return false;
      return true;
    });
  }, [hideEmptyRows, edgesOnly, selectedSeries.length, visibleStatRows, displayStatsA, displayStatsB, displayStatsC, isTrioMode]);

  const currentComparisonIds = useMemo(
    () => selectedSeries.map((s) => s.player.id),
    [selectedSeries]
  );

  const isCurrentComparisonSaved = useMemo(() => {
    if (currentComparisonIds.length < 2) return false;
    const key = makeComparisonKey(currentComparisonIds, format);
    return savedMatchups.some((item) => item.key === key);
  }, [currentComparisonIds, format, savedMatchups]);

  const handleToggleSaveMatchup = () => {
    if (currentComparisonIds.length < 2) return;
    toggleSavedComparison(currentComparisonIds, format);
  };

  const renderMatchupLabel = (entry: StoredComparison) => {
    const byId = new Map(allPlayers.map((p) => [p.id, p]));
    const names = entry.ids
      .map((id) => byId.get(id))
      .filter((p): p is Player => Boolean(p))
      .map((p) => getLocalizedPlayerName(p, lang, 'short'));
    if (names.length < 2) return null;
    return names.join(lang === 'bn' ? ' বনাম ' : ' vs ');
  };

  const statsBySlot: Record<SlotKey, ComparisonStats | null> = useMemo(
    () => ({ A: statsA, B: statsB, C: statsC }),
    [statsA, statsB, statsC]
  );

  const activeSlots: SlotKey[] = isTrioMode ? ['A', 'B', 'C'] : ['A', 'B'];

  const scorecard = useMemo(() => {
    const entries = activeSlots.map((slot) => ({ slot, stats: statsBySlot[slot] }));
    const populatedCount = entries.filter((e) => e.stats !== null).length;
    if (populatedCount < 2) return null;

    let scoreA = 0;
    let scoreB = 0;
    let scoreC = 0;
    let ties = 0;

    STAT_ROWS.forEach((row) => {
      const outcome = evaluateMultiRowOutcome(row, entries);
      if (outcome.status === 'winner') {
        if (outcome.winners[0] === 'A') scoreA++;
        else if (outcome.winners[0] === 'B') scoreB++;
        else if (outcome.winners[0] === 'C') scoreC++;
      } else if (outcome.status === 'tie') {
        ties++;
      }
    });

    return { scoreA, scoreB, scoreC, ties };
  }, [activeSlots, statsBySlot]);

  const activeScorecard = useMemo(() => {
    if (!scorecard) return null;
    if (isTrioMode) {
      return {
        scoreA: scorecard.scoreA,
        scoreB: scorecard.scoreB,
        scoreC: scorecard.scoreC,
        ties: scorecard.ties,
      };
    }
    if (!statsA || !statsB) return null;
    let scoreA = 0;
    let scoreB = 0;
    let ties = 0;
    const pair = [
      { slot: 'A' as SlotKey, stats: statsA },
      { slot: 'B' as SlotKey, stats: statsB },
    ];
    STAT_ROWS.forEach((row) => {
      const outcome = evaluateMultiRowOutcome(row, pair);
      if (outcome.status === 'winner') {
        if (outcome.winners[0] === 'A') scoreA++;
        else if (outcome.winners[0] === 'B') scoreB++;
      } else if (outcome.status === 'tie') {
        ties++;
      }
    });
    return { scoreA, scoreB, ties };
  }, [isTrioMode, scorecard, statsA, statsB]);

  const missingFormatPlayers = useMemo(() => {
    if (selectedSeries.length < 2) return [];
    const missing = selectedSeries
      .filter(({ slot }) => !statsBySlot[slot])
      .map(({ player }) => player);
    return missing.length < selectedSeries.length ? missing : [];
  }, [selectedSeries, statsBySlot]);

  const verdict = useMemo(() => {
    if (selectedSeries.length < 2) return null;
    const entries = selectedSeries.map(({ slot, player }) => ({
      slot,
      player,
      stats: statsBySlot[slot],
    }));
    return computeTaleOfTheTapeVerdict(entries, format);
  }, [selectedSeries, statsBySlot, format]);

  const whatsappComparisonUrl = useMemo(() => {
    if (selectedSeries.length < 2) return '';
    const params = new URLSearchParams();
    if (playerA) params.set('a', playerA.id);
    if (playerB) params.set('b', playerB.id);
    if (playerC) params.set('c', playerC.id);
    params.set('f', format);
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}/compare?${params.toString()}`
        : `https://cricketer.bd/compare?${params.toString()}`;
    const names = selectedSeries
      .map(({ player }) => getLocalizedPlayerName(player, lang, 'short'))
      .join(lang === 'bn' ? ' বনাম ' : ' vs ');
    const fmtLabel = translateFormat(format, lang);
    const headline = verdict
      ? lang === 'bn'
        ? verdict.headlineBn
        : verdict.headlineEn
      : '';
    const text =
      lang === 'bn'
        ? `🏏 ${names} (${fmtLabel})\n${headline ? `📊 ${headline}\n` : ''}Cricketer.bd-এ তুলনা দেখুন: ${url}`
        : `🏏 ${names} (${fmtLabel})\n${headline ? `📊 ${headline}\n` : ''}See full Tale of the Tape on Cricketer.bd: ${url}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }, [selectedSeries, playerA, playerB, playerC, format, lang, verdict]);

  const renderValue = (row: StatRow, val: string | number | null | undefined) => {
    if (val === undefined || val === null) {
      return '—';
    }
    if (row.kind === 'highScore' || row.kind === 'bestBowling') {
      return localizeStatFigure(String(val), lang);
    }
    if (row.kind === 'decimal' || isRateCountingRow(row.key)) {
      return formatDecimal(Number(val), lang, 2);
    }
    return formatNumber(Number(val), lang);
  };

  const formatDiffReadout = (
    row: StatRow,
    valA: string | number | null | undefined,
    valB: string | number | null | undefined
  ): string | null => {
    const rawA = getNumericRankValue(row, valA);
    const rawB = getNumericRankValue(row, valB);
    if (rawA === null || rawB === null || rawA === rawB) return null;
    if (row.kind === 'bestBowling' || row.kind === 'highScore') {
      const pA = row.kind === 'highScore' ? parseHighScore(String(valA ?? '')) : parseBestBowling(String(valA ?? ''));
      const pB = row.kind === 'highScore' ? parseHighScore(String(valB ?? '')) : parseBestBowling(String(valB ?? ''));
      if (!pA || !pB) return null;
      if (row.kind === 'highScore') {
        const diff = Math.abs((pA as { runs: number }).runs - (pB as { runs: number }).runs);
        return diff > 0 ? `${lang === 'bn' ? 'ব্যবধান' : 'Gap'} ${formatNumber(diff, lang)}` : null;
      }
      const wDiff = Math.abs((pA as { wickets: number }).wickets - (pB as { wickets: number }).wickets);
      if (wDiff > 0) return `${lang === 'bn' ? 'ব্যবধান' : 'Gap'} ${formatNumber(wDiff, lang)}w`;
      const rDiff = Math.abs((pA as { runs: number }).runs - (pB as { runs: number }).runs);
      return rDiff > 0 ? `${formatNumber(rDiff, lang)} ${lang === 'bn' ? 'কম রান' : 'fewer runs'}` : null;
    }
    const diff = Math.abs(rawA - rawB);
    if (row.kind === 'decimal' || isRateCountingRow(row.key)) {
      return `${lang === 'bn' ? 'ব্যবধান' : 'Gap'} ${formatDecimal(diff, lang, 2)}`;
    }
    return `${lang === 'bn' ? 'ব্যবধান' : 'Gap'} ${formatNumber(diff, lang)}`;
  };

  const renderSelectorCard = (slot: SlotKey) => {
    const player = slot === 'A' ? playerA : slot === 'B' ? playerB : playerC;
    const theme = SLOT_THEME[slot];
    const slotLabel =
      slot === 'A'
        ? t.comparePage.playerA
        : slot === 'B'
          ? t.comparePage.playerB
          : t.comparePage.playerC;
    const emptyPrompt =
      slot === 'A'
        ? t.comparePage.selectPlayerA
        : slot === 'B'
          ? t.comparePage.selectPlayerB
          : t.comparePage.selectPlayerC;

    return (
      <div key={slot} className="relative">
        <div className="flex items-center justify-between mb-2 px-1">
          <p className={`text-[11px] font-black uppercase tracking-widest ${theme.labelText}`}>
            {slotLabel}
          </p>
          {slot === 'C' && !player && (
            <span className="text-[11px] font-medium text-gray-400 dark:text-slate-500">
              {t.comparePage.optionalSlot}
            </span>
          )}
        </div>
        <div
          className={`bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm border-2 transition-all flex items-center space-x-3.5 min-h-[108px] ${
            player
              ? 'border-gray-100 dark:border-slate-800'
              : `border-dashed border-gray-300 dark:border-slate-700 ${theme.hoverBorder}`
          }`}
        >
          {player ? (
            <>
              <button
                type="button"
                onClick={() => setActiveSelector(slot)}
                aria-label={`${slotLabel}: ${getLocalizedPlayerName(player, lang, 'full')}`}
                className="flex items-center space-x-3.5 flex-1 min-w-0 text-left rounded-xl cursor-pointer"
              >
                <PlayerAvatar
                  name={player.fullName}
                  imageUrl={player.imageUrl}
                  division={getPlayerDivision(player)}
                  size="md"
                />
                <div className="flex-1 min-w-0">
                  <h3 className="font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight truncate text-sm sm:text-base">
                    {getLocalizedPlayerName(player, lang, 'full')}
                  </h3>
                  <p className="text-[11px] text-gray-500 dark:text-slate-400 font-semibold truncate mt-0.5">
                    {translateDivision(getPlayerDivision(player), lang)} · {translateRole(player.role, lang)}
                  </p>
                  {player.district && (
                    <p className="text-[11px] text-gray-400 dark:text-slate-500 font-medium truncate">
                      {translateDistrict(player.district, lang)}
                    </p>
                  )}
                </div>
              </button>
              <div className="flex items-center gap-0.5 shrink-0">
                <Link
                  to={`/players/${player.id}`}
                  aria-label={`${t.common.viewProfile}: ${getLocalizedPlayerName(player, lang, 'full')}`}
                  className={`p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors text-gray-400 dark:text-slate-400 ${theme.hoverIcon}`}
                >
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => updateSelection(slot, null)}
                  aria-label={`${t.a11y.removePlayer}: ${getLocalizedPlayerName(player, lang, 'full')}`}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4 text-gray-400 dark:text-slate-400" aria-hidden="true" />
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setActiveSelector(slot)}
              className="flex flex-col items-center justify-center w-full py-3 text-gray-400 dark:text-slate-400 cursor-pointer rounded-xl hover:text-gray-600 dark:hover:text-slate-200 transition-colors"
            >
              {slot === 'C' ? (
                <Plus className="w-7 h-7 mb-1.5 opacity-40" aria-hidden="true" />
              ) : (
                <Search className="w-7 h-7 mb-1.5 opacity-30" aria-hidden="true" />
              )}
              <span className="text-xs sm:text-sm font-bold uppercase tracking-widest">
                {emptyPrompt}
              </span>
            </button>
          )}
        </div>
      </div>
    );
  };

  const isScorecardTied = (() => {
    if (!scorecard) return false;
    const scores = isTrioMode
      ? [scorecard.scoreA, scorecard.scoreB, scorecard.scoreC]
      : [scorecard.scoreA, scorecard.scoreB];
    const max = Math.max(...scores);
    return scores.filter((s) => s === max).length > 1;
  })();

  const dynamicSeo = useMemo(() => {
    const selected = [playerA, playerB, playerC].filter((p): p is Player => Boolean(p));
    if (selected.length < 2) {
      return {
        title: t.comparePage.seoTitle,
        description: t.comparePage.seoDesc,
      };
    }
    const vsText = lang === 'bn' ? ' বনাম ' : ' vs ';
    const names = selected.map((p) => getLocalizedPlayerName(p, lang, 'short')).join(vsText);
    const fmtLabel = format !== 'All' ? ` (${translateFormat(format, lang)})` : '';
    return {
      title:
        lang === 'bn'
          ? `${names}${fmtLabel} — পরিসংখ্যান তুলনা`
          : `${names}${fmtLabel} — Stats Comparison`,
      description:
        lang === 'bn'
          ? `${names}-এর আন্তর্জাতিক ক্রিকেট পরিসংখ্যান, ফরম্যাট চার্ট ও ইমপ্যাক্ট রাডার তুলনা দেখুন Cricketer.bd-এ।`
          : `Compare ${names}${fmtLabel} international cricket career stats, format charts, and impact radar side-by-side on Cricketer.bd.`,
    };
  }, [playerA, playerB, playerC, format, lang, t.comparePage.seoDesc, t.comparePage.seoTitle]);

  return (
    <div className="bg-gray-50 dark:bg-slate-950 min-h-screen pb-20">
      <SEOHead title={dynamicSeo.title} description={dynamicSeo.description} />

      {/* Hero Header */}
      <div className="bg-[#006a4e] dark:bg-[#043628] py-14 md:py-20 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 relative z-10 text-center">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400 mb-3">
            <GitCompare className="w-4 h-4" aria-hidden="true" />
            <span>{t.comparePage.badge}</span>
          </p>

          <h1 className="text-4xl md:text-6xl font-black text-white uppercase tracking-tight leading-none mb-4 text-balance">
            {t.comparePage.titlePrefix}{' '}
            <span className="text-amber-400">{t.comparePage.titleHighlight}</span>
          </h1>

          <p className="text-white/80 font-medium max-w-2xl mx-auto text-sm sm:text-base">
            {t.comparePage.subtitle}
          </p>
        </div>

        {/* Decorative Background */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 opacity-10 pointer-events-none">
          <ArrowLeftRight className="w-96 h-96 text-white" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 -mt-10 relative z-20">
        {/* 3-Slot Player Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6 relative">
          {renderSelectorCard('A')}
          {renderSelectorCard('B')}
          {renderSelectorCard('C')}

          {/* Search Dropdown */}
          <AnimatePresence>
            {activeSelector && (
              <motion.div
                ref={dropdownRef}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-700 z-50 max-h-96 overflow-hidden flex flex-col"
              >
                <div className="p-4 border-b border-gray-100 dark:border-slate-800 space-y-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-400 pointer-events-none" />
                    <input
                      autoFocus
                      type="text"
                      placeholder={t.comparePage.searchPlaceholder}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-9 py-2 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#006a4e]/20 dark:focus:ring-emerald-400/30"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label={lang === 'bn' ? 'সার্চ মুছুন' : 'Clear search'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { key: 'all', label: translateDivision('all', lang) },
                          { key: 'men', label: translateDivisionShort('men', lang) },
                          { key: 'women', label: translateDivisionShort('women', lang) },
                          { key: 'domestic', label: translateDivision('domestic', lang) },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setDivisionFilter(tab.key)}
                          className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            divisionFilter === tab.key
                              ? 'bg-[#006a4e] text-white'
                              : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    <span className="text-[11px] font-bold text-gray-400 dark:text-slate-500 tabular-nums whitespace-nowrap">
                      {lang === 'bn'
                        ? `${formatNumber(filteredPlayers.length, 'bn')} জন`
                        : `${filteredPlayers.length} players`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    {(
                      [
                        { key: 'all' as const, en: 'All Roles', bn: 'সব ভূমিকা' },
                        { key: 'Batsman' as const, en: 'Batters', bn: 'ব্যাটার' },
                        { key: 'Bowler' as const, en: 'Bowlers', bn: 'বোলার' },
                        { key: 'All-rounder' as const, en: 'All-rounders', bn: 'অলরাউন্ডার' },
                        { key: 'Wicketkeeper Batsman' as const, en: 'WK', bn: 'উইকেটরক্ষক' },
                      ] as const
                    ).map((roleTab) => (
                      <button
                        key={roleTab.key}
                        type="button"
                        onClick={() => setRoleFilter(roleTab.key)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          roleFilter === roleTab.key
                            ? 'bg-gray-900 dark:bg-white text-white dark:text-slate-950'
                            : 'bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-slate-300 border border-gray-200 dark:border-slate-700'
                        }`}
                      >
                        {lang === 'bn' ? roleTab.bn : roleTab.en}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="overflow-y-auto flex-1" role="listbox" aria-label={t.comparePage.searchPlaceholder}>
                  {filteredPlayers.length > 0 ? (
                    filteredPlayers.map((player) => (
                      <button
                        key={player.id}
                        type="button"
                        role="option"
                        aria-selected={false}
                        onClick={() => {
                          updateSelection(activeSelector, player);
                          setActiveSelector(null);
                          setSearchQuery('');
                        }}
                        className="w-full text-left p-4 hover:bg-gray-50 dark:hover:bg-slate-800/80 cursor-pointer flex items-center space-x-3 transition-colors border-b border-gray-50 dark:border-slate-800 last:border-0"
                      >
                        <PlayerAvatar
                          name={player.fullName}
                          imageUrl={player.imageUrl}
                          division={getPlayerDivision(player)}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-gray-900 dark:text-slate-100 text-sm truncate">
                            {getLocalizedPlayerName(player, lang, 'full')}
                          </p>
                          <p className="text-[11px] text-gray-500 dark:text-slate-400 font-medium truncate">
                            {translateDivision(getPlayerDivision(player), lang)} · {translateRole(player.role, lang)}
                            {player.district ? ` · ${translateDistrict(player.district, lang)}` : ''}
                          </p>
                        </div>
                      </button>
                    ))
                  ) : (
                    <div className="p-8 text-center text-gray-400 dark:text-slate-400">
                      <p className="text-sm font-medium">
                        {t.comparePage.noMatch} &quot;{searchQuery}&quot;
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Classic Rivalries & Trios Presets */}
        {availablePresets.length > 0 && (
          <div className="mb-8 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#f42a41] dark:text-rose-400" aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-slate-200">
                  {t.comparePage.classicRivalries}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all' as const, labelEn: 'All', labelBn: 'সব' },
                    { id: 'duel' as const, labelEn: 'Duels', labelBn: 'দ্বৈরথ' },
                    { id: 'trio' as const, labelEn: 'Trios', labelBn: 'ত্রিমুখী' },
                    { id: 'tigresses' as const, labelEn: 'Tigresses', labelBn: 'টাইগ্রেস' },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setPresetFilter(pill.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      presetFilter === pill.id
                        ? 'bg-[#006a4e] text-white'
                        : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {lang === 'bn' ? pill.labelBn : pill.labelEn}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleRandomMatchup}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors cursor-pointer"
                >
                  <Shuffle className="w-3 h-3" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'র‍্যান্ডম' : 'Random'}</span>
                </button>
                {selectedSeries.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-gray-500 dark:text-slate-400 hover:text-[#f42a41] dark:hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'মুছুন' : 'Clear'}</span>
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredPresets.map((preset) => {
                const isActive =
                  playerA?.id === preset.idA &&
                  playerB?.id === preset.idB &&
                  (preset.idC ? playerC?.id === preset.idC : !playerC);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyRivalryPreset(preset)}
                    className={`text-left px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#006a4e]/5 dark:bg-emerald-950/60 border-[#006a4e] dark:border-emerald-500 shadow-xs'
                        : 'bg-gray-50/70 dark:bg-slate-800/60 border-gray-200/80 dark:border-slate-700 hover:border-[#006a4e]/40 dark:hover:border-emerald-500/50 hover:bg-white dark:hover:bg-slate-800'
                    }`}
                  >
                    <p
                      className={`text-xs font-bold truncate ${
                        isActive ? 'text-[#006a4e] dark:text-emerald-400' : 'text-gray-900 dark:text-slate-100'
                      }`}
                    >
                      {lang === 'bn' ? preset.labelBn : preset.labelEn}
                    </p>
                    <p className="text-[11px] font-medium text-gray-500 dark:text-slate-400 mt-0.5 truncate">
                      {preset.idC ? t.comparePage.trioTag : t.comparePage.duelTag} ·{' '}
                      {lang === 'bn' ? preset.tagBn : preset.tagEn} ·{' '}
                      {translateFormat(preset.defaultFormat, lang)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Saved & Recent Matchups (localStorage only, zero Firestore) */}
        {(savedMatchups.length > 0 || recentMatchups.length > 0) && (
          <div className="mb-8 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs p-4 space-y-3">
            {savedMatchups.length > 0 && (
              <div className="space-y-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  <Bookmark className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'সংরক্ষিত তুলনা' : 'Saved Matchups'}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {savedMatchups.map((item) => {
                    const label = renderMatchupLabel(item);
                    if (!label) return null;
                    return (
                      <div
                        key={item.key}
                        className="inline-flex items-center rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 overflow-hidden"
                      >
                        <Link
                          to={buildComparePath(item.ids, item.format)}
                          className="px-3 py-1.5 text-xs font-bold text-amber-950 dark:text-amber-100 hover:bg-amber-100/80 dark:hover:bg-amber-900/50 transition-colors whitespace-nowrap"
                        >
                          {label} · <span className="opacity-70">{translateFormat(item.format, lang)}</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeSavedComparison(item.key)}
                          aria-label={lang === 'bn' ? 'সংরক্ষণ সরান' : 'Remove saved matchup'}
                          className="px-2 py-1.5 text-amber-700/70 hover:text-flag-red-600 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {recentMatchups.length > 0 && (
              <div className={savedMatchups.length > 0 ? 'pt-3 border-t border-gray-100 dark:border-slate-800 space-y-2' : 'space-y-2'}>
                <div className="flex items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-gray-500 dark:text-slate-400">
                    <History className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'সাম্প্রতিক তুলনা' : 'Recent Matchups'}</span>
                  </p>
                  <button
                    type="button"
                    onClick={clearRecentComparisons}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-400 hover:text-flag-red-600 dark:hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'মুছুন' : 'Clear'}</span>
                  </button>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  {recentMatchups.map((item) => {
                    const label = renderMatchupLabel(item);
                    if (!label) return null;
                    return (
                      <Link
                        key={item.key}
                        to={buildComparePath(item.ids, item.format)}
                        className="px-3 py-1.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-[#006a4e] dark:hover:border-emerald-500 text-xs font-bold text-gray-700 dark:text-slate-200 whitespace-nowrap shrink-0 transition-colors"
                      >
                        {label} · <span className="text-gray-400 dark:text-slate-500">{translateFormat(item.format, lang)}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Format Tabs & Share Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-8">
          <div
            role="tablist"
            aria-label={t.common.formats}
            className="bg-white dark:bg-slate-900 p-1.5 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 flex space-x-1 overflow-x-auto max-w-full"
          >
            {availableFormats.map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={format === f}
                onClick={() => updateFormat(f)}
                className={`px-5 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  format === f
                    ? 'bg-[#006a4e] text-white shadow-md'
                    : 'text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800'
                }`}
              >
                {translateFormat(f, lang)}
              </button>
            ))}
          </div>

          {selectedSeries.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 shrink-0">
              {playerA && playerB && (
                <button
                  type="button"
                  onClick={handleToggleSaveMatchup}
                  aria-pressed={isCurrentComparisonSaved}
                  className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    isCurrentComparisonSaved
                      ? 'bg-amber-400 border-amber-400 text-gray-950 shadow-xs'
                      : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-amber-400'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 shrink-0 ${isCurrentComparisonSaved ? 'fill-current' : ''}`} aria-hidden="true" />
                  <span>
                    {isCurrentComparisonSaved
                      ? lang === 'bn'
                        ? 'সংরক্ষিত'
                        : 'Saved'
                      : lang === 'bn'
                        ? 'সংরক্ষণ'
                        : 'Save'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyComparisonLink}
                aria-live="polite"
                className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  copiedLink
                    ? 'bg-[#006a4e] border-[#006a4e] text-white shadow-sm'
                    : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-[#006a4e] dark:hover:border-emerald-400 hover:text-[#006a4e] dark:hover:text-emerald-400'
                }`}
              >
                {copiedLink ? (
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {copiedLink ? t.comparePage.comparisonLinkCopied : t.comparePage.copyComparisonLink}
                </span>
              </button>

              {playerA && playerB && (
                <>
                  <button
                    type="button"
                    onClick={() => setStatCardOpen(true)}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#006a4e] hover:bg-[#00553e] text-white text-xs font-bold transition-all cursor-pointer shadow-xs whitespace-nowrap shrink-0"
                  >
                    <ImageDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {isTrioMode
                        ? lang === 'bn'
                          ? 'ত্রিমুখী পোস্টার (PNG)'
                          : 'Trio Poster (PNG)'
                        : lang === 'bn'
                          ? 'টেল অব দ্য টেপ (PNG)'
                          : 'Tale of the Tape (PNG)'}
                    </span>
                  </button>
                  {whatsappComparisonUrl && (
                    <a
                      href={whatsappComparisonUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1fbd5a] text-slate-950 text-xs font-extrabold transition-all shadow-xs whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
                    </a>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Scorecard Banner */}
        <AnimatePresence>
          {scorecard && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-center mb-8"
            >
              <div className="bg-white dark:bg-slate-900 px-6 sm:px-8 py-4 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-center gap-6 sm:gap-8">
                <div className="text-center min-w-[72px]">
                  <p className="text-3xl sm:text-4xl font-black text-[#006a4e] dark:text-emerald-400 tabular-nums">
                    {formatNumber(scorecard.scoreA, lang)}
                  </p>
                  <p className="text-[11px] font-bold text-gray-500 dark:text-slate-400 mt-0.5">
                    {playerA ? getLocalizedPlayerName(playerA, lang, 'short') : t.comparePage.playerA}
                  </p>
                </div>

                <div className="text-center px-5 sm:px-7 border-x border-gray-100 dark:border-slate-800">
                  <p className="text-xs font-black text-gray-900 dark:text-slate-100 uppercase tracking-widest">
                    {isScorecardTied ? t.comparePage.allTied : t.comparePage.statsWon}
                  </p>
                  {scorecard.ties > 0 && (
                    <p className="text-xs font-bold text-amber-600 dark:text-amber-400 mt-0.5 tabular-nums">
                      {formatNumber(scorecard.ties, lang)} {t.comparePage.tied}
                    </p>
                  )}
                </div>

                <div className="text-center min-w-[72px]">
                  <p className="text-3xl sm:text-4xl font-black text-[#f42a41] dark:text-rose-400 tabular-nums">
                    {formatNumber(scorecard.scoreB, lang)}
                  </p>
                  <p className="text-[11px] font-bold text-gray-500 dark:text-slate-400 mt-0.5">
                    {playerB ? getLocalizedPlayerName(playerB, lang, 'short') : t.comparePage.playerB}
                  </p>
                </div>

                {isTrioMode && (
                  <>
                    <div
                      aria-hidden="true"
                      className="hidden sm:block h-10 w-px bg-gray-100 dark:bg-slate-800"
                    />
                    <div className="text-center min-w-[72px]">
                      <p className="text-3xl sm:text-4xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
                        {formatNumber(scorecard.scoreC, lang)}
                      </p>
                      <p className="text-[11px] font-bold text-gray-500 dark:text-slate-400 mt-0.5">
                        {playerC ? getLocalizedPlayerName(playerC, lang, 'short') : t.comparePage.playerC}
                      </p>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tale of the Tape Verdict & Cross-Format Leaders */}
        {verdict && selectedSeries.length >= 2 && (
          <TaleOfTheTapeVerdict
            verdict={verdict}
            activeFormat={format}
            onSelectFormat={updateFormat}
            onOpenPoster={() => setStatCardOpen(true)}
            whatsappShareUrl={whatsappComparisonUrl}
            isTrioMode={isTrioMode}
          />
        )}

        {/* Single-format missing stats notice */}
        {missingFormatPlayers.length > 0 && (
          <div className="mb-6 flex items-center justify-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 text-xs font-medium">
              <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <span>
                <strong>
                  {missingFormatPlayers
                    .map((p) => getLocalizedPlayerName(p, lang, 'full'))
                    .join(', ')}
                </strong>{' '}
                {t.comparePage.noFormatStatsSuffix} {translateFormat(format, lang)}
              </span>
            </div>
          </div>
        )}

        {/* Visual Career Analytics Deck (Impact Radar + Format Breakdown) */}
        {selectedSeries.length >= 2 && (
          <section
            aria-labelledby="comparison-visuals-heading"
            className="mb-8 space-y-4"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
              <div>
                <h2
                  id="comparison-visuals-heading"
                  className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-slate-100"
                >
                  {t.charts.comparisonChartsTitle}
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 mt-0.5">
                  {t.charts.comparisonChartsSubtitle}
                </p>
              </div>
              <span className="text-xs font-semibold text-gray-500 dark:text-slate-400">
                {translateFormat(format, lang)}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              {/* Overlaid Impact Radar */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-slate-800 flex flex-col">
                <div className="mb-3">
                  <h3 className="text-base font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2">
                    <Radar className="w-4 h-4 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
                    <span>
                      {t.charts.impactRadarTitle} · {translateFormat(format, lang)}
                    </span>
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                    {t.charts.impactRadarSubtitle}
                  </p>
                </div>
                <ImpactRadarChart series={selectedSeries} scope={format} />
              </div>

              {/* Format-by-Format Breakdown */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-slate-800 flex flex-col">
                <ComparisonFormatChart series={selectedSeries} />
              </div>
            </div>
          </section>
        )}

        {/* Comparison Table */}
        <div id="comparison-table" className="scroll-mt-24 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
          {selectedSeries.length > 0 && (
            <div className="px-4 sm:px-6 py-3 bg-gray-50/80 dark:bg-slate-800/40 border-b border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={lang === 'bn' ? 'পরিসংখ্যান ধরন' : 'Filter stat rows'}>
                {(
                  [
                    { id: 'all' as const, labelEn: 'All Stats', labelBn: 'সব' },
                    { id: 'batting' as const, labelEn: 'Batting', labelBn: 'ব্যাটিং' },
                    { id: 'bowling' as const, labelEn: 'Bowling', labelBn: 'বোলিং' },
                  ] as const
                ).map((pill) => {
                  const active = statGroup === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => updateStatGroup(pill.id)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#006a4e] text-white'
                          : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-300 border border-gray-200 dark:border-slate-700 hover:border-[#006a4e]/50'
                      }`}
                    >
                      {lang === 'bn' ? pill.labelBn : pill.labelEn}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setHideEmptyRows((prev) => !prev)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                    hideEmptyRows
                      ? 'bg-gray-900 dark:bg-white text-white dark:text-slate-950 border-gray-900 dark:border-white'
                      : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700'
                  }`}
                >
                  {lang === 'bn' ? 'ফাঁকা বাদ' : 'Hide empty'}
                </button>
                <button
                  type="button"
                  onClick={() => setEdgesOnly((prev) => !prev)}
                  aria-pressed={edgesOnly}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                    edgesOnly
                      ? 'bg-amber-400 text-gray-950 border-amber-400'
                      : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-amber-400'
                  }`}
                >
                  {lang === 'bn' ? 'শুধু এগিয়ে' : 'Edges only'}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl p-0.5 gap-0.5">
                  {(
                    [
                      { id: 'totals' as const, en: 'Totals', bn: 'মোট' },
                      { id: 'perMatch' as const, en: 'Per Match', bn: 'ম্যাচ প্রতি' },
                    ] as const
                  ).map((modeOpt) => (
                    <button
                      key={modeOpt.id}
                      type="button"
                      onClick={() => setStatMode(modeOpt.id)}
                      className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        statMode === modeOpt.id
                          ? 'bg-[#006a4e] text-white'
                          : 'text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {lang === 'bn' ? modeOpt.bn : modeOpt.en}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] font-bold text-gray-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                  {lang === 'bn'
                    ? `${formatNumber(filteredStatRows.length, 'bn')}টি`
                    : `${filteredStatRows.length} rows`}
                </span>
              </div>
            </div>
          )}

          {!isTrioMode ? (
            /* Classic 2-Player Symmetric Table */
            <>
              <div className="grid grid-cols-3 bg-gray-50/70 dark:bg-slate-800/60 border-b border-gray-100 dark:border-slate-800">
                <div className="p-5 sm:p-6 text-center border-r border-gray-100 dark:border-slate-800">
                  <p className="text-[11px] font-black text-[#006a4e] dark:text-emerald-400 uppercase tracking-widest mb-1">
                    {t.comparePage.playerA}
                  </p>
                  <h3 className="font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight truncate">
                    {playerA ? getLocalizedPlayerName(playerA, lang, 'short') : t.comparePage.selectPlayer}
                  </h3>
                </div>
                <div className="p-5 sm:p-6 text-center flex items-center justify-center">
                  {playerA || playerB ? (
                    <button
                      type="button"
                      onClick={handleSwapOrRotatePlayers}
                      title={t.comparePage.swapPlayers}
                      aria-label={t.comparePage.swapPlayers}
                      className="p-2.5 rounded-full bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-500 dark:text-slate-300 hover:text-[#006a4e] dark:hover:text-emerald-400 hover:border-[#006a4e]/40 dark:hover:border-emerald-500/60 shadow-xs transition-colors cursor-pointer"
                    >
                      <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  ) : (
                    <ArrowLeftRight className="w-5 h-5 text-gray-300 dark:text-slate-600" aria-hidden="true" />
                  )}
                </div>
                <div className="p-5 sm:p-6 text-center border-l border-gray-100 dark:border-slate-800">
                  <p className="text-[11px] font-black text-[#f42a41] dark:text-rose-400 uppercase tracking-widest mb-1">
                    {t.comparePage.playerB}
                  </p>
                  <h3 className="font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight truncate">
                    {playerB ? getLocalizedPlayerName(playerB, lang, 'short') : t.comparePage.selectPlayer}
                  </h3>
                </div>
              </div>

              <div className="divide-y divide-gray-50 dark:divide-slate-800/80">
                {playerA || playerB ? (
                  filteredStatRows.map((row, idx) => {
                    const valA = displayStatsA ? displayStatsA[row.key] : undefined;
                    const valB = displayStatsB ? displayStatsB[row.key] : undefined;
                    const outcome = evaluateMultiRowOutcome(row, [
                      { slot: 'A', stats: displayStatsA },
                      { slot: 'B', stats: displayStatsB },
                    ]);
                    const bars = computeSlotBarWidths(row, { A: valA, B: valB }, ['A', 'B']);
                    const label = getRowDisplayLabel(row);
                    const diffText = formatDiffReadout(row, valA, valB);

                    const isTie = outcome.status === 'tie';
                    const isZero = outcome.status === 'zero';
                    const aWins = outcome.status === 'winner' && outcome.winners[0] === 'A';
                    const bWins = outcome.status === 'winner' && outcome.winners[0] === 'B';

                    return (
                      <div
                        key={row.key}
                        className={`grid grid-cols-3 items-center ${
                          idx % 2 === 0 ? 'bg-white dark:bg-slate-900' : 'bg-gray-50/40 dark:bg-slate-800/35'
                        }`}
                      >
                        {/* Player A Value */}
                        <div className="p-4 sm:p-6 text-center relative">
                          <div className="flex items-center justify-center space-x-1.5 sm:space-x-2">
                            {aWins && <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" aria-hidden="true" />}
                            <span
                              className={`text-base sm:text-lg font-black tabular-nums ${
                                aWins
                                  ? 'text-[#006a4e] dark:text-emerald-400'
                                  : isTie
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : isZero
                                      ? 'text-gray-300 dark:text-slate-600'
                                      : 'text-gray-500 dark:text-slate-400'
                              }`}
                            >
                              {renderValue(row, valA)}
                            </span>
                          </div>
                          <div className="absolute bottom-2 left-3 right-3 sm:left-5 sm:right-5 h-1 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all duration-300 ${isTie ? 'bg-amber-400' : 'bg-[#006a4e] dark:bg-emerald-400'}`}
                              style={{ width: `${bars.A}%` }}
                            />
                          </div>
                        </div>

                        {/* Stat Label & Delta */}
                        <div className="p-3 sm:p-5 text-center">
                          <p className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                            {label}
                          </p>
                          {isTie && (
                            <p className="mt-1 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                              {t.comparePage.tieLabel}
                            </p>
                          )}
                          {isZero && (
                            <p className="mt-1 text-[11px] font-medium text-gray-300 dark:text-slate-600">
                              {t.comparePage.noStatData}
                            </p>
                          )}
                          {!isTie && !isZero && diffText && (
                            <p className="mt-1 text-[10px] sm:text-[11px] font-semibold text-gray-400 dark:text-slate-500 tabular-nums">
                              {diffText}
                            </p>
                          )}
                        </div>

                        {/* Player B Value */}
                        <div className="p-4 sm:p-6 text-center relative">
                          <div className="flex items-center justify-center space-x-1.5 sm:space-x-2">
                            <span
                              className={`text-base sm:text-lg font-black tabular-nums ${
                                bWins
                                  ? 'text-[#f42a41] dark:text-rose-400'
                                  : isTie
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : isZero
                                      ? 'text-gray-300 dark:text-slate-600'
                                      : 'text-gray-500 dark:text-slate-400'
                              }`}
                            >
                              {renderValue(row, valB)}
                            </span>
                            {bWins && <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" aria-hidden="true" />}
                          </div>
                          <div className="absolute bottom-2 left-3 right-3 sm:left-5 sm:right-5 h-1 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden flex justify-end">
                            <div
                              className={`h-full transition-all duration-300 ${isTie ? 'bg-amber-400' : 'bg-[#f42a41] dark:bg-rose-400'}`}
                              style={{ width: `${bars.B}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="p-16 sm:p-20 text-center">
                    <div className="w-16 h-16 bg-gray-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-5">
                      <User className="w-8 h-8 text-gray-300 dark:text-slate-600" aria-hidden="true" />
                    </div>
                    <h3 className="text-xl font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight mb-2">
                      {t.comparePage.readyTitle}
                    </h3>
                    <p className="text-gray-500 dark:text-slate-400 font-medium max-w-sm mx-auto text-sm">
                      {t.comparePage.readyDesc}
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* 3-Player Side-by-Side Comparison Table */
            <div className="overflow-x-auto">
              <div className="min-w-[600px]">
                <div className="grid grid-cols-12 bg-gray-50/70 dark:bg-slate-800/60 border-b border-gray-100 dark:border-slate-800 items-center">
                  <div className="col-span-3 sticky left-0 z-10 bg-gray-50 dark:bg-slate-800 p-4 sm:p-5 flex items-center justify-between gap-2 border-r border-gray-100 dark:border-slate-700">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      {t.comparePage.statColumn}
                    </span>
                    <button
                      type="button"
                      onClick={handleSwapOrRotatePlayers}
                      title={t.comparePage.rotatePlayers}
                      aria-label={t.comparePage.rotatePlayers}
                      className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-500 dark:text-slate-300 hover:text-[#006a4e] dark:hover:text-emerald-400 transition-colors cursor-pointer"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  {(['A', 'B', 'C'] as const).map((slot) => {
                    const p = slot === 'A' ? playerA : slot === 'B' ? playerB : playerC;
                    const theme = SLOT_THEME[slot];
                    const slotLabel =
                      slot === 'A'
                        ? t.comparePage.playerA
                        : slot === 'B'
                          ? t.comparePage.playerB
                          : t.comparePage.playerC;
                    return (
                      <div
                        key={slot}
                        className="col-span-3 p-4 sm:p-5 text-center border-r last:border-r-0 border-gray-100 dark:border-slate-800"
                      >
                        <p className={`text-[10px] font-black uppercase tracking-widest mb-0.5 ${theme.labelText}`}>
                          {slotLabel}
                        </p>
                        <h3 className="font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight text-sm truncate">
                          {p ? getLocalizedPlayerName(p, lang, 'short') : t.comparePage.selectPlayer}
                        </h3>
                      </div>
                    );
                  })}
                </div>

                <div className="divide-y divide-gray-50 dark:divide-slate-800/80">
                  {filteredStatRows.map((row, idx) => {
                    const values = {
                      A: displayStatsA ? displayStatsA[row.key] : undefined,
                      B: displayStatsB ? displayStatsB[row.key] : undefined,
                      C: displayStatsC ? displayStatsC[row.key] : undefined,
                    };
                    const outcome = evaluateMultiRowOutcome(row, [
                      { slot: 'A', stats: displayStatsA },
                      { slot: 'B', stats: displayStatsB },
                      { slot: 'C', stats: displayStatsC },
                    ]);
                    const bars = computeSlotBarWidths(row, values, ['A', 'B', 'C']);
                    const label = getRowDisplayLabel(row);
                    const isZero = outcome.status === 'zero';
                    const isTie = outcome.status === 'tie';

                    return (
                      <div
                        key={row.key}
                        className={`grid grid-cols-12 items-center ${
                          idx % 2 === 0 ? 'bg-white dark:bg-slate-900' : 'bg-gray-50/40 dark:bg-slate-800/35'
                        }`}
                      >
                        {/* Stat Label (Sticky on mobile scroll) */}
                        <div className={`col-span-3 sticky left-0 z-10 p-3.5 sm:p-5 border-r border-gray-100/70 dark:border-slate-800/80 ${
                          idx % 2 === 0 ? 'bg-white dark:bg-slate-900' : 'bg-gray-50 dark:bg-slate-900'
                        }`}>
                          <p className="text-xs font-bold text-gray-700 dark:text-slate-200">
                            {label}
                          </p>
                          {isTie && (
                            <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 mt-0.5">
                              {t.comparePage.tieLabel}
                            </p>
                          )}
                          {isZero && (
                            <p className="text-[11px] font-medium text-gray-400 dark:text-slate-500 mt-0.5">
                              {t.comparePage.noStatData}
                            </p>
                          )}
                        </div>

                        {/* Player A / B / C Cells */}
                        {(['A', 'B', 'C'] as const).map((slot) => {
                          const theme = SLOT_THEME[slot];
                          const isWinner =
                            outcome.status === 'winner' && outcome.winners.includes(slot);
                          const isTiedWinner =
                            outcome.status === 'tie' && outcome.winners.includes(slot);

                          return (
                            <div
                              key={slot}
                              className="col-span-3 p-4 sm:p-5 text-center relative border-r last:border-r-0 border-gray-100/70 dark:border-slate-800/80"
                            >
                              <div className="flex items-center justify-center gap-1.5">
                                {isWinner && (
                                  <Crown
                                    className="w-3.5 h-3.5 text-amber-400 shrink-0"
                                    aria-hidden="true"
                                  />
                                )}
                                <span
                                  className={`text-base sm:text-lg font-black tabular-nums ${
                                    isWinner
                                      ? theme.valueText
                                      : isTiedWinner
                                        ? 'text-amber-600 dark:text-amber-400'
                                        : isZero
                                          ? 'text-gray-300 dark:text-slate-600'
                                          : 'text-gray-500 dark:text-slate-400'
                                  }`}
                                >
                                  {renderValue(row, values[slot])}
                                </span>
                              </div>
                              <div className="mt-2.5 h-1.5 w-full bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className={`h-full transition-all duration-300 rounded-full ${
                                    isTiedWinner ? 'bg-amber-400' : theme.barBg
                                  }`}
                                  style={{ width: `${bars[slot]}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Legend */}
        {selectedSeries.length > 0 && (
          <div className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-3 px-4 text-xs text-gray-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-[#006a4e] dark:bg-emerald-400 rounded-xs" aria-hidden="true" />
              <span className="font-semibold">{t.comparePage.playerAAdvantage}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-[#f42a41] dark:bg-rose-400 rounded-xs" aria-hidden="true" />
              <span className="font-semibold">{t.comparePage.playerBAdvantage}</span>
            </div>
            {isTrioMode && (
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 bg-amber-500 dark:bg-amber-400 rounded-xs" aria-hidden="true" />
                <span className="font-semibold">{t.comparePage.playerCAdvantage}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Crown className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span className="font-semibold">{t.comparePage.winningStat}</span>
            </div>
          </div>
        )}
      </div>

      {playerA && playerB && (
        <StatCardModal
          isOpen={statCardOpen}
          onClose={() => setStatCardOpen(false)}
          mode="comparison"
          playerA={playerA}
          playerB={playerB}
          playerC={playerC}
          format={format}
          availableFormats={availableFormats}
          onFormatChange={updateFormat}
          statsA={statsA}
          statsB={statsB}
          statsC={statsC}
          scorecard={activeScorecard}
          verdictLine={
            verdict ? (lang === 'bn' ? verdict.posterLineBn : verdict.posterLineEn) : undefined
          }
        />
      )}
    </div>
  );
}
