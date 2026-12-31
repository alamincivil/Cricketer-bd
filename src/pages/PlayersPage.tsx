import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Users,
  Search,
  Award,
  X,
  RotateCcw,
  Link2,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ArrowUpDown,
  Crown,
  ArrowRight,
  Sparkles,
  LayoutGrid,
  Table2,
  Star,
  History,
} from 'lucide-react';
import {
  searchAndFilter,
  getDivisionCounts,
  getAwardWinnerCount,
  getHistoryYearsSpan,
  sortPlayersDirectory,
  PLAYER_SORT_OPTIONS,
  PlayerSortOption,
  ROLE_FILTER_OPTIONS,
} from '../services/players';
import { PlayerDivision } from '../types/player';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  translateDivision,
  translateEraTag,
  translateFormat,
  translateRole,
} from '../i18n/translations';
import PlayerCard from '../components/PlayerCard';
import PlayersTableView from '../components/PlayersTableView';
import SearchBar from '../components/SearchBar';
import FilterPanel, { FilterState } from '../components/FilterPanel';
import MobileFilterToggle from '../components/MobileFilterToggle';
import { useFavoritesContext } from '../contexts/FavoritesContext';
import { useRecentlyViewed } from '../hooks/useRecentlyViewed';
import { useTrackEvent } from '../hooks/useTrackEvent';
import SEOHead from '../components/SEOHead';

type DivisionFilter = 'all' | PlayerDivision;
type DirectoryViewMode = 'grid' | 'table';
type CollectionScope = 'all' | 'favorites' | 'recent';

const VIEW_MODE_KEY = 'cricketerbd_players_view_v1';

const PAGE_SIZE = 24;
const VALID_FORMATS = new Set(['Test', 'ODI', 'T20I', 'Domestic']);
const VALID_ROLES = new Set<string>(ROLE_FILTER_OPTIONS);
const VALID_SORTS = new Set<string>(PLAYER_SORT_OPTIONS);

interface DirectoryUrlState {
  q: string;
  division: DivisionFilter;
  filters: FilterState;
  sortBy: PlayerSortOption;
  awardsOnly: boolean;
  page: number;
}

function parseDivisionParam(raw: string | null): DivisionFilter {
  if (raw === 'men' || raw === 'women' || raw === 'domestic') return raw;
  return 'all';
}

function parseSortParam(raw: string | null): PlayerSortOption {
  if (raw && VALID_SORTS.has(raw)) {
    return raw as PlayerSortOption;
  }
  return 'default';
}

function parseCsvParam(params: URLSearchParams, key: string, allowSet?: Set<string>): string[] {
  const allRaw = params.getAll(key);
  if (allRaw.length === 0) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  allRaw.forEach((raw) => {
    raw.split(',').forEach((part) => {
      const trimmed = part.trim();
      if (!trimmed) return;
      if (allowSet && !allowSet.has(trimmed)) return;
      if (!seen.has(trimmed)) {
        seen.add(trimmed);
        result.push(trimmed);
      }
    });
  });
  return result;
}

