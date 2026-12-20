import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import Analytics from './Analytics';
import OfflineIndicator from './OfflineIndicator';
import RouteErrorBoundary from './RouteErrorBoundary';
import { useLanguage } from '../contexts/LanguageContext';
import { motion, AnimatePresence } from 'motion/react';

export default function Layout() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-gray-50 text-gray-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-200">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2.5 focus:rounded-lg focus:bg-flag-gold-400 focus:text-gray-900 focus:font-bold focus:text-sm focus:shadow-xl"
      >
        {t.a11y.skipToContent}
      </a>
      <Analytics />
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-grow focus:outline-none">
        <RouteErrorBoundary homePath="/">
          <AnimatePresence mode="wait">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </RouteErrorBoundary>
      </main>
      <Footer />
      <OfflineIndicator />
    </div>
  );
}
