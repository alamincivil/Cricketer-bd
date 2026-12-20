import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpDown,
  Award,
  Calendar,
  ExternalLink,
  ImageDown,
  MapPin,
  Scale,
  Search,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import { Player } from '../types/player';
import { classifyTigressRole } from '../data/tigresses';
import { formatNumber } from '../i18n/translations';
import PlayerAvatar from './PlayerAvatar';

type RoleFilter = 'all' | 'batter' | 'bowler' | 'allrounder' | 'keeper';
type FormatLens = 'combined' | 'odi' | 't20i';
type SortKey = 'caps' | 'runs' | 'wickets' | 'name';

interface TigressesSquadExplorerProps {
  players: Player[];
  lang: 'en' | 'bn';
  onOpenTributeCard?: (player: Player) => void;
}

const ROLE_TABS: Array<{ id: RoleFilter; en: string; bn: string }> = [
  { id: 'all', en: 'All', bn: 'সবাই' },
  { id: 'batter', en: 'Batters', bn: 'ব্যাটার' },
  { id: 'bowler', en: 'Bowlers', bn: 'বোলার' },
  { id: 'allrounder', en: 'All-rounders', bn: 'অলরাউন্ডার' },
  { id: 'keeper', en: 'Keepers', bn: 'উইকেটকিপার' },
];

function getRoleAccent(role: string): {
  bar: string;
  label: string;
  en: string;
  bn: string;
} {
  const bucket = classifyTigressRole(role);
  switch (bucket) {
    case 'batter':
      return {
        bar: 'from-flag-600 to-emerald-400',
        label: 'text-flag-600 dark:text-emerald-400',
        en: 'BATTER',
        bn: 'ব্যাটার',
      };
    case 'bowler':
      return {
        bar: 'from-flag-red-600 to-rose-400',
        label: 'text-flag-red-600 dark:text-rose-400',
        en: 'BOWLER',
        bn: 'বোলার',
      };
    case 'allrounder':
      return {
        bar: 'from-amber-500 to-flag-gold-400',
        label: 'text-amber-700 dark:text-flag-gold-400',
        en: 'ALL-ROUNDER',
        bn: 'অলরাউন্ডার',
      };
    default:
      return {
        bar: 'from-teal-600 to-cyan-400',
        label: 'text-teal-700 dark:text-cyan-400',
        en: 'WICKETKEEPER',
        bn: 'উইকেটকিপার',
      };
  }
}

