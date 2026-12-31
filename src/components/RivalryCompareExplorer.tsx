import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, ArrowRight, Swords, Trophy } from 'lucide-react';
import {
  FormatH2HRecord,
  RIVALRY_DOSSIERS,
  RivalryDossier,
  computeOverallH2H,
} from '../data/rivalries';
import { formatNumber } from '../i18n/translations';

type FormatKey = 'all' | 'test' | 'odi' | 't20i';

interface RivalryCompareExplorerProps {
  lang: 'en' | 'bn';
  activeRivalId: string;
  onOpenDossier: (rivalId: string) => void;
}

interface ResolvedStats {
  played: number;
  won: number;
  lost: number;
  drawnNr: number;
  winPct: number;
  available: boolean;
}

function resolveFormatStats(dossier: RivalryDossier, fmt: FormatKey): ResolvedStats {
  if (fmt === 'all') {
    const ov = computeOverallH2H(dossier);
    return { ...ov, available: ov.played > 0 };
  }
  const rec: FormatH2HRecord | undefined = dossier.formats[fmt];
  if (!rec || rec.played === 0) {
    return { played: 0, won: 0, lost: 0, drawnNr: 0, winPct: 0, available: false };
  }
  return {
    played: rec.played,
    won: rec.won,
    lost: rec.lost,
    drawnNr: rec.drawn + rec.nr,
    winPct: Math.round((rec.won / rec.played) * 100),
    available: true,
  };
}

