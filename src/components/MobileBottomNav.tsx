import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CalendarDays, Gamepad2, Heart, Home, Users } from 'lucide-react';
import { useFavorites } from '../hooks/useFavorites';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import { prefetchRoute } from '../utils/lazyLoad';

interface MobileTabItem {
  id: string;
  to: string;
  labelEn: string;
  labelBn: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: React.AriaAttributes['aria-hidden'] }>;
  matchPaths: string[];
  badgeCount?: number;
}

export default function MobileBottomNav() {
  const { pathname } = useLocation();
  const { lang } = useLanguage();
  const { favoriteIds } = useFavorites();

  const items: MobileTabItem[] = [
    {
      id: 'home',
      to: '/',
      labelEn: 'Home',
      labelBn: 'হোম',
      icon: Home,
      matchPaths: ['/'],
    },
    {
      id: 'players',
      to: '/players',
      labelEn: 'Players',
      labelBn: 'খেলোয়াড়',
      icon: Users,
      matchPaths: [
        '/players',
        '/compare',
        '/captains',
        '/leaders',
        '/caps',
        '/era',
        '/tigresses',
        '/districts',
        '/records',
        '/cabinet',
        '/jerseys',
        '/honors',
        '/partnerships',
        '/rivalries',
        '/milestones',
        '/domestic',
        '/venues',
      ],
    },
    {
      id: 'live',
      to: '/fixtures#live',
      labelEn: 'Live',
      labelBn: 'লাইভ',
      icon: CalendarDays,
      matchPaths: ['/fixtures', '/predictor', '/matches', '/tournaments', '/thrillers'],
    },
    {
      id: 'play',
      to: '/games',
      labelEn: 'Play',
      labelBn: 'খেলুন',
      icon: Gamepad2,
      matchPaths: ['/games', '/daily', '/quiz', '/debates'],
    },
    {
      id: 'fan',
      to: '/fanzone',
      labelEn: 'Fan',
      labelBn: 'ফ্যান',
      icon: Heart,
      matchPaths: ['/fanzone', '/passport', '/about'],
      badgeCount: favoriteIds.length,
    },
  ];

  const isTabActive = (item: MobileTabItem) => {
    if (item.id === 'home') return pathname === '/';
    return item.matchPaths.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
  };

  return (
    <nav
      aria-label={lang === 'bn' ? 'মোবাইল দ্রুত নেভিগেশন' : 'Mobile quick navigation'}
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-gray-200/90 dark:border-slate-800 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-14 max-w-xl mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isTabActive(item);
          const label = lang === 'bn' ? item.labelBn : item.labelEn;
          const hasCount = typeof item.badgeCount === 'number' && item.badgeCount > 0;

          return (
            <Link
              key={item.id}
              to={item.to}
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                if (active && pathname === item.to.split('#')[0]) {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              onPointerEnter={() => prefetchRoute(item.to)}
              onTouchStart={() => prefetchRoute(item.to)}
              onFocus={() => prefetchRoute(item.to)}
              className={`relative flex flex-col items-center justify-center min-h-[48px] px-1 transition-colors select-none whitespace-nowrap ${
                active
                  ? 'text-flag-600 dark:text-emerald-400 font-bold'
                  : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200 font-medium'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-0.5 rounded-full bg-flag-600 dark:bg-emerald-400"
                />
              )}

              <span className="relative inline-flex items-center justify-center">
                <Icon
                  className={`w-[20px] h-[20px] shrink-0 ${
                    active && item.id === 'fan' ? 'fill-current' : ''
                  }`}
                  aria-hidden="true"
                />
                {hasCount && (
                  <span
                    className="ml-0.5 text-[9px] font-bold leading-none tabular-nums text-flag-red-600 dark:text-rose-400"
                    aria-hidden="true"
                  >
                    {formatNumber(item.badgeCount!, lang)}
                  </span>
                )}
              </span>

              <span className="text-[11px] leading-tight mt-0.5 truncate max-w-full">
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
