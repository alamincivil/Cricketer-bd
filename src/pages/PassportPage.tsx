import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Bookmark,
  Brain,
  Calendar,
  Check,
  Flame,
  Heart,
  ImageDown,
  LayoutGrid,
  List,
  Lock,
  Medal,
  Scale,
  Search,
  Sparkles,
  Swords,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useFanSync } from '../contexts/FanSyncContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useFavorites } from '../hooks/useFavorites';
import { useTrackEvent } from '../hooks/useTrackEvent';
import {
  formatNumber,
  getLocalizedPlayerName,
  translateDistrict,
  translateFormat,
} from '../i18n/translations';
import {
  BadgeCategory,
  BadgeIconKey,
  FAN_RANKS,
  PASSPORT_DISTRICTS,
  PassportFavoriteFormat,
  computeFanActivitySnapshot,
  evaluateTigerBadges,
} from '../utils/fanPassport';
import { normalizeBnDigits } from '../services/recordsBookmarks';
import { FanPassportCardPayload } from '../utils/statCardCanvas';
import FanAccountCard from '../components/FanAccountCard';
import PlayerAvatar from '../components/PlayerAvatar';
import SEOHead from '../components/SEOHead';
import StatCardModal from '../components/StatCardModal';

type CategoryFilter = 'all' | BadgeCategory;
type StatusFilter = 'all' | 'unlocked' | 'locked';
type BadgeSort = 'default' | 'progress' | 'xp' | 'xp-asc' | 'unlocked-first';
type BadgeViewMode = 'cards' | 'table';
type LedgerFilter = 'all' | 'done' | 'todo';

const FORMAT_OPTIONS: PassportFavoriteFormat[] = ['Test', 'ODI', 'T20I', 'All'];

const FEATURED_LEGEND_IDS = [
  'shakib-al-hasan',
  'mashrafe-mortaza',
  'tamim-iqbal',
  'mushfiqur-rahim',
  'mahmudullah',
  'nigar-sultana',
  'salma-khatun',
  'litton-das',
  'mustafizur-rahman',
  'habibul-bashar',
];

function renderBadgeIcon(icon: BadgeIconKey, className = 'w-5 h-5') {
  switch (icon) {
    case 'passport':
      return <BadgeCheck className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'bookmark':
      return <Bookmark className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'brain':
      return <Brain className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'swords':
      return <Swords className={className} />;
    case 'scale':
      return <Scale className={className} />;
    case 'calendar':
      return <Calendar className={className} />;
    case 'medal':
      return <Medal className={className} />;
  }
}

