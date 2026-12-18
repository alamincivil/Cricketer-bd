import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  CornerDownLeft,
  Crown,
  History,
  MapPin,
  Search,
  User,
  X,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  getLocalizedEra,
  translateCaptainName,
  translateDistrict,
  translateFormat,
  translateRole,
} from '../i18n/translations';
import {
  computeCareerDeeperStats,
  getPlayerDivision,
  searchPlayers,
} from '../services/players';
import { PlayerDivision } from '../types/player';
import PlayerAvatar from './PlayerAvatar';

export type QuickSearchCategory = 'all' | 'player' | 'district' | 'captain' | 'era';

interface CommandSearchItem {
  uid: string;
  category: Exclude<QuickSearchCategory, 'all'>;
  title: string;
  subtitle: string;
  path: string;
  imageUrl?: string;
  avatarName?: string;
  division?: PlayerDivision;
  searchScore: number;
}

interface StoredRecentItem {
  uid: string;
  path: string;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

const RECENT_STORAGE_KEY = 'cricketer_bd_quick_search_recent_v1';

const DISTRICT_ALIAS_MAP: Record<string, string[]> = {
  Chattogram: ['chittagong'],
  Chittagong: ['chattogram'],
  Bogura: ['bogra'],
  Bogra: ['bogura'],
  Cumilla: ['comilla'],
  Comilla: ['cumilla'],
  Jashore: ['jessore'],
  Jessore: ['jashore'],
  Barishal: ['barisal'],
  Barisal: ['barishal'],
  Chapainawabganj: ['chapai nawabganj'],
  'Chapai Nawabganj': ['chapainawabganj'],
};

function readRecentItems(): StoredRecentItem[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is StoredRecentItem =>
          Boolean(item && typeof item.uid === 'string' && typeof item.path === 'string')
      )
      .slice(0, 4);
  } catch {
    return [];
  }
}