export default function RivalryCompareExplorer({
  lang,
  activeRivalId,
  onOpenDossier,
}: RivalryCompareExplorerProps) {
  const [rivalAId, setRivalAId] = useState<string>(
    RIVALRY_DOSSIERS.some((r) => r.id === activeRivalId)
      ? activeRivalId
      : RIVALRY_DOSSIERS[0].id
  );
  const [rivalBId, setRivalBId] = useState<string>(() => {
    const fallback = RIVALRY_DOSSIERS.find((r) => r.id !== activeRivalId && r.division === 'men');
    return fallback ? fallback.id : RIVALRY_DOSSIERS[1]?.id || RIVALRY_DOSSIERS[0].id;
  });
  const [formatKey, setFormatKey] = useState<FormatKey>('all');

  const dossierA = useMemo(
    () => RIVALRY_DOSSIERS.find((r) => r.id === rivalAId) || RIVALRY_DOSSIERS[0],
    [rivalAId]
  );
  const dossierB = useMemo(
    () => RIVALRY_DOSSIERS.find((r) => r.id === rivalBId) || RIVALRY_DOSSIERS[1] || RIVALRY_DOSSIERS[0],
    [rivalBId]
  );

  const statsA = useMemo(() => resolveFormatStats(dossierA, formatKey), [dossierA, formatKey]);
  const statsB = useMemo(() => resolveFormatStats(dossierB, formatKey), [dossierB, formatKey]);

  const maxPlayed = Math.max(1, statsA.played, statsB.played);
  const maxWins = Math.max(1, statsA.won, statsB.won);

  const handleSwap = () => {
    setRivalAId(dossierB.id);
    setRivalBId(dossierA.id);
  };

  const formatLabel = (fmt: FormatKey) => {
    if (fmt === 'all') return lang === 'bn' ? 'সব ফরম্যাট' : 'Overall';
    if (fmt === 'test') return lang === 'bn' ? 'টেস্ট' : 'Test';
    if (fmt === 'odi') return lang === 'bn' ? 'ওয়ানডে' : 'ODI';
    return lang === 'bn' ? 'টি-টোয়েন্টি' : 'T20I';
  };

  const winnerTag = (aVal: number, bVal: number, side: 'a' | 'b') => {
    if (aVal === bVal || (!statsA.available && !statsB.available)) return null;
    const isLead = side === 'a' ? aVal > bVal : bVal > aVal;
    if (!isLead) return null;
    return (
      <span className="inline-flex items-center gap-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
        <Trophy className="w-3 h-3 shrink-0" aria-hidden="true" />
        {lang === 'bn' ? 'এগিয়ে' : 'Lead'}
      </span>
    );
  };

  return (
    <section
      aria-labelledby="rivalry-compare-heading"
      className="bg-white dark:bg-[#13191e] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5"
    >
      {/* Header + Format Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-flag-600 dark:text-emerald-400">
            <Swords className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'bn' ? 'পাশাপাশি তুলনা এক্সপ্লোরার' : 'Side-by-Side Explorer'}
            </span>
          </p>
          <h2
            id="rivalry-compare-heading"
            className="mt-1 font-serif text-xl sm:text-2xl font-bold text-slate-900 dark:text-white"
          >
            {lang === 'bn'
              ? 'দুই প্রতিপক্ষের সাথে বাংলাদেশের রেকর্ড তুলনা'
              : 'Compare Bangladesh vs Two Opponents'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            {lang === 'bn'
              ? 'যেকোনো দুটি প্রতিপক্ষ নির্বাচন করে ফরম্যাটভিত্তিক জয়, হার ও ঘরের মাঠের দাপট দেখুন।'
              : 'Pick any two rivals to compare format-by-format win rates, matches played, and home-vs-away splits.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start">
          {(['all', 'test', 'odi', 't20i'] as FormatKey[]).map((fmt) => {
            const active = formatKey === fmt;
            return (
              <button
                key={fmt}
                type="button"
                aria-pressed={active}
                onClick={() => setFormatKey(fmt)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap min-h-[34px] ${
                  active
                    ? 'bg-flag-600 dark:bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {formatLabel(fmt)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Opponent Pickers + Swap */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2.5 items-end">
        <label className="block space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {lang === 'bn' ? 'প্রতিপক্ষ ১' : 'Opponent A'}
          </span>
          <select
            value={dossierA.id}
            onChange={(e) => setRivalAId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-flag-500/40 cursor-pointer"
          >
            {RIVALRY_DOSSIERS.map((r) => (
              <option key={r.id} value={r.id}>
                {lang === 'bn' ? r.opponentBn : r.opponentEn}
                {r.division === 'women'
                  ? lang === 'bn'
                    ? ' (নারী)'
                    : ' (Women)'
                  : ''}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={handleSwap}
          aria-label={lang === 'bn' ? 'প্রতিপক্ষ অদলবদল করুন' : 'Swap opponents'}
          className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer self-center sm:self-end"
        >
          <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="sm:hidden">{lang === 'bn' ? 'অদলবদল' : 'Swap'}</span>
        </button>

        <label className="block space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {lang === 'bn' ? 'প্রতিপক্ষ ২' : 'Opponent B'}
          </span>
          <select
            value={dossierB.id}
            onChange={(e) => setRivalBId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-flag-500/40 cursor-pointer"
          >
            {RIVALRY_DOSSIERS.map((r) => (
              <option key={r.id} value={r.id}>
                {lang === 'bn' ? r.opponentBn : r.opponentEn}
                {r.division === 'women'
                  ? lang === 'bn'
                    ? ' (নারী)'
                    : ' (Women)'
                  : ''}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Side-by-Side Comparison Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {([
          { dossier: dossierA, stats: statsA, side: 'a' as const, otherStats: statsB },
          { dossier: dossierB, stats: statsB, side: 'b' as const, otherStats: statsA },
        ]).map(({ dossier, stats, side, otherStats }) => {
          const totalLocWins = Math.max(1, dossier.homeWins + dossier.awayNeutralWins);
          const homeShare = Math.round((dossier.homeWins / totalLocWins) * 100);
          return (
            <div
              key={`${side}-${dossier.id}`}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-4 sm:p-5 flex flex-col gap-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-black tracking-wider bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900">
                      {dossier.code}
                    </span>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white truncate">
                      {lang === 'bn' ? dossier.opponentBn : dossier.opponentEn}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {lang === 'bn'
                      ? `প্রথম সাক্ষাৎ: ${formatNumber(dossier.firstMeetingYear, 'bn')}`
                      : `First meeting: ${dossier.firstMeetingYear}`}
                  </p>
                </div>
                {winnerTag(statsA.winPct, statsB.winPct, side)}
              </div>

              {!stats.available ? (
                <div className="p-4 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 text-center">
                  {lang === 'bn'
                    ? `${dossier.opponentBn}-এর বিপক্ষে কোনো ${formatLabel(formatKey)} ম্যাচ রেকর্ড নেই।`
                    : `No ${formatLabel(formatKey)} matches recorded against ${dossier.opponentEn}.`}
                </div>
              ) : (
                <>
                  {/* Win % Highlight Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between text-xs tabular-nums">
                      <span className="font-semibold text-slate-600 dark:text-slate-300">
                        {lang === 'bn' ? 'বাংলাদেশের জয়ের হার' : 'Bangladesh Win Rate'}
                      </span>
                      <span className="text-xl font-black text-flag-700 dark:text-emerald-400">
                        {formatNumber(stats.winPct, lang)}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-flag-500 dark:bg-emerald-500 transition-all duration-300"
                        style={{ width: `${stats.winPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Numeric Ledger */}
                  <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        {lang === 'bn' ? 'ম্যাচ' : 'P'}
                      </p>
                      <p className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
                        {formatNumber(stats.played, lang)}
                      </p>
                    </div>
                    <div className="p-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200/60 dark:border-emerald-900/50">
                      <p className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                        {lang === 'bn' ? 'জয়' : 'W'}
                      </p>
                      <p className="text-sm font-black text-emerald-800 dark:text-emerald-300 mt-0.5">
                        {formatNumber(stats.won, lang)}
                      </p>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        {lang === 'bn' ? 'হার' : 'L'}
                      </p>
                      <p className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
                        {formatNumber(stats.lost, lang)}
                      </p>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        {lang === 'bn' ? 'ড্র/প.' : 'D/NR'}
                      </p>
                      <p className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
                        {formatNumber(stats.drawnNr, lang)}
                      </p>
                    </div>
                  </div>

                  {/* Relative Volume Bars */}
                  <div className="space-y-2 text-[11px] tabular-nums">
                    <div className="space-y-1">
                      <div className="flex justify-between text-slate-600 dark:text-slate-300">
                        <span>{lang === 'bn' ? 'মোট ম্যাচ তুলনা' : 'Volume vs pair'}</span>
                        <span className="font-bold">
                          {formatNumber(stats.played, lang)} / {formatNumber(maxPlayed, lang)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-slate-700 dark:bg-slate-300 transition-all duration-300"
                          style={{ width: `${Math.round((stats.played / maxPlayed) * 100)}%` }}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          {lang === 'bn' ? 'জয়ের সংখ্যা তুলনা' : 'Wins vs pair'}
                          {winnerTag(stats.won, otherStats.won, 'a')}
                        </span>
                        <span className="font-bold text-emerald-700 dark:text-emerald-400">
                          {formatNumber(stats.won, lang)} / {formatNumber(maxWins, lang)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300"
                          style={{ width: `${Math.round((stats.won / maxWins) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Home vs Away/Neutral Split (All Formats) */}
              <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-1.5">
                <div className="flex justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                  <span>
                    {lang === 'bn'
                      ? `ঘরের জয়: ${formatNumber(dossier.homeWins, 'bn')}`
                      : `Home: ${dossier.homeWins}W`}
                  </span>
                  <span>
                    {lang === 'bn'
                      ? `বিদেশ/নিরপেক্ষ: ${formatNumber(dossier.awayNeutralWins, 'bn')}`
                      : `Away/Neutral: ${dossier.awayNeutralWins}W`}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-amber-200/70 dark:bg-amber-900/40 overflow-hidden flex">
                  <div
                    className="h-full bg-flag-500 dark:bg-emerald-500 transition-all duration-300"
                    style={{ width: `${homeShare}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenDossier(dossier.id)}
                className="mt-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-500 text-xs font-bold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
              >
                <span>
                  {lang === 'bn'
                    ? `${dossier.opponentBn} ডসিয়ার দেখুন`
                    : `Open ${dossier.opponentEn} Dossier`}
                </span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
