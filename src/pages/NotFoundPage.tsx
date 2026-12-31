import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookMarked,
  Calendar,
  Crown,
  Gamepad2,
  GitCompare,
  Home,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import PlayerAvatar from '../components/PlayerAvatar';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalizedPlayerName, translateRole } from '../i18n/translations';
import { getPlayerDivision } from '../services/players';

export default function NotFoundPage() {
  const { lang, t } = useLanguage();
  const { players } = useData();
  const [query, setQuery] = useState('');

  const quickLinks = useMemo(
    () => [
      {
        to: '/fixtures',
        label: lang === 'bn' ? 'লাইভ ও সময়সূচি' : 'Live & Fixtures',
        icon: Calendar,
      },
      {
        to: '/records',
        label: lang === 'bn' ? 'রেকর্ড বুক' : 'Record Book',
        icon: BookMarked,
      },
      {
        to: '/compare',
        label: lang === 'bn' ? 'খেলোয়াড় তুলনা' : 'Compare Players',
        icon: GitCompare,
      },
      {
        to: '/tigresses',
        label: lang === 'bn' ? 'টাইগ্রেস হাব' : 'Tigresses Hub',
        icon: Crown,
      },
      {
        to: '/cabinet',
        label: lang === 'bn' ? 'ট্রফি ক্যাবিনেট' : 'Trophy Cabinet',
        icon: Trophy,
      },
      {
        to: '/games',
        label: lang === 'bn' ? 'ফ্যান গেমস' : 'Fan Games',
        icon: Gamepad2,
      },
    ],
    [lang]
  );

  const normalizedQuery = query.trim().toLowerCase();

  const matchedPlayers = useMemo(() => {
    if (!normalizedQuery) return [];
    return players
      .filter((p) => {
        const bnName = getLocalizedPlayerName(p, 'bn').toLowerCase();
        return (
          p.knownAs.toLowerCase().includes(normalizedQuery) ||
          p.fullName.toLowerCase().includes(normalizedQuery) ||
          p.id.toLowerCase().includes(normalizedQuery) ||
          bnName.includes(normalizedQuery)
        );
      })
      .slice(0, 6);
  }, [players, normalizedQuery]);

  const matchedLinks = useMemo(() => {
    if (!normalizedQuery) return quickLinks;
    return quickLinks.filter(
      (item) =>
        item.label.toLowerCase().includes(normalizedQuery) ||
        item.to.toLowerCase().includes(normalizedQuery)
    );
  }, [quickLinks, normalizedQuery]);

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12 bg-gray-50 dark:bg-slate-950">
      <SEOHead title={t.notFoundPage.seoTitle} noIndex />
      <div className="w-full max-w-2xl text-center space-y-8">
        <div>
          <div className="relative inline-block mb-6">
            <h1 className="text-8xl sm:text-9xl font-black text-gray-200 dark:text-slate-800 select-none">
              404
            </h1>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="bg-flag-red-500 p-4 rounded-full shadow-lg">
                <Search className="w-10 h-10 sm:w-12 sm:h-12 text-white" aria-hidden="true" />
              </div>
            </div>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-slate-100 mb-3">
            {t.notFoundPage.heading}
          </h2>
          <p className="text-gray-600 dark:text-slate-400 text-sm sm:text-base max-w-md mx-auto">
            {t.notFoundPage.desc}
          </p>
        </div>

        {/* Instant Local Search (Zero Firestore) */}
        <div className="max-w-lg mx-auto space-y-3 text-left">
          <div className="relative">
            <Search
              className="w-4 h-4 text-gray-400 dark:text-slate-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === 'bn'
                  ? 'খেলোয়াড় বা বিভাগ খুঁজুন...'
                  : 'Search players or hubs...'
              }
              aria-label={
                lang === 'bn' ? 'খেলোয়াড় বা বিভাগ খুঁজুন' : 'Search players or hubs'
              }
              className="w-full min-h-[48px] pl-11 pr-11 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-sm font-medium text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 shadow-xs focus:outline-none focus:ring-2 focus:ring-flag-500/40 focus:border-flag-500 transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={lang === 'bn' ? 'খোঁজ মুছুন' : 'Clear search'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {normalizedQuery && matchedPlayers.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 divide-y divide-gray-100 dark:divide-slate-800 overflow-hidden shadow-sm">
              {matchedPlayers.map((p) => (
                <Link
                  key={p.id}
                  to={`/players/${p.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <PlayerAvatar
                      name={p.fullName}
                      imageUrl={p.imageUrl}
                      size="sm"
                      division={getPlayerDivision(p)}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-900 dark:text-white truncate">
                        {getLocalizedPlayerName(p, lang)}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-slate-400 truncate">
                        {translateRole(p.role, lang)}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400 shrink-0" aria-hidden="true" />
                </Link>
              ))}
            </div>
          )}

          {normalizedQuery && matchedPlayers.length === 0 && matchedLinks.length === 0 && (
            <p className="text-center text-xs font-semibold text-gray-500 dark:text-slate-400 py-2">
              {lang === 'bn'
                ? 'কোনো মিল পাওয়া যায়নি — নিচের জনপ্রিয় বিভাগগুলো দেখুন।'
                : 'No matches found — try one of the popular hubs below.'}
            </p>
          )}
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/"
            className="min-h-[46px] flex items-center bg-flag-500 text-white px-7 py-3 rounded-full font-bold hover:bg-flag-600 transition-all w-full sm:w-auto justify-center"
          >
            <Home className="w-4 h-4 mr-2" aria-hidden="true" /> {t.common.backToHome}
          </Link>
          <Link
            to="/players"
            className="min-h-[46px] flex items-center bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 px-7 py-3 rounded-full font-bold hover:bg-gray-50 dark:hover:bg-slate-800 transition-all w-full sm:w-auto justify-center"
          >
            {t.common.browsePlayers}
          </Link>
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(new CustomEvent('cricketerbd:open-command-palette'))
            }
            className="min-h-[46px] flex items-center bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-slate-100 px-6 py-3 rounded-full font-bold hover:bg-gray-200 dark:hover:bg-slate-700 transition-all w-full sm:w-auto justify-center cursor-pointer"
          >
            <Search className="w-4 h-4 mr-2" aria-hidden="true" />
            {lang === 'bn' ? 'সর্বত্র খুঁজুন' : 'Quick Search'}
          </button>
        </div>

        {/* Popular Hubs Grid */}
        <div className="pt-4 border-t border-gray-200 dark:border-slate-800">
          <p className="text-xs font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-3">
            {lang === 'bn' ? 'জনপ্রিয় বিভাগসমূহ' : 'Popular Hubs'}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {(matchedLinks.length > 0 ? matchedLinks : quickLinks).map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 hover:border-flag-500 dark:hover:border-emerald-400 text-xs sm:text-sm font-bold text-gray-800 dark:text-slate-200 transition-colors"
                >
                  <Icon
                    className="w-4 h-4 text-flag-600 dark:text-emerald-400 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