function parsePageParam(raw: string | null): number {
  const parsed = Number.parseInt(raw || '', 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

function parseDirectoryParams(params: URLSearchParams): DirectoryUrlState {
  const awardsRaw = params.get('awards');
  return {
    q: params.get('q') ?? '',
    division: parseDivisionParam(params.get('division')),
    filters: {
      formats: parseCsvParam(params, 'format', VALID_FORMATS),
      roles: parseCsvParam(params, 'role', VALID_ROLES),
      eras: parseCsvParam(params, 'era'),
    },
    sortBy: parseSortParam(params.get('sort')),
    awardsOnly: awardsRaw === '1' || awardsRaw === 'true',
    page: parsePageParam(params.get('page')),
  };
}

function buildDirectoryParams(state: DirectoryUrlState): URLSearchParams {
  const next = new URLSearchParams();
  const trimmedQ = state.q.trim();
  if (trimmedQ) next.set('q', trimmedQ);
  if (state.division !== 'all') next.set('division', state.division);
  if (state.filters.formats.length > 0) next.set('format', state.filters.formats.join(','));
  if (state.filters.roles.length > 0) next.set('role', state.filters.roles.join(','));
  if (state.filters.eras.length > 0) next.set('era', state.filters.eras.join(','));
  if (state.sortBy !== 'default') next.set('sort', state.sortBy);
  if (state.awardsOnly) next.set('awards', '1');
  if (state.page > 1) next.set('page', String(state.page));
  return next;
}

function getVisiblePageNumbers(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);

  if (windowStart > 2) pages.push('ellipsis');
  for (let p = windowStart; p <= windowEnd; p += 1) {
    pages.push(p);
  }
  if (windowEnd < totalPages - 1) pages.push('ellipsis');
  pages.push(totalPages);
  return pages;
}

export default function PlayersPage() {
  const { catalogVersion, milestones } = useData();
  const { lang, t } = useLanguage();
  const { favoriteIds } = useFavoritesContext();
  const { recentIds } = useRecentlyViewed();
  const { track } = useTrackEvent();
  const [searchParams, setSearchParams] = useSearchParams();

  const [initialState] = useState<DirectoryUrlState>(() => parseDirectoryParams(searchParams));

  const [searchQuery, setSearchQuery] = useState(initialState.q);
  const [division, setDivision] = useState<DivisionFilter>(initialState.division);
  const [filters, setFilters] = useState<FilterState>(initialState.filters);
  const [sortBy, setSortBy] = useState<PlayerSortOption>(initialState.sortBy);
  const [awardsOnly, setAwardsOnly] = useState(initialState.awardsOnly);
  const [collectionScope, setCollectionScope] = useState<CollectionScope>('all');
  const [viewMode, setViewMode] = useState<DirectoryViewMode>(() => {
    try {
      return window.localStorage.getItem(VIEW_MODE_KEY) === 'table' ? 'table' : 'grid';
    } catch {
      return 'grid';
    }
  });
  const [startPage, setStartPage] = useState(initialState.page);
  const [extraPages, setExtraPages] = useState(0);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const handleViewModeChange = (next: DirectoryViewMode) => {
    setViewMode(next);
    try {
      window.localStorage.setItem(VIEW_MODE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  const controlsRef = useRef<HTMLDivElement>(null);
  const lastSyncedSearchRef = useRef<string>(searchParams.toString());
  const copyTimerRef = useRef<number | null>(null);

  const divisionCounts = useMemo(() => getDivisionCounts(), [catalogVersion]);
  const awardWinnerCount = useMemo(() => getAwardWinnerCount(), [catalogVersion]);
  const yearsSpan = useMemo(() => getHistoryYearsSpan(milestones), [milestones]);

  const syncUrl = useCallback(
    (nextState: DirectoryUrlState, replace = true) => {
      const nextParams = buildDirectoryParams(nextState);
      const serialized = nextParams.toString();
      if (serialized === lastSyncedSearchRef.current) return;
      lastSyncedSearchRef.current = serialized;
      setSearchParams(nextParams, { replace });
    },
    [setSearchParams]
  );

  // Sync external URL navigation (e.g., Back/Forward, clicking Era or Division links) into state
  useEffect(() => {
    const currentSerialized = searchParams.toString();
    if (currentSerialized === lastSyncedSearchRef.current) return;
    lastSyncedSearchRef.current = currentSerialized;

    const parsed = parseDirectoryParams(searchParams);
    setSearchQuery(parsed.q);
    setDivision(parsed.division);
    setFilters(parsed.filters);
    setSortBy(parsed.sortBy);
    setAwardsOnly(parsed.awardsOnly);
    setStartPage(parsed.page);
    setExtraPages(0);
  }, [searchParams]);

  // Debounced URL sync for typed search queries
  useEffect(() => {
    const timer = window.setTimeout(() => {
      syncUrl(
        {
          q: searchQuery,
          division,
          filters,
          sortBy,
          awardsOnly,
          page: startPage,
        },
        true
      );
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery, division, filters, sortBy, awardsOnly, startPage, syncUrl]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleSearchChange = (nextQuery: string) => {
    setSearchQuery(nextQuery);
    if (startPage !== 1 || extraPages !== 0) {
      setStartPage(1);
      setExtraPages(0);
    }
  };

  const handleDivisionChange = (next: DivisionFilter) => {
    setDivision(next);
    setStartPage(1);
    setExtraPages(0);
    syncUrl(
      { q: searchQuery, division: next, filters, sortBy, awardsOnly, page: 1 },
      true
    );
  };

  const handleFilterChange = (nextFilters: FilterState) => {
    setFilters(nextFilters);
    setStartPage(1);
    setExtraPages(0);
    syncUrl(
      { q: searchQuery, division, filters: nextFilters, sortBy, awardsOnly, page: 1 },
      true
    );
  };

  const handleSortChange = (nextSort: PlayerSortOption) => {
    setSortBy(nextSort);
    setStartPage(1);
    setExtraPages(0);
    syncUrl(
      { q: searchQuery, division, filters, sortBy: nextSort, awardsOnly, page: 1 },
      true
    );
  };

  const handleAwardsToggle = () => {
    const nextAwards = !awardsOnly;
    setAwardsOnly(nextAwards);
    setStartPage(1);
    setExtraPages(0);
    syncUrl(
      { q: searchQuery, division, filters, sortBy, awardsOnly: nextAwards, page: 1 },
      true
    );
  };

  const resetAllFilters = () => {
    const emptyFilters: FilterState = { formats: [], roles: [], eras: [] };
    setSearchQuery('');
    setDivision('all');
    setAwardsOnly(false);
    setCollectionScope('all');
    setFilters(emptyFilters);
    setSortBy('default');
    setStartPage(1);
    setExtraPages(0);
    syncUrl(
      {
        q: '',
        division: 'all',
        filters: emptyFilters,
        sortBy: 'default',
        awardsOnly: false,
        page: 1,
      },
      true
    );
  };

  const players = useMemo(() => {
    const filtered = searchAndFilter(searchQuery, { ...filters, division, awardsOnly });
    const scoped =
      collectionScope === 'favorites'
        ? filtered.filter((p) => favoriteIds.includes(p.id))
        : collectionScope === 'recent'
          ? (() => {
              const rank = new Map(recentIds.map((id, idx) => [id, idx]));
              return filtered
                .filter((p) => rank.has(p.id))
                .sort((a, b) => (rank.get(a.id) ?? 999) - (rank.get(b.id) ?? 999));
            })()
          : filtered;
    if (collectionScope === 'recent' && sortBy === 'default') {
      return scoped;
    }
    return sortPlayersDirectory(scoped, sortBy, filters.formats, lang);
  }, [searchQuery, filters, division, awardsOnly, collectionScope, favoriteIds, recentIds, sortBy, lang, catalogVersion]);

  const totalPlayers = players.length;
  const totalPages = Math.max(1, Math.ceil(totalPlayers / PAGE_SIZE));
  const safeStartPage = Math.min(startPage, totalPages);
  const startIndex = (safeStartPage - 1) * PAGE_SIZE;
  const endIndex = Math.min(totalPlayers, (safeStartPage + extraPages) * PAGE_SIZE);
  const visiblePlayers = useMemo(
    () => players.slice(startIndex, endIndex),
    [players, startIndex, endIndex]
  );

  const hasMore = endIndex < totalPlayers;
  const remainingCount = Math.max(0, totalPlayers - endIndex);
  const nextBatchCount = Math.min(PAGE_SIZE, remainingCount);
  const loadedEndPage = Math.min(totalPages, safeStartPage + extraPages);
  const progressPct = totalPlayers > 0 ? Math.round((endIndex / totalPlayers) * 100) : 0;

  const scrollToControls = () => {
    controlsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handlePageJump = (targetPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, targetPage));
    setStartPage(clamped);
    setExtraPages(0);
    syncUrl(
      { q: searchQuery, division, filters, sortBy, awardsOnly, page: clamped },
      false
    );
    scrollToControls();
  };

  const handleLoadMore = () => {
    setExtraPages((prev) => prev + 1);
  };

  const handleShowAll = () => {
    setStartPage(1);
    setExtraPages(Math.max(0, totalPages - 1));
    syncUrl(
      { q: searchQuery, division, filters, sortBy, awardsOnly, page: 1 },
      true
    );
  };

  const handleCopyFilteredLink = async () => {
    const params = buildDirectoryParams({
      q: searchQuery,
      division,
      filters,
      sortBy,
      awardsOnly,
      page: safeStartPage,
    });
    const qs = params.toString();
    const shareUrl = `${window.location.origin}/players${qs ? `?${qs}` : ''}`;

    // Ensure URL bar matches copied link immediately
    syncUrl(
      {
        q: searchQuery,
        division,
        filters,
        sortBy,
        awardsOnly,
        page: safeStartPage,
      },
      true
    );

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const tempInput = document.createElement('input');
        tempInput.value = shareUrl;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      setLinkCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setLinkCopied(false);
      }, 2200);
    } catch {
      // Clipboard blocked in restricted context; URL is already updated in address bar
    }
  };

  const activeFilterCount =
    filters.formats.length +
    filters.roles.length +
    filters.eras.length +
    (division !== 'all' ? 1 : 0) +
    (awardsOnly ? 1 : 0);

  const hasAnyActiveControl =
    activeFilterCount > 0 ||
    collectionScope !== 'all' ||
    searchQuery.trim().length > 0 ||
    sortBy !== 'default';

  const playersCountRef = useRef(players.length);
  playersCountRef.current = players.length;
  const lastTrackedQueryRef = useRef('');

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      lastTrackedQueryRef.current = '';
      return;
    }

    const timer = window.setTimeout(() => {
      const normalized = trimmed.toLowerCase();
      if (lastTrackedQueryRef.current === normalized) return;
      lastTrackedQueryRef.current = normalized;
      track('search', { query: trimmed, resultCount: playersCountRef.current });
    }, 2500);

    return () => window.clearTimeout(timer);
  }, [searchQuery, track]);

  const sortOptions: Array<{ key: PlayerSortOption; label: string }> = [
    { key: 'default', label: t.playersPage.sortDefault },
    { key: 'runs', label: t.playersPage.sortRuns },
    { key: 'wickets', label: t.playersPage.sortWickets },
    { key: 'matches', label: t.playersPage.sortMatches },
    { key: 'battingAvg', label: t.playersPage.sortBattingAvg },
    { key: 'strikeRate', label: t.playersPage.sortStrikeRate },
    { key: 'economy', label: t.playersPage.sortEconomy },
    { key: 'nameAsc', label: t.playersPage.sortNameAsc },
  ];

  const activeRemovableTags: Array<{ id: string; label: string; onRemove: () => void }> = [];
  if (division !== 'all') {
    activeRemovableTags.push({
      id: `div-${division}`,
      label: translateDivision(division, lang),
      onRemove: () => handleDivisionChange('all'),
    });
  }
  filters.formats.forEach((fmt) => {
    activeRemovableTags.push({
      id: `fmt-${fmt}`,
      label: translateFormat(fmt, lang),
      onRemove: () =>
        handleFilterChange({
          ...filters,
          formats: filters.formats.filter((f) => f !== fmt),
        }),
    });
  });
  filters.roles.forEach((role) => {
    activeRemovableTags.push({
      id: `role-${role}`,
      label: translateRole(role, lang),
      onRemove: () =>
        handleFilterChange({
          ...filters,
          roles: filters.roles.filter((r) => r !== role),
        }),
    });
  });
  filters.eras.forEach((era) => {
    activeRemovableTags.push({
      id: `era-${era}`,
      label: `#${translateEraTag(era, lang)}`,
      onRemove: () =>
        handleFilterChange({
          ...filters,
          eras: filters.eras.filter((e) => e !== era),
        }),
    });
  });
  if (awardsOnly) {
    activeRemovableTags.push({
      id: 'awards',
      label: t.playersPage.awardWinners,
      onRemove: handleAwardsToggle,
    });
  }

  const pageNumbers = useMemo(
    () => getVisiblePageNumbers(safeStartPage, totalPages),
    [safeStartPage, totalPages]
  );

  return (
    <div className="bg-gray-50 dark:bg-slate-950 min-h-screen pb-20">
      <SEOHead title={t.playersPage.seoTitle} description={t.playersPage.seoDesc} />

      <div className="bg-flag-500 dark:bg-[#043628] py-12 md:py-16 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-flag-600 via-flag-500 to-flag-500/80 dark:from-[#03251B] dark:via-[#043628] dark:to-slate-950/90" />
        <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-white/5" />
        <div className="absolute -left-8 -bottom-8 w-48 h-48 rounded-full bg-white/5" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white/80 mb-4">
                <Users className="w-3 h-3" aria-hidden="true" />
                {t.playersPage.badge}
              </div>
              <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tight text-white leading-none">
                {t.playersPage.titlePrefix}{' '}
                <span className="text-flag-gold-400">{t.playersPage.titleHighlight}</span>
              </h1>
              <p className="text-white/70 font-medium mt-3 max-w-xl">
                {t.playersPage.subtitle}
              </p>
            </div>
            <div className="flex items-center gap-6 bg-white/10 border border-white/20 rounded-2xl px-6 py-4 backdrop-blur-sm">
              <div className="text-center">
                <p className="text-2xl font-black text-white tabular-nums">
                  {formatNumber(divisionCounts.all, lang)}
                </p>
                <p className="text-[10px] font-bold text-white/60 uppercase tracking-widest">
                  {t.common.players}
                </p>
              </div>
              <div className="w-px h-8 bg-white/20" />
              <div className="text-center">
                <p className="text-2xl font-black text-white tabular-nums">
                  {formatNumber(3, lang)}
                </p>
                <p className="text-[10px] font-bold text-white/60 uppercase tracking-widest">
                  {t.common.divisions}
                </p>
              </div>
              <div className="w-px h-8 bg-white/20" />
              <div className="text-center">
                <p className="text-2xl font-black text-white tabular-nums">
                  {formatNumber(yearsSpan, lang)}+
                </p>
                <p className="text-[10px] font-bold text-white/60 uppercase tracking-widest">
                  {t.common.years}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        ref={controlsRef}
        className="max-w-7xl mx-auto px-4 py-10 sm:px-6 lg:px-8 scroll-mt-20"
      >
        {/* Division Segmented Control */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="overflow-x-auto">
            <div className="inline-flex items-center gap-1 p-1.5 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm min-w-max">
              {(
                [
                  { key: 'all', label: translateDivision('all', lang), count: divisionCounts.all },
                  { key: 'men', label: translateDivision('men', lang), count: divisionCounts.men },
                  { key: 'women', label: translateDivision('women', lang), count: divisionCounts.women },
                  { key: 'domestic', label: translateDivision('domestic', lang), count: divisionCounts.domestic },
                ] as const
              ).map((tab) => {
                const active = division === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleDivisionChange(tab.key)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-flag-500 text-white shadow-sm'
                        : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-[11px] font-mono tabular-nums ${
                        active ? 'text-white/80' : 'text-gray-400 dark:text-slate-400'
                      }`}
                    >
                      {formatNumber(tab.count, lang)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <Link
            to="/tigresses"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 hover:border-flag-red-500/60 dark:hover:border-rose-400/60 text-xs font-extrabold text-gray-900 dark:text-white hover:text-flag-red-600 dark:hover:text-rose-400 transition-colors shadow-xs whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Crown className="w-4 h-4 text-flag-red-600 dark:text-rose-400 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'bn' ? 'বাঘিনী নারী ক্রিকেট হাব' : 'Tigresses Women’s Hub'}
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>

        {/* One-Tap Quick Discovery Presets */}
        <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 whitespace-nowrap shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-flag-gold-500" aria-hidden="true" />
            {lang === 'bn' ? 'দ্রুত বাছাই:' : 'Quick Views:'}
          </span>
          {[
            {
              id: 'run-machines',
              label: lang === 'bn' ? 'রান মেশিন' : 'Run Machines',
              apply: () => {
                const nextFilters: FilterState = { formats: [], roles: ['Batsman'], eras: [] };
                setSearchQuery('');
                setDivision('all');
                setAwardsOnly(false);
                setFilters(nextFilters);
                setSortBy('runs');
                setStartPage(1);
                setExtraPages(0);
                syncUrl({ q: '', division: 'all', filters: nextFilters, sortBy: 'runs', awardsOnly: false, page: 1 }, true);
              },
              active: division === 'all' && sortBy === 'runs' && filters.roles.includes('Batsman') && !awardsOnly,
            },
            {
              id: 'strike-bowlers',
              label: lang === 'bn' ? 'উইকেটশিকারি' : 'Strike Bowlers',
              apply: () => {
                const nextFilters: FilterState = { formats: [], roles: ['Bowler'], eras: [] };
                setSearchQuery('');
                setDivision('all');
                setAwardsOnly(false);
                setFilters(nextFilters);
                setSortBy('wickets');
                setStartPage(1);
                setExtraPages(0);
                syncUrl({ q: '', division: 'all', filters: nextFilters, sortBy: 'wickets', awardsOnly: false, page: 1 }, true);
              },
              active: division === 'all' && sortBy === 'wickets' && filters.roles.includes('Bowler') && !awardsOnly,
            },
            {
              id: 'active-stars',
              label: lang === 'bn' ? '২০২০+ তারকা' : '2020s Stars',
              apply: () => {
                const nextFilters: FilterState = { formats: [], roles: [], eras: ['2020s'] };
                setSearchQuery('');
                setDivision('all');
                setAwardsOnly(false);
                setFilters(nextFilters);
                setSortBy('matches');
                setStartPage(1);
                setExtraPages(0);
                syncUrl({ q: '', division: 'all', filters: nextFilters, sortBy: 'matches', awardsOnly: false, page: 1 }, true);
              },
              active: filters.eras.length === 1 && filters.eras[0] === '2020s' && !awardsOnly,
            },
            {
              id: 'test-legends',
              label: lang === 'bn' ? 'টেস্ট কিংবদন্তি' : 'Test Legends',
              apply: () => {
                const nextFilters: FilterState = { formats: ['Test'], roles: [], eras: [] };
                setSearchQuery('');
                setDivision('men');
                setAwardsOnly(false);
                setFilters(nextFilters);
                setSortBy('runs');
                setStartPage(1);
                setExtraPages(0);
                syncUrl({ q: '', division: 'men', filters: nextFilters, sortBy: 'runs', awardsOnly: false, page: 1 }, true);
              },
              active: division === 'men' && filters.formats.length === 1 && filters.formats[0] === 'Test',
            },
            {
              id: 'tigresses-stars',
              label: lang === 'bn' ? 'বাঘিনী শীর্ষ' : 'Top Tigresses',
              apply: () => {
                const nextFilters: FilterState = { formats: [], roles: [], eras: [] };
                setSearchQuery('');
                setDivision('women');
                setAwardsOnly(false);
                setFilters(nextFilters);
                setSortBy('matches');
                setStartPage(1);
                setExtraPages(0);
                syncUrl({ q: '', division: 'women', filters: nextFilters, sortBy: 'matches', awardsOnly: false, page: 1 }, true);
              },
              active: division === 'women' && sortBy === 'matches' && filters.formats.length === 0,
            },
            {
              id: 'awarded-icons',
              label: lang === 'bn' ? 'পুরস্কারপ্রাপ্ত' : 'Award Winners',
              apply: () => {
                const nextFilters: FilterState = { formats: [], roles: [], eras: [] };
                setSearchQuery('');
                setDivision('all');
                setAwardsOnly(true);
                setFilters(nextFilters);
                setSortBy('matches');
                setStartPage(1);
                setExtraPages(0);
                syncUrl({ q: '', division: 'all', filters: nextFilters, sortBy: 'matches', awardsOnly: true, page: 1 }, true);
              },
              active: awardsOnly && division === 'all',
            },
          ].map((preset) => (
            <button
              key={preset.id}
              type="button"
              aria-pressed={preset.active}
              onClick={preset.apply}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors min-h-[34px] ${
                preset.active
                  ? 'bg-flag-500 text-white border-flag-500 shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-800 hover:border-flag-400 dark:hover:border-emerald-500'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Search + Result Range + Shareable Link + Clear */}
        <div className="mb-5">
          <div className="flex flex-col sm:flex-row gap-3.5 items-stretch sm:items-center justify-between">
            <div className="flex-1 max-w-md w-full">
              <SearchBar onSearch={handleSearchChange} value={searchQuery} />
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 px-3.5 py-2.5 rounded-xl border border-gray-100 dark:border-slate-800 shadow-xs text-xs font-semibold text-gray-500 dark:text-slate-400 tabular-nums">
                <span>{t.playersPage.showing}</span>
                {totalPlayers > 0 ? (
                  <>
                    <span className="font-black text-gray-900 dark:text-slate-100">
                      {formatNumber(startIndex + 1, lang)}–{formatNumber(endIndex, lang)}
                    </span>
                    <span>{t.playersPage.showingOf}</span>
                    <span className="font-black text-gray-900 dark:text-slate-100">
                      {formatNumber(totalPlayers, lang)}
                    </span>
                  </>
                ) : (
                  <span className="font-black text-gray-900 dark:text-slate-100">
                    {formatNumber(0, lang)}
                  </span>
                )}
                <span>{t.playersPage.playersCountLabel}</span>
              </div>

              <button
                type="button"
                onClick={() => void handleCopyFilteredLink()}
                aria-label={t.playersPage.shareListAria}
                aria-live="polite"
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  linkCopied
                    ? 'bg-flag-50 dark:bg-emerald-950/60 border-flag-500 dark:border-emerald-500 text-flag-600 dark:text-emerald-400'
                    : hasAnyActiveControl
                      ? 'bg-white dark:bg-slate-900 border-flag-200 dark:border-emerald-800 text-flag-600 dark:text-emerald-400 hover:bg-flag-50 dark:hover:bg-emerald-950/50'
                      : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-500 hover:text-flag-600 dark:hover:text-emerald-400'
                }`}
              >
                {linkCopied ? (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{linkCopied ? t.playersPage.linkCopied : t.playersPage.shareList}</span>
              </button>

              {hasAnyActiveControl && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-bold text-flag-red-500 dark:text-rose-400 hover:bg-flag-red-50 dark:hover:bg-rose-950/40 hover:border-flag-red-200 dark:hover:border-rose-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.playersPage.clearAll}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Deeper Sort Segmented Bar + Award Winners Toggle */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-2.5 min-w-0 overflow-x-auto pb-1 xl:pb-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 dark:text-slate-400 whitespace-nowrap shrink-0">
              <ArrowUpDown className="w-3.5 h-3.5 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
              {t.playersPage.sortBy}
            </span>
            <div
              role="group"
              aria-label={t.playersPage.sortBy}
              className="inline-flex items-center gap-1 p-1 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs min-w-max"
            >
              {sortOptions.map((option) => {
                const active = sortBy === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSortChange(option.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-flag-500 text-white shadow-xs'
                        : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start xl:self-auto">
            {/* Personal Saved & Recently Viewed Quick Scope */}
            {favoriteIds.length > 0 && (
              <button
                type="button"
                aria-pressed={collectionScope === 'favorites'}
                onClick={() => {
                  setCollectionScope((prev) => (prev === 'favorites' ? 'all' : 'favorites'));
                  setStartPage(1);
                  setExtraPages(0);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
                  collectionScope === 'favorites'
                    ? 'bg-amber-400 text-gray-950 border-amber-400 shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-amber-400'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${collectionScope === 'favorites' ? 'fill-current' : ''}`} aria-hidden="true" />
                <span>{lang === 'bn' ? 'প্রিয়' : 'Saved'}</span>
                <span className="font-mono tabular-nums opacity-75">
                  {formatNumber(favoriteIds.length, lang)}
                </span>
              </button>
            )}

            {recentIds.length > 0 && (
              <button
                type="button"
                aria-pressed={collectionScope === 'recent'}
                onClick={() => {
                  setCollectionScope((prev) => (prev === 'recent' ? 'all' : 'recent'));
                  setStartPage(1);
                  setExtraPages(0);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
                  collectionScope === 'recent'
                    ? 'bg-flag-600 text-white border-flag-600 shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-flag-500'
                }`}
              >
                <History className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{lang === 'bn' ? 'সাম্প্রতিক' : 'Recent'}</span>
              </button>
            )}

            <button
              type="button"
              aria-pressed={awardsOnly}
              onClick={handleAwardsToggle}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                awardsOnly
                  ? 'bg-flag-gold-400 text-gray-900 shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border border-gray-200 dark:border-slate-700 hover:border-flag-gold-400 dark:hover:border-amber-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <Award className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.playersPage.awardWinners}</span>
              <span className="font-mono tabular-nums opacity-75">
                {formatNumber(awardWinnerCount, lang)}
              </span>
            </button>

            {/* Grid vs Table View Toggle */}
            <div
              role="group"
              aria-label={lang === 'bn' ? 'ভিউ ধরন' : 'View mode'}
              className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700"
            >
              <button
                type="button"
                onClick={() => handleViewModeChange('grid')}
                aria-pressed={viewMode === 'grid'}
                aria-label={lang === 'bn' ? 'গ্রিড ভিউ' : 'Grid view'}
                title={lang === 'bn' ? 'গ্রিড' : 'Grid'}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-flag-500 text-white shadow-xs'
                    : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleViewModeChange('table')}
                aria-pressed={viewMode === 'table'}
                aria-label={lang === 'bn' ? 'টেবিল ভিউ' : 'Table view'}
                title={lang === 'bn' ? 'টেবিল' : 'Table'}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-flag-500 text-white shadow-xs'
                    : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Table2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Removable Active Filters Summary Strip (helpful when landing on shared filter URLs) */}
        {activeRemovableTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-6">
            {activeRemovableTags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={tag.onRemove}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-flag-50 dark:bg-emerald-950/60 border border-flag-200 dark:border-emerald-800/80 text-flag-700 dark:text-emerald-300 text-xs font-semibold hover:bg-flag-100 dark:hover:bg-emerald-900/60 transition-colors cursor-pointer"
              >
                <span>{tag.label}</span>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-8">
          <FilterPanel
            onFilterChange={handleFilterChange}
            initialFilters={filters}
            isOpen={isFilterOpen}
            onClose={() => setIsFilterOpen(false)}
          />

          <div className="flex-grow min-w-0">
            {visiblePlayers.length > 0 ? (
              <>
                {viewMode === 'table' ? (
                  <PlayersTableView
                    players={visiblePlayers}
                    sortBy={sortBy}
                    onSortChange={handleSortChange}
                    scopedFormats={filters.formats}
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                    {visiblePlayers.map((player) => (
                      <PlayerCard
                        key={player.id}
                        player={player}
                        highlightSort={sortBy}
                        scopedFormats={filters.formats}
                      />
                    ))}
                  </div>
                )}

                {/* Pagination & Load More Controls */}
                {totalPlayers > PAGE_SIZE && (
                  <div className="mt-10 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-gray-500 dark:text-slate-400 tabular-nums">
                        <span>
                          {t.playersPage.showing}{' '}
                          <strong className="text-gray-900 dark:text-slate-100">
                            {formatNumber(startIndex + 1, lang)}–{formatNumber(endIndex, lang)}
                          </strong>{' '}
                          {t.playersPage.showingOf}{' '}
                          <strong className="text-gray-900 dark:text-slate-100">
                            {formatNumber(totalPlayers, lang)}
                          </strong>{' '}
                          {t.playersPage.playersCountLabel}
                        </span>
                        <span>
                          {t.playersPage.pageLabel}{' '}
                          {safeStartPage === loadedEndPage
                            ? formatNumber(safeStartPage, lang)
                            : `${formatNumber(safeStartPage, lang)}–${formatNumber(loadedEndPage, lang)}`}{' '}
                          / {formatNumber(totalPages, lang)}
                        </span>
                      </div>
                      <div
                        className="h-1.5 w-full rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full bg-flag-500 dark:bg-emerald-500 transition-all duration-300"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3">
                      {hasMore ? (
                        <>
                          <button
                            type="button"
                            onClick={handleLoadMore}
                            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-sm font-bold shadow-xs transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <ChevronDown className="w-4 h-4" aria-hidden="true" />
                            <span>
                              {t.playersPage.loadMorePrefix}{' '}
                              {formatNumber(nextBatchCount, lang)}{' '}
                              {t.playersPage.loadMoreSuffix}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={handleShowAll}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-800 dark:text-slate-200 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer tabular-nums"
                          >
                            <span>{t.playersPage.showAll}</span>
                            <span className="opacity-70">({formatNumber(totalPlayers, lang)})</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handlePageJump(1)}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-800 dark:text-slate-200 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <span>{t.playersPage.backToFirstPage}</span>
                        </button>
                      )}
                    </div>

                    {/* Numbered Page Navigation */}
                    <nav
                      aria-label={t.playersPage.paginationLabel}
                      className="pt-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap"
                    >
                      <button
                        type="button"
                        disabled={safeStartPage <= 1}
                        onClick={() => handlePageJump(safeStartPage - 1)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                        <span>{t.playersPage.previousPage}</span>
                      </button>

                      <div className="flex items-center gap-1 flex-wrap justify-center tabular-nums">
                        {pageNumbers.map((item, idx) =>
                          item === 'ellipsis' ? (
                            <span
                              key={`ellipsis-${idx}`}
                              className="px-2 text-xs font-bold text-gray-400 dark:text-slate-500 select-none"
                              aria-hidden="true"
                            >
                              …
                            </span>
                          ) : (
                            <button
                              key={item}
                              type="button"
                              onClick={() => handlePageJump(item)}
                              aria-current={item === safeStartPage ? 'page' : undefined}
                              className={`min-w-9 h-9 px-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                                item >= safeStartPage && item <= loadedEndPage
                                  ? 'bg-flag-500 text-white shadow-xs'
                                  : 'text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-white'
                              }`}
                            >
                              {formatNumber(item, lang)}
                            </button>
                          )
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={loadedEndPage >= totalPages}
                        onClick={() => handlePageJump(loadedEndPage + 1)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>{t.playersPage.nextPage}</span>
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </nav>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-24 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-gray-200 dark:border-slate-700 col-span-full">
                <div className="w-20 h-20 bg-gray-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Search className="w-10 h-10 text-gray-200 dark:text-slate-600" aria-hidden="true" />
                </div>
                <h3 className="text-xl font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight mb-2">
                  {t.playersPage.noPlayersFound}
                </h3>
                <p className="text-gray-400 dark:text-slate-400 font-medium mb-8">
                  {t.playersPage.tryAnotherFilter}
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="bg-flag-500 text-white px-8 py-3 rounded-full font-bold text-sm hover:bg-flag-600 transition-colors cursor-pointer"
                >
                  {t.playersPage.resetFilters}
                </button>
              </div>
            )}
          </div>
        </div>

        <MobileFilterToggle
          onClick={() => setIsFilterOpen(true)}
          activeCount={activeFilterCount}
          isOpen={isFilterOpen}
        />
      </div>
    </div>
  );
}
