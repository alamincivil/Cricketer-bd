import React from 'react';
import { Navigate, Link } from 'react-router-dom';
import { ShieldCheck, LogOut, ArrowLeft, Trophy, AlertCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export default function AdminLoginPage() {
  const {
    user,
    authReady,
    isAdmin,
    adminCheckLoading,
    authError,
    signInWithGoogle,
    signOut,
  } = useAuth();

  if (authReady && !adminCheckLoading && isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Cricketer.bd
        </Link>

        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-flag-500 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-flag-gold-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Cricketer.bd Admin
              </h1>
              <p className="text-xs text-slate-500">Content & Analytics Console</p>
            </div>
          </div>

          {!authReady || adminCheckLoading ? (
            <div className="py-8 text-center">
              <div className="w-6 h-6 border-2 border-flag-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-slate-600">Verifying credentials...</p>
            </div>
          ) : user && !isAdmin ? (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div className="text-sm text-red-800 space-y-1.5">
                  <p className="font-semibold">Access Denied</p>
                  <p>
                    Signed in as <span className="font-mono text-xs">{user.email}</span>, which
                    does not have administrator privileges.
                  </p>
                  <p className="text-xs text-red-700">
                    To grant this account access, ask the super admin to add UID{' '}
                    <span className="font-mono bg-red-100 px-1.5 py-0.5 rounded select-all">
                      {user.uid}
                    </span>{' '}
                    under <span className="font-semibold">Admins & Data</span>.
                  </p>
                </div>
              </div>
              <button
                onClick={signOut}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign Out & Switch Account
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <p className="text-sm text-slate-600 leading-relaxed">
                Sign in with your authorized Google account to manage players, captaincy records,
                milestones, eras, trivia, and view live visitor analytics.
              </p>

              {authError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 leading-relaxed"
                >
                  {authError}
                </div>
              )}

              <button
                onClick={signInWithGoogle}
                className="w-full flex items-center justify-center gap-2.5 px-4 py-3 bg-flag-500 text-white text-sm font-semibold rounded-lg hover:bg-flag-600 transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                Sign in with Google
              </button>

              <p className="text-[11px] text-slate-400 text-center">
                Protected by Firebase Google Auth · Active host:{' '}
                <span className="font-mono text-slate-500">
                  {typeof window !== 'undefined' ? window.location.hostname : 'localhost'}
                </span>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
