import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowDownUp,
  Award,
  Calendar,
  ChevronRight,
  ImageDown,
  MapPin,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTrackEvent } from '../hooks/useTrackEvent';
import {
  formatNumber,
  getLocalizedPlayerName,
  translateDistrict,
  translateRole,
} from '../i18n/translations';
import {
  CAP_FORMAT_META,
  CAP_FORMAT_ORDER,
  CAP_WALL_ENTRIES,
  CapFormatKey,
  CapWallEntry,
  formatCapDebutDate,
  getCapsByFormat,
} from '../data/capWall';
import { Player } from '../types/player';
import { CapCertificatePayload } from '../utils/statCardCanvas';
import PlayerAvatar from '../components/PlayerAvatar';
import SEOHead from '../components/SEOHead';
import StatCardModal from '../components/StatCardModal';

type DecadeFilter = 'all' | '1980s' | '1990s' | '2000s' | '2010s' | '2020s';

const DECADE_LABELS: Record<DecadeFilter, { en: string; bn: string }> = {
  all: { en: 'All Eras', bn: 'সব যুগ' },
  '1980s': { en: '1980s', bn: '১৯৮০-এর দশক' },
  '1990s': { en: '1990s', bn: '১৯৯০-এর দশক' },
  '2000s': { en: '2000s', bn: '২০০০-এর দশক' },
  '2010s': { en: '2010s', bn: '২০১০-এর দশক' },
  '2020s': { en: '2020s', bn: '২০২০-এর দশক' },
};

function isValidFormatKey(value: string | null): value is CapFormatKey {
  return Boolean(value && CAP_FORMAT_ORDER.includes(value as CapFormatKey));
}

