import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Crown, LayoutGrid, MapPin, Radar } from 'lucide-react';
import { Player } from '../types/player';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber, getLocalizedPlayerName } from '../i18n/translations';
import { getPlayerDivision } from '../services/players';
import {
  computeMilestoneChases,
  computeRecordOvertakes,
  formatEstimatedPaceLine,
  getChaseFormatLabel,
  getChaseMetricLabel,
} from '../utils/recordChase';
import {
  buildDistrictLeaderboard,
  sortRegionLeaderboard,
} from '../utils/hometownXi';
import PlayerAvatar from './PlayerAvatar';

interface HomeFeatureSpotlightProps {
  players: Player[];
}

type SpotlightTab = 'dream-xi' | 'chase' | 'map';

interface QuickPreset {
  id: string;
  labelEn: string;
  labelBn: string;
  mode: 'all-time' | 'odi' | 'women';
  nameEn: string;
  nameBn: string;
  playerIds: string[];
  captainId: string;
  viceCaptainId: string;
}

const QUICK_PRESETS: QuickPreset[] = [
  {
    id: 'golden-era',
    labelEn: 'Golden Era',
    labelBn: 'সোনালী প্রজন্ম',
    mode: 'all-time',
    nameEn: 'Golden Era Tigers XI',
    nameBn: 'সোনালী প্রজন্মের টাইগার একাদশ',
    playerIds: [
      'tamim-iqbal',
      'habibul-bashar',
      'mominul-haque',
      'mohammad-ashraful',
      'shakib-al-hasan',
      'mushfiqur-rahim',
      'mahmudullah-riyad',
      'mehidy-hasan-miraz',
      'mashrafe-mortaza',
      'taijul-islam',
      'mustafizur-rahman',
    ],
    captainId: 'mashrafe-mortaza',
    viceCaptainId: 'shakib-al-hasan',
  },
  {
    id: 'wc-2019',
    labelEn: '2019 WC',
    labelBn: '২০১৯ বিশ্বকাপ',
    mode: 'odi',
    nameEn: '2019 World Cup Heroes XI',
    nameBn: '২০১৯ বিশ্বকাপ হিরোজ একাদশ',
    playerIds: [
      'tamim-iqbal',
      'soumya-sarkar',
      'shakib-al-hasan',
      'mushfiqur-rahim',
      'litton-das',
      'mahmudullah-riyad',
      'mosaddek-hossain',
      'mehidy-hasan-miraz',
      'mashrafe-mortaza',
      'rubel-hossain',
      'mustafizur-rahman',
    ],
    captainId: 'mashrafe-mortaza',
    viceCaptainId: 'shakib-al-hasan',
  },
  {
    id: 'tigresses-power',
    labelEn: 'Tigresses',
    labelBn: 'টাইগ্রেস',
    mode: 'women',
    nameEn: 'Tigresses All-Time XI',
    nameBn: 'টাইগ্রেস সর্বকালের একাদশ',
    playerIds: [
      'shamima-sultana',
      'murshida-khatun',
      'fargana-hoque',
      'nigar-sultana',
      'sharmin-akhter',
      'rumana-ahmed',
      'salma-khatun',
      'ritu-moni',
      'nahida-akter',
      'jahanara-alam',
      'marufa-akter',
    ],
    captainId: 'nigar-sultana',
    viceCaptainId: 'salma-khatun',
  },
];

function buildPresetUrl(preset: QuickPreset, lang: 'en' | 'bn'): string {
  const params = new URLSearchParams({
    xi: preset.mode,
    p: preset.playerIds.join(','),
    c: preset.captainId,
    vc: preset.viceCaptainId,
    name: lang === 'bn' ? preset.nameBn : preset.nameEn,
  });
  return `/fanzone?${params.toString()}#dream-xi`;
}

// Formation dot coordinates for the compact stadium pitch preview (4-3-4 layout)
const FORMATION_DOTS: Array<{ x: number; y: number; captain?: boolean; vc?: boolean }> = [
  // Openers / Top order
  { x: 24, y: 24 },
  { x: 42, y: 18 },
  { x: 58, y: 18 },
  { x: 76, y: 24 },
  // Middle / All-rounders
  { x: 28, y: 50, vc: true },
  { x: 50, y: 46 },
  { x: 72, y: 50 },
  // Bowlers
  { x: 20, y: 74 },
  { x: 40, y: 80, captain: true },
  { x: 60, y: 80 },
  { x: 80, y: 74 },
];

