import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { MotionConfig } from 'motion/react';
import Layout from './components/Layout';
import ErrorBoundary from './components/ErrorBoundary';
import ScrollRestoration from './components/ScrollRestoration';
import { AuthProvider } from './contexts/AuthContext';
import { DataProvider } from './contexts/DataContext';
import { FavoritesProvider } from './contexts/FavoritesContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { SkeletonGrid } from './components/PlayerCardSkeleton';
import {
  HomePage,
  PlayersPage,
  PlayerDetailPage,
  EraPage,
  CaptainsPage,
  LeadersPage,
  DistrictsPage,
  AboutPage,
  ComparisonPage,
  MilestonesPage,
  TournamentsPage,
  VenuesPage,
  QuizPage,
  FanZonePage,
  NotFoundPage,
  AdminLoginPage,
  AdminLayout,
  AdminDashboardPage,
  AdminAnalyticsPage,
  AdminPlayersPage,
  AdminPortraitsPage,
  AdminCaptainsPage,
  AdminMilestonesPage,
  AdminErasPage,
  AdminQuizPage,
  AdminCorrectionsPage,
  AdminSettingsPage,
} from './utils/lazyLoad';

const LoadingFallback = () => (
  <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
    <SkeletonGrid />
  </div>
);

export default function App() {
  return (
    <ErrorBoundary>
      <HelmetProvider>
        <MotionConfig reducedMotion="user">
          <ThemeProvider>
            <AuthProvider>
              <LanguageProvider>
                <DataProvider>
                  <FavoritesProvider>
                    <Router>
                    <ScrollRestoration />
                    <Suspense fallback={<LoadingFallback />}>
                      <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<Layout />}>
                    <Route index element={<HomePage />} />
                    <Route path="players" element={<PlayersPage />} />
                    <Route path="players/:id" element={<PlayerDetailPage />} />
                    <Route path="era/:eraSlug" element={<EraPage />} />
                    <Route path="captains" element={<CaptainsPage />} />
                    <Route path="leaders" element={<LeadersPage />} />
                    <Route path="districts" element={<DistrictsPage />} />
                    <Route path="districts/:district" element={<DistrictsPage />} />
                    <Route path="compare" element={<ComparisonPage />} />
                    <Route path="milestones" element={<MilestonesPage />} />
                    <Route path="tournaments" element={<TournamentsPage />} />
                    <Route path="venues" element={<VenuesPage />} />
                    <Route path="quiz" element={<QuizPage />} />
                    <Route path="fanzone" element={<FanZonePage />} />
                    <Route path="about" element={<AboutPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>

                  {/* Admin Routes */}
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<AdminDashboardPage />} />
                    <Route path="analytics" element={<AdminAnalyticsPage />} />
                    <Route path="players" element={<AdminPlayersPage />} />
                    <Route path="portraits" element={<AdminPortraitsPage />} />
                    <Route path="captains" element={<AdminCaptainsPage />} />
                    <Route path="milestones" element={<AdminMilestonesPage />} />
                    <Route path="eras" element={<AdminErasPage />} />
                    <Route path="quiz" element={<AdminQuizPage />} />
                    <Route path="corrections" element={<AdminCorrectionsPage />} />
                    <Route path="settings" element={<AdminSettingsPage />} />
                  </Route>
                </Routes>
              </Suspense>
                  </Router>
                  </FavoritesProvider>
                </DataProvider>
              </LanguageProvider>
            </AuthProvider>
          </ThemeProvider>
        </MotionConfig>
      </HelmetProvider>
    </ErrorBoundary>
  );
}