export default function PassportPage() {
  const { lang } = useLanguage();
  const { players } = useData();
  const { favoriteIds } = useFavorites();
  const { passport, isSignedIn, syncStatus, updatePassport } = useFanSync();
  const { track } = useTrackEvent();
  const [searchParams, setSearchParams] = useSearchParams();

  const editorRef = useRef<HTMLDivElement | null>(null);

  const [fanNameInput, setFanNameInput] = useState(passport.fanName);
  const [districtInput, setDistrictInput] = useState(passport.homeDistrict);
  const [formatInput, setFormatInput] = useState<PassportFavoriteFormat>(passport.favoriteFormat);
  const [legendIdInput, setLegendIdInput] = useState(passport.favoriteLegendId);
  const [legendQuery, setLegendQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const rawCat = searchParams.get('cat');
  const categoryFilter: CategoryFilter =
    rawCat === 'identity' ||
    rawCat === 'collector' ||
    rawCat === 'knowledge' ||
    rawCat === 'community'
      ? rawCat
      : 'all';

  const rawStatus = searchParams.get('status');
  const statusFilter: StatusFilter =
    rawStatus === 'unlocked' || rawStatus === 'locked' ? rawStatus : 'all';

  const rawSort = searchParams.get('sort');
  const badgeSort: BadgeSort =
    rawSort === 'progress' ||
    rawSort === 'xp' ||
    rawSort === 'xp-asc' ||
    rawSort === 'unlocked-first'
      ? rawSort
      : 'default';

  const rawView = searchParams.get('view');
  const badgeView: BadgeViewMode = rawView === 'table' ? 'table' : 'cards';

  const [badgeQuery, setBadgeQuery] = useState('');
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [targetTierLevel, setTargetTierLevel] = useState<number | null>(null);
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>('all');

  const updateBadgeParams = (next: {
    cat?: CategoryFilter;
    status?: StatusFilter;
    sort?: BadgeSort;
    view?: BadgeViewMode;
  }) => {
    const params = new URLSearchParams(searchParams);
    if (next.cat !== undefined) {
      if (next.cat === 'all') params.delete('cat');
      else params.set('cat', next.cat);
    }
    if (next.status !== undefined) {
      if (next.status === 'all') params.delete('status');
      else params.set('status', next.status);
    }
    if (next.sort !== undefined) {
      if (next.sort === 'default') params.delete('sort');
      else params.set('sort', next.sort);
    }
    if (next.view !== undefined) {
      if (next.view === 'cards') params.delete('view');
      else params.set('view', next.view);
    }
    setSearchParams(params, { replace: true });
  };

  // Sync form inputs whenever cloud merge updates the stored passport
  useEffect(() => {
    setFanNameInput(passport.fanName);
    setDistrictInput(passport.homeDistrict);
    setFormatInput(passport.favoriteFormat);
    setLegendIdInput(passport.favoriteLegendId);
  }, [
    passport.fanName,
    passport.homeDistrict,
    passport.favoriteFormat,
    passport.favoriteLegendId,
  ]);

  const playerMap = useMemo(() => {
    const map = new Map<string, (typeof players)[number]>();
    players.forEach((p) => map.set(p.id, p));
    return map;
  }, [players]);

  const featuredLegends = useMemo(() => {
    return FEATURED_LEGEND_IDS.map((id) => playerMap.get(id)).filter(
      (p): p is NonNullable<typeof p> => Boolean(p)
    );
  }, [playerMap]);

  const searchablePlayers = useMemo(() => {
    const sorted = [...players].sort((a, b) => {
      const aCaps =
        (a.statsSummary?.test?.matches || 0) +
        (a.statsSummary?.odi?.matches || 0) +
        (a.statsSummary?.t20i?.matches || 0);
      const bCaps =
        (b.statsSummary?.test?.matches || 0) +
        (b.statsSummary?.odi?.matches || 0) +
        (b.statsSummary?.t20i?.matches || 0);
      if (bCaps !== aCaps) return bCaps - aCaps;
      return a.knownAs.localeCompare(b.knownAs);
    });
    const q = normalizeBnDigits(legendQuery.trim().toLowerCase());
    if (!q) return sorted.slice(0, 80);
    return sorted
      .filter(
        (p) =>
          p.knownAs.toLowerCase().includes(q) ||
          p.fullName.toLowerCase().includes(q) ||
          (p.nameBn && p.nameBn.toLowerCase().includes(q)) ||
          (p.fullNameBn && p.fullNameBn.toLowerCase().includes(q)) ||
          (p.district && p.district.toLowerCase().includes(q))
      )
      .slice(0, 60);
  }, [players, legendQuery]);

  const selectedLegend = useMemo(() => {
    if (passport.favoriteLegendId && playerMap.has(passport.favoriteLegendId)) {
      return playerMap.get(passport.favoriteLegendId) || null;
    }
    return playerMap.get('shakib-al-hasan') || players[0] || null;
  }, [passport.favoriteLegendId, playerMap, players]);

  const activity = useMemo(
    () => computeFanActivitySnapshot(favoriteIds, passport),
    [favoriteIds, passport]
  );

  const evaluation = useMemo(() => evaluateTigerBadges(activity), [activity]);

  const closestLockedBadge = useMemo(() => {
    const locked = evaluation.badges.filter((b) => !b.unlocked);
    if (locked.length === 0) return null;
    return [...locked].sort(
      (a, b) => b.progressPct - a.progressPct || b.xp - a.xp
    )[0];
  }, [evaluation.badges]);

  const filteredBadges = useMemo(() => {
    const q = normalizeBnDigits(badgeQuery.trim().toLowerCase());
    const list = evaluation.badges.filter((badge) => {
      if (categoryFilter !== 'all' && badge.category !== categoryFilter) return false;
      if (statusFilter === 'unlocked' && !badge.unlocked) return false;
      if (statusFilter === 'locked' && badge.unlocked) return false;
      if (!q) return true;
      const haystack = normalizeBnDigits(
        [badge.titleEn, badge.titleBn, badge.descEn, badge.descBn, badge.category]
          .join(' ')
          .toLowerCase()
      );
      return haystack.includes(q);
    });
    if (badgeSort === 'default') return list;
    return [...list].sort((a, b) => {
      if (badgeSort === 'xp') return b.xp - a.xp || b.progressPct - a.progressPct;
      if (badgeSort === 'xp-asc') return a.xp - b.xp || b.progressPct - a.progressPct;
      if (badgeSort === 'unlocked-first') {
        if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
        return b.xp - a.xp || b.progressPct - a.progressPct;
      }
      if (a.unlocked !== b.unlocked) return a.unlocked ? 1 : -1;
      return b.progressPct - a.progressPct || b.xp - a.xp;
    });
  }, [evaluation.badges, categoryFilter, statusFilter, badgeQuery, badgeSort]);

  const badgeCategoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: evaluation.badges.length,
      identity: 0,
      collector: 0,
      knowledge: 0,
      community: 0,
    };
    evaluation.badges.forEach((b) => {
      counts[b.category] += 1;
    });
    return counts;
  }, [evaluation.badges]);

  const hasActiveBadgeFilters =
    categoryFilter !== 'all' ||
    statusFilter !== 'all' ||
    badgeSort !== 'default' ||
    badgeQuery.trim().length > 0;

  const hasUnsavedChanges =
    fanNameInput.trim() !== passport.fanName ||
    districtInput !== passport.homeDistrict ||
    formatInput !== passport.favoriteFormat ||
    legendIdInput !== passport.favoriteLegendId;

  const handleSavePassport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updatePassport({
        fanName: fanNameInput.trim() || 'Tiger Supporter',
        homeDistrict: districtInput,
        favoriteFormat: formatInput,
        favoriteLegendId: legendIdInput,
      });
      setSavedNotice(true);
      track('passport_saved', {
        hasDistrict: Boolean(districtInput),
        hasLegend: Boolean(legendIdInput),
        format: formatInput,
      });
      window.setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const formatLabelEn =
    passport.favoriteFormat === 'All' ? 'All Formats' : passport.favoriteFormat;
  const formatLabelBn =
    passport.favoriteFormat === 'All'
      ? 'সব ফরম্যাট'
      : translateFormat(passport.favoriteFormat, 'bn');

  const homeDistrictEn = passport.homeDistrict || 'Bangladesh';
  const homeDistrictBn = passport.homeDistrict
    ? translateDistrict(passport.homeDistrict, 'bn')
    : 'বাংলাদেশ';

  const legendNameEn = selectedLegend ? selectedLegend.knownAs : 'Shakib Al Hasan';
  const legendNameBn = selectedLegend
    ? getLocalizedPlayerName(selectedLegend, 'bn')
    : 'সাকিব আল হাসান';

  const passportCardPayload: FanPassportCardPayload = useMemo(() => {
    const unlocked = evaluation.badges.filter((b) => b.unlocked);
    return {
      passportCode: passport.passportCode,
      fanName: passport.fanName,
      homeDistrictEn,
      homeDistrictBn,
      favoriteFormatLabelEn: formatLabelEn,
      favoriteFormatLabelBn: formatLabelBn,
      favoriteLegendNameEn: legendNameEn,
      favoriteLegendNameBn: legendNameBn,
      favoriteLegendImageUrl: selectedLegend?.imageUrl,
      favoriteLegendDivision: selectedLegend?.division === 'women' ? 'women' : 'men',
      rankLevel: evaluation.rank.level,
      rankTitleEn: evaluation.rank.titleEn,
      rankTitleBn: evaluation.rank.titleBn,
      rankAccentHex: evaluation.rank.accentHex,
      totalXp: evaluation.totalXp,
      maxXp: evaluation.maxXp,
      unlockedBadges: evaluation.unlockedCount,
      totalBadges: evaluation.badges.length,
      topBadgeTitlesEn: unlocked.map((b) => b.titleEn),
      topBadgeTitlesBn: unlocked.map((b) => b.titleBn),
      stats: {
        favorites: activity.favoritesCount,
        dailyStreak: activity.dailyBestStreak,
        quizBestPct: activity.quizBestPct,
        debatesVoted: activity.debateVotesCount,
      },
    };
  }, [
    evaluation,
    passport.passportCode,
    passport.fanName,
    homeDistrictEn,
    homeDistrictBn,
    formatLabelEn,
    formatLabelBn,
    legendNameEn,
    legendNameBn,
    selectedLegend,
    activity,
  ]);

  const categoryLabels: Record<CategoryFilter, { en: string; bn: string }> = {
    all: { en: 'All Badges', bn: 'সব ব্যাজ' },
    identity: { en: 'Identity', bn: 'পরিচিতি' },
    collector: { en: 'Collector', bn: 'সংগ্রহ' },
    knowledge: { en: 'Knowledge', bn: 'জ্ঞান ও কুইজ' },
    community: { en: 'Community', bn: 'কমিউনিটি' },
  };

  const scrollToEditor = () => {
    editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#f6f5f0] dark:bg-[#0d1115] transition-colors">
      <SEOHead
        title={
          lang === 'bn'
            ? 'টাইগার্স ফ্যান পাসপোর্ট ও ব্যাজ হাব'
            : 'Tigers Fan Passport & Unlockable Badges Hub'
        }
        description={
          lang === 'bn'
            ? 'আপনার অফিশিয়াল বাংলাদেশ ক্রিকেট ফ্যান পাসপোর্ট সাজান, ১২টি টাইগার ব্যাজ আনলক করুন, ৫টি ফ্যান র‍্যাঙ্কে উন্নীত হন এবং বাংলা-ইংরেজি পাসপোর্ট কার্ড ডাউনলোড করুন।'
            : 'Personalize your official Bangladesh Cricket Fan Passport, unlock 12 cross-portal Tiger Badges across 5 Fan Ranks, sync via Cloud, and share bilingual PNG Passport Cards.'
        }
      />

      {/* Archival Bottle-Green Hero & Live Official Passport Card */}
      <section className="relative bg-flag-600 dark:bg-[#03261d] text-white border-b border-flag-700/60 dark:border-emerald-950/80 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 82% 24%, rgba(250, 204, 21, 0.35), transparent 46%), radial-gradient(circle at 14% 88%, rgba(244, 42, 65, 0.28), transparent 42%)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-7">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-amber-300">
              <BadgeCheck className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'bn'
                  ? 'অফিশিয়াল সাপোর্টার ক্রেডেনশিয়াল'
                  : 'Official Supporter Credential'}
              </span>
            </div>
            <Link
              to="/fanzone"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-100 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
            >
              <span>{lang === 'bn' ? 'ফ্যান জোন' : 'Fan Zone'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Editorial Pitch & Primary Actions */}
            <div className="lg:col-span-6 space-y-5">
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.12] text-white">
                {lang === 'bn'
                  ? 'টাইগার্স ফ্যান পাসপোর্ট ও ব্যাজ হাব'
                  : 'Tigers Fan Passport & Badges Hub'}
              </h1>
              <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed max-w-xl">
                {lang === 'bn'
                  ? 'প্রিয় খেলোয়াড়, ড্রিম একাদশ, দৈনিক চ্যালেঞ্জ, ক্রিকেট কুইজ, বিতর্ক মঞ্চ ও ম্যাচডে প্রেডিকশন—পুরো পোর্টালে আপনার প্রতিটি অবদান এখন এক অফিশিয়াল পাসপোর্টে যুক্ত হবে।'
                  : 'Every favorite saved, Dream XI selected, Daily Mystery Tiger solved, Trivia Quiz aced, Debate voted, and Matchday picked builds your official Bangladesh cricket supporter identity.'}
              </p>

              {/* Quick KPI Strip */}
              <div className="grid grid-cols-3 gap-3 pt-1">
                <div className="rounded-xl bg-black/20 border border-white/15 px-3.5 py-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80">
                    {lang === 'bn' ? 'অর্জিত ব্যাজ' : 'Badges'}
                  </div>
                  <div className="mt-1 text-2xl font-bold tabular-nums text-white">
                    {formatNumber(evaluation.unlockedCount, lang)}
                    <span className="text-sm font-medium text-emerald-200/75">
                      /{formatNumber(evaluation.badges.length, lang)}
                    </span>
                  </div>
                </div>
                <div className="rounded-xl bg-black/20 border border-white/15 px-3.5 py-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80">
                    {lang === 'bn' ? 'পাসপোর্ট এক্সপি' : 'Total XP'}
                  </div>
                  <div className="mt-1 text-2xl font-bold tabular-nums text-amber-300">
                    {formatNumber(evaluation.totalXp, lang)}
                  </div>
                </div>
                <div className="rounded-xl bg-black/20 border border-white/15 px-3.5 py-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80">
                    {lang === 'bn' ? 'বর্তমান স্তর' : 'Rank Tier'}
                  </div>
                  <div className="mt-1 text-2xl font-bold tabular-nums text-white">
                    {formatNumber(evaluation.rank.level, lang)}
                    <span className="text-sm font-medium text-emerald-200/75">
                      /{formatNumber(FAN_RANKS.length, lang)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShareModalOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ImageDown className="w-4 h-4" />
                  <span>
                    {lang === 'bn' ? 'পাসপোর্ট কার্ড (PNG)' : 'Passport Card (PNG)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={scrollToEditor}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/12 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>
                    {lang === 'bn' ? 'পাসপোর্ট কাস্টমাইজ করুন' : 'Personalize Passport'}
                  </span>
                </button>
              </div>
            </div>

            {/* Right: Tangible Official Passport Credential Card */}
            <div className="lg:col-span-6">
              <div className="relative rounded-2xl bg-[#02261C] border border-amber-400/40 p-5 sm:p-6 shadow-xl overflow-hidden">
                {/* Top tricolor trim */}
                <div className="absolute top-0 left-0 right-0 h-1.5 flex">
                  <div className="w-1/3 bg-[#F42A41]" />
                  <div className="w-2/3 bg-amber-400" />
                </div>

                {/* Passport Header Row */}
                <div className="flex items-start justify-between gap-3 pt-1 pb-4 border-b border-amber-400/20">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">
                      {lang === 'bn'
                        ? 'বাংলাদেশ ক্রিকেট ফ্যান পাসপোর্ট'
                        : 'BANGLADESH CRICKET FAN PASSPORT'}
                    </div>
                    <div className="mt-1 font-mono text-xs text-emerald-100/80 tabular-nums">
                      NO. {passport.passportCode}
                    </div>
                  </div>
                  <div className="text-right">
                    <div
                      className="text-xs font-extrabold uppercase tracking-wider"
                      style={{ color: evaluation.rank.accentHex }}
                    >
                      {lang === 'bn'
                        ? `স্তর ${formatNumber(evaluation.rank.level, 'bn')}`
                        : `TIER ${evaluation.rank.level}`}
                    </div>
                    <div className="text-xs font-semibold text-white">
                      {lang === 'bn' ? evaluation.rank.titleBn : evaluation.rank.titleEn}
                    </div>
                  </div>
                </div>

                {/* Holder + Favorite Legend */}
                <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div className="min-w-0 space-y-3">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-200/70">
                        {lang === 'bn' ? 'সমর্থকের নাম' : 'Supporter Name'}
                      </div>
                      <div className="mt-0.5 text-2xl sm:text-3xl font-serif font-bold text-white truncate">
                        {passport.fanName}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-200/70">
                          {lang === 'bn' ? 'নিজ জেলা' : 'Home District'}
                        </div>
                        <div className="mt-0.5 text-sm font-bold text-white truncate">
                          {lang === 'bn' ? homeDistrictBn : homeDistrictEn}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-200/70">
                          {lang === 'bn' ? 'প্রিয় ফরম্যাট' : 'Favorite Format'}
                        </div>
                        <div className="mt-0.5 text-sm font-bold text-white truncate">
                          {lang === 'bn' ? formatLabelBn : formatLabelEn}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Favorite Legend Portrait Link */}
                  {selectedLegend && (
                    <Link
                      to={`/players/${selectedLegend.id}`}
                      className="group flex sm:flex-col items-center gap-3 sm:gap-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 px-3.5 py-3 sm:min-w-[144px] transition-colors shrink-0"
                    >
                      <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300 hidden sm:block">
                        {lang === 'bn' ? 'প্রিয় কিংবদন্তি' : 'Favorite Legend'}
                      </div>
                      <PlayerAvatar
                        name={selectedLegend.knownAs}
                        imageUrl={selectedLegend.imageUrl}
                        size="md"
                        className="ring-2 ring-amber-400/70"
                      />
                      <div className="sm:text-center min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300 sm:hidden">
                          {lang === 'bn' ? 'প্রিয় কিংবদন্তি' : 'Favorite Legend'}
                        </div>
                        <div className="text-xs font-bold text-white group-hover:text-amber-300 transition-colors truncate max-w-[140px]">
                          {lang === 'bn' ? legendNameBn : legendNameEn}
                        </div>
                      </div>
                    </Link>
                  )}
                </div>

                {/* Rank Progress Bar */}
                <div className="mt-5 pt-4 border-t border-white/10">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-semibold text-emerald-100/90">
                      {evaluation.nextRank
                        ? lang === 'bn'
                          ? `পরবর্তী স্তর: ${evaluation.nextRank.titleBn}`
                          : `Next Rank: ${evaluation.nextRank.titleEn}`
                        : lang === 'bn'
                          ? 'সর্বোচ্চ স্তর অর্জিত!'
                          : 'Maximum Legend Rank Achieved'}
                    </span>
                    <span className="font-bold tabular-nums text-amber-300">
                      {formatNumber(evaluation.totalXp, lang)} /{' '}
                      {formatNumber(
                        evaluation.nextRank ? evaluation.nextRank.minXp : evaluation.maxXp,
                        lang
                      )}{' '}
                      XP
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-white/12 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(4, evaluation.rankProgressPct)}%`,
                        backgroundColor: evaluation.rank.accentHex,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10 sm:space-y-12">
        {/* Mobile-First Quick-Jump Strip */}
        <nav
          aria-label={lang === 'bn' ? 'পাসপোর্ট দ্রুত নেভিগেশন' : 'Passport quick navigation'}
          className="bg-white dark:bg-[#13191e] rounded-2xl border border-slate-200 dark:border-slate-800 p-2 flex items-center gap-1.5 overflow-x-auto"
        >
          <a
            href="#passport-editor"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-flag-700 dark:text-emerald-300 whitespace-nowrap shrink-0 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{lang === 'bn' ? 'কাস্টমাইজ' : 'Customize'}</span>
          </a>
          <a
            href="#passport-ranks"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <Award className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            <span>{lang === 'bn' ? '৫টি র‍্যাঙ্ক' : 'Rank Ladder'}</span>
          </a>
          <a
            href="#passport-badges"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors tabular-nums"
          >
            <Trophy className="w-3.5 h-3.5 text-flag-600 dark:text-emerald-400" aria-hidden="true" />
            <span>
              {lang === 'bn'
                ? `ব্যাজ (${formatNumber(evaluation.unlockedCount, 'bn')}/${formatNumber(evaluation.badges.length, 'bn')})`
                : `Badges (${evaluation.unlockedCount}/${evaluation.badges.length})`}
            </span>
          </a>
          <Link
            to="/fanzone"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <span>{lang === 'bn' ? 'ফ্যান জোন' : 'Fan Zone'}</span>
            <ArrowRight className="w-3 h-3 opacity-70" aria-hidden="true" />
          </Link>
        </nav>

        {/* Section 1: Personalize Passport + Cloud Sync */}
        <section id="passport-editor" ref={editorRef} className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Identity Customizer Form */}
          <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#13191e] border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  {lang === 'bn'
                    ? 'আপনার পাসপোর্ট তথ্য সাজান'
                    : 'Personalize Your Fan Passport'}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  {lang === 'bn'
                    ? 'নিজ জেলা ও প্রিয় কিংবদন্তি সেট করলেই "অফিশিয়াল টাইগার নাগরিক" (+৫০ XP) ব্যাজ আনলক হবে।'
                    : 'Set your Home District and Favorite Legend to unlock the Official Tiger Citizen badge (+50 XP).'}
                </p>
              </div>
              {isSignedIn && syncStatus === 'synced' && (
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {lang === 'bn' ? 'ক্লাউডে সিঙ্ক করা' : 'Cloud Synced'}
                </span>
              )}
            </div>

            <form onSubmit={handleSavePassport} className="mt-5 space-y-5">
              {/* Fan Name & Home District */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="passport-fan-name"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    {lang === 'bn' ? 'সমর্থকের নাম' : 'Fan Name'}
                  </label>
                  <input
                    id="passport-fan-name"
                    type="text"
                    maxLength={40}
                    value={fanNameInput}
                    onChange={(e) => setFanNameInput(e.target.value)}
                    placeholder={lang === 'bn' ? 'আপনার নাম লিখুন' : 'Enter your supporter name'}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1115] px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-flag-600 dark:focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="passport-district"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    {lang === 'bn' ? 'নিজ জেলা' : 'Home District'}
                  </label>
                  <select
                    id="passport-district"
                    value={districtInput}
                    onChange={(e) => setDistrictInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1115] px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-flag-600 dark:focus:ring-emerald-500"
                  >
                    <option value="">
                      {lang === 'bn' ? '— জেলা নির্বাচন করুন —' : '— Select Home District —'}
                    </option>
                    {PASSPORT_DISTRICTS.map((dist) => (
                      <option key={dist} value={dist}>
                        {lang === 'bn' ? translateDistrict(dist, 'bn') : dist}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Favorite Format */}
              <div>
                <div className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                  {lang === 'bn' ? 'প্রিয় ক্রিকেট ফরম্যাট' : 'Favorite Format'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {FORMAT_OPTIONS.map((fmt) => {
                    const active = formatInput === fmt;
                    const label =
                      fmt === 'All'
                        ? lang === 'bn'
                          ? 'সব ফরম্যাট'
                          : 'All Formats'
                        : lang === 'bn'
                          ? translateFormat(fmt, 'bn')
                          : fmt;
                    return (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setFormatInput(fmt)}
                        className={`px-4 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-flag-600 dark:bg-emerald-600 text-white border-flag-600 dark:border-emerald-500'
                            : 'bg-slate-50 dark:bg-[#0d1115] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-500'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Favorite Legend Picker */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="passport-legend-select"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                  >
                    {lang === 'bn' ? 'প্রিয় বাংলাদেশি কিংবদন্তি' : 'Favorite Bangladesh Legend'}
                  </label>
                  {legendIdInput && playerMap.get(legendIdInput) && (
                    <span className="text-xs font-semibold text-flag-600 dark:text-emerald-400">
                      {lang === 'bn'
                        ? getLocalizedPlayerName(playerMap.get(legendIdInput)!, 'bn')
                        : playerMap.get(legendIdInput)!.knownAs}
                    </span>
                  )}
                </div>

                {/* Quick Legend Shortcuts */}
                {featuredLegends.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {featuredLegends.map((p) => {
                      const active = legendIdInput === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setLegendIdInput(p.id)}
                          className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-amber-400 text-slate-950 border-amber-500'
                              : 'bg-slate-50 dark:bg-[#0d1115] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                          }`}
                        >
                          {lang === 'bn' ? getLocalizedPlayerName(p, 'bn') : p.knownAs}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Search + Full Player Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={legendQuery}
                      onChange={(e) => setLegendQuery(e.target.value)}
                      placeholder={
                        lang === 'bn' ? 'যেকোনো খেলোয়াড় খুঁজুন...' : 'Filter all players...'
                      }
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1115] pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-flag-600 dark:focus:ring-emerald-500"
                    />
                  </div>
                  <select
                    id="passport-legend-select"
                    value={legendIdInput}
                    onChange={(e) => setLegendIdInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1115] px-3 py-2 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-flag-600 dark:focus:ring-emerald-500"
                  >
                    <option value="">
                      {lang === 'bn' ? '— কিংবদন্তি নির্বাচন করুন —' : '— Select Favorite Legend —'}
                    </option>
                    {legendIdInput &&
                      playerMap.has(legendIdInput) &&
                      !searchablePlayers.some((p) => p.id === legendIdInput) && (
                        <option value={legendIdInput}>
                          {lang === 'bn'
                            ? getLocalizedPlayerName(playerMap.get(legendIdInput)!, 'bn')
                            : playerMap.get(legendIdInput)!.knownAs}
                        </option>
                      )}
                    {searchablePlayers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {lang === 'bn' ? getLocalizedPlayerName(p, 'bn') : p.knownAs}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Submit Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {savedNotice ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                      <Check className="w-4 h-4" />
                      {lang === 'bn'
                        ? 'আপনার ফ্যান পাসপোর্ট সংরক্ষিত হয়েছে!'
                        : 'Your Fan Passport has been updated!'}
                    </span>
                  ) : hasUnsavedChanges ? (
                    <span>
                      {lang === 'bn'
                        ? 'সংরক্ষণ না করা পরিবর্তন রয়েছে'
                        : 'You have unsaved passport changes'}
                    </span>
                  ) : (
                    <span>
                      {lang === 'bn'
                        ? 'পাসপোর্ট নম্বর স্বয়ংক্রিয়ভাবে সংরক্ষিত থাকে'
                        : 'Your passport number stays bound to your profile'}
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-flag-600 hover:bg-flag-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-bold text-sm transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {saving
                      ? lang === 'bn'
                        ? 'সংরক্ষণ হচ্ছে...'
                        : 'Saving...'
                      : lang === 'bn'
                        ? 'পাসপোর্ট সংরক্ষণ করুন'
                        : 'Save Passport'}
                  </span>
                </button>
              </div>
            </form>
          </div>

          {/* Cloud Sync Card */}
          <div className="lg:col-span-5">
            <FanAccountCard />
          </div>
        </section>

        {/* Section 2: 5-Tier Official Fan Rank Ladder */}
        <section id="passport-ranks" className="scroll-mt-24">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.16em] text-flag-600 dark:text-emerald-400">
                {lang === 'bn' ? 'সমর্থক পদমর্যাদা' : 'Supporter Progression'}
              </div>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {lang === 'bn' ? '৫টি অফিশিয়াল টাইগার ফ্যান র‍্যাঙ্ক' : '5 Official Tigers Fan Ranks'}
              </h2>
            </div>
            <div className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
              {lang === 'bn'
                ? `আপনার মোট এক্সপি: ${formatNumber(evaluation.totalXp, 'bn')} / ${formatNumber(evaluation.maxXp, 'bn')} XP`
                : `Your XP: ${formatNumber(evaluation.totalXp, 'en')} / ${formatNumber(evaluation.maxXp, 'en')} XP`}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {FAN_RANKS.map((tier) => {
              const isCurrent = tier.level === evaluation.rank.level;
              const isAchieved = evaluation.totalXp >= tier.minXp;
              const isTarget =
                (targetTierLevel ?? evaluation.nextRank?.level ?? evaluation.rank.level) ===
                tier.level;
              return (
                <button
                  key={tier.level}
                  type="button"
                  onClick={() => setTargetTierLevel(tier.level)}
                  aria-pressed={isTarget}
                  className={`text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-flag-600 dark:bg-[#053528] text-white border-amber-400 ring-1 ring-amber-400/40'
                      : isTarget
                        ? 'bg-white dark:bg-[#13191e] text-slate-900 dark:text-white border-flag-500 dark:border-emerald-400 ring-1 ring-flag-500/30'
                        : isAchieved
                          ? 'bg-white dark:bg-[#13191e] text-slate-900 dark:text-white border-emerald-300 dark:border-emerald-800/70'
                          : 'bg-white/70 dark:bg-[#13191e]/60 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span
                      className={`text-[11px] font-extrabold uppercase tracking-wider tabular-nums ${
                        isCurrent
                          ? 'text-amber-300'
                          : isAchieved
                            ? 'text-flag-600 dark:text-emerald-400'
                            : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {lang === 'bn'
                        ? `স্তর ${formatNumber(tier.level, 'bn')}`
                        : `Tier ${tier.level}`}
                    </span>
                    {isAchieved ? (
                      <Award
                        className={`w-4 h-4 shrink-0 ${
                          isCurrent ? 'text-amber-300' : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      />
                    ) : (
                      <Lock className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    )}
                  </div>

                  <div className="font-serif font-bold text-base leading-snug">
                    {lang === 'bn' ? tier.titleBn : tier.titleEn}
                  </div>
                  <p
                    className={`mt-1 text-xs leading-relaxed ${
                      isCurrent
                        ? 'text-emerald-100/85'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {lang === 'bn' ? tier.subtitleBn : tier.subtitleEn}
                  </p>

                  <div
                    className={`mt-3 pt-2.5 border-t text-xs font-bold tabular-nums flex items-center justify-between gap-2 ${
                      isCurrent
                        ? 'border-white/15 text-amber-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span>{formatNumber(tier.minXp, lang)}+ XP</span>
                    {isTarget && !isCurrent && (
                      <span className="text-[10px] uppercase tracking-wider text-flag-600 dark:text-emerald-400">
                        {lang === 'bn' ? 'লক্ষ্য' : 'Target'}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {(() => {
            const activeTarget =
              FAN_RANKS.find(
                (r) =>
                  r.level ===
                  (targetTierLevel ?? evaluation.nextRank?.level ?? evaluation.rank.level)
              ) ?? evaluation.rank;
            const xpNeeded = Math.max(0, activeTarget.minXp - evaluation.totalXp);
            const pct =
              activeTarget.minXp === 0
                ? 100
                : Math.min(100, Math.round((evaluation.totalXp / activeTarget.minXp) * 100));
            return (
              <div className="mt-4 rounded-xl bg-white dark:bg-[#13191e] border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                    <span className="text-slate-900 dark:text-white">
                      {lang === 'bn'
                        ? `র‍্যাঙ্ক তুলনা: আপনি বনাম ${activeTarget.titleBn}`
                        : `Rank Comparison: You vs ${activeTarget.titleEn}`}
                    </span>
                    <span className="text-flag-700 dark:text-emerald-400 tabular-nums">
                      {xpNeeded === 0
                        ? lang === 'bn'
                          ? 'অর্জিত!'
                          : 'Achieved!'
                        : lang === 'bn'
                          ? `আরো ${formatNumber(xpNeeded, 'bn')} XP প্রয়োজন`
                          : `${formatNumber(xpNeeded, 'en')} XP to go`}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-flag-600 dark:bg-emerald-500 transition-all duration-300"
                      style={{ width: `${Math.max(3, pct)}%` }}
                    />
                  </div>
                </div>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                  {formatNumber(evaluation.totalXp, lang)} / {formatNumber(activeTarget.minXp, lang)} XP ({formatNumber(pct, lang)}%)
                </span>
              </div>
            );
          })()}
        </section>

        {/* Section 3: 12 Cross-Portal Unlockable Tiger Badges */}
        <section id="passport-badges" className="scroll-mt-24">
          <div className="flex flex-col gap-4 mb-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-[0.16em] text-flag-600 dark:text-emerald-400">
                  {lang === 'bn' ? 'আর্কাইভ অর্জন' : 'Cross-Portal Achievements'}
                </div>
                <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  {lang === 'bn'
                    ? '১২টি আনলকযোগ্য টাইগার ব্যাজ'
                    : '12 Unlockable Tiger Badges'}
                </h2>
              </div>

              {/* Search + Sort Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="text"
                    value={badgeQuery}
                    onChange={(e) => setBadgeQuery(e.target.value)}
                    placeholder={
                      lang === 'bn' ? 'ব্যাজ খুঁজুন...' : 'Search badges...'
                    }
                    className="w-full sm:w-56 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#13191e] pl-9 pr-8 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-flag-600 dark:focus:ring-emerald-500"
                  />
                  {badgeQuery && (
                    <button
                      type="button"
                      onClick={() => setBadgeQuery('')}
                      aria-label={lang === 'bn' ? 'সার্চ মুছুন' : 'Clear search'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <select
                  value={badgeSort}
                  onChange={(e) => updateBadgeParams({ sort: e.target.value as BadgeSort })}
                  aria-label={lang === 'bn' ? 'ব্যাজ সাজান' : 'Sort badges'}
                  className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#13191e] px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-flag-600 dark:focus:ring-emerald-500 cursor-pointer"
                >
                  <option value="default">{lang === 'bn' ? 'ডিফল্ট ক্রম' : 'Default Order'}</option>
                  <option value="progress">{lang === 'bn' ? 'আনলকের কাছাকাছি' : 'Closest to Unlock'}</option>
                  <option value="unlocked-first">{lang === 'bn' ? 'অর্জিত আগে' : 'Unlocked First'}</option>
                  <option value="xp">{lang === 'bn' ? 'সর্বাধিক এক্সপি' : 'Highest XP'}</option>
                  <option value="xp-asc">{lang === 'bn' ? 'সর্বনিম্ন এক্সপি' : 'Lowest XP'}</option>
                </select>

                <div
                  className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 shrink-0"
                  role="group"
                  aria-label={lang === 'bn' ? 'ব্যাজ ভিউ মোড' : 'Badge view mode'}
                >
                  <button
                    type="button"
                    onClick={() => updateBadgeParams({ view: 'cards' })}
                    aria-pressed={badgeView === 'cards'}
                    aria-label={lang === 'bn' ? 'কার্ড ভিউ' : 'Cards view'}
                    className={`min-h-[34px] px-2.5 py-1 rounded-md inline-flex items-center gap-1 text-xs font-bold transition-colors cursor-pointer ${
                      badgeView === 'cards'
                        ? 'bg-white dark:bg-[#13191e] text-flag-700 dark:text-emerald-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{lang === 'bn' ? 'কার্ড' : 'Cards'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateBadgeParams({ view: 'table' })}
                    aria-pressed={badgeView === 'table'}
                    aria-label={lang === 'bn' ? 'তালিকা ভিউ' : 'Table view'}
                    className={`min-h-[34px] px-2.5 py-1 rounded-md inline-flex items-center gap-1 text-xs font-bold transition-colors cursor-pointer ${
                      badgeView === 'table'
                        ? 'bg-white dark:bg-[#13191e] text-flag-700 dark:text-emerald-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{lang === 'bn' ? 'তালিকা' : 'Table'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Category & Status Filter Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {(['all', 'identity', 'collector', 'knowledge', 'community'] as CategoryFilter[]).map(
                  (cat) => {
                    const active = categoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => updateBadgeParams({ cat })}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                          active
                            ? 'bg-flag-600 dark:bg-emerald-600 text-white border-flag-600 dark:border-emerald-500'
                            : 'bg-white dark:bg-[#13191e] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-flag-500'
                        }`}
                      >
                        {lang === 'bn' ? categoryLabels[cat].bn : categoryLabels[cat].en} ({formatNumber(badgeCategoryCounts[cat], lang)})
                      </button>
                    );
                  }
                )}

                <div className="h-5 w-px bg-slate-300 dark:bg-slate-700 mx-0.5 hidden sm:block" />

                {(['all', 'unlocked', 'locked'] as StatusFilter[]).map((st) => {
                  const active = statusFilter === st;
                  const count =
                    st === 'all'
                      ? evaluation.badges.length
                      : st === 'unlocked'
                        ? evaluation.unlockedCount
                        : evaluation.badges.length - evaluation.unlockedCount;
                  const label =
                    st === 'all'
                      ? lang === 'bn'
                        ? 'সব'
                        : 'All'
                      : st === 'unlocked'
                        ? lang === 'bn'
                          ? 'অর্জিত'
                          : 'Unlocked'
                        : lang === 'bn'
                          ? 'বাকি আছে'
                          : 'Locked';
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateBadgeParams({ status: st })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                        active
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white'
                          : 'bg-white dark:bg-[#13191e] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                      }`}
                    >
                      {label} ({formatNumber(count, lang)})
                    </button>
                  );
                })}
              </div>

              {hasActiveBadgeFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setBadgeQuery('');
                    updateBadgeParams({ cat: 'all', status: 'all', sort: 'default' });
                  }}
                  className="text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
                >
                  {lang === 'bn' ? 'রিসেট' : 'Reset'}
                </button>
              )}
            </div>
          </div>

          {closestLockedBadge && !hasActiveBadgeFilters && (
            <div className="mb-5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                  {renderBadgeIcon(closestLockedBadge.icon, 'w-5 h-5')}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-700 dark:text-amber-300 tabular-nums">
                    {lang === 'bn'
                      ? `সবচেয়ে কাছের ব্যাজ · +${formatNumber(closestLockedBadge.xp, 'bn')} XP`
                      : `Closest Badge to Unlock · +${closestLockedBadge.xp} XP`}
                  </div>
                  <div className="font-serif text-base font-bold text-slate-900 dark:text-white mt-0.5">
                    {lang === 'bn' ? closestLockedBadge.titleBn : closestLockedBadge.titleEn}
                  </div>
                  <div className="mt-2 flex items-center gap-2.5">
                    <div className="flex-1 h-2 rounded-full bg-amber-200/70 dark:bg-amber-900/60 overflow-hidden max-w-xs">
                      <div
                        className="h-full rounded-full bg-amber-500 dark:bg-amber-400 transition-all duration-500"
                        style={{ width: `${Math.max(4, closestLockedBadge.progressPct)}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-amber-900 dark:text-amber-200 tabular-nums">
                      {formatNumber(closestLockedBadge.current, lang)}/{formatNumber(closestLockedBadge.target, lang)}
                    </span>
                  </div>
                </div>
              </div>
              {closestLockedBadge.actionPath === '/passport' ? (
                <button
                  type="button"
                  onClick={scrollToEditor}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{lang === 'bn' ? closestLockedBadge.actionLabelBn : closestLockedBadge.actionLabelEn}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              ) : (
                <Link
                  to={closestLockedBadge.actionPath}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{lang === 'bn' ? closestLockedBadge.actionLabelBn : closestLockedBadge.actionLabelEn}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          )}

          {filteredBadges.length === 0 ? (
            <div className="rounded-xl bg-white dark:bg-[#13191e] border border-slate-200 dark:border-slate-800 p-8 text-center">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                {lang === 'bn'
                  ? 'এই ফিল্টারে কোনো ব্যাজ পাওয়া যায়নি।'
                  : 'No badges match the selected filter.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setBadgeQuery('');
                  updateBadgeParams({ cat: 'all', status: 'all', sort: 'default' });
                }}
                className="mt-3 text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                {lang === 'bn' ? 'সব ব্যাজ দেখুন' : 'Show all 12 badges'}
              </button>
            </div>
          ) : badgeView === 'table' ? (
            <div className="rounded-xl bg-white dark:bg-[#13191e] border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0d1115] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="py-3 px-4">{lang === 'bn' ? 'ব্যাজ' : 'Badge'}</th>
                      <th className="py-3 px-3 hidden sm:table-cell">{lang === 'bn' ? 'বিভাগ' : 'Category'}</th>
                      <th className="py-3 px-3">{lang === 'bn' ? 'অগ্রগতি' : 'Progress'}</th>
                      <th className="py-3 px-3 text-right">XP</th>
                      <th className="py-3 px-4 text-right">{lang === 'bn' ? 'অবস্থা' : 'Status'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
                    {filteredBadges.map((badge) => {
                      const isEditSelf = badge.actionPath === '/passport';
                      return (
                        <tr key={badge.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5 min-w-[160px]">
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                  badge.unlocked
                                    ? 'bg-flag-600 dark:bg-emerald-600 text-amber-300'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {renderBadgeIcon(badge.icon, 'w-4 h-4')}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 dark:text-white truncate">
                                  {lang === 'bn' ? badge.titleBn : badge.titleEn}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 sm:hidden">
                                  {lang === 'bn'
                                    ? categoryLabels[badge.category].bn
                                    : categoryLabels[badge.category].en}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 hidden sm:table-cell text-xs font-semibold text-slate-600 dark:text-slate-400">
                            {lang === 'bn'
                              ? categoryLabels[badge.category].bn
                              : categoryLabels[badge.category].en}
                          </td>
                          <td className="py-3 px-3 tabular-nums">
                            <div className="flex items-center gap-2 min-w-[100px]">
                              <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden max-w-[80px]">
                                <div
                                  className={`h-full rounded-full ${
                                    badge.unlocked
                                      ? 'bg-emerald-600 dark:bg-emerald-500'
                                      : 'bg-amber-500 dark:bg-amber-400'
                                  }`}
                                  style={{ width: `${badge.progressPct}%` }}
                                />
                              </div>
                              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                {formatNumber(badge.current, lang)}/{formatNumber(badge.target, lang)}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-bold tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                            +{formatNumber(badge.xp, lang)}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {badge.unlocked ? (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{lang === 'bn' ? 'অর্জিত' : 'Unlocked'}</span>
                              </span>
                            ) : isEditSelf ? (
                              <button
                                type="button"
                                onClick={scrollToEditor}
                                className="text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer"
                              >
                                {lang === 'bn' ? badge.actionLabelBn : badge.actionLabelEn}
                              </button>
                            ) : (
                              <Link
                                to={badge.actionPath}
                                className="text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline"
                              >
                                {lang === 'bn' ? badge.actionLabelBn : badge.actionLabelEn}
                              </Link>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredBadges.map((badge) => {
                const isEditSelf = badge.actionPath === '/passport';
                return (
                  <div
                    key={badge.id}
                    className={`flex flex-col justify-between rounded-xl p-5 border transition-colors ${
                      badge.unlocked
                        ? 'bg-white dark:bg-[#13191e] border-emerald-300 dark:border-emerald-800/80'
                        : 'bg-white dark:bg-[#13191e] border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                            badge.unlocked
                              ? 'bg-flag-600 dark:bg-emerald-600 text-amber-300'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {renderBadgeIcon(badge.icon)}
                        </div>
                        <div className="text-right">
                          <div
                            className={`text-xs font-extrabold tabular-nums ${
                              badge.unlocked
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            +{formatNumber(badge.xp, lang)} XP
                          </div>
                          <div className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mt-0.5">
                            {lang === 'bn'
                              ? categoryLabels[badge.category].bn
                              : categoryLabels[badge.category].en}
                          </div>
                        </div>
                      </div>

                      <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">
                        {lang === 'bn' ? badge.titleBn : badge.titleEn}
                      </h3>
                      <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {lang === 'bn' ? badge.descBn : badge.descEn}
                      </p>
                    </div>

                    {/* Progress & Action Footer */}
                    <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-500 dark:text-slate-400">
                          {lang === 'bn' ? 'অগ্রগতি' : 'Progress'}
                        </span>
                        <span className="font-bold tabular-nums text-slate-800 dark:text-slate-200">
                          {formatNumber(badge.current, lang)} / {formatNumber(badge.target, lang)}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            badge.unlocked
                              ? 'bg-emerald-600 dark:bg-emerald-500'
                              : 'bg-amber-500 dark:bg-amber-400'
                          }`}
                          style={{ width: `${badge.progressPct}%` }}
                        />
                      </div>

                      <div className="pt-1 flex items-center justify-between">
                        {badge.unlocked ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                            <Check className="w-4 h-4" />
                            <span>{lang === 'bn' ? 'আনলক সম্পন্ন' : 'Unlocked'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 dark:text-slate-500">
                            <Lock className="w-3.5 h-3.5" />
                            <span>{lang === 'bn' ? 'অর্জনের অপেক্ষায়' : 'In Progress'}</span>
                          </span>
                        )}

                        {!badge.unlocked &&
                          (isEditSelf ? (
                            <button
                              type="button"
                              onClick={scrollToEditor}
                              className="inline-flex items-center gap-1 text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <span>{lang === 'bn' ? badge.actionLabelBn : badge.actionLabelEn}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <Link
                              to={badge.actionPath}
                              className="inline-flex items-center gap-1 text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                            >
                              <span>{lang === 'bn' ? badge.actionLabelBn : badge.actionLabelEn}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Section 4: Live Cross-Portal Activity Ledger */}
        <section className="rounded-2xl bg-white dark:bg-[#13191e] border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                {lang === 'bn' ? 'আপনার পোর্টাল অ্যাক্টিভিটি লেজার' : 'Cross-Portal Activity Ledger'}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                {lang === 'bn'
                  ? 'Cricketer.bd-এর প্রতিটি বিভাগের লাইভ রেকর্ড যা আপনার ব্যাজ ও র‍্যাঙ্ক নির্ধারণ করে।'
                  : 'Live verified milestones recorded across Cricketer.bd that power your badges and supporter rank.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-950 font-bold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ImageDown className="w-4 h-4" />
              <span>{lang === 'bn' ? 'শেয়ার কার্ড ডাউনলোড' : 'Export Passport PNG'}</span>
            </button>
          </div>

          {(() => {
            const ledgerItems = [
              {
                labelEn: 'Saved Favorites',
                labelBn: 'প্রিয় খেলোয়াড়',
                value: formatNumber(activity.favoritesCount, lang),
                done: activity.favoritesCount > 0,
                to: '/players',
              },
              {
                labelEn: 'Offline Bios Saved',
                labelBn: 'অফলাইন সংরক্ষণ',
                value: formatNumber(activity.offlineSavedCount, lang),
                done: activity.offlineSavedCount > 0,
                to: '/players',
              },
              {
                labelEn: 'Daily Tiger Solves',
                labelBn: 'দৈনিক সমাধান',
                value: `${formatNumber(activity.dailySolves, lang)} (${formatNumber(activity.dailyBestStreak, lang)}d)`,
                done: activity.dailySolves > 0,
                to: '/daily',
              },
              {
                labelEn: 'Trivia Quiz Best',
                labelBn: 'কুইজ সেরা স্কোর',
                value: `${formatNumber(activity.quizBestPct, lang)}%`,
                done: activity.quizBestPct > 0,
                to: '/quiz',
              },
              {
                labelEn: 'Stat Duel Best Streak',
                labelBn: 'স্ট্যাট ডুয়েল ধারা',
                value: formatNumber(activity.duelBestStreak, lang),
                done: activity.duelBestStreak > 0,
                to: '/games',
              },
              {
                labelEn: 'Debate Arena Verdicts',
                labelBn: 'বিতর্ক মঞ্চের ভোট',
                value: formatNumber(activity.debateVotesCount, lang),
                done: activity.debateVotesCount > 0,
                to: '/debates',
              },
              {
                labelEn: 'Matchday Predictions',
                labelBn: 'ম্যাচডে প্রেডিকশন',
                value: formatNumber(activity.matchdayPredictionsCount, lang),
                done: activity.matchdayPredictionsCount > 0,
                to: '/fixtures',
              },
              {
                labelEn: 'Record Book Ballot',
                labelBn: 'রেকর্ড বুক ভোট',
                value: activity.hasRecordVote
                  ? lang === 'bn'
                    ? 'ভোট দেওয়া হয়েছে'
                    : 'Submitted'
                  : lang === 'bn'
                    ? 'বাকি আছে'
                    : 'Not Yet',
                done: activity.hasRecordVote,
                to: '/records',
              },
            ];
            const completedCount = ledgerItems.filter((i) => i.done).length;
            const visibleItems = ledgerItems.filter((item) => {
              if (ledgerFilter === 'done') return item.done;
              if (ledgerFilter === 'todo') return !item.done;
              return true;
            });
            return (
              <>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5">
                    {(
                      [
                        { id: 'all', en: `All (${ledgerItems.length})`, bn: `সব (${formatNumber(ledgerItems.length, 'bn')})` },
                        { id: 'done', en: `Active (${completedCount})`, bn: `সক্রিয় (${formatNumber(completedCount, 'bn')})` },
                        {
                          id: 'todo',
                          en: `To Try (${ledgerItems.length - completedCount})`,
                          bn: `বাকি (${formatNumber(ledgerItems.length - completedCount, 'bn')})`,
                        },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setLedgerFilter(f.id)}
                        aria-pressed={ledgerFilter === f.id}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer tabular-nums ${
                          ledgerFilter === f.id
                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white'
                            : 'bg-slate-50 dark:bg-[#0d1115] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                        }`}
                      >
                        {lang === 'bn' ? f.bn : f.en}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                    {lang === 'bn'
                      ? `${formatNumber(Math.round((completedCount / ledgerItems.length) * 100), 'bn')}% বিভাগ সক্রিয়`
                      : `${Math.round((completedCount / ledgerItems.length) * 100)}% areas explored`}
                  </span>
                </div>

                {visibleItems.length === 0 ? (
                  <p className="mt-5 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 py-4">
                    {lang === 'bn'
                      ? 'এই ফিল্টারে কোনো কার্যক্রম নেই।'
                      : 'No activity items match this filter.'}
                  </p>
                ) : (
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    {visibleItems.map((item) => (
                      <Link
                        key={item.labelEn}
                        to={item.to}
                        className={`group rounded-xl border p-4 transition-colors ${
                          item.done
                            ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/60 hover:border-flag-500'
                            : 'bg-slate-50 dark:bg-[#0d1115] border-slate-200 dark:border-slate-800 hover:border-flag-500 dark:hover:border-emerald-500'
                        }`}
                      >
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {lang === 'bn' ? item.labelBn : item.labelEn}
                        </div>
                        <div className="mt-1.5 text-xl font-bold tabular-nums text-slate-900 dark:text-white group-hover:text-flag-600 dark:group-hover:text-emerald-400 transition-colors">
                          {item.value}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </>
            );
          })()}
        </section>
      </div>

      {/* Bilingual PNG Tigers Fan Passport Share Modal */}
      <StatCardModal
        mode="passport"
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        passport={passportCardPayload}
      />
    </div>
  );
}