export default function HomeFeatureSpotlight({ players }: HomeFeatureSpotlightProps) {
  const { lang } = useLanguage();
  const [activeTab, setActiveTab] = useState<SpotlightTab>('dream-xi');

  const { topMilestone, topOvertake, totalActiveChases, topDistricts, totalDistricts } =
    useMemo(() => {
      const milestoneChases = computeMilestoneChases(players);
      const overtakes = computeRecordOvertakes(players);
      const districtRows = buildDistrictLeaderboard(players);
      const sortedDistricts = sortRegionLeaderboard(districtRows, 'players');

      return {
        topMilestone: milestoneChases[0] || null,
        topOvertake: overtakes[0] || null,
        totalActiveChases: milestoneChases.length + overtakes.length,
        topDistricts: sortedDistricts.slice(0, 5),
        totalDistricts: districtRows.length,
      };
    }, [players]);

  const maxDistrictCount = topDistricts[0]?.playerCount || 1;

  const tabs: Array<{ id: SpotlightTab; labelEn: string; labelBn: string; icon: React.ReactNode }> = [
    {
      id: 'dream-xi',
      labelEn: 'Dream XI',
      labelBn: 'ড্রিম XI',
      icon: <LayoutGrid className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'chase',
      labelEn: 'Chase',
      labelBn: 'রেকর্ড চেজ',
      icon: <Radar className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'map',
      labelEn: 'Map & XI',
      labelBn: 'ম্যাপ ও XI',
      icon: <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
  ];

  const milestonePace = topMilestone
    ? formatEstimatedPaceLine(
        topMilestone.metric,
        topMilestone.format,
        topMilestone.ratePerMatch,
        topMilestone.estMatches,
        lang
      )
    : null;

  return (
    <section
      aria-label={
        lang === 'bn'
          ? 'জনপ্রিয় ইন্টারঅ্যাক্টিভ ফিচারসমূহ'
          : 'Interactive tools spotlight'
      }
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6 md:pb-10"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4 md:mb-6">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight">
            {lang === 'bn' ? (
              <>
                ইন্টারেক্টিভ <span className="text-flag-500 dark:text-emerald-400">এক্সপ্লোর</span>
              </>
            ) : (
              <>
                Interactive <span className="text-flag-500 dark:text-emerald-400">Explore</span>
              </>
            )}
          </h2>
          <p className="text-sm text-gray-600 dark:text-slate-400 font-medium mt-1">
            {lang === 'bn'
              ? 'নিজের একাদশ সাজান, আসন্ন রেকর্ড দেখুন ও জেলার মানচিত্র ঘুরুন'
              : 'Build your XI, track live record chases, and explore every district'}
          </p>
        </div>
      </div>

      {/* Mobile Tab Switcher (keeps mobile height compact above Featured Players) */}
      <div
        role="tablist"
        aria-label={lang === 'bn' ? 'ফিচার নির্বাচন করুন' : 'Select feature spotlight'}
        className="grid grid-cols-3 gap-1.5 p-1 mb-4 rounded-xl bg-gray-100 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700/70 lg:hidden"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[42px] px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-white dark:bg-slate-900 text-flag-600 dark:text-emerald-400 shadow-xs'
                  : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.icon}
              <span>{lang === 'bn' ? tab.labelBn : tab.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* 3-Column Grid on Desktop / Active Tab Panel on Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Card 1: Dream XI Pitch Builder */}
        <article
          className={`flex-col h-full rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-5 shadow-xs hover:border-flag-500/40 dark:hover:border-emerald-500/40 transition-colors ${
            activeTab === 'dream-xi' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="flex items-start gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-flag-500/10 dark:bg-emerald-500/15 text-flag-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <LayoutGrid className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-extrabold text-gray-900 dark:text-slate-100 leading-tight">
                {lang === 'bn' ? 'ড্রিম XI পিচ বিল্ডার' : 'Dream XI Pitch Builder'}
              </h3>
              <p className="text-xs text-gray-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                {lang === 'bn'
                  ? 'মাঠে খেলোয়াড় সাজান · ক্যাপ্টেন বাছুন · স্টোরি পোস্টার শেয়ার করুন'
                  : 'Pick your 11 on the oval · Set C/VC · Share a 9:16 story poster'}
              </p>
            </div>
          </div>

          {/* Compact Atmospheric Stadium Oval Preview */}
          <Link
            to="/fanzone#dream-xi"
            className="group relative block w-full h-36 rounded-xl overflow-hidden mb-4 border border-emerald-900/20 dark:border-emerald-500/20 bg-[radial-gradient(circle_at_center,#0e8a5c_0%,#096945_58%,#064a31_100%)] focus:outline-none focus:ring-2 focus:ring-flag-500"
            aria-label={
              lang === 'bn'
                ? 'ড্রিম XI পিচ বিল্ডার খুলুন'
                : 'Open Dream XI Pitch Builder'
            }
          >
            {/* Subtle mowed grass rings */}
            <div className="absolute inset-2 rounded-[50%] border border-white/25" />
            <div className="absolute inset-x-[22%] inset-y-[18%] rounded-[50%] border border-dashed border-white/25" />
            {/* Center 22-yard strip */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-14 rounded-xs bg-[#d8c196]/85 border border-white/30" />

            {/* 11 formation markers */}
            {FORMATION_DOTS.map((dot, idx) => (
              <span
                key={idx}
                style={{ left: `${dot.x}%`, top: `${dot.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full transition-transform duration-300 group-hover:scale-110 ${
                  dot.captain
                    ? 'w-6 h-6 bg-amber-400 text-slate-950 font-black text-[9px] ring-2 ring-white shadow-sm'
                    : dot.vc
                      ? 'w-5 h-5 bg-white text-emerald-900 font-black text-[8px] ring-2 ring-amber-300 shadow-sm'
                      : 'w-3.5 h-3.5 bg-white/90 ring-2 ring-emerald-900/40 shadow-xs'
                }`}
              >
                {dot.captain ? 'C' : dot.vc ? 'V' : ''}
              </span>
            ))}

            <span className="absolute bottom-2 right-2.5 text-[10px] font-bold uppercase tracking-wider text-white/90">
              {lang === 'bn' ? '৪-৩-৪ · ১১ জন' : '4-3-4 · 11 Players'}
            </span>
          </Link>

          {/* One-Tap Quick Load Presets */}
          <div className="mb-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-2">
              {lang === 'bn' ? 'এক ট্যাপে শুরু করুন' : 'Quick load a preset'}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {QUICK_PRESETS.map((preset) => (
                <Link
                  key={preset.id}
                  to={buildPresetUrl(preset, lang)}
                  className="min-h-[40px] px-2 rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/70 hover:bg-flag-500/10 dark:hover:bg-emerald-500/15 hover:border-flag-500/40 dark:hover:border-emerald-400/40 text-xs font-bold text-gray-800 dark:text-slate-200 hover:text-flag-700 dark:hover:text-emerald-300 flex items-center justify-center text-center transition-colors"
                >
                  {lang === 'bn' ? preset.labelBn : preset.labelEn}
                </Link>
              ))}
            </div>
          </div>

          <Link
            to="/fanzone#dream-xi"
            className="mt-auto min-h-[44px] w-full rounded-xl bg-flag-500 hover:bg-flag-600 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <span>{lang === 'bn' ? 'পিচ বিল্ডার খুলুন' : 'Open Pitch Builder'}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Link>
        </article>

        {/* Card 2: Live Record Chase Tracker */}
        <article
          className={`flex-col h-full rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-5 shadow-xs hover:border-flag-500/40 dark:hover:border-emerald-500/40 transition-colors ${
            activeTab === 'chase' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="flex items-start gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Radar className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-extrabold text-gray-900 dark:text-slate-100 leading-tight">
                {lang === 'bn' ? 'রেকর্ড চেজ ট্র্যাকার' : 'Record Chase Tracker'}
              </h3>
              <p className="text-xs text-gray-600 dark:text-slate-400 mt-0.5 tabular-nums">
                {totalActiveChases > 0
                  ? lang === 'bn'
                    ? `${formatNumber(totalActiveChases, 'bn')}টি সক্রিয় মাইলফলক ও র‍্যাঙ্ক লড়াই`
                    : `${formatNumber(totalActiveChases, 'en')} active milestones & rank chases`
                  : lang === 'bn'
                    ? 'মাইলফলক ও শীর্ষ র‍্যাঙ্কের লড়াই'
                    : 'Live milestones & rank overtakes'}
              </p>
            </div>
          </div>

          {topMilestone ? (
            <div className="flex flex-col flex-1 gap-3 mb-4">
              {/* #1 Closest Milestone Highlight */}
              <div className="rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200/80 dark:border-slate-700/70 p-3.5">
                <div className="flex items-center gap-3 mb-3">
                  <PlayerAvatar
                    name={getLocalizedPlayerName(topMilestone.player, lang)}
                    imageUrl={topMilestone.player.imageUrl}
                    division={getPlayerDivision(topMilestone.player)}
                    size="sm"
                    className="shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/player/${topMilestone.player.id}`}
                      className="block text-sm font-extrabold text-gray-900 dark:text-slate-100 hover:text-flag-600 dark:hover:text-emerald-400 truncate"
                    >
                      {getLocalizedPlayerName(topMilestone.player, lang)}
                    </Link>
                    <p className="text-xs text-gray-600 dark:text-slate-400 truncate">
                      {getChaseFormatLabel(topMilestone.format, lang)} ·{' '}
                      {getChaseMetricLabel(topMilestone.metric, lang)}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <span className="text-sm font-black text-flag-600 dark:text-emerald-400">
                      {formatNumber(topMilestone.progressPct, lang)}%
                    </span>
                  </div>
                </div>

                <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-slate-700 overflow-hidden mb-2.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-flag-500 to-emerald-400 transition-all duration-500"
                    style={{ width: `${Math.max(8, topMilestone.progressPct)}%` }}
                  />
                </div>

                <div className="flex items-baseline justify-between gap-2 text-xs tabular-nums">
                  <span className="font-bold text-gray-900 dark:text-slate-100">
                    {formatNumber(topMilestone.current, lang)} /{' '}
                    {formatNumber(topMilestone.target, lang)}
                  </span>
                  <span className="font-bold text-amber-700 dark:text-amber-300">
                    {lang === 'bn'
                      ? `আর ${formatNumber(topMilestone.remaining, 'bn')} বাকি`
                      : `${formatNumber(topMilestone.remaining, 'en')} to go`}
                  </span>
                </div>

                {milestonePace && (
                  <p className="text-[11px] text-gray-600 dark:text-slate-400 mt-1.5 leading-snug">
                    {milestonePace}
                  </p>
                )}
              </div>

              {/* #1 Overtake Teaser */}
              {topOvertake && (
                <Link
                  to="/records"
                  className="group rounded-xl border border-gray-200 dark:border-slate-800 hover:border-amber-500/40 dark:hover:border-amber-400/40 px-3.5 py-2.5 flex items-center gap-2.5 transition-colors"
                >
                  <Crown
                    className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-gray-900 dark:text-slate-100 truncate">
                      {getLocalizedPlayerName(topOvertake.chaser, lang)}{' '}
                      <span className="font-medium text-gray-500 dark:text-slate-400">
                        {lang === 'bn' ? 'ছাড়াতে চান' : 'chasing'}
                      </span>{' '}
                      {getLocalizedPlayerName(topOvertake.targetPlayer, lang)}
                    </p>
                    <p className="text-[11px] text-gray-600 dark:text-slate-400 tabular-nums truncate">
                      {getChaseFormatLabel(topOvertake.format, lang)} ·{' '}
                      {getChaseMetricLabel(topOvertake.metric, lang)} ·{' '}
                      {lang === 'bn'
                        ? `আর ${formatNumber(topOvertake.gapToOvertake, 'bn')} দরকার`
                        : `${formatNumber(topOvertake.gapToOvertake, 'en')} behind`}
                    </p>
                  </div>
                  <ArrowRight
                    className="w-3.5 h-3.5 text-gray-400 group-hover:text-amber-600 dark:group-hover:text-amber-400 shrink-0 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              )}
            </div>
          ) : (
            <div className="flex-1 rounded-xl bg-gray-50 dark:bg-slate-800/50 border border-dashed border-gray-200 dark:border-slate-700 p-6 flex items-center justify-center text-center text-xs text-gray-500 dark:text-slate-400 mb-4">
              {lang === 'bn'
                ? 'সক্রিয় রেকর্ড চেজ লোড হচ্ছে...'
                : 'Loading live record chases...'}
            </div>
          )}

          <Link
            to="/records"
            className="mt-auto min-h-[44px] w-full rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 text-sm font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <span>{lang === 'bn' ? 'সব রেকর্ড চেজ দেখুন' : 'Explore All Chases'}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Link>
        </article>

        {/* Card 3: Districts Map & Hometown XI */}
        <article
          className={`flex-col h-full rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 p-5 shadow-xs hover:border-flag-500/40 dark:hover:border-emerald-500/40 transition-colors ${
            activeTab === 'map' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="flex items-start gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 dark:bg-teal-400/15 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-extrabold text-gray-900 dark:text-slate-100 leading-tight">
                {lang === 'bn' ? 'জেলা ম্যাপ ও সেরা XI' : 'Districts & Hometown XI'}
              </h3>
              <p className="text-xs text-gray-600 dark:text-slate-400 mt-0.5 tabular-nums">
                {totalDistricts > 0
                  ? lang === 'bn'
                    ? `${formatNumber(totalDistricts, 'bn')}টি জেলার ক্রিকেটার ও বিভাগীয় লিডারবোর্ড`
                    : `${formatNumber(totalDistricts, 'en')} districts mapped · Instant Hometown XI`
                  : lang === 'bn'
                    ? 'আপনার জেলার সেরা একাদশ দেখুন'
                    : 'Find your district’s all-time XI'}
              </p>
            </div>
          </div>

          {topDistricts.length > 0 ? (
            <div className="flex-1 flex flex-col gap-1.5 mb-4">
              {topDistricts.map((row, idx) => {
                const widthPct = Math.max(10, Math.round((row.playerCount / maxDistrictCount) * 100));
                return (
                  <Link
                    key={row.id}
                    to={`/districts/${encodeURIComponent(row.id)}`}
                    className="group min-h-[42px] px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800/60 hover:bg-flag-500/10 dark:hover:bg-emerald-500/15 border border-gray-200/70 dark:border-slate-700/60 hover:border-flag-500/40 dark:hover:border-emerald-400/40 flex items-center gap-3 transition-colors"
                  >
                    <span className="w-5 text-xs font-black text-gray-400 dark:text-slate-500 tabular-nums shrink-0">
                      {formatNumber(idx + 1, lang)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2 mb-1">
                        <span className="text-sm font-bold text-gray-900 dark:text-slate-100 group-hover:text-flag-700 dark:group-hover:text-emerald-300 truncate">
                          {lang === 'bn' ? row.nameBn : row.nameEn}
                        </span>
                        <span className="text-xs font-bold text-gray-600 dark:text-slate-300 tabular-nums shrink-0">
                          {formatNumber(row.playerCount, lang)}{' '}
                          <span className="font-normal text-gray-500 dark:text-slate-400">
                            {lang === 'bn' ? 'জন' : 'stars'}
                          </span>
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-gray-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-flag-500 dark:bg-emerald-400 transition-all duration-500"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="flex-1 rounded-xl bg-gray-50 dark:bg-slate-800/50 border border-dashed border-gray-200 dark:border-slate-700 p-6 flex items-center justify-center text-center text-xs text-gray-500 dark:text-slate-400 mb-4">
              {lang === 'bn'
                ? 'জেলার তালিকা লোড হচ্ছে...'
                : 'Loading district leaderboard...'}
            </div>
          )}

          <Link
            to="/districts"
            className="mt-auto min-h-[44px] w-full rounded-xl border-2 border-flag-500 dark:border-emerald-500 text-flag-700 dark:text-emerald-300 hover:bg-flag-500 hover:text-white dark:hover:bg-emerald-600 dark:hover:text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <span>{lang === 'bn' ? 'ম্যাপ ও সেরা XI খুলুন' : 'Open Map & Hometown XI'}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Link>
        </article>
      </div>
    </section>
  );
}
