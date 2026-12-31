import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  BookMarked,
  Building2,
  Calendar,
  Check,
  Crown,
  Gamepad2,
  History,
  LayoutGrid,
  Pause,
  Pin,
  Radio,
  RotateCcw,
  Scale,
  ScrollText,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trash2,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useRadio } from '../contexts/RadioContext';
import { formatNumber } from '../i18n/translations';
import {
  MATCHDAY_PREFS_EVENT,
  MAX_PINNED_HUBS,
  QUICK_HUB_CATALOG,
  RecentVisit,
  clearRecentVisits,
  loadPinnedHubIds,
  loadRecentVisits,
  resetPinnedHubIds,
  savePinnedHubIds,
} from '../services/recentVisits';

const HUB_ICONS: Record<
  string,
  React.ComponentType<{ className?: string; 'aria-hidden'?: React.AriaAttributes['aria-hidden'] }>
> = {
  fixtures: Calendar,
  predictor: Zap,
  daily: Sparkles,
  quiz: Gamepad2,
  records: BookMarked,
  compare: Scale,
  matches: ScrollText,
  rivalries: Swords,
  venues: Building2,
  fanzone: LayoutGrid,
  tigresses: Crown,
  passport: BadgeCheck,
};

function getKindBadge(kind: RecentVisit['kind'], lang: 'en' | 'bn'): string {
  switch (kind) {
    case 'player':
      return lang === 'bn' ? 'খেলোয়াড়' : 'Player';
    case 'rivalry':
      return lang === 'bn' ? 'লড়াই' : 'H2H';
    case 'match':
      return lang === 'bn' ? 'ম্যাচ' : 'Match';
    case 'district':
      return lang === 'bn' ? 'জেলা' : 'District';
    case 'era':
      return lang === 'bn' ? 'যুগ' : 'Era';
    default:
      return lang === 'bn' ? 'হাব' : 'Hub';
  }
}

