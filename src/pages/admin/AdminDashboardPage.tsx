import React, { useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Users,
  Award,
  Flag,
  Brain,
  MapPin,
  Eye,
  Database,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  BarChart3,
} from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { seedFirestoreFromStaticJson } from '../../services/firestoreData';
import { AnalyticsDailyRecord, fetchAnalyticsDaily } from '../../services/analytics';
import { suggestPortraitUrlFix, validateSafeImageUrl } from '../../utils/mediaValidation';
import HomeSpotlightInspector from '../../components/admin/HomeSpotlightInspector';
import AdminLiveAlertsPanel from '../../components/admin/AdminLiveAlertsPanel';
import FirestoreUsageWidget from '../../components/admin/FirestoreUsageWidget';
import { AdminOutletContext } from '../../hooks/useAdminAlerts';

export default function AdminDashboardPage() {
  const { adminAlerts } = useOutletContext<AdminOutletContext>();
  const { hasPermission, canAccessRoute } = useAuth();
  const canViewAnalytics = hasPermission('view_analytics');
  const canManageData = hasPermission('manage_data_tools');
  const canReviewAlerts =
    hasPermission('review_corrections') || hasPermission('moderate_community');
  const { allPlayers, captains, milestones, quizQuestions, dataSource, refreshCatalog } = useData();
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsDailyRecord[]>([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  useEffect(() => {
    if (!canViewAnalytics) {
      setAnalyticsLoading(false);
      return;
    }
    let active = true;
    fetchAnalyticsDaily(7)
      .then((rows) => {
        if (active) setAnalytics(rows);
      })
      .catch(() => {
        if (active) setAnalytics([]);
      })
      .finally(() => {
        if (active) setAnalyticsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canViewAnalytics]);

  const contentHealth = useMemo(() => {
    const missingBioBn = allPlayers.filter((p) => !p.bioBn || p.bioBn.trim().length < 10).length;
    const missingPhotos = allPlayers.filter(
      (p) => validateSafeImageUrl(p.imageUrl).reason === 'empty'
    ).length;
    const flaggedPhotos = allPlayers.filter((p) => {
      const reason = validateSafeImageUrl(p.imageUrl).reason;
      return reason !== 'ok' && reason !== 'empty';
    }).length;
    const repairablePhotos = allPlayers.filter((p) => Boolean(suggestPortraitUrlFix(p.imageUrl))).length;
    const missingAwards = allPlayers.filter((p) => !p.awards || p.awards.length === 0).length;
    const districts = new Set(allPlayers.map((p) => p.district).filter(Boolean)).size;
    const drafts = allPlayers.filter((p) => p.status === 'draft').length;
    const featured = allPlayers.filter((p) => p.featured).length;
    return {
      missingBioBn,
      missingPhotos,
      flaggedPhotos,
      repairablePhotos,
      missingAwards,
      districts,
      drafts,
      featured,
    };
  }, [allPlayers]);

  const weeklyViews = useMemo(
    () => analytics.reduce((acc, day) => acc + (day.totalViews || 0), 0),
    [analytics]
  );

  const handleSeedDatabase = async () => {
    setSeeding(true);
    setSeedMessage(null);
    try {
      const counts = await seedFirestoreFromStaticJson((label, cur, total) => {
        setSeedMessage(`${label} (${cur}/${total})`);
      });
      await refreshCatalog(true);
      setSeedMessage(
        `Seeded ${counts.players} players, ${counts.captains} captains, ${counts.eras} eras, ${counts.milestones} milestones, ${counts.tournaments} tournaments, and ${counts.quiz} quiz questions.`
      );
    } catch (err) {
      setSeedMessage(err instanceof Error ? err.message : 'Failed to seed database.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Dashboard Overview</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage encyclopedia records, monitor content completeness, and review fan engagement.
          </p>
        </div>
        {canViewAnalytics && (
          <Link
            to="/admin/analytics"
            className="inline-flex items-center gap-2 px-4 py-2 bg-flag-500 text-white text-sm font-medium rounded-lg hover:bg-flag-600 transition-colors whitespace-nowrap shrink-0 self-start"
          >
            <BarChart3 className="w-4 h-4" />
            Open Detailed Analytics
          </Link>
        )}
      </div>

      {/* Firestore Seeding Callout when still on static fallback */}
      {dataSource === 'static-fallback' && canManageData && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-amber-950">
                Firestore Database Not Seeded Yet
              </h2>
              <p className="text-sm text-amber-800 mt-0.5">
                The site is currently serving the bundled static JSON files. Seed Firestore once to
                enable live editing across all collections.
              </p>
            </div>
          </div>
          <button
            onClick={handleSeedDatabase}
            disabled={seeding}
            className="px-4 py-2 bg-amber-700 text-white text-sm font-medium rounded-lg hover:bg-amber-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            {seeding ? 'Seeding Firestore...' : 'Seed Firestore Now'}
          </button>
        </div>
      )}

      {seedMessage && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3 text-sm text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{seedMessage}</span>
        </div>
      )}

      {/* Real-Time Alerts & Community Pulse */}
      {canReviewAlerts && <AdminLiveAlertsPanel alerts={adminAlerts} />}

      {/* Compact Real-Time Firestore Quota Monitor */}
      {canViewAnalytics && <FirestoreUsageWidget compact />}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Players</span>
            <Users className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{allPlayers.length}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Captains</span>
            <Award className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{captains.length}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Milestones</span>
            <Flag className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{milestones.length}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Quiz Questions</span>
            <Brain className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{quizQuestions.length}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Districts</span>
            <MapPin className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {contentHealth.districts}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">7-Day Views</span>
            <Eye className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {analyticsLoading ? '—' : weeklyViews.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Two-Column Operational Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Content Health */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Content Completeness</h2>
            <Link
              to="/admin/analytics?tab=content"
              className="text-xs font-medium text-flag-500 hover:underline"
            >
              Full Audit
            </Link>
          </div>
          <div className="divide-y divide-slate-100 text-sm">
            <Link
              to="/admin/portraits?status=missing"
              className="py-3 flex items-center justify-between hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors group"
            >
              <span className="text-slate-600 group-hover:text-slate-900">
                Players without portrait photo (monogram fallback)
              </span>
              <span className="font-mono font-semibold text-amber-700 tabular-nums">
                {contentHealth.missingPhotos}
              </span>
            </Link>
            {contentHealth.repairablePhotos > 0 && (
              <Link
                to="/admin/portraits?status=repairable"
                className="py-3 flex items-center justify-between hover:bg-amber-50/70 -mx-2 px-2 rounded-lg transition-colors group"
              >
                <span className="text-amber-800 font-medium">
                  Repairable legacy portrait URLs (Wikimedia / HTTP)
                </span>
                <span className="font-mono font-semibold text-amber-800 tabular-nums">
                  {contentHealth.repairablePhotos}
                </span>
              </Link>
            )}
            {contentHealth.flaggedPhotos > 0 && (
              <Link
                to="/admin/portraits?status=broken"
                className="py-3 flex items-center justify-between hover:bg-red-50/50 -mx-2 px-2 rounded-lg transition-colors group"
              >
                <span className="text-red-700 font-medium">
                  Flagged unsafe or placeholder photo URLs
                </span>
                <span className="font-mono font-semibold text-red-700 tabular-nums">
                  {contentHealth.flaggedPhotos}
                </span>
              </Link>
            )}
            <div className="py-3 flex items-center justify-between">
              <span className="text-slate-600">Players missing Bengali bio</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {contentHealth.missingBioBn}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-slate-600">Players with no awards logged</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {contentHealth.missingAwards}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-slate-600">Draft players (hidden from public)</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {contentHealth.drafts}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-slate-600">Featured Tigers pinned to Home</span>
              <span className="font-mono font-semibold text-flag-500 tabular-nums">
                {contentHealth.featured}
              </span>
            </div>
          </div>
        </div>

        {/* Quick Management Links */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { title: 'Manage Players', desc: 'Add profiles & update stats', to: '/admin/players' },
              { title: 'Portrait Health', desc: 'Audit hosts, CORS & repair photos', to: '/admin/portraits' },
              { title: 'Fixtures Manager', desc: 'Schedule matches & predictor stars', to: '/admin/fixtures' },
              { title: 'Community & Polls', desc: 'Moderate 10 polls & leaderboards', to: '/admin/community', badge: adminAlerts.corrections.pendingDebateCount },
              { title: 'Vault Publisher', desc: 'Publish trophies, scorecards & debates', to: '/admin/vault', badge: 0 },
              { title: 'Feedback Inbox', desc: 'Review community corrections', to: '/admin/corrections?status=pending', badge: adminAlerts.corrections.pendingCount },
            ]
              .filter((card) => canAccessRoute(card.to))
              .map((card) => (
              <Link
                key={card.to}
                to={card.to}
                className="p-4 border border-slate-200 rounded-lg hover:border-flag-500 transition-colors flex items-center justify-between gap-2 group"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900">{card.title}</p>
                    {typeof card.badge === 'number' && card.badge > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums bg-amber-100 text-amber-800 border border-amber-200">
                        {card.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{card.desc}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-flag-500 transition-colors shrink-0" />
              </Link>
            ))}
          </div>
          {dataSource !== 'static-fallback' && (
            <p className="text-xs text-slate-500 mt-4 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-slate-400" />
              Active source: {dataSource === 'firestore-live' ? 'Firestore Live' : 'Firestore Cached'}
            </p>
          )}
        </div>
      </div>

      {/* Live Home Showcase / Spotlight Inspector */}
      <HomeSpotlightInspector />
    </div>
  );
}
