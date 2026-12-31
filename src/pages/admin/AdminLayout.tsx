import React, { useEffect, useState } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  BarChart3,
  Users,
  Image as ImageIcon,
  Award,
  Flag,
  History,
  Brain,
  Settings,
  MessageSquare,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Trophy,
  Medal,
  CalendarDays,
  ShieldCheck,
  Library,
  Lock,
  Network,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import RouteErrorBoundary from '../../components/RouteErrorBoundary';
import { AdminOutletContext, useAdminAlerts } from '../../hooks/useAdminAlerts';
import { ROLE_META, isBootstrappedOwnerEmail } from '../../utils/rbac';
import { fetchIpWhitelistPolicy } from '../../services/firestoreData';
import { getAuditClientContext } from '../../services/clientContext';
import { logAdminAction } from '../../services/auditLog';
import { evaluateIpAccess } from '../../utils/ipWhitelist';
import AdminHeaderQuotaBadge from '../../components/admin/AdminHeaderQuotaBadge';

const NAV_ITEMS = [
  { label: 'Overview', path: '/admin', icon: LayoutDashboard },
  { label: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
  { label: 'Players', path: '/admin/players', icon: Users },
  { label: 'Portraits', path: '/admin/portraits', icon: ImageIcon },
  { label: 'Captains', path: '/admin/captains', icon: Award },
  { label: 'Milestones', path: '/admin/milestones', icon: Flag },
  { label: 'Tournaments', path: '/admin/tournaments', icon: Medal },
  { label: 'Fixtures', path: '/admin/fixtures', icon: CalendarDays },
  { label: 'Community & Polls', path: '/admin/community', icon: ShieldCheck },
  { label: 'Vault Publisher', path: '/admin/vault', icon: Library },
  { label: 'Eras', path: '/admin/eras', icon: History },
  { label: 'Quiz', path: '/admin/quiz', icon: Brain },
  { label: 'Feedback Inbox', path: '/admin/corrections', icon: MessageSquare },
  { label: 'Admins & Data', path: '/admin/settings', icon: Settings },
];

export default function AdminLayout() {
  const {
    user,
    authReady,
    isAdmin,
    adminCheckLoading,
    adminRecord,
    hasPermission,
    canAccessRoute,
    signOut,
  } = useAuth();
  const location = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [ipCheck, setIpCheck] = useState<{
    checked: boolean;
    blocked: boolean;
    ip?: string;
    location?: string;
  }>({ checked: false, blocked: false });

  const isExemptFromIpGate = Boolean(
    isBootstrappedOwnerEmail(user?.email) || adminRecord?.role === 'super_admin'
  );

  useEffect(() => {
    if (!authReady || adminCheckLoading || !user || !isAdmin) return;
    if (isExemptFromIpGate) {
      setIpCheck({ checked: true, blocked: false });
      return;
    }

    let cancelled = false;
    setIpCheck({ checked: false, blocked: false });
    void (async () => {
      try {
        const [policy, ctx] = await Promise.all([
          fetchIpWhitelistPolicy(),
          getAuditClientContext(),
        ]);
        if (cancelled) return;
        const result = evaluateIpAccess({
          policy,
          ip: ctx.ipAddress,
          role: adminRecord?.role || null,
          email: user.email,
        });
        if (!result.allowed) {
          const dedupeKey = `ip_block_logged_${user.uid}_${ctx.ipAddress || 'unknown'}`;
          try {
            if (!sessionStorage.getItem(dedupeKey)) {
              sessionStorage.setItem(dedupeKey, '1');
              void logAdminAction({
                action: 'moderate',
                resourceType: 'system',
                resourceId: 'ip-whitelist-block',
                resourceLabel: 'IP Whitelist Gate',
                summary: `Blocked ${adminRecord?.role || 'admin'} access from non-whitelisted IP ${ctx.ipAddress || 'unknown'}`,
                details: `Location: ${ctx.geoLocation || 'Unavailable'}`,
              });
            }
          } catch {
            // sessionStorage unavailable
          }
          setIpCheck({
            checked: true,
            blocked: true,
            ip: ctx.ipAddress || 'Unavailable',
            location: ctx.geoLocation,
          });
        } else {
          setIpCheck({ checked: true, blocked: false, ip: ctx.ipAddress, location: ctx.geoLocation });
        }
      } catch (err) {
        console.warn('[IP Whitelist] Unable to verify network policy:', err);
        if (!cancelled) {
          setIpCheck({ checked: true, blocked: false });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, adminCheckLoading, user, isAdmin, isExemptFromIpGate, adminRecord?.role]);

  const canReadAlerts = Boolean(
    authReady &&
      isAdmin &&
      user &&
      ipCheck.checked &&
      !ipCheck.blocked &&
      (hasPermission('review_corrections') || hasPermission('moderate_community'))
  );
  const adminAlerts = useAdminAlerts(canReadAlerts);

  if (!authReady || adminCheckLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-7 h-7 border-2 border-flag-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-600">Loading Admin Console...</p>
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!isExemptFromIpGate && !ipCheck.checked) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-7 h-7 border-2 border-flag-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-600">Verifying authorized network...</p>
        </div>
      </div>
    );
  }

  if (!isExemptFromIpGate && ipCheck.blocked) {
    const blockedRoleLabel = adminRecord ? ROLE_META[adminRecord.role].label : 'Admin';
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 text-red-600 flex items-center justify-center mx-auto">
            <Network className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-slate-900">Network Access Restricted</h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Your account ({blockedRoleLabel}) is restricted to authorized IP networks. Your
              current connection is not on the approved whitelist.
            </p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
            <p className="text-slate-500">
              Detected IP:{' '}
              <span className="font-mono font-semibold text-slate-900">{ipCheck.ip}</span>
            </p>
            {ipCheck.location && (
              <p className="text-slate-500">
                Location: <span className="font-medium text-slate-700">{ipCheck.location}</span>
              </p>
            )}
          </div>
          <p className="text-[11px] text-slate-500">
            Share this IP address with a Super Admin to request access in{' '}
            <span className="font-mono">/admin/settings</span>.
          </p>
          <div className="flex items-center justify-center gap-2.5 pt-1">
            <Link
              to="/"
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Back to Site
            </Link>
            <button
              type="button"
              onClick={signOut}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const visibleNavItems = NAV_ITEMS.filter((item) => canAccessRoute(item.path));
  const routeAllowed = canAccessRoute(location.pathname);

  const activeItem =
    NAV_ITEMS.find((item) => item.path === location.pathname) || NAV_ITEMS[0];

  const isNavActive = (path: string) =>
    path === '/admin'
      ? location.pathname === '/admin'
      : location.pathname.startsWith(path);

  const roleMeta = adminRecord ? ROLE_META[adminRecord.role] : null;

  return (
    <div className="min-h-screen bg-slate-50 flex text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-white border-r border-slate-200 shrink-0">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200">
          <div className="w-8 h-8 rounded-lg bg-flag-500 flex items-center justify-center shrink-0">
            <Trophy className="w-4 h-4 text-flag-gold-400" />
          </div>
          <span className="font-bold text-slate-900 tracking-tight whitespace-nowrap">
            Cricketer.bd
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.path);
            const badgeCount =
              item.path === '/admin/corrections'
                ? adminAlerts.corrections.pendingCount
                : item.path === '/admin/community'
                  ? adminAlerts.corrections.pendingDebateCount
                  : 0;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-flag-500 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {badgeCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums shrink-0 ${
                      active
                        ? 'bg-white/25 text-white'
                        : 'bg-amber-100 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {badgeCount > 99 ? '99+' : badgeCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="text-xs space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-slate-900 truncate">
                {adminRecord?.displayName || user.displayName || 'Administrator'}
              </p>
              {roleMeta && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-semibold rounded border shrink-0 ${roleMeta.badgeClassName}`}
                >
                  {roleMeta.shortLabel}
                </span>
              )}
            </div>
            <p className="text-slate-500 truncate">{user.email}</p>
          </div>
          <button
            onClick={signOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-64 bg-white h-full flex flex-col border-r border-slate-200 z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="font-bold text-slate-900">Cricketer.bd Admin</span>
              <button
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.path);
                const badgeCount =
                  item.path === '/admin/corrections'
                    ? adminAlerts.corrections.pendingCount
                    : item.path === '/admin/community'
                      ? adminAlerts.corrections.pendingDebateCount
                      : 0;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileNavOpen(false)}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active
                        ? 'bg-flag-500 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {badgeCount > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums shrink-0 ${
                          active
                            ? 'bg-white/25 text-white'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {badgeCount > 99 ? '99+' : badgeCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 space-y-2.5">
              {roleMeta && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 truncate">{user.email}</span>
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-semibold rounded border shrink-0 ${roleMeta.badgeClassName}`}
                  >
                    {roleMeta.shortLabel}
                  </span>
                </div>
              )}
              <button
                onClick={signOut}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 truncate">
              <span>Admin</span>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">{activeItem.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <AdminHeaderQuotaBadge canOpenAnalytics={canAccessRoute('/admin/analytics')} />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              View Site
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {routeAllowed ? (
            <RouteErrorBoundary homePath="/admin">
              <Outlet context={{ adminAlerts } satisfies AdminOutletContext} />
            </RouteErrorBoundary>
          ) : (
            <div className="max-w-lg mx-auto my-12 bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
              <div className="w-11 h-11 rounded-full bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
                <Lock className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h1 className="text-lg font-bold text-slate-900">Access Restricted</h1>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Your current role (
                  <strong className="text-slate-900">{roleMeta?.label || 'Admin'}</strong>) does not
                  include permission to open <strong>{activeItem.label}</strong>. Ask a Super Admin
                  to update your permissions in Roles &amp; Permissions if you need access.
                </p>
              </div>
              <Link
                to="/admin"
                className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-flag-500 hover:bg-flag-600 rounded-lg transition-colors"
              >
                Return to Overview
              </Link>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