export default function TigressesSquadExplorer({
  players,
  lang,
  onOpenTributeCard,
}: TigressesSquadExplorerProps) {
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [formatLens, setFormatLens] = useState<FormatLens>('combined');
  const [sortBy, setSortBy] = useState<SortKey>('caps');
  const [query, setQuery] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);

  useEffect(() => {
    if (!selectedPlayer) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedPlayer(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [selectedPlayer]);

  const roleCounts = useMemo(() => {
    const counts: Record<RoleFilter, number> = {
      all: players.length,
      batter: 0,
      bowler: 0,
      allrounder: 0,
      keeper: 0,
    };
    for (const p of players) {
      counts[classifyTigressRole(p.role)] += 1;
    }
    return counts;
  }, [players]);

  const filteredPlayers = useMemo(() => {
    const q = query.trim().toLowerCase();

    const matches = players.filter((p) => {
      if (roleFilter !== 'all' && classifyTigressRole(p.role) !== roleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.knownAs.toLowerCase().includes(q) ||
        (p.fullNameBn?.toLowerCase().includes(q) ?? false) ||
        (p.nameBn?.toLowerCase().includes(q) ?? false) ||
        p.district.toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q) ||
        p.eraTags.some((tag) => tag.toLowerCase().includes(q))
      );
    });

    const getCaps = (p: Player) =>
      formatLens === 'odi'
        ? p.statsSummary.odi?.matches ?? 0
        : formatLens === 't20i'
          ? p.statsSummary.t20i?.matches ?? 0
          : (p.statsSummary.odi?.matches ?? 0) + (p.statsSummary.t20i?.matches ?? 0);

    const getRuns = (p: Player) =>
      formatLens === 'odi'
        ? p.statsSummary.odi?.runs ?? 0
        : formatLens === 't20i'
          ? p.statsSummary.t20i?.runs ?? 0
          : (p.statsSummary.odi?.runs ?? 0) + (p.statsSummary.t20i?.runs ?? 0);

    const getWkts = (p: Player) =>
      formatLens === 'odi'
        ? p.statsSummary.odi?.wickets ?? 0
        : formatLens === 't20i'
          ? p.statsSummary.t20i?.wickets ?? 0
          : (p.statsSummary.odi?.wickets ?? 0) + (p.statsSummary.t20i?.wickets ?? 0);

    return [...matches].sort((a, b) => {
      if (sortBy === 'runs') return getRuns(b) - getRuns(a);
      if (sortBy === 'wickets') return getWkts(b) - getWkts(a);
      if (sortBy === 'name') return a.fullName.localeCompare(b.fullName);
      return getCaps(b) - getCaps(a);
    });
  }, [players, roleFilter, formatLens, sortBy, query]);

  const activeFilters = roleFilter !== 'all' || query.trim().length > 0 || formatLens !== 'combined';

  return (
    <section aria-labelledby="tigresses-squad-heading" className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.2em] text-flag-600 dark:text-emerald-400 mb-1 flex items-center gap-1.5">
            <UserRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'bn' ? 'জাতীয় নারী স্কোয়াড ও প্রোফাইল' : 'INTERACTIVE SQUAD & PROFILES'}
            </span>
          </p>
          <h2
            id="tigresses-squad-heading"
            className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white"
          >
            {lang === 'bn'
              ? `বাঘিনী খেলোয়াড় তালিকা (${formatNumber(filteredPlayers.length, lang)})`
              : `Tigresses Squad (${filteredPlayers.length})`}
          </h2>
          <p className="text-sm text-gray-600 dark:text-slate-400 mt-1">
            {lang === 'bn'
              ? 'ব্যাটার, বোলার ও অলরাউন্ডার অনুযায়ী বাছাই করুন এবং কুইক প্রোফাইলে পরিসংখ্যান ও জীবনী দেখুন।'
              : 'Filter by batters, bowlers, all-rounders, and keepers — click Quick Profile to inspect career splits without leaving the hub.'}
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full lg:w-80 shrink-0">
          <Search
            className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'bn' ? 'নাম, জেলা বা ভূমিকা খুঁজুন...' : 'Search name, district, role...'
            }
            aria-label={lang === 'bn' ? 'খেলোয়াড় খুঁজুন' : 'Search Tigresses players'}
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-sm text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-flag-500/40"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={lang === 'bn' ? 'অনুসন্ধান মুছুন' : 'Clear search'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700 dark:hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Role Filter Tabs + Format Lens + Sort */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label={lang === 'bn' ? 'খেলোয়াড় ভূমিকা ফিল্টার' : 'Filter squad by role'}
          className="flex flex-wrap items-center gap-2"
        >
          {ROLE_TABS.map((tab) => {
            const active = roleFilter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setRoleFilter(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-flag-600 text-white border-flag-600 shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-300 border-stone-200 dark:border-slate-800 hover:border-flag-500/60 dark:hover:border-emerald-500/60'
                }`}
              >
                <span>{lang === 'bn' ? tab.bn : tab.en}</span>
                <span
                  className={`text-[11px] font-bold tabular-nums ${
                    active ? 'text-flag-gold-400' : 'text-gray-400 dark:text-slate-500'
                  }`}
                >
                  {formatNumber(roleCounts[tab.id], lang)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Format Lens */}
          <div
            className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800"
            role="group"
            aria-label={lang === 'bn' ? 'ফরম্যাট ভিউ' : 'Stats format view'}
          >
            {(
              [
                { id: 'combined', en: 'Combined', bn: 'মোট' },
                { id: 'odi', en: 'W-ODI', bn: 'ওয়ানডে' },
                { id: 't20i', en: 'W-T20I', bn: 'টি-টোয়েন্টি' },
              ] as const
            ).map((fmt) => (
              <button
                key={fmt.id}
                type="button"
                aria-pressed={formatLens === fmt.id}
                onClick={() => setFormatLens(fmt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  formatLens === fmt.id
                    ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {lang === 'bn' ? fmt.bn : fmt.en}
              </button>
            ))}
          </div>

          {/* Sort Select */}
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 text-xs font-bold text-gray-700 dark:text-slate-300">
            <ArrowUpDown className="w-3.5 h-3.5 text-gray-400 shrink-0" aria-hidden="true" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label={lang === 'bn' ? 'সাজানোর ক্রম' : 'Sort squad'}
              className="bg-transparent focus:outline-none cursor-pointer pr-1 font-bold"
            >
              <option value="caps" className="dark:bg-slate-900">
                {lang === 'bn' ? 'সর্বোচ্চ ম্যাচ' : 'Most Caps'}
              </option>
              <option value="runs" className="dark:bg-slate-900">
                {lang === 'bn' ? 'সর্বোচ্চ রান' : 'Most Runs'}
              </option>
              <option value="wickets" className="dark:bg-slate-900">
                {lang === 'bn' ? 'সর্বোচ্চ উইকেট' : 'Most Wickets'}
              </option>
              <option value="name" className="dark:bg-slate-900">
                {lang === 'bn' ? 'নাম (A–Z)' : 'Name (A–Z)'}
              </option>
            </select>
          </label>

          {activeFilters && (
            <button
              type="button"
              onClick={() => {
                setRoleFilter('all');
                setFormatLens('combined');
                setQuery('');
              }}
              className="text-xs font-extrabold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'bn' ? 'রিসেট' : 'Reset'}
            </button>
          )}
        </div>
      </div>

      {/* Cards Grid */}
      {filteredPlayers.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200 dark:border-slate-800 p-10 text-center">
          <p className="text-base font-bold text-gray-900 dark:text-white mb-2">
            {lang === 'bn'
              ? 'এই ফিল্টারে কোনো বাঘিনী খেলোয়াড় পাওয়া যায়নি।'
              : 'No Tigresses match your current filter.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setRoleFilter('all');
              setQuery('');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs font-bold cursor-pointer"
          >
            {lang === 'bn' ? 'সম্পূর্ণ স্কোয়াড দেখুন' : 'Show Full Squad'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredPlayers.map((p) => {
            const accent = getRoleAccent(p.role);
            const odi = p.statsSummary.odi;
            const t20 = p.statsSummary.t20i;

            const statA =
              formatLens === 'odi'
                ? { val: formatNumber(odi?.matches ?? 0, lang), label: lang === 'bn' ? 'ম্যাচ' : 'Mat' }
                : formatLens === 't20i'
                  ? { val: formatNumber(t20?.matches ?? 0, lang), label: lang === 'bn' ? 'ম্যাচ' : 'Mat' }
                  : {
                      val: formatNumber((odi?.matches ?? 0) + (t20?.matches ?? 0), lang),
                      label: lang === 'bn' ? 'ম্যাচ' : 'Caps',
                    };

            const statB =
              formatLens === 'odi'
                ? {
                    val: formatNumber(odi?.runs ?? 0, lang),
                    label: lang === 'bn' ? 'রান' : 'Runs',
                  }
                : formatLens === 't20i'
                  ? {
                      val: formatNumber(t20?.runs ?? 0, lang),
                      label: lang === 'bn' ? 'রান' : 'Runs',
                    }
                  : {
                      val: formatNumber((odi?.runs ?? 0) + (t20?.runs ?? 0), lang),
                      label: lang === 'bn' ? 'রান' : 'Runs',
                    };

            const statC =
              formatLens === 'odi'
                ? {
                    val:
                      classifyTigressRole(p.role) === 'batter' && odi?.highScore
                        ? odi.highScore
                        : formatNumber(odi?.wickets ?? 0, lang),
                    label:
                      classifyTigressRole(p.role) === 'batter' && odi?.highScore
                        ? lang === 'bn'
                          ? 'সর্বোচ্চ'
                          : 'HS'
                        : lang === 'bn'
                          ? 'উইকেট'
                          : 'Wkts',
                  }
                : formatLens === 't20i'
                  ? {
                      val:
                        classifyTigressRole(p.role) === 'batter' && t20?.highScore
                          ? t20.highScore
                          : formatNumber(t20?.wickets ?? 0, lang),
                      label:
                        classifyTigressRole(p.role) === 'batter' && t20?.highScore
                          ? lang === 'bn'
                            ? 'সর্বোচ্চ'
                            : 'HS'
                          : lang === 'bn'
                            ? 'উইকেট'
                            : 'Wkts',
                    }
                  : {
                      val: formatNumber((odi?.wickets ?? 0) + (t20?.wickets ?? 0), lang),
                      label: lang === 'bn' ? 'উইকেট' : 'Wkts',
                    };

            return (
              <article
                key={p.id}
                className="group bg-white dark:bg-slate-900 rounded-2xl border border-stone-200/80 dark:border-slate-800 hover:border-flag-500/50 dark:hover:border-emerald-400/50 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
              >
                <div className={`h-1 w-full bg-gradient-to-r ${accent.bar}`} aria-hidden="true" />
                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <PlayerAvatar name={p.knownAs} imageUrl={p.imageUrl} size="md" />
                      <div className="min-w-0">
                        <p className={`text-[10px] font-black uppercase tracking-[0.16em] ${accent.label}`}>
                          {lang === 'bn' ? accent.bn : accent.en}
                        </p>
                        <h3 className="text-sm font-black text-gray-900 dark:text-white leading-snug truncate">
                          {lang === 'bn' && p.fullNameBn ? p.fullNameBn : p.fullName}
                        </h3>
                        <p className="text-[11px] text-gray-500 dark:text-slate-400 truncate flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>{p.district}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Format-Responsive Stat Strip */}
                  <div className="grid grid-cols-3 gap-2 py-3 border-y border-stone-100 dark:border-slate-800 text-center my-auto">
                    <div>
                      <div className="text-sm font-black tabular-nums text-gray-900 dark:text-white">
                        {statA.val}
                      </div>
                      <div className="text-[10px] font-bold uppercase text-gray-400 dark:text-slate-500">
                        {statA.label}
                      </div>
                    </div>
                    <div>
                      <div className="text-sm font-black tabular-nums text-flag-600 dark:text-emerald-400">
                        {statB.val}
                      </div>
                      <div className="text-[10px] font-bold uppercase text-gray-400 dark:text-slate-500">
                        {statB.label}
                      </div>
                    </div>
                    <div>
                      <div className="text-sm font-black tabular-nums text-flag-red-600 dark:text-rose-400">
                        {statC.val}
                      </div>
                      <div className="text-[10px] font-bold uppercase text-gray-400 dark:text-slate-500">
                        {statC.label}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPlayer(p)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-slate-800 hover:bg-flag-600 hover:text-white text-gray-800 dark:text-slate-200 text-[11px] font-extrabold transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'কুইক প্রোফাইল' : 'Quick Profile'}</span>
                    </button>

                    <Link
                      to={`/players/${p.id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 hover:border-flag-500/60 dark:hover:border-emerald-400/60 text-gray-700 dark:text-slate-300 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>{lang === 'bn' ? 'বিস্তারিত' : 'Full'}</span>
                      <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Interactive Quick Profile Modal */}
      {selectedPlayer && (() => {
        const p = selectedPlayer;
        const accent = getRoleAccent(p.role);
        const odi = p.statsSummary.odi;
        const t20 = p.statsSummary.t20i;
        const bio = lang === 'bn' && p.bioBn ? p.bioBn : p.bioEn;
        const achievements =
          lang === 'bn' && p.achievementsBn?.length
            ? p.achievementsBn
            : p.achievementsEn ?? [];

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/75 backdrop-blur-xs overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tigress-quick-profile-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedPlayer(null);
            }}
          >
            <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-stone-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden my-auto">
              {/* Modal Header */}
              <div className="relative bg-gradient-to-br from-flag-600 via-[#064331] to-[#2e1019] dark:from-[#03261d] dark:via-[#042f23] dark:to-[#1f0b12] text-white p-6">
                <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${accent.bar}`} aria-hidden="true" />
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <PlayerAvatar name={p.knownAs} imageUrl={p.imageUrl} size="lg" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-black uppercase tracking-[0.2em] text-flag-gold-400">
                        {lang === 'bn' ? accent.bn : accent.en} · {p.formats.join(' · ')}
                      </p>
                      <h3
                        id="tigress-quick-profile-title"
                        className="text-2xl sm:text-3xl font-black tracking-tight truncate mt-0.5"
                      >
                        {lang === 'bn' && p.fullNameBn ? p.fullNameBn : p.fullName}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/80 mt-1.5">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{lang === 'bn' && p.birthPlaceBn ? p.birthPlaceBn : p.district}</span>
                        </span>
                        {p.dob && (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{p.dob}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPlayer(null)}
                    aria-label={lang === 'bn' ? 'প্রোফাইল বন্ধ করুন' : 'Close quick profile'}
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors shrink-0"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
                {/* Format Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-stone-50 dark:bg-slate-800/50 border border-stone-200/80 dark:border-slate-800 p-4">
                    <p className="text-[11px] font-black uppercase tracking-[0.18em] text-flag-600 dark:text-emerald-400 mb-3">
                      {lang === 'bn' ? 'নারী ওয়ানডে (W-ODI)' : 'WOMEN’S ODI'}
                    </p>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div>
                        <div className="text-lg font-black tabular-nums text-gray-900 dark:text-white">
                          {formatNumber(odi?.matches ?? 0, lang)}
                        </div>
                        <div className="text-[10px] font-bold uppercase text-gray-500 dark:text-slate-400">
                          {lang === 'bn' ? 'ম্যাচ' : 'Mat'}
                        </div>
                      </div>
                      <div>
                        <div className="text-lg font-black tabular-nums text-flag-600 dark:text-emerald-400">
                          {formatNumber(odi?.runs ?? 0, lang)}
                        </div>
                        <div className="text-[10px] font-bold uppercase text-gray-500 dark:text-slate-400">
                          {lang === 'bn' ? 'রান' : 'Runs'}
                        </div>
                      </div>
                      <div>
                        <div className="text-lg font-black tabular-nums text-flag-red-600 dark:text-rose-400">
                          {formatNumber(odi?.wickets ?? 0, lang)}
                        </div>
                        <div className="text-[10px] font-bold uppercase text-gray-500 dark:text-slate-400">
                          {lang === 'bn' ? 'উইকেট' : 'Wkts'}
                        </div>
                      </div>
                    </div>
                    {(odi?.highScore || odi?.bestBowling) && (
                      <div className="mt-3 pt-2.5 border-t border-stone-200/70 dark:border-slate-700/70 flex items-center justify-between text-xs font-semibold text-gray-600 dark:text-slate-300 tabular-nums">
                        <span>{odi?.highScore ? `${lang === 'bn' ? 'সর্বোচ্চ' : 'HS'}: ${odi.highScore}` : ''}</span>
                        <span>{odi?.bestBowling ? `${lang === 'bn' ? 'সেরা' : 'BB'}: ${odi.bestBowling}` : ''}</span>
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl bg-stone-50 dark:bg-slate-800/50 border border-stone-200/80 dark:border-slate-800 p-4">
                    <p className="text-[11px] font-black uppercase tracking-[0.18em] text-amber-700 dark:text-flag-gold-400 mb-3">
                      {lang === 'bn' ? 'নারী টি-টোয়েন্টি (W-T20I)' : 'WOMEN’S T20I'}
                    </p>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div>
                        <div className="text-lg font-black tabular-nums text-gray-900 dark:text-white">
                          {formatNumber(t20?.matches ?? 0, lang)}
                        </div>
                        <div className="text-[10px] font-bold uppercase text-gray-500 dark:text-slate-400">
                          {lang === 'bn' ? 'ম্যাচ' : 'Mat'}
                        </div>
                      </div>
                      <div>
                        <div className="text-lg font-black tabular-nums text-flag-600 dark:text-emerald-400">
                          {formatNumber(t20?.runs ?? 0, lang)}
                        </div>
                        <div className="text-[10px] font-bold uppercase text-gray-500 dark:text-slate-400">
                          {lang === 'bn' ? 'রান' : 'Runs'}
                        </div>
                      </div>
                      <div>
                        <div className="text-lg font-black tabular-nums text-flag-red-600 dark:text-rose-400">
                          {formatNumber(t20?.wickets ?? 0, lang)}
                        </div>
                        <div className="text-[10px] font-bold uppercase text-gray-500 dark:text-slate-400">
                          {lang === 'bn' ? 'উইকেট' : 'Wkts'}
                        </div>
                      </div>
                    </div>
                    {(t20?.highScore || t20?.bestBowling) && (
                      <div className="mt-3 pt-2.5 border-t border-stone-200/70 dark:border-slate-700/70 flex items-center justify-between text-xs font-semibold text-gray-600 dark:text-slate-300 tabular-nums">
                        <span>{t20?.highScore ? `${lang === 'bn' ? 'সর্বোচ্চ' : 'HS'}: ${t20.highScore}` : ''}</span>
                        <span>{t20?.bestBowling ? `${lang === 'bn' ? 'সেরা' : 'BB'}: ${t20.bestBowling}` : ''}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bio */}
                {bio && (
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-[0.18em] text-gray-500 dark:text-slate-400 mb-1.5">
                      {lang === 'bn' ? 'পরিচিতি' : 'PLAYER BIO'}
                    </h4>
                    <p className="text-sm text-gray-700 dark:text-slate-300 leading-relaxed">
                      {bio}
                    </p>
                  </div>
                )}

                {/* Achievements */}
                {achievements.length > 0 && (
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-[0.18em] text-gray-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-flag-gold-500" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'প্রধান অর্জন' : 'CAREER HIGHLIGHTS'}</span>
                    </h4>
                    <ul className="space-y-1.5">
                      {achievements.slice(0, 4).map((item, idx) => (
                        <li
                          key={idx}
                          className="text-sm text-gray-700 dark:text-slate-300 flex items-start gap-2"
                        >
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-flag-500 dark:bg-emerald-400 shrink-0" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Action Links */}
                <div className="pt-4 border-t border-stone-100 dark:border-slate-800 flex flex-wrap items-center gap-2.5">
                  <Link
                    to={`/players/${p.id}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-flag-600 hover:bg-flag-700 text-white text-xs sm:text-sm font-extrabold transition-colors whitespace-nowrap"
                  >
                    <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'সম্পূর্ণ প্রোফাইল দেখুন' : 'Open Full Profile'}</span>
                  </Link>

                  <Link
                    to={`/compare?a=${p.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 hover:border-flag-500/60 dark:hover:border-emerald-400/60 text-gray-800 dark:text-slate-200 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
                  >
                    <Scale className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'তুলনা করুন' : 'Compare'}</span>
                  </Link>

                  {onOpenTributeCard && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPlayer(null);
                        onOpenTributeCard(p);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-gray-800 dark:text-slate-200 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <ImageDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'ট্রিবিউট PNG কার্ড' : 'Tribute Card (PNG)'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </section>
  );
}
