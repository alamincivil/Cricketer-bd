import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  Copy,
  Flame,
  Info,
  Search,
  X,
  Crown,
  User,
  GitCompare,
  ImageDown,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTrackEvent } from '../hooks/useTrackEvent';
import {
  compareBestBowling,
  compareHighScores,
  computeCareerDeeperStats,
  getPlayerDivision,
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

type Format = 'All' | 'Test' | 'ODI' | 'T20I';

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
  kind?: 'number' | 'decimal' | 'highScore' | 'bestBowling';
  isLowerBetter?: boolean;
}

interface RivalryPreset {
  id: string;
  idA: string;
  idB: string;
  defaultFormat: Format;
  labelEn: string;
  labelBn: string;
  tagEn: string;
  tagBn: string;
}

const RIVALRY_PRESETS: RivalryPreset[] = [
  {
    id: 'shakib-tamim',
    idA: 'shakib-al-hasan',
    idB: 'tamim-iqbal',
    defaultFormat: 'ODI',
    labelEn: 'Shakib vs Tamim',
    labelBn: 'সাকিব বনাম তামিম',
    tagEn: 'Golden Era Icons',
    tagBn: 'সোনালী প্রজন্ম',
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
    id: 'nigar-salma',
    idA: 'nigar-sultana',
    idB: 'salma-khatun',
    defaultFormat: 'T20I',
    labelEn: 'Nigar Sultana vs Salma Khatun',
    labelBn: 'নিগার সুলতানা বনাম সালমা খাতুন',
    tagEn: 'Tigresses Captains',
    tagBn: 'টাইগ্রেস অধিনায়ক',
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
  { key: 'matches', labelKey: 'matches', kind: 'number' },
  { key: 'runs', labelKey: 'runs', kind: 'number' },
  { key: 'battingAvg', labelKey: 'battingAvg', kind: 'decimal' },
  { key: 'strikeRate', labelKey: 'strikeRate', kind: 'decimal' },
  { key: 'highScore', labelKey: 'highScore', kind: 'highScore' },
  { key: 'hundreds', labelKey: 'hundreds', kind: 'number' },
  { key: 'fifties', labelKey: 'fifties', kind: 'number' },
  { key: 'wickets', labelKey: 'wickets', kind: 'number' },
  { key: 'economy', labelKey: 'economy', kind: 'decimal', isLowerBetter: true },
  { key: 'fiveWickets', labelKey: 'fiveWickets', kind: 'number' },
  { key: 'bestBowling', labelKey: 'bestBowling', kind: 'bestBowling' },
];

function parseFormatParam(raw: string | null): Format | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'all') return 'All';
  if (normalized === 'test') return 'Test';
  if (normalized === 'odi') return 'ODI';
  if (normalized === 't20i') return 'T20I';
  return null;
}

