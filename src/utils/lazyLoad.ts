import React, { lazy } from 'react';

const RETRY_STORAGE_KEY = 'cricketer_bd_lazy_reload';

function isChunkLoadError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('loading chunk') ||
    msg.includes('importing a module script failed')
  );
}

function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      const mod = await factory();
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(RETRY_STORAGE_KEY);
      }
      return mod;
    } catch (firstErr) {
      // Retry dynamic import once after a brief pause in case dev server was restarting
      await new Promise((resolve) => setTimeout(resolve, 350));
      try {
        const mod = await factory();
        if (typeof window !== 'undefined') {
          sessionStorage.removeItem(RETRY_STORAGE_KEY);
        }
        return mod;
      } catch (secondErr) {
        if (typeof window !== 'undefined' && isChunkLoadError(secondErr)) {
          const alreadyReloaded = sessionStorage.getItem(RETRY_STORAGE_KEY) === '1';
          if (!alreadyReloaded) {
            sessionStorage.setItem(RETRY_STORAGE_KEY, '1');
            window.location.reload();
            return new Promise<{ default: T }>(() => {});
          }
        }
        throw secondErr ?? firstErr;
      }
    }
  });
}

export const HomePage = lazyWithRetry(() => import('../pages/HomePage'));
export const PlayersPage = lazyWithRetry(() => import('../pages/PlayersPage'));
export const PlayerDetailPage = lazyWithRetry(() => import('../pages/PlayerDetailPage'));
export const EraPage = lazyWithRetry(() => import('../pages/EraPage'));
export const CaptainsPage = lazyWithRetry(() => import('../pages/CaptainsPage'));
export const LeadersPage = lazyWithRetry(() => import('../pages/LeadersPage'));
export const DistrictsPage = lazyWithRetry(() => import('../pages/DistrictsPage'));
export const AboutPage = lazyWithRetry(() => import('../pages/AboutPage'));
export const ComparisonPage = lazyWithRetry(() => import('../pages/ComparisonPage'));
export const MilestonesPage = lazyWithRetry(() => import('../pages/MilestonesPage'));
export const TournamentsPage = lazyWithRetry(() => import('../pages/TournamentsPage'));
export const VenuesPage = lazyWithRetry(() => import('../pages/VenuesPage'));
export const QuizPage = lazyWithRetry(() => import('../pages/QuizPage'));
export const FanZonePage = lazyWithRetry(() => import('../pages/FanZonePage'));
export const NotFoundPage = lazyWithRetry(() => import('../pages/NotFoundPage'));

export const AdminLoginPage = lazyWithRetry(() => import('../pages/admin/AdminLoginPage'));
export const AdminLayout = lazyWithRetry(() => import('../pages/admin/AdminLayout'));
export const AdminDashboardPage = lazyWithRetry(() => import('../pages/admin/AdminDashboardPage'));
export const AdminAnalyticsPage = lazyWithRetry(() => import('../pages/admin/AdminAnalyticsPage'));
export const AdminPlayersPage = lazyWithRetry(() => import('../pages/admin/AdminPlayersPage'));
export const AdminPortraitsPage = lazyWithRetry(() => import('../pages/admin/AdminPortraitsPage'));
export const AdminCaptainsPage = lazyWithRetry(() => import('../pages/admin/AdminCaptainsPage'));
export const AdminMilestonesPage = lazyWithRetry(() => import('../pages/admin/AdminMilestonesPage'));
export const AdminErasPage = lazyWithRetry(() => import('../pages/admin/AdminErasPage'));
export const AdminQuizPage = lazyWithRetry(() => import('../pages/admin/AdminQuizPage'));
export const AdminCorrectionsPage = lazyWithRetry(() => import('../pages/admin/AdminCorrectionsPage'));
export const AdminSettingsPage = lazyWithRetry(() => import('../pages/admin/AdminSettingsPage'));