export default function MatchdayQuickHub() {
  const { lang } = useLanguage();
  const { isOpen: radioOpen, isPlaying: radioPlaying, openDefaultBulletin } = useRadio();

  const [pinnedIds, setPinnedIds] = useState<string[]>(() => loadPinnedHubIds());
  const [recentVisits, setRecentVisits] = useState<RecentVisit[]>(() => loadRecentVisits());
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    const sync = () => {
      setPinnedIds(loadPinnedHubIds());
      setRecentVisits(loadRecentVisits());
    };
    window.addEventListener(MATCHDAY_PREFS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(MATCHDAY_PREFS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const pinnedItems = useMemo(() => {
    const byId = new Map(QUICK_HUB_CATALOG.map((item) => [item.id, item]));
    return pinnedIds
      .map((id) => byId.get(id))
      .filter((item): item is (typeof QUICK_HUB_CATALOG)[number] => Boolean(item));
  }, [pinnedIds]);

  const handleTogglePin = (id: string) => {
    const exists = pinnedIds.includes(id);
    if (exists) {
      if (pinnedIds.length <= 1) return;
      setPinnedIds(savePinnedHubIds(pinnedIds.filter((x) => x !== id)));
      return;
    }
    if (pinnedIds.length >= MAX_PINNED_HUBS) {
      // Swap out the oldest pinned item so mobile users never hit a dead click
      setPinnedIds(savePinnedHubIds([...pinnedIds.slice(1), id]));
      return;
    }
    setPinnedIds(savePinnedHubIds([...pinnedIds, id]));
  };

  const handleReset = () => {
    setPinnedIds(resetPinnedHubIds());
  };

  const handleClearHistory = () => {
    clearRecentVisits();
    setRecentVisits([]);
  };

  const handleScrollToCalculator = () => {
    const el = document.getElementById('matchday-tools');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const isOnAir = radioOpen && radioPlaying;

  return (
    <section
      aria-labelledby="matchday-quick-hub-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 md:pb-10"
    >
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-gray-200/90 dark:border-slate-800 shadow-xs p-4 sm:p-5 space-y-4">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="matchday-quick-hub-heading"
              className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight flex items-center gap-2"
            >
              <Pin
                className="w-4 h-4 text-flag-600 dark:text-emerald-400 shrink-0"
                aria-hidden="true"
              />
              <span>
                {lang === 'bn' ? 'ম্যাচডে কুইক হাব' : 'Matchday Quick Hub'}
              </span>
            </h2>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
              {isEditing
                ? lang === 'bn'
                  ? `সর্বোচ্চ ${formatNumber(MAX_PINNED_HUBS, 'bn')}টি প্রিয় বিভাগ পিন করুন (এই ডিভাইসে সংরক্ষিত)`
                  : `Pin up to ${MAX_PINNED_HUBS} favorite shortcuts (saved on this device)`
                : lang === 'bn'
                  ? 'আপনার প্রিয় হাব, লাইভ রেডিও ও দ্রুত রান-রেট টুল এক জায়গায়'
                  : 'Your pinned shortcuts, live radio, and instant matchday tools'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* One-tap Live Radio Toggle */}
            <button
              type="button"
              onClick={openDefaultBulletin}
              className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                isOnAir
                  ? 'bg-flag-red-600 hover:bg-flag-red-700 text-white shadow-xs'
                  : 'bg-flag-50 dark:bg-emerald-950/60 hover:bg-flag-100 dark:hover:bg-emerald-900/60 text-flag-700 dark:text-emerald-300 border border-flag-200 dark:border-emerald-800/70'
              }`}
            >
              {isOnAir ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-white shrink-0" aria-hidden="true" />
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'রেডিও চলছে' : 'On Air'}</span>
                </>
              ) : (
                <>
                  <Radio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'লাইভ রেডিও' : 'Live Radio'}</span>
                </>
              )}
            </button>

            {/* Jump to Run Rate Calculator */}
            <button
              type="button"
              onClick={handleScrollToCalculator}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-xs font-bold text-gray-800 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <span>{lang === 'bn' ? 'রান-রেট টুল' : 'RRR Tool'}</span>
            </button>

            {/* Customize Pins Toggle */}
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              aria-expanded={isEditing}
              className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap border ${
                isEditing
                  ? 'bg-flag-600 hover:bg-flag-700 text-white border-flag-600'
                  : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 hover:border-flag-500 dark:hover:border-emerald-500'
              }`}
            >
              {isEditing ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'সম্পন্ন' : 'Done'}</span>
                </>
              ) : (
                <>
                  <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'সাজান' : 'Pin'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Pinned Shortcuts Grid / Editor */}
        {isEditing ? (
          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {QUICK_HUB_CATALOG.map((hub) => {
                const Icon = HUB_ICONS[hub.id] || Pin;
                const active = pinnedIds.includes(hub.id);
                return (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() => handleTogglePin(hub.id)}
                    aria-pressed={active}
                    className={`min-h-[54px] px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      active
                        ? 'bg-flag-50 dark:bg-emerald-950/60 border-flag-500 dark:border-emerald-500 text-flag-900 dark:text-emerald-100'
                        : 'bg-gray-50 dark:bg-slate-800/50 border-gray-200 dark:border-slate-700/80 text-gray-700 dark:text-slate-300 hover:border-gray-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active
                            ? 'text-flag-600 dark:text-emerald-400'
                            : 'text-gray-400 dark:text-slate-500'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-extrabold truncate">
                        {lang === 'bn' ? hub.labelBn : hub.labelEn}
                      </span>
                    </span>
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                        active
                          ? 'bg-flag-600 dark:bg-emerald-500 border-flag-600 dark:border-emerald-500 text-white'
                          : 'border-gray-300 dark:border-slate-600'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <p className="text-[11px] font-medium text-gray-500 dark:text-slate-400 tabular-nums">
                {lang === 'bn'
                  ? `${formatNumber(pinnedIds.length, 'bn')}/${formatNumber(MAX_PINNED_HUBS, 'bn')}টি পিন করা আছে`
                  : `${pinnedIds.length} of ${MAX_PINNED_HUBS} pinned`}
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-gray-600 dark:text-slate-400 hover:text-flag-700 dark:hover:text-emerald-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{lang === 'bn' ? 'ডিফল্টে ফিরুন' : 'Reset defaults'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {pinnedItems.map((hub) => {
              const Icon = HUB_ICONS[hub.id] || Pin;
              return (
                <Link
                  key={hub.id}
                  to={hub.to}
                  className="group min-h-[60px] px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/60 hover:bg-flag-50 dark:hover:bg-emerald-950/50 border border-gray-200/80 dark:border-slate-700/70 hover:border-flag-500/50 dark:hover:border-emerald-500/50 flex items-center gap-2.5 transition-all"
                >
                  <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-700 text-flag-600 dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-gray-900 dark:text-slate-100 group-hover:text-flag-700 dark:group-hover:text-emerald-300 truncate leading-tight">
                      {lang === 'bn' ? hub.labelBn : hub.labelEn}
                    </p>
                    <p className="text-[10px] font-medium text-gray-500 dark:text-slate-400 truncate mt-0.5">
                      {lang === 'bn' ? hub.subBn : hub.subEn}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Continue Exploring (Recently Visited) */}
        {recentVisits.length > 0 && (
          <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="flex items-center justify-between sm:justify-start gap-2 shrink-0">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-gray-500 dark:text-slate-400">
                <History className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{lang === 'bn' ? 'সাম্প্রতিক' : 'Recent'}</span>
              </span>
              <button
                type="button"
                onClick={handleClearHistory}
                aria-label={lang === 'bn' ? 'সাম্প্রতিক ইতিহাস মুছুন' : 'Clear recent history'}
                className="sm:hidden inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold text-gray-500 hover:text-flag-red-600 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" aria-hidden="true" />
                <span>{lang === 'bn' ? 'মুছুন' : 'Clear'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 flex-1 min-w-0">
              {recentVisits.map((visit) => (
                <Link
                  key={visit.path}
                  to={visit.path}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-lg bg-white dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-500 text-xs font-bold text-gray-700 dark:text-slate-200 hover:text-flag-700 dark:hover:text-emerald-300 whitespace-nowrap shrink-0 transition-colors"
                >
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-flag-600 dark:text-emerald-400">
                    {getKindBadge(visit.kind, lang)}
                  </span>
                  <span className="text-gray-300 dark:text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="truncate max-w-[150px]">
                    {lang === 'bn' ? visit.labelBn : visit.labelEn}
                  </span>
                </Link>
              ))}
            </div>

            <button
              type="button"
              onClick={handleClearHistory}
              aria-label={lang === 'bn' ? 'সাম্প্রতিক ইতিহাস মুছুন' : 'Clear recent history'}
              title={lang === 'bn' ? 'ইতিহাস মুছুন' : 'Clear recent history'}
              className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg text-gray-400 hover:text-flag-red-600 dark:hover:text-rose-400 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