export default function ComparisonPage() {
  const { players: allPlayers } = useData();
  const { lang, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const { track } = useTrackEvent();
  const [playerA, setPlayerA] = useState<Player | null>(null);
  const [playerB, setPlayerB] = useState<Player | null>(null);
  const [format, setFormat] = useState<Format>(() => parseFormatParam(searchParams.get('f')) || 'ODI');
  const [divisionFilter, setDivisionFilter] = useState<'all' | PlayerDivision>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSelector, setActiveSelector] = useState<'A' | 'B' | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [statCardOpen, setStatCardOpen] = useState(false);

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
    const paramF = parseFormatParam(searchParams.get('f'));
    const foundA = paramA ? allPlayers.find((p) => p.id === paramA) || null : null;
    const foundB = paramB ? allPlayers.find((p) => p.id === paramB) || null : null;
    setPlayerA((prev) => (prev?.id === foundA?.id ? prev : foundA));
    setPlayerB((prev) => (prev?.id === foundB?.id ? prev : foundB));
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

  const updateSelection = (slot: 'A' | 'B', selected: Player | null) => {
    if (slot === 'A') setPlayerA(selected);
    else setPlayerB(selected);

    const next = new URLSearchParams(searchParams);
    const key = slot === 'A' ? 'a' : 'b';
    if (selected) next.set(key, selected.id);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const applyRivalryPreset = (preset: RivalryPreset) => {
    const foundA = allPlayers.find((p) => p.id === preset.idA) || null;
    const foundB = allPlayers.find((p) => p.id === preset.idB) || null;
    if (!foundA || !foundB) return;

    setPlayerA(foundA);
    setPlayerB(foundB);
    setFormat(preset.defaultFormat);
    setActiveSelector(null);
    setSearchQuery('');

    const next = new URLSearchParams();
    next.set('a', foundA.id);
    next.set('b', foundB.id);
    next.set('f', preset.defaultFormat);
    setSearchParams(next, { replace: true });
  };

  const handleSwapPlayers = () => {
    if (!playerA && !playerB) return;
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
      track('compare_players', { playerA: playerA.id, playerB: playerB.id });
    }
  }, [playerA, playerB, track]);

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
    return RIVALRY_PRESETS.filter((preset) => playerIds.has(preset.idA) && playerIds.has(preset.idB));
  }, [allPlayers]);

  const availableFormats = useMemo<Format[]>(() => {
    const selected = [playerA, playerB].filter((p): p is Player => Boolean(p));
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
  }, [playerA, playerB, divisionFilter]);

  useEffect(() => {
    if (!availableFormats.includes(format)) {
      setFormat(availableFormats.includes('ODI') ? 'ODI' : 'All');
    }
  }, [availableFormats, format]);

  const filteredPlayers = useMemo(() => {
    const otherPlayerId = activeSelector === 'A' ? playerB?.id : playerA?.id;
    const q = searchQuery.trim().toLowerCase();
    return allPlayers
      .filter((p) => p.id !== otherPlayerId)
      .filter((p) => divisionFilter === 'all' || getPlayerDivision(p) === divisionFilter)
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
  }, [allPlayers, searchQuery, divisionFilter, activeSelector, playerA, playerB]);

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

  const compareRowOutcome = (
    row: StatRow,
    sA: ComparisonStats | null,
    sB: ComparisonStats | null
  ): 'A' | 'B' | 'tie' | 'zero' | null => {
    if (!sA || !sB) return null;

    if (row.kind === 'highScore') {
      const a = sA.highScore;
      const b = sB.highScore;
      if (!a && !b) return 'zero';
      return compareHighScores(a, b);
    }

    if (row.kind === 'bestBowling') {
      const a = sA.bestBowling;
      const b = sB.bestBowling;
      if (!a && !b) return 'zero';
      return compareBestBowling(a, b);
    }

    const valA = sA[row.key] as number | null;
    const valB = sB[row.key] as number | null;

    if ((valA === null || valA === undefined) && (valB === null || valB === undefined)) {
      return 'zero';
    }
    if (valA !== null && valA !== undefined && (valB === null || valB === undefined)) {
      return valA > 0 ? 'A' : 'zero';
    }
    if ((valA === null || valA === undefined) && valB !== null && valB !== undefined) {
      return valB > 0 ? 'B' : 'zero';
    }

    const isDecimal = row.kind === 'decimal';
    const cmpA = isDecimal ? Math.round((valA as number) * 100) / 100 : (valA as number);
    const cmpB = isDecimal ? Math.round((valB as number) * 100) / 100 : (valB as number);

    if (cmpA === 0 && cmpB === 0) return 'zero';
    if (cmpA === cmpB) return 'tie';
    if (row.isLowerBetter) return cmpA < cmpB ? 'A' : 'B';
    return cmpA > cmpB ? 'A' : 'B';
  };

  const scorecard = useMemo(() => {
    if (!statsA || !statsB) return null;
    let scoreA = 0;
    let scoreB = 0;
    let ties = 0;
    STAT_ROWS.forEach((row) => {
      const outcome = compareRowOutcome(row, statsA, statsB);
      if (outcome === 'A') scoreA++;
      else if (outcome === 'B') scoreB++;
      else if (outcome === 'tie') ties++;
    });
    return { scoreA, scoreB, ties };
  }, [statsA, statsB]);

  const missingFormatPlayer = useMemo(() => {
    if (!playerA || !playerB) return null;
    if (!statsA && statsB) return playerA;
    if (statsA && !statsB) return playerB;
    return null;
  }, [playerA, playerB, statsA, statsB]);

  const renderValue = (row: StatRow, val: string | number | null | undefined) => {
    if (val === undefined || val === null) {
      return '—';
    }
    if (row.kind === 'highScore' || row.kind === 'bestBowling') {
      return localizeStatFigure(String(val), lang);
    }
    if (row.kind === 'decimal') {
      return formatDecimal(Number(val), lang, 2);
    }
    return formatNumber(Number(val), lang);
  };

  const computeBarWidths = (
    row: StatRow,
    valA: string | number | null | undefined,
    valB: string | number | null | undefined
  ): { barA: number; barB: number } => {
    let numA: number | null = null;
    let numB: number | null = null;

    if (row.kind === 'highScore') {
      const pA = parseHighScore(typeof valA === 'string' ? valA : null);
      const pB = parseHighScore(typeof valB === 'string' ? valB : null);
      numA = pA ? pA.runs + (pA.notOut ? 0.5 : 0) : null;
      numB = pB ? pB.runs + (pB.notOut ? 0.5 : 0) : null;
    } else if (row.kind === 'bestBowling') {
      const pA = parseBestBowling(typeof valA === 'string' ? valA : null);
      const pB = parseBestBowling(typeof valB === 'string' ? valB : null);
      numA = pA ? pA.wickets + Math.max(0, 100 - Math.min(pA.runs, 99)) / 1000 : null;
      numB = pB ? pB.wickets + Math.max(0, 100 - Math.min(pB.runs, 99)) / 1000 : null;
    } else {
      numA = typeof valA === 'number' ? valA : null;
      numB = typeof valB === 'number' ? valB : null;
    }

    if (row.isLowerBetter) {
      const validA = numA !== null && numA > 0;
      const validB = numB !== null && numB > 0;
      if (validA && validB) {
        const invA = 1 / (numA as number);
        const invB = 1 / (numB as number);
        const total = invA + invB;
        return { barA: (invA / total) * 100, barB: (invB / total) * 100 };
      }
      if (validA) return { barA: 100, barB: 0 };
      if (validB) return { barA: 0, barB: 100 };
      return { barA: 0, barB: 0 };
    }

    if (numA !== null && numB !== null) {
      const total = numA + numB;
      if (total > 0) {
        return { barA: (numA / total) * 100, barB: (numB / total) * 100 };
      }
      return { barA: 0, barB: 0 };
    }
    if (numA !== null && numA > 0) return { barA: 100, barB: 0 };
    if (numB !== null && numB > 0) return { barA: 0, barB: 100 };
    return { barA: 0, barB: 0 };
  };

  return (
    <div className="bg-gray-50 dark:bg-slate-950 min-h-screen pb-20">
      <SEOHead title={t.comparePage.seoTitle} description={t.comparePage.seoDesc} />

      {/* Hero Header */}
      <div className="bg-[#006a4e] dark:bg-[#043628] py-16 md:py-24 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center space-x-2 bg-white/10 px-4 py-1.5 rounded-full border border-white/20 mb-6"
          >
            <GitCompare className="w-4 h-4 text-amber-400" />
            <span className="text-[10px] font-black uppercase tracking-widest text-white">
              {t.comparePage.badge}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-4xl md:text-7xl font-black text-white uppercase tracking-tighter leading-none mb-4"
          >
            {t.comparePage.titlePrefix} <span className="text-amber-400">{t.comparePage.titleHighlight}</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-white/70 font-medium max-w-xl mx-auto"
          >
            {t.comparePage.subtitle}
          </motion.p>
        </div>

        {/* Decorative Background */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 opacity-10 pointer-events-none">
          <ArrowLeftRight className="w-96 h-96 text-white" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 -mt-12 relative z-20">
        {/* Player Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 relative">
          {/* Player A Selector */}
          <div className="relative">
            <p className="text-[10px] font-black text-[#006a4e] dark:text-emerald-400 uppercase tracking-widest mb-2 ml-2">
              {t.comparePage.playerA}
            </p>
            <div
              className={`bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border-2 transition-all flex items-center space-x-4 ${
                playerA
                  ? 'border-gray-100 dark:border-slate-800'
                  : 'border-dashed border-gray-300 dark:border-slate-700 hover:border-[#006a4e] dark:hover:border-emerald-400'
              }`}
            >
              {playerA ? (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveSelector('A')}
                    aria-label={`${t.comparePage.playerA}: ${getLocalizedPlayerName(playerA, lang, 'full')}`}
                    className="flex items-center space-x-4 flex-1 min-w-0 text-left rounded-xl cursor-pointer"
                  >
                    <PlayerAvatar
                      name={playerA.fullName}
                      imageUrl={playerA.imageUrl}
                      division={getPlayerDivision(playerA)}
                      size="md"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight truncate">
                        {getLocalizedPlayerName(playerA, lang, 'full')}
                      </h3>
                      <p className="text-xs text-gray-400 dark:text-slate-400 font-bold uppercase tracking-widest truncate">
                        {translateDivision(getPlayerDivision(playerA), lang)} · {translateRole(playerA.role, lang)}
                      </p>
                      {playerA.district && (
                        <p className="text-[10px] text-gray-400 dark:text-slate-400 font-medium">
                          {translateDistrict(playerA.district, lang)}
                        </p>
                      )}
                    </div>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <Link
                      to={`/players/${playerA.id}`}
                      aria-label={`${t.common.viewProfile}: ${getLocalizedPlayerName(playerA, lang, 'full')}`}
                      className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors text-gray-400 dark:text-slate-400 hover:text-[#006a4e] dark:hover:text-emerald-400"
                    >
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => updateSelection('A', null)}
                      aria-label={`${t.a11y.removePlayer}: ${getLocalizedPlayerName(playerA, lang, 'full')}`}
                      className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
                    >
                      <X className="w-5 h-5 text-gray-400 dark:text-slate-400" aria-hidden="true" />
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveSelector('A')}
                  className="flex flex-col items-center justify-center w-full py-4 text-gray-400 dark:text-slate-400 cursor-pointer rounded-xl"
                >
                  <Search className="w-8 h-8 mb-2 opacity-20" aria-hidden="true" />
                  <span className="text-sm font-bold uppercase tracking-widest">
                    {t.comparePage.selectPlayerA}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Player B Selector */}
          <div className="relative">
            <p className="text-[10px] font-black text-[#f42a41] dark:text-rose-400 uppercase tracking-widest mb-2 ml-2">
              {t.comparePage.playerB}
            </p>
            <div
              className={`bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border-2 transition-all flex items-center space-x-4 ${
                playerB
                  ? 'border-gray-100 dark:border-slate-800'
                  : 'border-dashed border-gray-300 dark:border-slate-700 hover:border-[#f42a41] dark:hover:border-rose-400'
              }`}
            >
              {playerB ? (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveSelector('B')}
                    aria-label={`${t.comparePage.playerB}: ${getLocalizedPlayerName(playerB, lang, 'full')}`}
                    className="flex items-center space-x-4 flex-1 min-w-0 text-left rounded-xl cursor-pointer"
                  >
                    <PlayerAvatar
                      name={playerB.fullName}
                      imageUrl={playerB.imageUrl}
                      division={getPlayerDivision(playerB)}
                      size="md"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight truncate">
                        {getLocalizedPlayerName(playerB, lang, 'full')}
                      </h3>
                      <p className="text-xs text-gray-400 dark:text-slate-400 font-bold uppercase tracking-widest truncate">
                        {translateDivision(getPlayerDivision(playerB), lang)} · {translateRole(playerB.role, lang)}
                      </p>
                      {playerB.district && (
                        <p className="text-[10px] text-gray-400 dark:text-slate-400 font-medium">
                          {translateDistrict(playerB.district, lang)}
                        </p>
                      )}
                    </div>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <Link
                      to={`/players/${playerB.id}`}
                      aria-label={`${t.common.viewProfile}: ${getLocalizedPlayerName(playerB, lang, 'full')}`}
                      className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors text-gray-400 dark:text-slate-400 hover:text-[#f42a41] dark:hover:text-rose-400"
                    >
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => updateSelection('B', null)}
                      aria-label={`${t.a11y.removePlayer}: ${getLocalizedPlayerName(playerB, lang, 'full')}`}
                      className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
                    >
                      <X className="w-5 h-5 text-gray-400 dark:text-slate-400" aria-hidden="true" />
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveSelector('B')}
                  className="flex flex-col items-center justify-center w-full py-4 text-gray-400 dark:text-slate-400 cursor-pointer rounded-xl"
                >
                  <Search className="w-8 h-8 mb-2 opacity-20" aria-hidden="true" />
                  <span className="text-sm font-bold uppercase tracking-widest">
                    {t.comparePage.selectPlayerB}
                  </span>
                </button>
              )}
            </div>
          </div>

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
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-400" />
                    <input
                      autoFocus
                      type="text"
                      placeholder={t.comparePage.searchPlaceholder}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#006a4e]/20 dark:focus:ring-emerald-400/30"
                    />
                  </div>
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
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                          divisionFilter === tab.key
                            ? 'bg-[#006a4e] text-white'
                            : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {tab.label}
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
                          if (activeSelector === 'A') updateSelection('A', player);
                          else updateSelection('B', player);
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
                          <p className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-widest truncate">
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

        {/* Classic Rivalry Presets */}
        {availablePresets.length > 0 && (
          <div className="mb-8 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs p-4">
            <div className="flex items-center gap-2 mb-3">
              <Flame className="w-4 h-4 text-[#f42a41] dark:text-rose-400" aria-hidden="true" />
              <span className="text-[11px] font-black uppercase tracking-widest text-gray-600 dark:text-slate-300">
                {t.comparePage.classicRivalries}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {availablePresets.map((preset) => {
                const isActive = playerA?.id === preset.idA && playerB?.id === preset.idB;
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
                      className={`text-xs font-black truncate ${
                        isActive ? 'text-[#006a4e] dark:text-emerald-400' : 'text-gray-900 dark:text-slate-100'
                      }`}
                    >
                      {lang === 'bn' ? preset.labelBn : preset.labelEn}
                    </p>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-400 mt-0.5 truncate">
                      {lang === 'bn' ? preset.tagBn : preset.tagEn} · {translateFormat(preset.defaultFormat, lang)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Format Tabs & Share Link */}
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
                className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all whitespace-nowrap cursor-pointer ${
                  format === f
                    ? 'bg-[#006a4e] text-white shadow-md'
                    : 'text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800'
                }`}
              >
                {translateFormat(f, lang)}
              </button>
            ))}
          </div>

          {(playerA || playerB) && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleCopyComparisonLink}
                aria-live="polite"
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shrink-0 ${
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
                <button
                  type="button"
                  onClick={() => setStatCardOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#006a4e] hover:bg-[#00553e] text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-xs shrink-0"
                >
                  <ImageDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.comparePage.statCardBtn}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Scorecard Banner */}
        <AnimatePresence>
          {scorecard && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-center mb-8"
            >
              <div className="bg-white dark:bg-slate-900 px-6 sm:px-8 py-4 rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800 flex items-center space-x-6 sm:space-x-8">
                <div className="text-center">
                  <p className="text-3xl sm:text-4xl font-black text-[#006a4e] dark:text-emerald-400 tabular-nums">
                    {formatNumber(scorecard.scoreA, lang)}
                  </p>
                  <p className="text-[9px] font-black text-gray-400 dark:text-slate-400 uppercase tracking-[0.16em]">
                    {playerA ? getLocalizedPlayerName(playerA, lang, 'short') : t.comparePage.playerA}
                  </p>
                </div>
                <div className="text-center px-6 sm:px-8 border-x border-gray-100 dark:border-slate-800">
                  <p className="text-xs font-black text-gray-900 dark:text-slate-100 uppercase tracking-widest">
                    {scorecard.scoreA === scorecard.scoreB
                      ? t.comparePage.allTied
                      : t.comparePage.statsWon}
                  </p>
                  {scorecard.ties > 0 && (
                    <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400 mt-0.5 tabular-nums">
                      {formatNumber(scorecard.ties, lang)} {t.comparePage.tied}
                    </p>
                  )}
                </div>
                <div className="text-center">
                  <p className="text-3xl sm:text-4xl font-black text-[#f42a41] dark:text-rose-400 tabular-nums">
                    {formatNumber(scorecard.scoreB, lang)}
                  </p>
                  <p className="text-[9px] font-black text-gray-400 dark:text-slate-400 uppercase tracking-[0.16em]">
                    {playerB ? getLocalizedPlayerName(playerB, lang, 'short') : t.comparePage.playerB}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Single-format missing stats notice */}
        {missingFormatPlayer && (
          <div className="mb-6 flex items-center justify-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 text-xs font-medium">
              <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <span>
                <strong>{getLocalizedPlayerName(missingFormatPlayer, lang, 'full')}</strong>{' '}
                {t.comparePage.noFormatStatsSuffix} {translateFormat(format, lang)}
              </span>
            </div>
          </div>
        )}

        {/* Comparison Table */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
          <div className="grid grid-cols-3 bg-gray-50/50 dark:bg-slate-800/60 border-b border-gray-100 dark:border-slate-800">
            <div className="p-6 text-center border-r border-gray-100 dark:border-slate-800">
              <p className="text-[10px] font-black text-[#006a4e] dark:text-emerald-400 uppercase tracking-widest mb-1">
                {t.comparePage.playerA}
              </p>
              <h3 className="font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight truncate">
                {playerA ? getLocalizedPlayerName(playerA, lang, 'short') : t.comparePage.selectPlayer}
              </h3>
            </div>
            <div className="p-6 text-center flex items-center justify-center">
              {playerA || playerB ? (
                <button
                  type="button"
                  onClick={handleSwapPlayers}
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
            <div className="p-6 text-center border-l border-gray-100 dark:border-slate-800">
              <p className="text-[10px] font-black text-[#f42a41] dark:text-rose-400 uppercase tracking-widest mb-1">
                {t.comparePage.playerB}
              </p>
              <h3 className="font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight truncate">
                {playerB ? getLocalizedPlayerName(playerB, lang, 'short') : t.comparePage.selectPlayer}
              </h3>
            </div>
          </div>

          <div className="divide-y divide-gray-50 dark:divide-slate-800/80">
            {playerA || playerB ? (
              STAT_ROWS.map((row, idx) => {
                const valA = statsA ? statsA[row.key] : undefined;
                const valB = statsB ? statsB[row.key] : undefined;
                const outcome = compareRowOutcome(row, statsA, statsB);
                const { barA, barB } = computeBarWidths(row, valA, valB);

                const label = t.common[row.labelKey];

                const isTie = outcome === 'tie';
                const isZero = outcome === 'zero';

                return (
                  <motion.div
                    key={row.key}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: idx * 0.03 }}
                    className={`grid grid-cols-3 items-center ${
                      idx % 2 === 0 ? 'bg-white dark:bg-slate-900' : 'bg-gray-50/30 dark:bg-slate-800/35'
                    }`}
                  >
                    {/* Player A Value */}
                    <div className="p-5 sm:p-6 text-center relative">
                      <div className="flex items-center justify-center space-x-2">
                        {outcome === 'A' && <Crown className="w-4 h-4 text-amber-400" />}
                        <span
                          className={`text-lg font-black tabular-nums ${
                            outcome === 'A'
                              ? 'text-[#006a4e] dark:text-emerald-400'
                              : isTie
                                ? 'text-amber-600 dark:text-amber-400'
                                : isZero
                                  ? 'text-gray-300 dark:text-slate-600'
                                  : 'text-gray-400 dark:text-slate-400'
                          }`}
                        >
                          {renderValue(row, valA)}
                        </span>
                      </div>
                      <div className="absolute bottom-2 left-6 right-6 h-1 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${barA}%` }}
                          className={`h-full ${isTie ? 'bg-amber-400' : 'bg-[#006a4e] dark:bg-emerald-400'}`}
                        />
                      </div>
                    </div>

                    {/* Stat Name & Tie/Zero Clarity */}
                    <div className="p-5 sm:p-6 text-center">
                      <p className="text-[10px] font-black text-gray-400 dark:text-slate-400 uppercase tracking-widest">
                        {label}
                      </p>
                      {isTie && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/70 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                          {t.comparePage.tieLabel}
                        </span>
                      )}
                      {isZero && (
                        <span className="inline-block mt-1 text-[10px] font-medium text-gray-300 dark:text-slate-500">
                          {t.comparePage.noStatData}
                        </span>
                      )}
                    </div>

                    {/* Player B Value */}
                    <div className="p-5 sm:p-6 text-center relative">
                      <div className="flex items-center justify-center space-x-2">
                        <span
                          className={`text-lg font-black tabular-nums ${
                            outcome === 'B'
                              ? 'text-[#f42a41] dark:text-rose-400'
                              : isTie
                                ? 'text-amber-600 dark:text-amber-400'
                                : isZero
                                  ? 'text-gray-300 dark:text-slate-600'
                                  : 'text-gray-400 dark:text-slate-400'
                          }`}
                        >
                          {renderValue(row, valB)}
                        </span>
                        {outcome === 'B' && <Crown className="w-4 h-4 text-amber-400" />}
                      </div>
                      <div className="absolute bottom-2 left-6 right-6 h-1 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden flex justify-end">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${barB}%` }}
                          className={`h-full ${isTie ? 'bg-amber-400' : 'bg-[#f42a41] dark:bg-rose-400'}`}
                        />
                      </div>
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <div className="p-20 text-center">
                <div className="w-20 h-20 bg-gray-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6">
                  <User className="w-10 h-10 text-gray-200 dark:text-slate-600" />
                </div>
                <h3 className="text-xl font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight mb-2">
                  {t.comparePage.readyTitle}
                </h3>
                <p className="text-gray-400 dark:text-slate-400 font-medium max-w-xs mx-auto">{t.comparePage.readyDesc}</p>
              </div>
            )}
          </div>
        </div>

        {/* Legend */}
        {(playerA || playerB) && (
          <div className="mt-8 flex flex-wrap justify-center gap-8 px-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-[#006a4e] dark:bg-emerald-400 rounded-full" />
              <span className="text-[10px] font-black text-gray-400 dark:text-slate-400 uppercase tracking-widest">
                {t.comparePage.playerAAdvantage}
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-[#f42a41] dark:bg-rose-400 rounded-full" />
              <span className="text-[10px] font-black text-gray-400 dark:text-slate-400 uppercase tracking-widest">
                {t.comparePage.playerBAdvantage}
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-amber-400 rounded-full" />
              <span className="text-[10px] font-black text-gray-400 dark:text-slate-400 uppercase tracking-widest">
                {t.comparePage.tieLabel}
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <Crown className="w-3 h-3 text-amber-400" />
              <span className="text-[10px] font-black text-gray-400 dark:text-slate-400 uppercase tracking-widest">
                {t.comparePage.winningStat}
              </span>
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
          format={format}
          availableFormats={availableFormats}
          onFormatChange={updateFormat}
          statsA={statsA}
          statsB={statsB}
          scorecard={scorecard}
        />
      )}
    </div>
  );
}
