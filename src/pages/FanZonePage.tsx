import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Link, useSearchParams } from 'react-router-dom';
import { Heart, Users, TrendingUp, Zap, ArrowRight, History, Trash2, BookOpen, Wifi, WifiOff, RefreshCw, Download, CheckCircle2, Smartphone, Moon, Gamepad2, Scale, Search, BadgeCheck } from 'lucide-react';
import { useFavorites } from '../hooks/useFavorites';
import { useRecentlyViewed } from '../hooks/useRecentlyViewed';
import { useOfflineReading } from '../hooks/useOfflineReading';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useData } from '../contexts/DataContext';
import { useFanSync } from '../contexts/FanSyncContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import { computeFanActivitySnapshot, evaluateTigerBadges } from '../utils/fanPassport';
import PlayerCard from '../components/PlayerCard';
import DreamXIBuilder from '../components/DreamXIBuilder';
import FanAccountCard from '../components/FanAccountCard';
import SEOHead from '../components/SEOHead';
import PWAInstallButton from '../components/PWAInstallButton';
import ThemeToggle from '../components/ThemeToggle';

export default function FanZonePage() {
  const { favoriteIds } = useFavorites();
  const { recentIds, clearRecent } = useRecentlyViewed();
  const { offlineIds, saveManyOffline, cachePortraitsForPlayers } = useOfflineReading();
  const { isOnline, offlineReady } = useOnlineStatus();
  const { players: allPlayers, lastSyncedAt, refreshCatalog } = useData();
  const { passport } = useFanSync();
  const { lang, t } = useLanguage();
  const [searchParams] = useSearchParams();
  const hasSharedXi = Boolean(searchParams.get('xi') && searchParams.get('p'));
  const [syncingCatalog, setSyncingCatalog] = useState(false);
  const [cachingPortraits, setCachingPortraits] = useState(false);
  const [portraitStatus, setPortraitStatus] = useState<string | null>(null);

  const passportSummary = useMemo(() => {
    const snap = computeFanActivitySnapshot(favoriteIds, passport);
    return evaluateTigerBadges(snap);
  }, [favoriteIds, passport]);

  const favoritePlayers = useMemo(() => {
    return allPlayers.filter(player => favoriteIds.includes(player.id));
  }, [allPlayers, favoriteIds]);

  const recentPlayers = useMemo(() => {
    return recentIds
      .map((id) => allPlayers.find((p) => p.id === id))
      .filter((p): p is (typeof allPlayers)[number] => Boolean(p));
  }, [allPlayers, recentIds]);

  const offlinePlayers = useMemo(() => {
    return offlineIds
      .map((id) => allPlayers.find((p) => p.id === id))
      .filter((p): p is (typeof allPlayers)[number] => Boolean(p));
  }, [allPlayers, offlineIds]);

  const handleSyncCatalog = async () => {
    setSyncingCatalog(true);
    try {
      await refreshCatalog(true);
    } finally {
      setSyncingCatalog(false);
    }
  };

  const handleCachePortraits = async () => {
    const targets = offlinePlayers.length > 0 ? offlinePlayers : favoritePlayers;
    if (targets.length === 0) return;
    setCachingPortraits(true);
    setPortraitStatus(null);
    try {
      const result = await cachePortraitsForPlayers(targets);
      setPortraitStatus(
        `${formatNumber(result.cached, lang)} / ${formatNumber(result.total, lang)} ${t.pwa.portraitsCachedMsg}`
      );
    } finally {
      setCachingPortraits(false);
    }
  };

  const handlePinFavoritesOffline = async () => {
    if (favoritePlayers.length === 0) return;
    await saveManyOffline(favoritePlayers);
    setCachingPortraits(true);
    try {
      const result = await cachePortraitsForPlayers(favoritePlayers);
      setPortraitStatus(
        `${formatNumber(result.cached, lang)} / ${formatNumber(result.total, lang)} ${t.pwa.portraitsCachedMsg}`
      );
    } finally {
      setCachingPortraits(false);
    }
  };

  const formattedLastSynced = lastSyncedAt
    ? new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(lastSyncedAt)
    : t.pwa.bundledFallback;

  const stats = useMemo(() => {
    let totalRuns = 0;
    let totalWickets = 0;
    const formats = new Set<string>();

    favoritePlayers.forEach(player => {
      Object.values(player.statsSummary).forEach(s => {
        if (s) {
          totalRuns += s.runs;
          totalWickets += s.wickets;
        }
      });
      player.formats.forEach(f => formats.add(f));
    });

    return {
      totalRuns,
      totalWickets,
      formatsCount: formats.size
    };
  }, [favoritePlayers]);

  const hasFavorites = favoritePlayers.length > 0;

  return (
    <div className="bg-gray-50 dark:bg-slate-950 min-h-screen pb-20">
      <SEOHead 
        title={t.fanZonePage.seoTitle}
        description={t.fanZonePage.seoDesc}
      />

      {/* Hero Header */}
      <div className="bg-flag-500 dark:bg-[#043628] py-14 md:py-20 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 relative z-10 text-center">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center space-x-2 bg-white/10 px-4 py-1.5 rounded-full border border-white/20 mb-5"
          >
            <Heart className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-white/90">{t.fanZonePage.badge}</span>
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-4xl md:text-6xl font-extrabold text-white uppercase tracking-tight leading-tight mb-4"
          >
            {t.fanZonePage.titlePrefix} <span className="text-flag-gold-400">{t.fanZonePage.titleHighlight}</span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-base md:text-lg text-white/80 font-medium max-w-xl mx-auto mb-6"
          >
            {t.fanZonePage.subtitle}
          </motion.p>

          {hasFavorites && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="inline-flex items-center space-x-2 bg-flag-red-500 px-4 py-2 rounded-full shadow-lg"
            >
              <Users className="w-4 h-4 text-white" />
              <span className="text-sm font-bold text-white uppercase tracking-tight tabular-nums">
                {formatNumber(favoritePlayers.length, lang)} {t.fanZonePage.playersSaved}
              </span>
            </motion.div>
          )}
        </div>
        
        {/* Decorative Background */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 opacity-10 pointer-events-none">
          <Heart className="w-96 h-96 text-white" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 -mt-10 relative z-20 space-y-12">
        {hasSharedXi && <DreamXIBuilder />}
        <FanAccountCard />

        {/* Tigers Fan Passport & Unlockable Badges Hub Banner */}
        <section className="rounded-2xl bg-[#03261d] text-white border border-amber-400/35 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center shrink-0">
              <BadgeCheck className="w-6 h-6 text-amber-300" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-black uppercase tracking-[0.16em] text-amber-300 tabular-nums">
                {lang === 'bn'
                  ? `স্তর ${formatNumber(passportSummary.rank.level, 'bn')} · ${passportSummary.rank.titleBn} · ${formatNumber(passportSummary.unlockedCount, 'bn')}/${formatNumber(passportSummary.badges.length, 'bn')} ব্যাজ`
                  : `Tier ${passportSummary.rank.level} · ${passportSummary.rank.titleEn} · ${passportSummary.unlockedCount}/${passportSummary.badges.length} Badges`}
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white leading-snug mt-0.5">
                {lang === 'bn'
                  ? `${passport.fanName} — টাইগার্স ফ্যান পাসপোর্ট`
                  : `${passport.fanName} — Tigers Fan Passport`}
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/85 mt-1">
                {lang === 'bn'
                  ? 'নিজ জেলা ও প্রিয় কিংবদন্তি সেট করুন, ১২টি টাইগার ব্যাজ আনলক করুন এবং হোয়াটসঅ্যাপের জন্য PNG পাসপোর্ট কার্ড ডাউনলোড করুন।'
                  : 'Customize your Home District & Favorite Legend, unlock 12 cross-portal Tiger Badges, and download bilingual PNG Passport Cards.'}
              </p>
            </div>
          </div>

          <Link
            to="/passport"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 self-start sm:self-center shadow-xs"
          >
            <span>{lang === 'bn' ? 'পাসপোর্ট খুলুন' : 'Open Fan Passport'}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Link>
        </section>

        {/* All-Time Debate Arena Entry Banner */}
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-flag-50 dark:bg-emerald-950/60 border border-flag-200/70 dark:border-emerald-900/70 flex items-center justify-center shrink-0">
              <Scale className="w-6 h-6 text-flag-600 dark:text-emerald-400" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-black uppercase tracking-[0.16em] text-flag-600 dark:text-emerald-400">
                {lang === 'bn' ? 'লাইভ ফ্যান ভোটিং ও যুগের লড়াই' : 'Live Community Showdowns'}
              </div>
              <h2 className="text-lg sm:text-xl font-black text-gray-900 dark:text-slate-100 leading-snug mt-0.5">
                {lang === 'bn'
                  ? 'সর্বকালের বিতর্ক মঞ্চ — আপনার রায় দিন'
                  : 'All-Time Debate Arena & Era Battle Hub'}
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-400 mt-1">
                {lang === 'bn'
                  ? '২০০৭ বনাম ২০১৫ বিশ্বকাপ, তামিম বনাম মুশফিক, মাশরাফি বনাম সাকিব ও নারী টাইগ্রেস বিতর্কে ভোট দিন এবং PNG রায় কার্ড শেয়ার করুন।'
                  : 'Settle 10 classic Bangladesh cricket debates—Era Battles, Player Duels, Greatest Wins & Tigresses milestones—and export bilingual PNG Verdict Cards.'}
              </p>
            </div>
          </div>

          <Link
            to="/debates"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-flag-600 hover:bg-flag-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 self-start sm:self-center shadow-xs"
          >
            <span>{lang === 'bn' ? 'বিতর্ক মঞ্চে প্রবেশ করুন' : 'Enter Debate Arena'}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Link>
        </section>

        <AnimatePresence mode="wait">
          {!hasFavorites ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-6"
            >
              <div className="flex items-center gap-4 text-center sm:text-left">
                <div className="w-14 h-14 bg-gray-50 dark:bg-slate-800 rounded-xl flex items-center justify-center shrink-0 mx-auto sm:mx-0">
                  <Heart className="w-7 h-7 text-gray-300 dark:text-slate-600" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight">
                    {t.fanZonePage.noFavorites}
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-slate-400 font-medium mt-0.5">
                    {t.fanZonePage.noFavoritesDesc}
                  </p>
                </div>
              </div>

              <Link
                to="/players"
                className="inline-flex items-center space-x-2 px-6 py-3 bg-flag-500 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-flag-600 transition-all shadow-sm whitespace-nowrap shrink-0"
              >
                <span>{t.common.browsePlayers}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </motion.div>
          ) : (
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-12"
            >
              {/* Stats Bar */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-gray-100 dark:border-slate-800 overflow-hidden">
                <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-gray-100 dark:divide-slate-800">
                  <div className="p-8 text-center">
                    <div className="flex items-center justify-center space-x-2 text-flag-500 dark:text-emerald-400 mb-2">
                      <TrendingUp className="w-4 h-4" />
                      <span className="text-[10px] font-black uppercase tracking-widest">{t.fanZonePage.totalRuns}</span>
                    </div>
                    <div className="text-4xl font-black text-gray-900 dark:text-slate-100 tabular-nums">
                      {formatNumber(stats.totalRuns, lang)}
                    </div>
                  </div>
                  
                  <div className="p-8 text-center">
                    <div className="flex items-center justify-center space-x-2 text-flag-red-500 dark:text-rose-400 mb-2">
                      <Zap className="w-4 h-4" />
                      <span className="text-[10px] font-black uppercase tracking-widest">{t.fanZonePage.totalWickets}</span>
                    </div>
                    <div className="text-4xl font-black text-gray-900 dark:text-slate-100 tabular-nums">
                      {formatNumber(stats.totalWickets, lang)}
                    </div>
                  </div>

                  <div className="p-8 text-center">
                    <div className="flex items-center justify-center space-x-2 text-amber-500 dark:text-amber-400 mb-2">
                      <Users className="w-4 h-4" />
                      <span className="text-[10px] font-black uppercase tracking-widest">{t.fanZonePage.formatsLabel}</span>
                    </div>
                    <div className="text-4xl font-black text-gray-900 dark:text-slate-100 tabular-nums">
                      {formatNumber(stats.formatsCount, lang)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Grid Section */}
              <section>
                <div className="flex items-end justify-between mb-6 gap-4">
                  <div>
                    <h2 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">{t.fanZonePage.yourTigers}</h2>
                    <p className="text-2xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight">
                      {t.fanZonePage.collection} <span className="text-flag-500 dark:text-emerald-400 tabular-nums">({formatNumber(favoritePlayers.length, lang)})</span>
                    </p>
                  </div>
                  {!hasSharedXi && (
                    <a
                      href="#dream-xi"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-flag-50 dark:bg-emerald-950/60 text-flag-600 dark:text-emerald-400 hover:bg-flag-100 dark:hover:bg-emerald-900/60 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>{t.dreamXI.jumpToBuilder}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>

                <motion.div 
                  layout
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
                >
                  <AnimatePresence mode="popLayout">
                    {favoritePlayers.map((player) => (
                      <motion.div
                        key={player.id}
                        layout
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ duration: 0.2 }}
                      >
                        <PlayerCard player={player} />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </motion.div>

                <div className="mt-10 text-center">
                  <p className="text-xs font-medium text-gray-500 dark:text-slate-400 italic">
                    {t.fanZonePage.removeHint}
                  </p>
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tigers Mini-Games Arcade Launch Strip */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 shadow-sm p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-flag-50 dark:bg-emerald-950/70 text-flag-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Gamepad2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-flag-600 dark:text-emerald-400">
                {t.gamesPage.fanZonePromoBadge}
              </p>
              <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-slate-100 tracking-tight mt-0.5">
                {t.gamesPage.fanZonePromoTitle}
              </h2>
              <p className="text-sm text-gray-600 dark:text-slate-300 mt-1 max-w-2xl leading-relaxed">
                {t.gamesPage.fanZonePromoDesc}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/games?game=guess"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.gamesPage.playGuessBtn}</span>
            </Link>
            <Link
              to="/games?game=duel"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-900 dark:bg-slate-800 hover:bg-black dark:hover:bg-slate-700 text-white text-xs font-bold transition-colors border border-transparent dark:border-slate-700 whitespace-nowrap shrink-0"
            >
              <Scale className="w-3.5 h-3.5 text-flag-gold-400" aria-hidden="true" />
              <span>{t.gamesPage.playDuelBtn}</span>
            </Link>
          </div>
        </section>

        {!hasSharedXi && <DreamXIBuilder />}

        {/* Recently Viewed Players */}
        {recentPlayers.length > 0 && (
          <section className="mt-14">
            <div className="flex items-end justify-between mb-6">
              <div>
                <h2 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-flag-500 dark:text-emerald-400" />
                  {t.fanZonePage.recentHistory}
                </h2>
                <p className="text-2xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight">
                  {t.fanZonePage.recentlyViewed} <span className="text-flag-500 dark:text-emerald-400 tabular-nums">({formatNumber(recentPlayers.length, lang)})</span>
                </p>
              </div>
              <button
                type="button"
                onClick={clearRecent}
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 hover:text-flag-red-500 dark:hover:text-rose-400 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t.fanZonePage.clearHistory}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {recentPlayers.map((player) => (
                <PlayerCard key={`recent-${player.id}`} player={player} />
              ))}
            </div>
          </section>
        )}

        {/* PWA & Offline Reading Mode Hub */}
        <section id="offline-reading" className="mt-14 scroll-mt-24">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
            <div className="bg-gradient-to-r from-flag-600 to-flag-500 dark:from-[#03251B] dark:to-[#043628] p-6 sm:p-8 text-white">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div>
                  <div className="inline-flex items-center gap-2 bg-white/15 border border-white/20 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-widest mb-3">
                    <BookOpen className="w-3.5 h-3.5 text-flag-gold-400" aria-hidden="true" />
                    <span>{t.pwa.hubBadge}</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight">{t.pwa.hubTitle}</h2>
                  <p className="text-white/80 text-sm mt-1.5 max-w-2xl leading-relaxed">{t.pwa.hubDesc}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${
                      isOnline
                        ? 'bg-emerald-400/20 text-emerald-100 border-emerald-300/30'
                        : 'bg-amber-400/20 text-amber-100 border-amber-300/30'
                    }`}
                  >
                    {isOnline ? (
                      <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {isOnline ? t.pwa.statusOnline : t.pwa.statusOffline}
                  </span>
                  {offlineReady && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-white/15 text-white border border-white/20">
                      <CheckCircle2 className="w-3.5 h-3.5 text-flag-gold-400" aria-hidden="true" />
                      {t.pwa.offlineReadyBadge}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-8">
              {/* Display Theme Preference Strip */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gray-50 dark:bg-slate-800/70 rounded-2xl p-4 sm:px-5 border border-gray-100 dark:border-slate-700/80">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-flag-50 dark:bg-emerald-950/70 text-flag-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Moon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-bold text-gray-900 dark:text-slate-100">
                    {t.theme.selectorLabel}
                  </p>
                </div>
                <ThemeToggle variant="segmented" />
              </div>

              {/* Metrics + Install Card */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-gray-50 dark:bg-slate-800/70 rounded-2xl p-4 border border-gray-100 dark:border-slate-700/80">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      {t.pwa.cachedProfilesLabel}
                    </p>
                    <p className="text-2xl font-black text-gray-900 dark:text-slate-100 mt-1 tabular-nums">
                      {formatNumber(allPlayers.length, lang)}
                    </p>
                  </div>
                  <div className="bg-gray-50 dark:bg-slate-800/70 rounded-2xl p-4 border border-gray-100 dark:border-slate-700/80">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      {t.pwa.savedOfflineLabel}
                    </p>
                    <p className="text-2xl font-black text-flag-600 dark:text-emerald-400 mt-1 tabular-nums">
                      {formatNumber(offlinePlayers.length, lang)}
                    </p>
                  </div>
                  <div className="bg-gray-50 dark:bg-slate-800/70 rounded-2xl p-4 border border-gray-100 dark:border-slate-700/80">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      {t.pwa.lastSyncedLabel}
                    </p>
                    <p className="text-sm font-bold text-gray-900 dark:text-slate-100 mt-2">{formattedLastSynced}</p>
                  </div>

                  <div className="sm:col-span-3 flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleSyncCatalog()}
                      disabled={!isOnline || syncingCatalog}
                      className="inline-flex items-center gap-2 rounded-xl bg-flag-500 hover:bg-flag-600 disabled:opacity-50 px-4 py-2.5 text-xs font-bold text-white transition-colors cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${syncingCatalog ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{syncingCatalog ? t.pwa.syncingCacheBtn : t.pwa.refreshCacheBtn}</span>
                    </button>

                    {favoritePlayers.length > 0 && (
                      <button
                        type="button"
                        onClick={() => void handlePinFavoritesOffline()}
                        disabled={!isOnline || cachingPortraits}
                        className="inline-flex items-center gap-2 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 disabled:opacity-50 px-4 py-2.5 text-xs font-bold text-gray-800 dark:text-slate-200 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400" aria-hidden="true" />
                        <span>{t.pwa.syncFavoritesOffline}</span>
                      </button>
                    )}

                    {(offlinePlayers.length > 0 || favoritePlayers.length > 0) && (
                      <button
                        type="button"
                        onClick={() => void handleCachePortraits()}
                        disabled={!isOnline || cachingPortraits}
                        className="inline-flex items-center gap-2 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 disabled:opacity-50 px-4 py-2.5 text-xs font-bold text-gray-800 dark:text-slate-200 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400" aria-hidden="true" />
                        <span>{cachingPortraits ? t.pwa.cachingPortraitsBtn : t.pwa.cachePortraitsBtn}</span>
                      </button>
                    )}

                    {portraitStatus && (
                      <span className="text-xs font-semibold text-flag-600 dark:text-emerald-400" role="status">
                        {portraitStatus}
                      </span>
                    )}
                  </div>
                </div>

                {/* App Install Box */}
                <div className="bg-flag-50/70 dark:bg-emerald-950/40 rounded-2xl p-5 border border-flag-100 dark:border-emerald-900/60 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-flag-700 dark:text-emerald-300 font-black text-sm mb-1.5">
                      <Smartphone className="w-4 h-4 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
                      <h3>{t.pwa.installCardTitle}</h3>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed">{t.pwa.installCardDesc}</p>
                  </div>
                  <div>
                    <PWAInstallButton variant="card" />
                  </div>
                </div>
              </div>

              {/* Pinned Offline Biographies */}
              <div className="pt-2 border-t border-gray-100 dark:border-slate-800">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-lg font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight">
                    {t.pwa.savedShelfTitle}{' '}
                    <span className="text-flag-500 dark:text-emerald-400 tabular-nums">
                      ({formatNumber(offlinePlayers.length, lang)})
                    </span>
                  </h3>
                </div>

                {offlinePlayers.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-slate-400 bg-gray-50 dark:bg-slate-800/60 rounded-2xl p-6 border border-dashed border-gray-200 dark:border-slate-700">
                    {t.pwa.savedShelfEmpty}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                    {offlinePlayers.map((player) => (
                      <PlayerCard key={`offline-${player.id}`} player={player} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
