import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Cloud,
  CloudOff,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useFanSync } from '../contexts/FanSyncContext';
import { useFavorites } from '../hooks/useFavorites';
import { useOfflineReading } from '../hooks/useOfflineReading';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';

function GoogleMark() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.51 5.51 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.87-3c-1.07.72-2.44 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.09A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.25 14.27A7.2 7.2 0 0 1 4.88 12c0-.79.14-1.56.37-2.27V6.64H1.25a12 12 0 0 0 0 10.72l4-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.25 6.64l4 3.09c.95-2.85 3.61-4.96 6.75-4.96z"
      />
    </svg>
  );
}

export default function FanAccountCard() {
  const { user, authReady, authError, signInWithGoogle, signOut } = useAuth();
  const {
    isSignedIn,
    displayName,
    leaderboardOptIn,
    syncStatus,
    lastSyncedAt,
    syncError,
    savedSquadsCount,
    quizRecordsCount,
    syncNow,
    updateDisplayName,
    setLeaderboardOptIn,
    removeMyLeaderboardEntries,
  } = useFanSync();
  const { favoriteIds } = useFavorites();
  const { offlineIds } = useOfflineReading();
  const { lang, t } = useLanguage();

  const [connecting, setConnecting] = useState(false);
  const [nameInput, setNameInput] = useState(displayName);
  const [savingName, setSavingName] = useState(false);
  const [savedNameFeedback, setSavedNameFeedback] = useState(false);
  const [togglingOptIn, setTogglingOptIn] = useState(false);
  const [removingEntries, setRemovingEntries] = useState(false);
  const [removedNotice, setRemovedNotice] = useState(false);

  useEffect(() => {
    setNameInput(displayName);
  }, [displayName]);

  const handleSignIn = async () => {
    setConnecting(true);
    try {
      await signInWithGoogle();
    } finally {
      setConnecting(false);
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || savingName) return;
    setSavingName(true);
    setSavedNameFeedback(false);
    try {
      const ok = await updateDisplayName(nameInput);
      if (ok) {
        setSavedNameFeedback(true);
        window.setTimeout(() => setSavedNameFeedback(false), 2200);
      }
    } finally {
      setSavingName(false);
    }
  };

  const handleToggleOptIn = async () => {
    if (togglingOptIn) return;
    setTogglingOptIn(true);
    setRemovedNotice(false);
    try {
      await setLeaderboardOptIn(!leaderboardOptIn);
    } finally {
      setTogglingOptIn(false);
    }
  };

  const handleRemoveEntries = async () => {
    if (removingEntries) return;
    setRemovingEntries(true);
    setRemovedNotice(false);
    try {
      await removeMyLeaderboardEntries();
      setRemovedNotice(true);
      window.setTimeout(() => setRemovedNotice(false), 3000);
    } finally {
      setRemovingEntries(false);
    }
  };

  const formattedSyncTime = lastSyncedAt
    ? new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(lastSyncedAt)
    : null;

  const syncedMetrics = [
    { label: t.fanSync.syncItemFavorites, count: favoriteIds.length },
    { label: t.fanSync.syncItemSquads, count: savedSquadsCount },
    { label: t.fanSync.syncItemOffline, count: offlineIds.length },
    { label: t.fanSync.syncItemQuiz, count: quizRecordsCount },
  ];

  // Guest / Optional Sign-In Card
  if (!isSignedIn) {
    return (
      <section
        aria-label={t.fanSync.badge}
        className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 shadow-sm p-6 sm:p-8"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-flag-50 dark:bg-emerald-950/70 text-flag-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Cloud className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-widest text-flag-600 dark:text-emerald-400">
                {t.fanSync.badge}
              </p>
              <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-slate-100 tracking-tight mt-0.5">
                {t.fanSync.guestTitle}
              </h2>
              <p className="text-sm text-gray-600 dark:text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
                {t.fanSync.guestDesc}
              </p>

              <dl className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-500 dark:text-slate-400 tabular-nums">
                {syncedMetrics.map((m) => (
                  <div key={m.label} className="inline-flex items-baseline gap-1.5">
                    <dd className="font-black text-gray-900 dark:text-slate-100">
                      {formatNumber(m.count, lang)}
                    </dd>
                    <dt className="font-medium">{m.label}</dt>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleSignIn()}
              disabled={!authReady || connecting}
              className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-900 dark:text-slate-100 border border-gray-300 dark:border-slate-600 text-xs sm:text-sm font-bold shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <GoogleMark />
              <span>{connecting ? t.fanSync.signingInBtn : t.fanSync.signInGoogleBtn}</span>
            </button>
          </div>
        </div>

        {authError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 px-4 py-3 rounded-xl bg-red-50 dark:bg-rose-950/50 border border-red-200 dark:border-rose-900/70 text-xs font-medium text-red-700 dark:text-rose-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{authError}</span>
          </div>
        )}
      </section>
    );
  }

  // Signed-in Fan Sync Panel
  const avatarInitial = (displayName || user?.displayName || 'T').charAt(0).toUpperCase();

  return (
    <section
      aria-label={t.fanSync.badge}
      className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden"
    >
      {/* Top Identity & Sync Status Row */}
      <div className="p-6 sm:p-7 border-b border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gray-50/60 dark:bg-slate-950/40">
        <div className="flex items-center gap-3.5 min-w-0">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-2xl object-cover border border-gray-200 dark:border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-2xl bg-flag-500 text-white font-black text-lg flex items-center justify-center shrink-0">
              {avatarInitial}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <h2 className="text-lg font-black text-gray-900 dark:text-slate-100 truncate">
                {displayName}
              </h2>
              <span
                className={`inline-flex items-center gap-1 text-xs font-bold ${
                  syncStatus === 'error'
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-flag-600 dark:text-emerald-400'
                }`}
              >
                {syncStatus === 'syncing' ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : syncStatus === 'error' ? (
                  <CloudOff className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {syncStatus === 'syncing'
                    ? t.fanSync.syncingLabel
                    : syncStatus === 'error'
                      ? t.fanSync.syncErrorLabel
                      : formattedSyncTime
                        ? `${t.fanSync.syncedLabel} · ${formattedSyncTime}`
                        : t.fanSync.syncedLabel}
                </span>
              </span>
            </div>
            <p className="text-xs text-gray-500 dark:text-slate-400 truncate mt-0.5">
              {t.fanSync.badge}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void syncNow()}
            disabled={syncStatus === 'syncing'}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-400 text-xs font-bold text-gray-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{t.fanSync.syncNowBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 dark:border-slate-700 hover:border-flag-red-300 dark:hover:border-rose-500/60 text-xs font-bold text-gray-600 dark:text-slate-300 hover:text-flag-red-600 dark:hover:text-rose-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.fanSync.signOutBtn}</span>
          </button>
        </div>
      </div>

      {/* Synced Data Summary Strip + Preferences */}
      <div className="p-6 sm:p-7 space-y-6">
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 tabular-nums">
          {syncedMetrics.map((m) => (
            <div
              key={m.label}
              className="rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-700/80 px-4 py-3"
            >
              <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                {m.label}
              </dt>
              <dd className="text-2xl font-black text-gray-900 dark:text-slate-100 mt-0.5">
                {formatNumber(m.count, lang)}
              </dd>
            </div>
          ))}
        </dl>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-gray-100 dark:border-slate-800">
          {/* Public Fan Name Form */}
          <form onSubmit={(e) => void handleSaveName(e)} className="space-y-2">
            <label
              htmlFor="fan-public-name"
              className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400"
            >
              {t.fanSync.displayNameLabel}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="fan-public-name"
                type="text"
                maxLength={60}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder={t.fanSync.displayNamePlaceholder}
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-sm font-semibold text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-flag-500/20 dark:focus:ring-emerald-400/25 focus:border-flag-500 dark:focus:border-emerald-400"
              />
              <button
                type="submit"
                disabled={savingName || !nameInput.trim() || nameInput.trim() === displayName}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {savedNameFeedback ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.fanSync.savedNameToast}</span>
                  </>
                ) : (
                  <span>{t.fanSync.saveNameBtn}</span>
                )}
              </button>
            </div>
          </form>

          {/* Community Leaderboard Opt-In */}
          <div className="flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-bold text-gray-900 dark:text-slate-100 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-flag-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>{t.fanSync.optInLabel}</span>
                </p>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {t.fanSync.optInDesc}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={leaderboardOptIn}
                aria-label={t.fanSync.optInLabel}
                disabled={togglingOptIn}
                onClick={() => void handleToggleOptIn()}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer disabled:opacity-50 ${
                  leaderboardOptIn
                    ? 'bg-flag-500 dark:bg-emerald-500'
                    : 'bg-gray-300 dark:bg-slate-700'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                    leaderboardOptIn ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span
                className={`font-bold ${
                  leaderboardOptIn
                    ? 'text-flag-600 dark:text-emerald-400'
                    : 'text-gray-500 dark:text-slate-400'
                }`}
              >
                {leaderboardOptIn ? t.fanSync.optInActive : t.fanSync.optInPrivate}
              </span>

              <div className="flex items-center gap-3">
                {removedNotice && (
                  <span className="text-flag-600 dark:text-emerald-400 font-semibold" role="status">
                    {t.fanSync.removedLeaderboardMsg}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => void handleRemoveEntries()}
                  disabled={removingEntries}
                  className="inline-flex items-center gap-1 text-gray-500 dark:text-slate-400 hover:text-flag-red-600 dark:hover:text-rose-400 font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.fanSync.removeLeaderboardBtn}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {(syncError || authError) && (
          <div
            role="alert"
            className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900/70 text-xs font-medium text-amber-800 dark:text-amber-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{syncError || authError}</span>
          </div>
        )}
      </div>
    </section>
  );
}
