import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Menu,
  X,
  Trophy,
  Heart,
  ChevronDown,
  Search,
  ScrollText,
  History,
  Medal,
  Building2,
  Map,
  Gamepad2,
  HelpCircle,
  Info,
  BookMarked,
  Flame,
  Award,
  CalendarDays,
  Scale,
  BadgeCheck,
  Swords,
  Handshake,
  Sparkles,
  Crown,
  Zap,
  Shirt,
  SlidersHorizontal,
  Radio,
} from 'lucide-react';
import { useFavorites } from '../hooks/useFavorites';
import { useLanguage } from '../contexts/LanguageContext';
import { useRadio } from '../contexts/RadioContext';
import { formatNumber } from '../i18n/translations';
import { normalizeBnDigits } from '../services/recordsBookmarks';
import LanguageToggle from './LanguageToggle';
import ThemeToggle from './ThemeToggle';
import PWAInstallButton from './PWAInstallButton';

const CommandPalette = lazy(() => import('./CommandPalette'));

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [hasLoadedSearch, setHasLoadedSearch] = useState(false);
  const [menuQuery, setMenuQuery] = useState('');
  const [moreQuery, setMoreQuery] = useState('');
  const [mobileSection, setMobileSection] = useState<'all' | 'core' | 'history' | 'hubs' | 'play'>('all');
  const location = useLocation();
  const { favoriteIds } = useFavorites();
  const { lang, t } = useLanguage();
  const { isPlaying: isRadioPlaying, openDefaultBulletin } = useRadio();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsMenuOpen(false);
    setIsMoreOpen(false);
    setIsSearchOpen(false);
    setMenuQuery('');
    setMoreQuery('');
  }, [location.pathname]);

  useEffect(() => {
    if (!isMoreOpen) setMoreQuery('');
  }, [isMoreOpen]);

  useEffect(() => {
    if (!isMenuOpen) setMenuQuery('');
  }, [isMenuOpen]);

  useEffect(() => {
    if (isSearchOpen) setHasLoadedSearch(true);
  }, [isSearchOpen]);

  useEffect(() => {
    const handleGlobalShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsMenuOpen(false);
        setIsMoreOpen(false);
        setHasLoadedSearch(true);
        setIsSearchOpen((prev) => !prev);
        return;
      }

      if (
        event.key === '/' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isSearchOpen
      ) {
        const target = event.target as HTMLElement | null;
        const tag = target?.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target?.isContentEditable
        ) {
          return;
        }
        event.preventDefault();
        setIsMenuOpen(false);
        setIsMoreOpen(false);
        setHasLoadedSearch(true);
        setIsSearchOpen(true);
      }
    };

    const handleOpenEvent = () => {
      setIsMenuOpen(false);
      setIsMoreOpen(false);
      setHasLoadedSearch(true);
      setIsSearchOpen(true);
    };

    window.addEventListener('keydown', handleGlobalShortcut);
    window.addEventListener('cricketerbd:open-command-palette', handleOpenEvent);
    return () => {
      window.removeEventListener('keydown', handleGlobalShortcut);
      window.removeEventListener('cricketerbd:open-command-palette', handleOpenEvent);
    };
  }, [isSearchOpen]);

  useEffect(() => {
    if (!isMenuOpen && !isMoreOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isMoreOpen) setIsMoreOpen(false);
        if (isMenuOpen) {
          setIsMenuOpen(false);
          menuButtonRef.current?.focus();
        }
      }
    };
    const handleClickOutside = (event: MouseEvent) => {
      if (isMoreOpen && moreRef.current && !moreRef.current.contains(event.target as Node)) {
        setIsMoreOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen, isMoreOpen]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMenuOpen]);

  const primaryDesktopLinks = [
    { name: t.nav.players, path: '/players' },
    { name: t.nav.captains, path: '/captains' },
    { name: t.nav.leaders, path: '/leaders' },
    { name: t.nav.compare, path: '/compare' },
  ];

  const exploreGroups: Array<{
    title: string;
    links: Array<{
      name: string;
      path: string;
      icon: React.ComponentType<{
        className?: string;
        'aria-hidden'?: React.AriaAttributes['aria-hidden'];
      }>;
    }>;
  }> = [
    {
      title: t.nav.exploreHistoryGroup,
      links: [
        { name: t.nav.rivalries, path: '/rivalries', icon: Swords },
        { name: t.nav.partnerships, path: '/partnerships', icon: Handshake },
        { name: t.nav.honors, path: '/honors', icon: Sparkles },
        { name: t.nav.thrillers, path: '/thrillers', icon: Zap },
        { name: t.nav.jerseys, path: '/jerseys', icon: Shirt },
        { name: t.nav.cabinet, path: '/cabinet', icon: Trophy },
        { name: t.nav.records, path: '/records', icon: BookMarked },
        { name: t.nav.caps, path: '/caps', icon: Award },
        { name: t.nav.matches, path: '/matches', icon: ScrollText },
        { name: t.nav.milestones, path: '/milestones', icon: History },
        { name: t.nav.tournaments, path: '/tournaments', icon: Medal },
      ],
    },
    {
      title: t.nav.exploreHubsGroup,
      links: [
        { name: t.nav.tigresses, path: '/tigresses', icon: Crown },
        { name: t.nav.domestic, path: '/domestic', icon: Trophy },
        { name: t.nav.venues, path: '/venues', icon: Building2 },
        { name: t.nav.districts, path: '/districts', icon: Map },
      ],
    },
    {
      title: t.nav.explorePlayGroup,
      links: [
        { name: t.nav.passport, path: '/passport', icon: BadgeCheck },
        { name: t.nav.fixtures, path: '/fixtures', icon: CalendarDays },
        { name: t.nav.predictor, path: '/predictor', icon: SlidersHorizontal },
        { name: t.nav.debates, path: '/debates', icon: Scale },
        { name: t.nav.daily, path: '/daily', icon: Flame },
        { name: t.nav.games, path: '/games', icon: Gamepad2 },
        { name: t.nav.quiz, path: '/quiz', icon: HelpCircle },
        { name: t.nav.about, path: '/about', icon: Info },
      ],
    },
  ];

  const allExploreLinks = exploreGroups.flatMap((group) => group.links);

  const mobileNavLinks = [
    { name: t.nav.home, path: '/' },
    { name: t.nav.players, path: '/players' },
    { name: t.nav.captains, path: '/captains' },
    { name: t.nav.leaders, path: '/leaders' },
    { name: t.nav.rivalries, path: '/rivalries' },
    { name: t.nav.partnerships, path: '/partnerships' },
    { name: t.nav.honors, path: '/honors' },
    { name: t.nav.tigresses, path: '/tigresses' },
    { name: t.nav.thrillers, path: '/thrillers' },
    { name: t.nav.jerseys, path: '/jerseys' },
    { name: t.nav.cabinet, path: '/cabinet' },
    { name: t.nav.records, path: '/records' },
    { name: t.nav.caps, path: '/caps' },
    { name: t.nav.matches, path: '/matches' },
    { name: t.nav.milestones, path: '/milestones' },
    { name: t.nav.tournaments, path: '/tournaments' },
    { name: t.nav.domestic, path: '/domestic' },
    { name: t.nav.venues, path: '/venues' },
    { name: t.nav.districts, path: '/districts' },
    { name: t.nav.compare, path: '/compare' },
    { name: t.nav.fixtures, path: '/fixtures' },
    { name: t.nav.predictor, path: '/predictor' },
    { name: t.nav.debates, path: '/debates' },
    { name: t.nav.daily, path: '/daily' },
    { name: t.nav.games, path: '/games' },
    { name: t.nav.quiz, path: '/quiz' },
    { name: t.nav.fanZone, path: '/fanzone' },
    { name: t.nav.passport, path: '/passport' },
    { name: t.nav.about, path: '/about' },
  ];

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const isMoreSectionActive = allExploreLinks.some((link) => isActive(link.path));
  const isFanZoneActive = isActive('/fanzone');

  const mobileSectionMap: Record<string, 'core' | 'history' | 'hubs' | 'play'> = {
    '/': 'core',
    '/players': 'core',
    '/captains': 'core',
    '/leaders': 'core',
    '/compare': 'core',
    '/rivalries': 'history',
    '/partnerships': 'history',
    '/honors': 'history',
    '/thrillers': 'history',
    '/jerseys': 'history',
    '/cabinet': 'history',
    '/records': 'history',
    '/caps': 'history',
    '/matches': 'history',
    '/milestones': 'history',
    '/tournaments': 'history',
    '/tigresses': 'hubs',
    '/domestic': 'hubs',
    '/venues': 'hubs',
    '/districts': 'hubs',
    '/fixtures': 'play',
    '/predictor': 'play',
    '/debates': 'play',
    '/daily': 'play',
    '/games': 'play',
    '/quiz': 'play',
    '/fanzone': 'play',
    '/passport': 'play',
    '/about': 'core',
  };

  const normalizedMoreQuery = normalizeBnDigits(moreQuery).trim().toLowerCase();
  const filteredExploreGroups = normalizedMoreQuery
    ? exploreGroups
        .map((group) => ({
          ...group,
          links: group.links.filter(
            (link) =>
              link.name.toLowerCase().includes(normalizedMoreQuery) ||
              link.path.toLowerCase().includes(normalizedMoreQuery)
          ),
        }))
        .filter((group) => group.links.length > 0)
    : exploreGroups;

  const normalizedMenuQuery = normalizeBnDigits(menuQuery).trim().toLowerCase();
  const filteredMobileNavLinks = mobileNavLinks.filter((link) => {
    if (mobileSection !== 'all' && mobileSectionMap[link.path] !== mobileSection) {
      return false;
    }
    if (!normalizedMenuQuery) return true;
    return (
      link.name.toLowerCase().includes(normalizedMenuQuery) ||
      link.path.toLowerCase().includes(normalizedMenuQuery)
    );
  });

  return (
    <>
      <header className="bg-flag-500 dark:bg-[#043628] dark:border-b dark:border-emerald-950/80 text-white shadow-lg sticky top-0 z-50 transition-colors">
        <div className="max-w-7xl mx-auto px-3 min-[360px]:px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-14 lg:h-16 items-center gap-2 lg:gap-6">
            {/* Zone 1: Brand */}
            <div className="flex items-center min-w-0 shrink-0">
              <Link to="/" className="flex items-center space-x-2 group rounded-lg px-0.5 sm:px-1 min-w-0">
                <div className="bg-flag-red-500 p-1.5 rounded-full group-hover:scale-110 transition-transform shrink-0">
                  <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-flag-gold-400" aria-hidden="true" />
                </div>
                <span className="text-base min-[360px]:text-lg sm:text-xl font-bold tracking-tight whitespace-nowrap">Cricketer.bd</span>
              </Link>
            </div>

          {/* Zone 2: Desktop Navigation (concise 5-item bar to prevent lg: crowding) */}
          <nav
            aria-label={t.a11y.mainNavLabel}
            className="hidden lg:flex items-center gap-6 xl:gap-8"
          >
            {primaryDesktopLinks.map((link) => {
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  aria-current={active ? 'page' : undefined}
                  className={`text-sm font-medium transition-colors hover:text-flag-gold-400 whitespace-nowrap shrink-0 py-1 rounded-sm ${
                    active
                      ? 'text-flag-gold-400 border-b-2 border-flag-gold-400'
                      : 'text-white'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}

            <div className="relative" ref={moreRef}>
              <button
                type="button"
                onClick={() => setIsMoreOpen((prev) => !prev)}
                aria-expanded={isMoreOpen}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1 text-sm font-medium transition-colors hover:text-flag-gold-400 whitespace-nowrap shrink-0 py-1 rounded-sm cursor-pointer ${
                  isMoreSectionActive
                    ? 'text-flag-gold-400 border-b-2 border-flag-gold-400'
                    : 'text-white'
                }`}
              >
                <span>{t.nav.more}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-150 ${
                    isMoreOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isMoreOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2.5 w-[560px] max-w-[92vw] bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-gray-200/80 dark:border-slate-800 p-4 z-50 space-y-3"
                >
                  <div className="relative">
                    <Search
                      className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={moreQuery}
                      onChange={(e) => setMoreQuery(e.target.value)}
                      placeholder={
                        lang === 'bn' ? 'বিভাগ খুঁজুন...' : 'Filter pages...'
                      }
                      aria-label={lang === 'bn' ? 'বিভাগ খুঁজুন' : 'Filter pages'}
                      className="w-full pl-8 pr-8 py-1.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-medium text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-flag-500/40"
                    />
                    {moreQuery && (
                      <button
                        type="button"
                        onClick={() => setMoreQuery('')}
                        aria-label={lang === 'bn' ? 'খোঁজ মুছুন' : 'Clear filter'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {filteredExploreGroups.length === 0 ? (
                    <p className="py-6 text-center text-xs font-semibold text-gray-500 dark:text-slate-400">
                      {lang === 'bn'
                        ? 'এই নামে কোনো বিভাগ পাওয়া যায়নি'
                        : 'No pages match your filter'}
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 gap-4">
                      {filteredExploreGroups.map((group) => (
                        <div key={group.title} className="space-y-1.5">
                          <p className="px-2.5 pb-1 text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 border-b border-gray-100 dark:border-slate-800">
                            {group.title}
                          </p>
                          {group.links.map((link) => {
                            const Icon = link.icon;
                            const active = isActive(link.path);
                            return (
                              <Link
                                key={link.path}
                                to={link.path}
                                role="menuitem"
                                aria-current={active ? 'page' : undefined}
                                className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                                  active
                                    ? 'bg-flag-50 dark:bg-emerald-950/60 text-flag-600 dark:text-emerald-400'
                                    : 'text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-flag-600 dark:hover:text-emerald-400'
                                }`}
                              >
                                <Icon className="w-4 h-4 shrink-0 opacity-80" aria-hidden="true" />
                                <span className="truncate">{link.name}</span>
                              </Link>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </nav>

          {/* Zone 3: Desktop Actions */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label={t.quickSearch.openAria}
              aria-keyshortcuts="Control+K Meta+K"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">{t.quickSearch.buttonLabel}</span>
              <kbd className="hidden xl:inline font-mono text-[10px] text-white/75 border-l border-white/20 pl-1.5">
                ⌘K
              </kbd>
            </button>
            <Link
              to="/fanzone"
              aria-current={isFanZoneActive ? 'page' : undefined}
              aria-label={t.nav.openFanZone}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                isFanZoneActive
                  ? 'bg-flag-gold-400 text-gray-950 border-flag-gold-300'
                  : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
              }`}
            >
              <Heart
                aria-hidden="true"
                className={`w-3.5 h-3.5 ${
                  favoriteIds.length > 0
                    ? 'fill-flag-red-500 text-flag-red-500'
                    : isFanZoneActive
                      ? 'text-gray-950'
                      : 'text-white'
                }`}
              />
              <span>{t.nav.fanZone}</span>
              {favoriteIds.length > 0 && (
                <span className="bg-flag-red-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                  {formatNumber(favoriteIds.length, lang)}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={openDefaultBulletin}
              aria-pressed={isRadioPlaying}
              aria-label={lang === 'bn' ? 'লাইভ রেডিও ধারাভাষ্য চালু করুন' : 'Toggle live radio commentary'}
              title={lang === 'bn' ? 'লাইভ রেডিও' : 'Live Radio'}
              className={`relative inline-flex items-center justify-center w-9 h-9 rounded-full border transition-colors cursor-pointer shrink-0 ${
                isRadioPlaying
                  ? 'bg-flag-red-600 text-white border-flag-red-400 shadow-xs'
                  : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
              }`}
            >
              <Radio className="w-4 h-4" aria-hidden="true" />
              {isRadioPlaying && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-flag-gold-400 animate-ping" aria-hidden="true" />
              )}
            </button>
            <PWAInstallButton variant="header" compact />
            <ThemeToggle variant="header" compact />
            <LanguageToggle variant="header" />
          </div>

          {/* Mobile / Tablet Quick Actions (kept compact so brand + menu button always fit at 320–375px) */}
          <div className="lg:hidden flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                setIsSearchOpen(true);
              }}
              aria-label={t.quickSearch.openAria}
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 active:bg-white/25 border border-white/20 text-white transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
            </button>
            <Link
              to="/fanzone"
              onClick={() => setIsMenuOpen(false)}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-2.5 rounded-full border text-xs font-bold tabular-nums transition-colors shrink-0 ${
                isFanZoneActive
                  ? 'bg-flag-gold-400 text-gray-950 border-flag-gold-300'
                  : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
              }`}
              aria-label={t.nav.openFanZone}
            >
              <Heart
                aria-hidden="true"
                className={`w-4 h-4 shrink-0 ${
                  favoriteIds.length > 0
                    ? 'fill-flag-red-500 text-flag-red-500'
                    : isFanZoneActive
                      ? 'text-gray-950'
                      : 'text-white'
                }`}
              />
              <span>{formatNumber(favoriteIds.length, lang)}</span>
            </Link>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-primary-nav"
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/10 hover:bg-white/20 active:bg-white/25 border border-white/25 text-white transition-colors cursor-pointer shrink-0"
              aria-label={isMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
            >
              {isMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isMenuOpen && (
        <nav
          id="mobile-primary-nav"
          aria-label={t.a11y.mobileNavLabel}
          className="lg:hidden bg-flag-600 dark:bg-slate-900 border-t border-flag-500 dark:border-slate-800 max-h-[calc(100dvh-3.5rem-env(safe-area-inset-top))] overflow-y-auto overscroll-contain pb-[max(5rem,calc(env(safe-area-inset-bottom)+4.25rem))]"
        >
          <div className="px-3 pt-3 pb-2 space-y-1">
            {/* Utility Controls moved out of top bar so 375px header stays clean */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 mb-2 rounded-xl bg-flag-700/70 dark:bg-slate-800/80 border border-white/15">
              <div className="flex items-center gap-2">
                <LanguageToggle variant="header" />
                <ThemeToggle variant="header" compact />
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    openDefaultBulletin();
                  }}
                  aria-pressed={isRadioPlaying}
                  className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-full border text-xs font-bold transition-colors cursor-pointer ${
                    isRadioPlaying
                      ? 'bg-flag-red-600 text-white border-flag-red-400'
                      : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'রেডিও' : 'Radio'}</span>
                </button>
              </div>
              <PWAInstallButton variant="header" />
            </div>

            {/* Mobile Drawer Quick-Filter Input */}
            <div className="relative mb-2">
              <Search
                className="w-4 h-4 text-white/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={menuQuery}
                onChange={(e) => setMenuQuery(e.target.value)}
                placeholder={
                  lang === 'bn' ? 'যেকোনো বিভাগ খুঁজুন...' : 'Filter menu pages...'
                }
                aria-label={lang === 'bn' ? 'যেকোনো বিভাগ খুঁজুন' : 'Filter menu pages'}
                className="w-full min-h-[42px] pl-9 pr-9 py-2 rounded-xl bg-white/12 border border-white/20 text-sm font-medium text-white placeholder:text-white/65 focus:outline-none focus:ring-2 focus:ring-flag-gold-400/60"
              />
              {menuQuery && (
                <button
                  type="button"
                  onClick={() => setMenuQuery('')}
                  aria-label={lang === 'bn' ? 'খোঁজ মুছুন' : 'Clear filter'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-white/75 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Mobile Drawer Section Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 mb-1 no-scrollbar">
              {(
                [
                  { id: 'all', en: 'All', bn: 'সব' },
                  { id: 'core', en: 'Stats', bn: 'পরিসংখ্যান' },
                  { id: 'history', en: 'History', bn: 'ইতিহাস' },
                  { id: 'hubs', en: 'Hubs', bn: 'হাব' },
                  { id: 'play', en: 'Play', bn: 'খেলুন' },
                ] as const
              ).map((sec) => {
                const active = mobileSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setMobileSection(sec.id)}
                    aria-pressed={active}
                    className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-flag-gold-400 text-gray-950 border-flag-gold-300'
                        : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                    }`}
                  >
                    {lang === 'bn' ? sec.bn : sec.en}
                  </button>
                );
              })}
            </div>

            {filteredMobileNavLinks.length === 0 ? (
              <div className="py-6 text-center space-y-2">
                <p className="text-sm font-semibold text-white/85">
                  {lang === 'bn'
                    ? 'কোনো বিভাগ পাওয়া যায়নি'
                    : 'No pages match your filter'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMenuQuery('');
                    setMobileSection('all');
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold text-white cursor-pointer"
                >
                  {lang === 'bn' ? 'সব দেখুন' : 'Show all pages'}
                </button>
              </div>
            ) : (
              filteredMobileNavLinks.map((link) => {
                const active = isActive(link.path);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={() => setIsMenuOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center justify-between min-h-[44px] px-3 py-2.5 rounded-lg text-base font-medium transition-colors ${
                      active
                        ? 'bg-flag-500 text-flag-gold-400'
                        : 'text-white hover:bg-flag-500 active:bg-flag-700'
                    }`}
                  >
                    <span>{link.name}</span>
                    {link.path === '/fanzone' && favoriteIds.length > 0 && (
                      <span className="flex items-center gap-1 bg-flag-red-500 text-[10px] px-2 py-1 rounded-full text-white tabular-nums">
                        <Heart className="w-2.5 h-2.5 fill-white" aria-hidden="true" />
                        {formatNumber(favoriteIds.length, lang)}
                      </span>
                    )}
                  </Link>
                );
              })
            )}
          </div>
        </nav>
      )}

      {hasLoadedSearch && (
        <Suspense fallback={null}>
          <CommandPalette isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
        </Suspense>
      )}
    </header>

    {isMenuOpen && (
      <div
        role="presentation"
        onClick={() => setIsMenuOpen(false)}
        className="fixed inset-0 top-[calc(3.5rem+env(safe-area-inset-top))] lg:top-[calc(4rem+env(safe-area-inset-top))] z-40 bg-black/45 backdrop-blur-[1px] lg:hidden"
      />
    )}
    </>
  );
}