export default function CapsPage() {
  const { players } = useData();
  const { lang } = useLanguage();
  const { track } = useTrackEvent();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialFormat: CapFormatKey = isValidFormatKey(searchParams.get('format'))
    ? (searchParams.get('format') as CapFormatKey)
    : 'men-test';

  const highlightedCapParam = searchParams.get('cap');
  const highlightedCapNumber = highlightedCapParam ? Number(highlightedCapParam) : null;

  const [activeFormat, setActiveFormat] = useState<CapFormatKey>(initialFormat);
  const [searchQuery, setSearchQuery] = useState('');
  const [decadeFilter, setDecadeFilter] = useState<DecadeFilter>('all');
  const [inauguralOnly, setInauguralOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [selectedCertificate, setSelectedCertificate] = useState<CapCertificatePayload | null>(null);

  // Sync URL format parameter changes (e.g., navigating from a Player Profile)
  useEffect(() => {
    const paramFmt = searchParams.get('format');
    if (isValidFormatKey(paramFmt) && paramFmt !== activeFormat) {
      setActiveFormat(paramFmt);
      setDecadeFilter('all');
      setInauguralOnly(false);
      setSearchQuery('');
    }
  }, [searchParams, activeFormat]);

  // Smooth scroll to highlighted cap plaque when arriving via deep link
  useEffect(() => {
    if (!highlightedCapNumber || Number.isNaN(highlightedCapNumber)) return;
    const targetId = `cap-plaque-${activeFormat}-${highlightedCapNumber}`;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [activeFormat, highlightedCapNumber]);

  const playersById = useMemo(() => {
    const map = new Map<string, Player>();
    players.forEach((p) => map.set(p.id, p));
    return map;
  }, [players]);

  const formatMeta = CAP_FORMAT_META[activeFormat];
  const formatCaps = useMemo(() => getCapsByFormat(activeFormat), [activeFormat]);

  const availableDecades = useMemo<DecadeFilter[]>(() => {
    const seen = new Set<CapWallEntry['decade']>();
    formatCaps.forEach((c) => seen.add(c.decade));
    const ordered: CapWallEntry['decade'][] = ['1980s', '1990s', '2000s', '2010s', '2020s'];
    return ['all', ...ordered.filter((d) => seen.has(d))];
  }, [formatCaps]);

  const inauguralCount = useMemo(
    () => formatCaps.filter((c) => c.inaugural).length,
    [formatCaps]
  );

  const filteredCaps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const cleanNum = q.replace(/^#/, '');

    const list = formatCaps.filter((entry) => {
      if (decadeFilter !== 'all' && entry.decade !== decadeFilter) return false;
      if (inauguralOnly && !entry.inaugural) return false;
      if (!q) return true;

      const capNumStr = String(entry.capNumber);
      const linked = entry.playerId ? playersById.get(entry.playerId) : undefined;
      return (
        capNumStr === cleanNum ||
        `#${capNumStr}`.includes(q) ||
        entry.nameEn.toLowerCase().includes(q) ||
        entry.nameBn.toLowerCase().includes(q) ||
        entry.opponentEn.toLowerCase().includes(q) ||
        entry.opponentBn.toLowerCase().includes(q) ||
        entry.venueEn.toLowerCase().includes(q) ||
        entry.venueBn.toLowerCase().includes(q) ||
        (linked?.fullName.toLowerCase().includes(q) ?? false) ||
        (linked?.district?.toLowerCase().includes(q) ?? false)
      );
    });

    return sortOrder === 'asc' ? list : [...list].reverse();
  }, [formatCaps, decadeFilter, inauguralOnly, searchQuery, sortOrder, playersById]);

  const handleFormatSwitch = (nextFormat: CapFormatKey) => {
    setActiveFormat(nextFormat);
    setDecadeFilter('all');
    setInauguralOnly(false);
    setSearchQuery('');
    setSearchParams({ format: nextFormat }, { replace: true });
    track('cap_wall_format_switch', { format: nextFormat });
  };

  const openCapCertificate = (entry: CapWallEntry) => {
    const meta = CAP_FORMAT_META[entry.formatKey];
    const linked = entry.playerId ? playersById.get(entry.playerId) : undefined;
    const payload: CapCertificatePayload = {
      id: entry.id,
      formatKey: entry.formatKey,
      division: meta.division,
      capNumber: entry.capNumber,
      formatLabelEn: meta.labelEn,
      formatLabelBn: meta.labelBn,
      shortFormatEn: meta.shortLabelEn,
      shortFormatBn: meta.shortLabelBn,
      playerNameEn: linked ? linked.knownAs : entry.nameEn,
      playerNameBn: linked ? getLocalizedPlayerName(linked, 'bn', 'short') : entry.nameBn,
      debutDateFormattedEn: formatCapDebutDate(entry.debutDate, 'en'),
      debutDateFormattedBn: formatCapDebutDate(entry.debutDate, 'bn'),
      opponentEn: entry.opponentEn,
      opponentBn: entry.opponentBn,
      venueEn: entry.venueEn,
      venueBn: entry.venueBn,
      inaugural: entry.inaugural,
      highlightEn: entry.debutHighlightEn,
      highlightBn: entry.debutHighlightBn,
      imageUrl: linked?.imageUrl,
      roleEn: linked?.role,
      roleBn: linked?.role ? translateRole(linked.role, 'bn') : undefined,
    };
    setSelectedCertificate(payload);
    track('cap_certificate_open', {
      format: entry.formatKey,
      cap_number: entry.capNumber,
      player_id: entry.playerId || entry.id,
    });
  };

  const hasActiveFilters =
    searchQuery.trim().length > 0 || decadeFilter !== 'all' || inauguralOnly;

  const clearFilters = () => {
    setSearchQuery('');
    setDecadeFilter('all');
    setInauguralOnly(false);
  };

  const isWomenFormat = formatMeta.division === 'women';

  const seoTitle =
    lang === 'bn'
      ? 'অফিশিয়াল বাংলাদেশ ক্যাপ ওয়াল — টেস্ট, ওয়ানডে ও টি-টোয়েন্টি অভিষেক'
      : 'Official Bangladesh Cap Wall — Test, ODI & T20I International Debuts';
  const seoDesc =
    lang === 'bn'
      ? '১৯৮৬ সালের প্রথম ওয়ানডে, ২০০০ সালের অভিষেক টেস্ট থেকে নারী ও পুরুষ ক্রিকেটের অফিশিয়াল বাংলাদেশ ক্যাপ নম্বর, অভিষেক ম্যাচের তথ্য ও ডাউনলোডযোগ্য ক্যাপ সার্টিফিকেট।'
      : 'Explore Bangladesh’s official international cap numbers across Men’s Test, ODI, T20I and Women’s ODI & T20I cricket with inaugural XIs, debut milestones, and downloadable PNG Cap Certificates.';

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 pb-20">
      <SEOHead title={seoTitle} description={seoDesc} />

      {/* Archival Institutional Hero */}
      <section className="relative bg-flag-600 dark:bg-[#03261d] text-white border-b border-white/10 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-flag-600 via-flag-500 to-flag-600/90 dark:from-[#021d16] dark:via-[#032a20] dark:to-slate-950" />
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 w-96 h-96 rounded-full border border-white/10 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -right-12 -top-12 w-72 h-72 rounded-full border border-flag-gold-400/15 pointer-events-none"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-flag-gold-400">
            {lang === 'bn'
              ? 'বাংলাদেশ আন্তর্জাতিক ক্রিকেট ঐতিহ্য আর্কাইভ'
              : 'Bangladesh International Cricket Heritage Roll'}
          </p>

          <div className="mt-3 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-[1.08]">
                {lang === 'bn' ? (
                  <>
                    অফিশিয়াল বাংলাদেশ{' '}
                    <span className="text-flag-gold-400">ক্যাপ ওয়াল</span>
                  </>
                ) : (
                  <>
                    Official Bangladesh{' '}
                    <span className="text-flag-gold-400">Cap Wall</span>
                  </>
                )}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-white/80 leading-relaxed max-w-2xl">
                {lang === 'bn'
                  ? '১৯৮৬ সালের এশিয়া কাপ অভিষেক ও ২০০০ সালের ঐতিহাসিক টেস্ট থেকে আজ পর্যন্ত—পুরুষ ও নারী দলের প্রতিটি আন্তর্জাতিক ক্যাপ নম্বর, অভিষেক একাদশ ও শেয়ারযোগ্য বাংলা-ইংরেজি ক্যাপ সার্টিফিকেট।'
                  : 'Every milestone international debut from the 1986 Moratuwa ODI pioneers and 2000 Inaugural Test XI to the modern Tigers and Tigresses—with downloadable bilingual PNG Cap Certificates.'}
              </p>
            </div>

            {/* Archival Ledger KPI Strip */}
            <div className="grid grid-cols-3 gap-4 sm:gap-6 border-t lg:border-t-0 lg:border-l border-white/15 pt-4 lg:pt-0 lg:pl-8 shrink-0">
              <div>
                <p className="text-2xl sm:text-3xl font-black tabular-nums text-flag-gold-400">
                  {formatNumber(5, lang)}
                </p>
                <p className="text-[11px] font-bold uppercase tracking-wider text-white/70 mt-0.5">
                  {lang === 'bn' ? 'আন্তর্জাতিক লেজার' : 'Cap Ledgers'}
                </p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-black tabular-nums text-white">
                  {formatNumber(CAP_WALL_ENTRIES.length, lang)}
                </p>
                <p className="text-[11px] font-bold uppercase tracking-wider text-white/70 mt-0.5">
                  {lang === 'bn' ? 'সংরক্ষিত ক্যাপ' : 'Catalogued Caps'}
                </p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-black tabular-nums text-white">
                  {lang === 'bn' ? '১৯৮৬–বর্তমান' : '1986–Now'}
                </p>
                <p className="text-[11px] font-bold uppercase tracking-wider text-white/70 mt-0.5">
                  {lang === 'bn' ? 'ইতিহাসের ব্যাপ্তি' : 'Archival Span'}
                </p>
              </div>
            </div>
          </div>

          {/* 5 International Format Switcher Tabs */}
          <div
            role="tablist"
            aria-label={lang === 'bn' ? 'ক্যাপ ফরম্যাট নির্বাচন করুন' : 'Select Cap Ledger Format'}
            className="mt-8 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
          >
            {CAP_FORMAT_ORDER.map((fmtKey) => {
              const meta = CAP_FORMAT_META[fmtKey];
              const isActive = activeFormat === fmtKey;
              const isWomenTab = meta.division === 'women';
              const count = CAP_WALL_ENTRIES.filter((e) => e.formatKey === fmtKey).length;

              return (
                <button
                  key={fmtKey}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleFormatSwitch(fmtKey)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
                    isActive
                      ? isWomenTab
                        ? 'bg-rose-600 text-white border-rose-400/70 shadow-sm'
                        : 'bg-flag-gold-400 text-gray-950 border-flag-gold-300 shadow-sm'
                      : 'bg-white/10 hover:bg-white/18 text-white/90 border-white/15'
                  }`}
                >
                  <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? meta.labelBn : meta.labelEn}</span>
                  <span
                    className={`text-[11px] font-black tabular-nums ${
                      isActive
                        ? isWomenTab
                          ? 'text-rose-100'
                          : 'text-gray-900/75'
                        : 'text-white/60'
                    }`}
                  >
                    ({formatNumber(count, lang)})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-6">
        {/* Inaugural Match Heritage Plaque */}
        <section
          aria-labelledby="inaugural-plaque-heading"
          className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 sm:p-6"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5 min-w-0">
              <p
                className={`text-[11px] font-black uppercase tracking-[0.18em] ${
                  isWomenFormat
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-flag-600 dark:text-emerald-400'
                }`}
              >
                {lang === 'bn'
                  ? `অভিষেক ম্যাচ ঐতিহ্য · ${formatMeta.labelBn}`
                  : `Inaugural Match Heritage · ${formatMeta.labelEn}`}
              </p>
              <h2
                id="inaugural-plaque-heading"
                className="text-lg sm:text-xl font-black text-gray-900 dark:text-slate-100"
              >
                {lang === 'bn' ? formatMeta.inauguralMatchBn : formatMeta.inauguralMatchEn}
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-400 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="inline-flex items-center gap-1.5 font-semibold text-gray-800 dark:text-slate-200 tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" aria-hidden="true" />
                  {formatCapDebutDate(formatMeta.inauguralDate, lang)}
                </span>
                <span aria-hidden="true" className="text-gray-300 dark:text-slate-700">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" aria-hidden="true" />
                  {lang === 'bn' ? formatMeta.inauguralVenueBn : formatMeta.inauguralVenueEn}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:gap-6 shrink-0 border-t lg:border-t-0 pt-4 lg:pt-0 border-gray-100 dark:border-slate-800">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500">
                  {lang === 'bn' ? 'মোট প্রদত্ত ক্যাপ' : 'Total Caps Awarded'}
                </p>
                <p className="text-xl font-black tabular-nums text-gray-900 dark:text-slate-100">
                  {formatNumber(formatMeta.totalCapsAwarded, lang)}+
                </p>
              </div>
              <div className="h-8 w-px bg-gray-200 dark:bg-slate-800 hidden sm:block" aria-hidden="true" />
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500">
                  {lang === 'bn' ? 'অভিষেক একাদশ' : 'Inaugural XI'}
                </p>
                <p className="text-xl font-black tabular-nums text-gray-900 dark:text-slate-100">
                  {formatNumber(inauguralCount, lang)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInauguralOnly((prev) => !prev)}
                aria-pressed={inauguralOnly}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  inauguralOnly
                    ? isWomenFormat
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-flag-600 text-white border-flag-600'
                    : 'bg-gray-50 dark:bg-slate-800 text-gray-800 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-400'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {inauguralOnly
                    ? lang === 'bn'
                      ? 'অভিষেক একাদশ দেখানো হচ্ছে'
                      : 'Showing Inaugural XI'
                    : lang === 'bn'
                      ? 'শুধু অভিষেক একাদশ দেখুন'
                      : 'Filter Inaugural XI'}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Search, Era & Sort Control Strip */}
        <section
          aria-label={lang === 'bn' ? 'ক্যাপ ফিল্টার করুন' : 'Filter Cap Wall'}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-4 flex flex-col gap-4"
        >
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            {/* Search input */}
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-gray-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'খেলোয়াড়ের নাম, ক্যাপ নম্বর (#৪৬), প্রতিপক্ষ বা ভেন্যু খুঁজুন...'
                    : 'Search player name, cap # (e.g. 46), opponent, or venue...'
                }
                aria-label={lang === 'bn' ? 'ক্যাপ খুঁজুন' : 'Search caps'}
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 text-sm text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-flag-500/40 focus:border-flag-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={lang === 'bn' ? 'অনুসন্ধান মুছুন' : 'Clear search'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Sort direction toggle */}
            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-700 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowDownUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {sortOrder === 'asc'
                  ? lang === 'bn'
                    ? 'ক্রম: #১ → সাম্প্রতিক'
                    : 'Order: Cap #1 → Latest'
                  : lang === 'bn'
                    ? 'ক্রম: সাম্প্রতিক → #১'
                    : 'Order: Latest → Cap #1'}
              </span>
            </button>
          </div>

          {/* Era selector row + result counter */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-gray-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5">
              {availableDecades.map((dec) => {
                const active = decadeFilter === dec;
                return (
                  <button
                    key={dec}
                    type="button"
                    onClick={() => setDecadeFilter(dec)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 border-gray-900 dark:border-slate-100'
                        : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-400 dark:hover:border-slate-500'
                    }`}
                  >
                    {lang === 'bn' ? DECADE_LABELS[dec].bn : DECADE_LABELS[dec].en}
                  </button>
                );
              })}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-2.5 py-1.5 text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  {lang === 'bn' ? 'রিসেট করুন' : 'Reset filters'}
                </button>
              )}
            </div>

            <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 tabular-nums">
              {lang === 'bn'
                ? `${formatNumber(filteredCaps.length, 'bn')} টি ক্যাপ প্রদর্শিত হচ্ছে`
                : `Showing ${formatNumber(filteredCaps.length, 'en')} caps`}
            </p>
          </div>
        </section>

        {/* Chronological Cap Wall Plaques Grid */}
        {filteredCaps.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-12 text-center">
            <Users className="w-10 h-10 text-gray-300 dark:text-slate-700 mx-auto mb-3" aria-hidden="true" />
            <h3 className="text-base font-bold text-gray-900 dark:text-slate-100">
              {lang === 'bn' ? 'কোনো ক্যাপ খুঁজে পাওয়া যায়নি' : 'No matching caps found'}
            </h3>
            <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
              {lang === 'bn'
                ? 'অন্য নাম, ক্যাপ নম্বর বা যুগ নির্বাচন করে আবার চেষ্টা করুন।'
                : 'Try adjusting your search query, era filter, or switching cap ledgers.'}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 px-4 py-2 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              {lang === 'bn' ? 'সব ক্যাপ দেখুন' : 'Show all caps'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredCaps.map((entry) => {
              const linked = entry.playerId ? playersById.get(entry.playerId) : undefined;
              const isHighlighted =
                highlightedCapNumber !== null && entry.capNumber === highlightedCapNumber;
              const playerDisplayName = linked
                ? getLocalizedPlayerName(linked, lang, 'short')
                : lang === 'bn'
                  ? entry.nameBn
                  : entry.nameEn;
              const highlightText =
                lang === 'bn' ? entry.debutHighlightBn : entry.debutHighlightEn;

              return (
                <article
                  key={entry.id}
                  id={`cap-plaque-${entry.formatKey}-${entry.capNumber}`}
                  className={`group bg-white dark:bg-slate-900 rounded-2xl border transition-all flex flex-col justify-between overflow-hidden ${
                    isHighlighted
                      ? isWomenFormat
                        ? 'border-rose-500 ring-2 ring-rose-500/30 dark:ring-rose-400/35 shadow-lg'
                        : 'border-flag-500 ring-2 ring-flag-500/30 dark:ring-emerald-400/35 shadow-lg'
                      : 'border-gray-200 dark:border-slate-800 hover:border-gray-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="p-5 space-y-4">
                    {/* Top Archival Cap Number Header */}
                    <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-gray-100 dark:border-slate-800">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-gray-400 dark:text-slate-500">
                          {lang === 'bn' ? formatMeta.shortLabelBn : formatMeta.shortLabelEn}
                        </p>
                        <p
                          className={`text-3xl font-black tabular-nums leading-none mt-1 ${
                            isWomenFormat
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-flag-600 dark:text-emerald-400'
                          }`}
                        >
                          #{formatNumber(entry.capNumber, lang)}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-xs font-bold text-gray-700 dark:text-slate-300 tabular-nums">
                          {formatCapDebutDate(entry.debutDate, lang)}
                        </p>
                        {entry.inaugural ? (
                          <p className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-flag-gold-400 mt-1">
                            {lang === 'bn' ? 'অভিষেক একাদশ' : 'Inaugural XI'}
                          </p>
                        ) : (
                          <p className="text-[11px] font-medium text-gray-400 dark:text-slate-500 mt-0.5 tabular-nums">
                            {lang === 'bn' ? DECADE_LABELS[entry.decade].bn : entry.decade}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Player Identity Row */}
                    <div className="flex items-center gap-3.5">
                      <PlayerAvatar
                        name={linked?.fullName || entry.nameEn}
                        imageUrl={linked?.imageUrl}
                        size="md"
                        division={formatMeta.division}
                      />
                      <div className="min-w-0 flex-1">
                        {linked ? (
                          <Link
                            to={`/players/${linked.id}`}
                            className="text-base font-black text-gray-900 dark:text-slate-100 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors block truncate"
                          >
                            {playerDisplayName}
                          </Link>
                        ) : (
                          <h3 className="text-base font-black text-gray-900 dark:text-slate-100 truncate">
                            {playerDisplayName}
                          </h3>
                        )}

                        <p className="text-xs text-gray-500 dark:text-slate-400 truncate mt-0.5">
                          {linked
                            ? [
                                translateRole(linked.role, lang),
                                linked.district ? translateDistrict(linked.district, lang) : null,
                              ]
                                .filter(Boolean)
                                .join(' · ')
                            : lang === 'bn'
                              ? formatMeta.labelBn
                              : formatMeta.labelEn}
                        </p>
                      </div>
                    </div>

                    {/* Debut Match Details (unboxed archival metadata) */}
                    <div className="space-y-1 text-xs text-gray-600 dark:text-slate-300">
                      <p className="font-semibold text-gray-800 dark:text-slate-200">
                        {lang === 'bn'
                          ? `অভিষেক প্রতিপক্ষ: বনাম ${entry.opponentBn}`
                          : `Debut vs ${entry.opponentEn}`}
                      </p>
                      <p className="text-gray-500 dark:text-slate-400 truncate">
                        {lang === 'bn' ? entry.venueBn : entry.venueEn}
                      </p>
                    </div>

                    {highlightText && (
                      <p className="text-xs leading-relaxed text-gray-600 dark:text-slate-400 pt-2 border-t border-gray-100 dark:border-slate-800/80">
                        {highlightText}
                      </p>
                    )}
                  </div>

                  {/* Action Footer */}
                  <div className="px-5 py-3 bg-gray-50/80 dark:bg-slate-800/40 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openCapCertificate(entry)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-800 dark:text-slate-200 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ImageDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {lang === 'bn' ? 'ক্যাপ সার্টিফিকেট (PNG)' : 'Cap Certificate'}
                      </span>
                    </button>

                    {linked ? (
                      <Link
                        to={`/players/${linked.id}`}
                        className="inline-flex items-center gap-0.5 text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                      >
                        <span>{lang === 'bn' ? 'প্রোফাইল' : 'Profile'}</span>
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    ) : (
                      <span className="text-[11px] font-medium text-gray-400 dark:text-slate-500">
                        {lang === 'bn' ? 'আর্কাইভ এন্ট্রি' : 'Archival Entry'}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Downloadable Bilingual PNG Cap Certificate Modal */}
      {selectedCertificate && (
        <StatCardModal
          isOpen={Boolean(selectedCertificate)}
          onClose={() => setSelectedCertificate(null)}
          mode="cap"
          cap={selectedCertificate}
        />
      )}
    </div>
  );
}