function saveRecentItem(item: StoredRecentItem): StoredRecentItem[] {
  const prev = readRecentItems().filter((x) => x.uid !== item.uid);
  const next = [item, ...prev].slice(0, 4);
  try {
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

function scoreFieldMatch(field: string, query: string, weight: number): number {
  const f = field.trim().toLowerCase();
  if (!f || !query) return 0;
  if (f === query) return 100 * weight;
  if (f.startsWith(query)) return 75 * weight;
  const words = f.split(/[\s,.-]+/);
  if (words.some((w) => w.startsWith(query))) return 55 * weight;
  if (f.includes(query)) return 30 * weight;
  return 0;
}

export default function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const { players, captains, eras } = useData();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<QuickSearchCategory>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentRefs, setRecentRefs] = useState<StoredRecentItem[]>(() => readRecentItems());

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const playerMap = useMemo(() => {
    const map = new Map<string, (typeof players)[number]>();
    players.forEach((p) => map.set(p.id, p));
    return map;
  }, [players]);

  const districtRecords = useMemo(() => {
    const counts = new Map<string, number>();
    players.forEach((p) => {
      const dist = (p.district || '').trim();
      if (dist) {
        counts.set(dist, (counts.get(dist) || 0) + 1);
      }
    });
    return Array.from(counts.entries())
      .map(([district, count]) => ({ district, count }))
      .sort((a, b) => b.count - a.count || a.district.localeCompare(b.district));
  }, [players]);

  const aggregatedCaptains = useMemo(() => {
    const grouped = new Map<
      string,
      {
        id: string;
        name: string;
        formats: string[];
        matches: number;
        won: number;
      }
    >();

    captains.forEach((cap) => {
      const existing = grouped.get(cap.id);
      if (!existing) {
        grouped.set(cap.id, {
          id: cap.id,
          name: cap.name,
          formats: [cap.format],
          matches: cap.matches || 0,
          won: cap.won || 0,
        });
      } else {
        if (!existing.formats.includes(cap.format)) {
          existing.formats.push(cap.format);
        }
        existing.matches += cap.matches || 0;
        existing.won += cap.won || 0;
      }
    });

    return Array.from(grouped.values()).sort((a, b) => b.matches - a.matches || b.won - a.won);
  }, [captains]);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveCategory('all');
    setActiveIndex(0);
    setRecentRefs(readRecentItems());

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(focusTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const { groupedResults, countsByCategory } = useMemo(() => {
    const q = query.trim().toLowerCase();

    const toPlayerItem = (p: (typeof players)[number], score: number): CommandSearchItem => {
      const agg = computeCareerDeeperStats(p.statsSummary);
      const metaParts = [translateRole(p.role, lang)];
      if (p.district) metaParts.push(translateDistrict(p.district, lang));
      if (agg.runs > 0) {
        metaParts.push(`${formatNumber(agg.runs, lang)} ${t.common.runs}`);
      } else if (agg.wickets > 0) {
        metaParts.push(`${formatNumber(agg.wickets, lang)} ${t.common.wickets}`);
      }

      return {
        uid: `player:${p.id}`,
        category: 'player',
        title: lang === 'bn' ? translateCaptainName(p.knownAs, 'bn', p.id) : p.knownAs,
        subtitle: metaParts.join(' · '),
        path: `/players/${p.id}`,
        imageUrl: p.imageUrl,
        avatarName: p.fullName,
        division: getPlayerDivision(p),
        searchScore: score,
      };
    };

    const toDistrictItem = (
      rec: { district: string; count: number },
      score: number
    ): CommandSearchItem => {
      const bnName = translateDistrict(rec.district, 'bn');
      const countText = `${formatNumber(rec.count, lang)} ${t.quickSearch.playersCountSuffix}`;
      const subtitle =
        lang === 'bn'
          ? `${rec.district} · ${countText}`
          : bnName !== rec.district
            ? `${bnName} · ${countText}`
            : countText;

      return {
        uid: `district:${rec.district}`,
        category: 'district',
        title: translateDistrict(rec.district, lang),
        subtitle,
        path: `/districts/${encodeURIComponent(rec.district)}`,
        searchScore: score,
      };
    };

    const toCaptainItem = (
      cap: (typeof aggregatedCaptains)[number],
      score: number
    ): CommandSearchItem => {
      const linkedPlayer = playerMap.get(cap.id);
      const formatsLabel = cap.formats.map((f) => translateFormat(f, lang)).join(' / ');
      return {
        uid: `captain:${cap.id}`,
        category: 'captain',
        title: translateCaptainName(cap.name, lang, cap.id),
        subtitle: `${formatsLabel} · ${formatNumber(cap.matches, lang)} ${t.quickSearch.matchesLabel} · ${formatNumber(cap.won, lang)} ${t.quickSearch.winsLabel}`,
        path: linkedPlayer ? `/players/${cap.id}` : '/captains',
        imageUrl: linkedPlayer?.imageUrl,
        avatarName: cap.name,
        division: linkedPlayer ? getPlayerDivision(linkedPlayer) : 'men',
        searchScore: score,
      };
    };

    const toEraItem = (era: (typeof eras)[number], score: number): CommandSearchItem => {
      const loc = getLocalizedEra(era, lang);
      return {
        uid: `era:${era.slug}`,
        category: 'era',
        title: loc.title,
        subtitle: loc.decade,
        path: `/era/${era.slug}`,
        searchScore: score,
      };
    };

    if (!q) {
      const featuredPool = players.filter((p) => p.featured);
      const topPlayers = (featuredPool.length >= 4 ? featuredPool : players)
        .slice(0, 5)
        .map((p, idx) => toPlayerItem(p, 100 - idx));

      const topDistricts = districtRecords.slice(0, 4).map((d, idx) => toDistrictItem(d, 100 - idx));
      const topCaptains = aggregatedCaptains.slice(0, 4).map((c, idx) => toCaptainItem(c, 100 - idx));
      const allEras = eras.map((e, idx) => toEraItem(e, 100 - idx));

      return {
        groupedResults: {
          player: topPlayers,
          district: topDistricts,
          captain: topCaptains,
          era: allEras,
        },
        countsByCategory: {
          all: topPlayers.length + topDistricts.length + topCaptains.length + allEras.length,
          player: topPlayers.length,
          district: topDistricts.length,
          captain: topCaptains.length,
          era: allEras.length,
        },
      };
    }

    // Search Players (EN + BN + fuzzy fallback)
    const scoredPlayers: CommandSearchItem[] = [];
    const matchedPlayerIds = new Set<string>();

    players.forEach((p) => {
      const agg = computeCareerDeeperStats(p.statsSummary);
      const bnCaptainAlias = translateCaptainName(p.knownAs, 'bn', p.id);
      const bnFullAlias = translateCaptainName(p.fullName, 'bn', p.id);
      const bnDistrict = p.district ? translateDistrict(p.district, 'bn') : '';
      const bnRole = translateRole(p.role, 'bn');
      const bioSnippetBn = (p.bioBn || '').slice(0, 140);

      const bestScore = Math.max(
        scoreFieldMatch(p.knownAs, q, 2.2),
        scoreFieldMatch(p.fullName, q, 2.0),
        bnCaptainAlias !== p.knownAs ? scoreFieldMatch(bnCaptainAlias, q, 2.2) : 0,
        bnFullAlias !== p.fullName ? scoreFieldMatch(bnFullAlias, q, 2.0) : 0,
        scoreFieldMatch(bioSnippetBn, q, 1.5),
        scoreFieldMatch(p.district || '', q, 1.1),
        scoreFieldMatch(bnDistrict, q, 1.1),
        scoreFieldMatch(p.role, q, 0.9),
        scoreFieldMatch(bnRole, q, 0.9),
        scoreFieldMatch(p.birthPlace || '', q, 0.8),
        scoreFieldMatch(p.birthPlaceBn || '', q, 0.8)
      );

      if (bestScore > 0) {
        matchedPlayerIds.add(p.id);
        const prominenceBonus = (p.featured ? 8 : 0) + Math.min(10, agg.runs / 1000 + agg.wickets / 30);
        scoredPlayers.push(toPlayerItem(p, bestScore + prominenceBonus));
      }
    });

    if (scoredPlayers.length < 3) {
      const fuzzy = searchPlayers(q);
      fuzzy.forEach((p, idx) => {
        if (!matchedPlayerIds.has(p.id)) {
          matchedPlayerIds.add(p.id);
          scoredPlayers.push(toPlayerItem(p, Math.max(10, 40 - idx * 3)));
        }
      });
    }

    scoredPlayers.sort((a, b) => b.searchScore - a.searchScore);

    // Search Districts (EN + BN + spelling aliases)
    const scoredDistricts = districtRecords
      .map((rec) => {
        const bn = translateDistrict(rec.district, 'bn');
        const aliases = DISTRICT_ALIAS_MAP[rec.district] || [];
        const bestScore = Math.max(
          scoreFieldMatch(rec.district, q, 2.0),
          scoreFieldMatch(bn, q, 2.0),
          ...aliases.map((alias) => scoreFieldMatch(alias, q, 1.8))
        );
        return bestScore > 0 ? toDistrictItem(rec, bestScore + Math.min(8, rec.count / 5)) : null;
      })
      .filter((x): x is CommandSearchItem => Boolean(x))
      .sort((a, b) => b.searchScore - a.searchScore);

    // Search Captains (EN + BN + keyword)
    const scoredCaptains = aggregatedCaptains
      .map((cap) => {
        const bnName = translateCaptainName(cap.name, 'bn', cap.id);
        const formatsStr = cap.formats.join(' ');
        const formatsBnStr = cap.formats.map((f) => translateFormat(f, 'bn')).join(' ');
        const bestScore = Math.max(
          scoreFieldMatch(cap.name, q, 2.0),
          scoreFieldMatch(bnName, q, 2.0),
          scoreFieldMatch(formatsStr, q, 0.7),
          scoreFieldMatch(formatsBnStr, q, 0.7),
          scoreFieldMatch('captain', q, 0.5),
          scoreFieldMatch('অধিনায়ক', q, 0.5)
        );
        return bestScore > 0 ? toCaptainItem(cap, bestScore + Math.min(8, cap.won / 10)) : null;
      })
      .filter((x): x is CommandSearchItem => Boolean(x))
      .sort((a, b) => b.searchScore - a.searchScore);

    // Search Eras (EN + BN)
    const scoredEras = eras
      .map((era) => {
        const enLoc = getLocalizedEra(era, 'en');
        const bnLoc = getLocalizedEra(era, 'bn');
        const bestScore = Math.max(
          scoreFieldMatch(enLoc.title, q, 2.0),
          scoreFieldMatch(enLoc.decade, q, 1.6),
          scoreFieldMatch(era.slug, q, 1.4),
          scoreFieldMatch(era.eraTags.join(' '), q, 1.3),
          scoreFieldMatch(bnLoc.title, q, 2.0),
          scoreFieldMatch(bnLoc.decade, q, 1.6),
          scoreFieldMatch(bnLoc.story.slice(0, 160), q, 0.8),
          scoreFieldMatch('era', q, 0.4),
          scoreFieldMatch('যুগ', q, 0.4)
        );
        return bestScore > 0 ? toEraItem(era, bestScore) : null;
      })
      .filter((x): x is CommandSearchItem => Boolean(x))
      .sort((a, b) => b.searchScore - a.searchScore);

    const pSlice = activeCategory === 'player' ? scoredPlayers.slice(0, 12) : scoredPlayers.slice(0, 6);
    const dSlice = activeCategory === 'district' ? scoredDistricts.slice(0, 12) : scoredDistricts.slice(0, 5);
    const cSlice = activeCategory === 'captain' ? scoredCaptains.slice(0, 12) : scoredCaptains.slice(0, 5);
    const eSlice = scoredEras;

    return {
      groupedResults: {
        player: pSlice,
        district: dSlice,
        captain: cSlice,
        era: eSlice,
      },
      countsByCategory: {
        all: scoredPlayers.length + scoredDistricts.length + scoredCaptains.length + scoredEras.length,
        player: scoredPlayers.length,
        district: scoredDistricts.length,
        captain: scoredCaptains.length,
        era: scoredEras.length,
      },
    };
  }, [query, activeCategory, players, districtRecords, aggregatedCaptains, eras, playerMap, lang, t]);

  const itemLookup = useMemo(() => {
    const map = new Map<string, CommandSearchItem>();
    players.forEach((p) => {
      const agg = computeCareerDeeperStats(p.statsSummary);
      const metaParts = [translateRole(p.role, lang)];
      if (p.district) metaParts.push(translateDistrict(p.district, lang));
      if (agg.runs > 0) metaParts.push(`${formatNumber(agg.runs, lang)} ${t.common.runs}`);
      map.set(`player:${p.id}`, {
        uid: `player:${p.id}`,
        category: 'player',
        title: lang === 'bn' ? translateCaptainName(p.knownAs, 'bn', p.id) : p.knownAs,
        subtitle: metaParts.join(' · '),
        path: `/players/${p.id}`,
        imageUrl: p.imageUrl,
        avatarName: p.fullName,
        division: getPlayerDivision(p),
        searchScore: 0,
      });
    });
    districtRecords.forEach((rec) => {
      map.set(`district:${rec.district}`, {
        uid: `district:${rec.district}`,
        category: 'district',
        title: translateDistrict(rec.district, lang),
        subtitle: `${formatNumber(rec.count, lang)} ${t.quickSearch.playersCountSuffix}`,
        path: `/districts/${encodeURIComponent(rec.district)}`,
        searchScore: 0,
      });
    });
    aggregatedCaptains.forEach((cap) => {
      const linkedPlayer = playerMap.get(cap.id);
      map.set(`captain:${cap.id}`, {
        uid: `captain:${cap.id}`,
        category: 'captain',
        title: translateCaptainName(cap.name, lang, cap.id),
        subtitle: `${cap.formats.map((f) => translateFormat(f, lang)).join(' / ')} · ${formatNumber(cap.won, lang)} ${t.quickSearch.winsLabel}`,
        path: linkedPlayer ? `/players/${cap.id}` : '/captains',
        imageUrl: linkedPlayer?.imageUrl,
        avatarName: cap.name,
        division: linkedPlayer ? getPlayerDivision(linkedPlayer) : 'men',
        searchScore: 0,
      });
    });
    eras.forEach((era) => {
      const loc = getLocalizedEra(era, lang);
      map.set(`era:${era.slug}`, {
        uid: `era:${era.slug}`,
        category: 'era',
        title: loc.title,
        subtitle: loc.decade,
        path: `/era/${era.slug}`,
        searchScore: 0,
      });
    });
    return map;
  }, [players, districtRecords, aggregatedCaptains, eras, playerMap, lang, t]);

  const recentItems = useMemo(() => {
    if (query.trim() || activeCategory !== 'all') return [];
    return recentRefs
      .map((r) => itemLookup.get(r.uid))
      .filter((x): x is CommandSearchItem => Boolean(x))
      .map((item) => ({ ...item, uid: `recent:${item.uid}` }));
  }, [query, activeCategory, recentRefs, itemLookup]);

  const sections = useMemo(() => {
    const list: { key: string; label: string; items: CommandSearchItem[] }[] = [];

    if (recentItems.length > 0) {
      list.push({
        key: 'recent',
        label: t.quickSearch.recentGroup,
        items: recentItems,
      });
    }

    if ((activeCategory === 'all' || activeCategory === 'player') && groupedResults.player.length > 0) {
      list.push({
        key: 'players',
        label: t.quickSearch.playersGroup,
        items: groupedResults.player,
      });
    }

    if ((activeCategory === 'all' || activeCategory === 'district') && groupedResults.district.length > 0) {
      list.push({
        key: 'districts',
        label: t.quickSearch.districtsGroup,
        items: groupedResults.district,
      });
    }

    if ((activeCategory === 'all' || activeCategory === 'captain') && groupedResults.captain.length > 0) {
      list.push({
        key: 'captains',
        label: t.quickSearch.captainsGroup,
        items: groupedResults.captain,
      });
    }

    if ((activeCategory === 'all' || activeCategory === 'era') && groupedResults.era.length > 0) {
      list.push({
        key: 'eras',
        label: t.quickSearch.erasGroup,
        items: groupedResults.era,
      });
    }

    return list;
  }, [recentItems, activeCategory, groupedResults, t]);

  const flatItems = useMemo(() => {
    return sections.flatMap((section) => section.items);
  }, [sections]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, activeCategory]);

  useEffect(() => {
    if (!isOpen || flatItems.length === 0) return;
    if (activeIndex >= flatItems.length) {
      setActiveIndex(0);
    }
  }, [isOpen, flatItems.length, activeIndex]);

  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-command-index="${activeIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, isOpen]);

  const selectItem = (item: CommandSearchItem) => {
    const canonicalUid = item.uid.startsWith('recent:')
      ? item.uid.replace(/^recent:/, '')
      : item.uid;
    setRecentRefs(saveRecentItem({ uid: canonicalUid, path: item.path }));
    onClose();
    navigate(item.path);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flatItems.length > 0) {
        setActiveIndex((prev) => (prev + 1) % flatItems.length);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flatItems.length > 0) {
        setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
      }
      return;
    }

    if (e.key === 'Enter' && flatItems[activeIndex]) {
      e.preventDefault();
      selectItem(flatItems[activeIndex]);
    }
  };

  if (!isOpen) return null;

  const tabs: { key: QuickSearchCategory; label: string; count: number }[] = [
    { key: 'all', label: t.quickSearch.allTab, count: countsByCategory.all },
    { key: 'player', label: t.quickSearch.playersTab, count: countsByCategory.player },
    { key: 'district', label: t.quickSearch.districtsTab, count: countsByCategory.district },
    { key: 'captain', label: t.quickSearch.captainsTab, count: countsByCategory.captain },
    { key: 'era', label: t.quickSearch.erasTab, count: countsByCategory.era },
  ];

  let runningIndex = -1;

  const renderCategoryIcon = (item: CommandSearchItem) => {
    if (item.category === 'player') {
      return (
        <PlayerAvatar
          name={item.avatarName || item.title}
          imageUrl={item.imageUrl}
          division={item.division}
          size="sm"
        />
      );
    }
    if (item.category === 'captain') {
      return item.imageUrl ? (
        <PlayerAvatar
          name={item.avatarName || item.title}
          imageUrl={item.imageUrl}
          division={item.division}
          size="sm"
        />
      ) : (
        <div className="w-10 h-10 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200/70 dark:border-amber-800/60 flex items-center justify-center shrink-0">
          <Crown className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        </div>
      );
    }
    if (item.category === 'district') {
      return (
        <div className="w-10 h-10 rounded-full bg-flag-50 dark:bg-emerald-950/60 border border-flag-100 dark:border-emerald-800/60 flex items-center justify-center shrink-0">
          <MapPin className="w-4 h-4 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
        </div>
      );
    }
    return (
      <div className="w-10 h-10 rounded-full bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 flex items-center justify-center shrink-0">
        <History className="w-4 h-4 text-stone-700 dark:text-slate-300" aria-hidden="true" />
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center px-3 pt-12 sm:pt-20 pb-6 bg-gray-950/60 dark:bg-slate-950/75 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.quickSearch.dialogLabel}
        onKeyDown={handleKeyDown}
        className="w-full max-w-2xl bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-700 overflow-hidden flex flex-col max-h-[82vh]"
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-100 dark:border-slate-800">
          <Search className="w-5 h-5 text-flag-500 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={true}
            aria-controls="quick-search-results"
            aria-activedescendant={
              flatItems[activeIndex] ? `command-item-${flatItems[activeIndex].uid}` : undefined
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.quickSearch.placeholder}
            className="flex-1 bg-transparent text-sm sm:text-base font-medium text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none min-w-0"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label={t.quickSearch.clearQuery}
              className="p-1.5 rounded-lg text-gray-400 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t.quickSearch.closeDialog}
            className="px-2 py-1 rounded-md border border-gray-200 dark:border-slate-700 text-[11px] font-mono font-semibold text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200 hover:border-gray-300 dark:hover:border-slate-600 transition-colors cursor-pointer shrink-0"
          >
            ESC
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1 px-4 py-2 bg-gray-50/80 dark:bg-slate-800/60 border-b border-gray-100 dark:border-slate-800 overflow-x-auto">
          {tabs.map((tab) => {
            const selected = activeCategory === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveCategory(tab.key);
                  inputRef.current?.focus();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  selected
                    ? 'bg-flag-500 text-white shadow-xs'
                    : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-slate-100 hover:bg-white dark:hover:bg-slate-800'
                }`}
              >
                <span>{tab.label}</span>
                {query.trim() && (
                  <span
                    className={`text-[11px] tabular-nums ${
                      selected ? 'text-white/80' : 'text-gray-400 dark:text-slate-400'
                    }`}
                  >
                    {formatNumber(tab.count, lang)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Results List */}
        <div
          id="quick-search-results"
          ref={listRef}
          role="listbox"
          className="overflow-y-auto flex-1 divide-y divide-gray-100 dark:divide-slate-800"
        >
          {sections.length > 0 ? (
            sections.map((section) => (
              <div key={section.key} className="py-2">
                <div className="px-4 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-slate-400">
                    {section.label}
                  </span>
                </div>
                <div>
                  {section.items.map((item) => {
                    runningIndex += 1;
                    const idx = runningIndex;
                    const isActive = idx === activeIndex;
                    const isRecent = item.uid.startsWith('recent:');

                    return (
                      <button
                        key={item.uid}
                        id={`command-item-${item.uid}`}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        data-command-index={idx}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => selectItem(item)}
                        className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-flag-50/90 dark:bg-emerald-950/60'
                            : 'hover:bg-gray-50 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {renderCategoryIcon(item)}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`text-sm font-bold truncate ${
                                  isActive
                                    ? 'text-flag-600 dark:text-emerald-400'
                                    : 'text-gray-900 dark:text-slate-100'
                                }`}
                              >
                                {item.title}
                              </span>
                              {isRecent && (
                                <Clock
                                  className="w-3 h-3 text-gray-400 dark:text-slate-500 shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <p className="text-xs text-gray-500 dark:text-slate-400 truncate mt-0.5 tabular-nums">
                              {item.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 text-xs text-gray-400 dark:text-slate-500">
                          {item.category === 'captain' && (
                            <span className="hidden sm:inline text-[11px] font-medium text-amber-700 dark:text-amber-400">
                              {t.quickSearch.captainRolePrefix}
                            </span>
                          )}
                          <CornerDownLeft
                            className={`w-4 h-4 transition-opacity ${
                              isActive ? 'opacity-100 text-flag-500 dark:text-emerald-400' : 'opacity-0'
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          ) : (
            <div className="py-14 px-6 text-center">
              <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-3">
                <User className="w-5 h-5 text-gray-400 dark:text-slate-500" aria-hidden="true" />
              </div>
              <p className="text-sm font-bold text-gray-900 dark:text-slate-100">{t.quickSearch.noResultsTitle}</p>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                {t.quickSearch.noResultsDesc}
              </p>
            </div>
          )}
        </div>

        {/* Keyboard Navigation Legend */}
        <div className="px-4 py-2.5 bg-gray-50 dark:bg-slate-800/70 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-gray-500 dark:text-slate-400">
          <div className="flex items-center gap-4 tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 font-mono text-[10px] text-gray-600 dark:text-slate-300">
                ↑↓
              </kbd>
              <span>{t.quickSearch.navHint}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 font-mono text-[10px] text-gray-600 dark:text-slate-300">
                ↵
              </kbd>
              <span>{t.quickSearch.openHint}</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 font-mono text-[10px] text-gray-600 dark:text-slate-300">
                Esc
              </kbd>
              <span>{t.quickSearch.closeHint}</span>
            </span>
          </div>
          <span className="font-mono text-[10px] text-gray-400 dark:text-slate-500 hidden sm:inline">
            Ctrl / ⌘ + K
          </span>
        </div>
      </div>
    </div>
  );
}
