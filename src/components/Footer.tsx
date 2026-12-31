import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUp,
  ChevronDown,
  MessageSquare,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import { TROPHY_ENTRIES } from '../data/trophyCabinet';
import CorrectionModal from './CorrectionModal';
import ThemeToggle from './ThemeToggle';
import LanguageToggle from './LanguageToggle';
import PWAInstallButton from './PWAInstallButton';

interface FooterLinkItem {
  label: string;
  to: string;
}

interface FooterGroup {
  id: 'encyclopedia' | 'vaults' | 'play';
  title: string;
  links: FooterLinkItem[];
  twoColsOnDesktop?: boolean;
}

export default function Footer() {
  const { players, eras } = useData();
  const { lang, t } = useLanguage();
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [directoryQuery, setDirectoryQuery] = useState('');

  const currentYear = new Date().getFullYear();
  const copyrightYear =
    lang === 'bn' ? currentYear.toLocaleString('bn-BD', { useGrouping: false }) : currentYear;

  const districtsCount = useMemo(
    () =>
      new Set(
        players
          .map((p) => (typeof p.district === 'string' ? p.district.trim() : ''))
          .filter(Boolean)
      ).size,
    [players]
  );

  const firstEraPath = eras[0]?.slug ? `/era/${eras[0].slug}` : '/era/pioneers';

  const groups: FooterGroup[] = useMemo(
    () => [
      {
        id: 'encyclopedia',
        title: t.footer.encyclopediaHeading,
        links: [
          { label: t.nav.home, to: '/' },
          { label: t.nav.players, to: '/players' },
          { label: t.nav.captains, to: '/captains' },
          { label: t.nav.leaders, to: '/leaders' },
          { label: t.nav.compare, to: '/compare' },
          { label: t.nav.districts, to: '/districts' },
          { label: t.nav.tigresses, to: '/tigresses' },
          { label: t.footer.browseEras, to: firstEraPath },
        ],
      },
      {
        id: 'vaults',
        title: t.footer.vaultsHeading,
        twoColsOnDesktop: true,
        links: [
          { label: t.nav.cabinet, to: '/cabinet' },
          { label: t.nav.jerseys, to: '/jerseys' },
          { label: t.nav.thrillers, to: '/thrillers' },
          { label: t.nav.honors, to: '/honors' },
          { label: t.nav.partnerships, to: '/partnerships' },
          { label: t.nav.rivalries, to: '/rivalries' },
          { label: t.nav.records, to: '/records' },
          { label: t.nav.caps, to: '/caps' },
          { label: t.nav.matches, to: '/matches' },
          { label: t.nav.milestones, to: '/milestones' },
          { label: t.nav.tournaments, to: '/tournaments' },
          { label: t.nav.domestic, to: '/domestic' },
          { label: t.nav.venues, to: '/venues' },
        ],
      },
      {
        id: 'play',
        title: t.footer.playHeading,
        links: [
          { label: t.nav.fixtures, to: '/fixtures' },
          { label: t.nav.predictor, to: '/predictor' },
          { label: t.nav.debates, to: '/debates' },
          { label: t.nav.daily, to: '/daily' },
          { label: t.nav.games, to: '/games' },
          { label: t.nav.quiz, to: '/quiz' },
          { label: t.nav.fanZone, to: '/fanzone' },
          { label: t.nav.passport, to: '/passport' },
          { label: t.nav.about, to: '/about' },
        ],
      },
    ],
    [t, firstEraPath]
  );

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const normalizedDirQuery = directoryQuery.trim().toLowerCase();
  const visibleGroups = useMemo(() => {
    if (!normalizedDirQuery) return groups;
    return groups
      .map((group) => ({
        ...group,
        links: group.links.filter(
          (link) =>
            link.label.toLowerCase().includes(normalizedDirQuery) ||
            link.to.toLowerCase().includes(normalizedDirQuery)
        ),
      }))
      .filter((group) => group.links.length > 0);
  }, [groups, normalizedDirQuery]);

  return (
    <footer className="bg-[#061813] dark:bg-slate-950 border-t-2 border-flag-500/80 dark:border-emerald-700/60 text-slate-200 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Curated Grid */}
        <div className="py-10 md:py-12 grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10">
          {/* Brand, Live Stats & Quick Actions */}
          <div className="md:col-span-12 lg:col-span-4 space-y-5">
            <div>
              <Link
                to="/"
                className="inline-flex items-center gap-2.5 group rounded-lg"
              >
                <span className="bg-flag-red-500 p-1.5 rounded-full group-hover:scale-105 transition-transform shrink-0">
                  <Trophy className="w-5 h-5 text-flag-gold-400" aria-hidden="true" />
                </span>
                <span className="text-xl font-bold tracking-tight text-white">
                  Cricketer.bd
                </span>
              </Link>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 max-w-sm">
                {t.footer.tagline}
              </p>
            </div>

            {/* Live Archive Breadth Stats */}
            <div className="flex flex-wrap gap-2">
              <span className="bg-white/8 border border-white/12 px-3 py-1 rounded-full text-xs font-bold text-slate-100 tabular-nums">
                {formatNumber(players.length, lang)} {t.common.players}
              </span>
              <span className="bg-white/8 border border-white/12 px-3 py-1 rounded-full text-xs font-bold text-slate-100 tabular-nums">
                {formatNumber(districtsCount, lang)} {t.footer.districtsStat}
              </span>
              <span className="bg-white/8 border border-white/12 px-3 py-1 rounded-full text-xs font-bold text-amber-300 tabular-nums">
                {formatNumber(TROPHY_ENTRIES.length, lang)} {t.footer.trophiesStat}
              </span>
            </div>

            {/* Quick Search Entry Point */}
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(new CustomEvent('cricketerbd:open-command-palette'))
              }
              className="w-full max-w-sm flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-white/8 hover:bg-white/12 border border-white/15 text-slate-200 transition-colors cursor-pointer text-left min-h-[44px]"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Search className="w-4 h-4 text-flag-gold-400 shrink-0" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-medium truncate">
                  {t.footer.quickSearchCta}
                </span>
              </span>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-black/30 border border-white/15 font-mono text-[10px] font-bold text-slate-300 shrink-0">
                ⌘K
              </kbd>
            </button>

            {/* Feedback & Install Row */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setCorrectionOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl bg-white/6 hover:bg-white/12 border border-white/15 text-xs font-bold text-slate-200 hover:text-flag-gold-300 transition-colors cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.footer.suggestCorrection}</span>
              </button>
              <PWAInstallButton variant="header" />
            </div>
          </div>

          {/* Curated Link Columns (Accordions on mobile, open grid on md+) */}
          <div className="md:col-span-12 lg:col-span-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <p className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                {lang === 'bn' ? 'সাইট ডিরেক্টরি' : 'Site Directory'}
              </p>
              <div className="relative w-full sm:w-64">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={directoryQuery}
                  onChange={(e) => setDirectoryQuery(e.target.value)}
                  placeholder={
                    lang === 'bn' ? 'লিংক খুঁজুন...' : 'Filter directory...'
                  }
                  aria-label={lang === 'bn' ? 'লিংক খুঁজুন' : 'Filter directory'}
                  className="w-full min-h-[38px] pl-8 pr-8 py-1.5 rounded-xl bg-white/8 border border-white/15 text-xs font-medium text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-flag-gold-400/50"
                />
                {directoryQuery && (
                  <button
                    type="button"
                    onClick={() => setDirectoryQuery('')}
                    aria-label={lang === 'bn' ? 'খোঁজ মুছুন' : 'Clear filter'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {visibleGroups.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/20 p-6 text-center space-y-2">
                <p className="text-xs font-semibold text-slate-300">
                  {lang === 'bn'
                    ? 'এই নামে কোনো পেজ পাওয়া যায়নি'
                    : 'No pages match your filter'}
                </p>
                <button
                  type="button"
                  onClick={() => setDirectoryQuery('')}
                  className="px-3.5 py-1.5 rounded-lg bg-white/12 hover:bg-white/20 text-xs font-bold text-white cursor-pointer"
                >
                  {lang === 'bn' ? 'সব লিংক দেখুন' : 'Show all links'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12 md:gap-8 divide-y divide-white/10 md:divide-y-0 border-t border-white/10 md:border-t-0">
                {visibleGroups.map((group) => {
                  const isOpen = Boolean(normalizedDirQuery) || Boolean(openGroups[group.id]);
                  const colSpanClass = group.twoColsOnDesktop
                    ? 'md:col-span-6'
                    : 'md:col-span-3';

                  return (
                    <div key={group.id} className={colSpanClass}>
                      {/* Mobile Accordion Toggle */}
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.id)}
                        aria-expanded={isOpen}
                        aria-controls={`footer-group-${group.id}`}
                        className="md:hidden w-full flex items-center justify-between min-h-[48px] py-3 text-left text-xs font-black uppercase tracking-widest text-white cursor-pointer"
                      >
                        <span>{group.title}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-flag-gold-400 transition-transform duration-150 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      {/* Desktop/Tablet Static Heading */}
                      <h3 className="hidden md:block text-white font-bold mb-4 uppercase tracking-wider text-xs">
                        {group.title}
                      </h3>

                      {/* Links Grid */}
                      <ul
                        id={`footer-group-${group.id}`}
                        className={`${
                          isOpen ? 'grid' : 'hidden'
                        } md:grid grid-cols-2 ${
                          group.twoColsOnDesktop ? 'md:grid-cols-2' : 'md:grid-cols-1'
                        } gap-x-4 gap-y-1 md:gap-y-2 pb-4 md:pb-0 text-sm`}
                      >
                        {group.links.map((link) => (
                          <li key={link.to}>
                            <Link
                              to={link.to}
                              className="inline-flex items-center min-h-[40px] md:min-h-0 py-1 md:py-0.5 text-slate-300 hover:text-flag-gold-300 transition-colors"
                            >
                              {link.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Utility & Trust Bar */}
        <div className="border-t border-white/10 py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1 text-center lg:text-left">
            <p className="text-xs font-medium text-slate-300">
              © {copyrightYear} Cricketer.bd. {t.footer.rights}
            </p>
            <p className="text-[11px] text-slate-400">
              {t.footer.disclaimer}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center lg:justify-end gap-3">
            <ThemeToggle variant="segmented" surface="dark" />
            <LanguageToggle variant="header" />
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-bold text-slate-100 hover:text-flag-gold-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{t.a11y.backToTop}</span>
              <ArrowUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <CorrectionModal
        isOpen={correctionOpen}
        onClose={() => setCorrectionOpen(false)}
      />
    </footer>
  );
}
