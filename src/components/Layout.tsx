import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import Analytics from './Analytics';
import OfflineIndicator from './OfflineIndicator';
import MatchdayReminderBanner from './MatchdayReminderBanner';
import MobileBottomNav from './MobileBottomNav';
import CompareTrayBar from './CompareTrayBar';
import RadioCommentaryBar from './RadioCommentaryBar';
import RouteErrorBoundary from './RouteErrorBoundary';
import { useLanguage } from '../contexts/LanguageContext';
import { recordRecentVisit } from '../services/recentVisits';

export default function Layout() {
  const { t } = useLanguage();
  const { pathname } = useLocation();

  useEffect(() => {
    recordRecentVisit(pathname);
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-gray-50 text-gray-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-200 pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-0">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2.5 focus:rounded-lg focus:bg-flag-gold-400 focus:text-gray-900 focus:font-bold focus:text-sm focus:shadow-xl"
      >
        {t.a11y.skipToContent}
      </a>
      <Analytics />
      <Header />
      <MatchdayReminderBanner />
      <main id="main-content" tabIndex={-1} className="flex-grow focus:outline-none">
        <RouteErrorBoundary homePath="/">
          <Outlet />
        </RouteErrorBoundary>
      </main>
      <Footer />
      <MobileBottomNav />
      <CompareTrayBar />
      <RadioCommentaryBar />
      <OfflineIndicator />
    </div>
  );
}
