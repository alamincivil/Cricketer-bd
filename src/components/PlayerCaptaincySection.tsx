import React from 'react';
import { Link } from 'react-router-dom';
import { Crown, ArrowRight, Calendar } from 'lucide-react';
import { CaptainRecord } from '../services/firestoreData';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatDecimal,
  formatNumber,
  translateCaptainTenure,
  translateFormat,
} from '../i18n/translations';

interface PlayerCaptaincySectionProps {
  records: CaptainRecord[];
}

const FORMAT_ORDER: Record<string, number> = {
  Test: 0,
  ODI: 1,
  T20I: 2,
};

export default function PlayerCaptaincySection({ records }: PlayerCaptaincySectionProps) {
  const { lang, t } = useLanguage();

  if (records.length === 0) return null;

  const sorted = [...records].sort(
    (a, b) => (FORMAT_ORDER[a.format] ?? 99) - (FORMAT_ORDER[b.format] ?? 99)
  );

  const totalMatches = sorted.reduce((sum, r) => sum + (r.matches || 0), 0);
  const totalWon = sorted.reduce((sum, r) => sum + (r.won || 0), 0);
  const overallWinPct = totalMatches > 0 ? (totalWon / totalMatches) * 100 : 0;

  return (
    <section
      aria-labelledby="player-captaincy-heading"
      className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h2
            id="player-captaincy-heading"
            className="text-2xl font-bold text-gray-900 dark:text-slate-100 flex items-center"
          >
            <Crown className="w-6 h-6 mr-2.5 text-flag-gold-500 dark:text-amber-400 shrink-0" aria-hidden="true" />
            {t.playerDetail.captaincyTitle}
          </h2>
          <p className="text-xs font-medium text-gray-500 dark:text-slate-400 mt-1">
            {t.playerDetail.captaincySubtitle}
          </p>
        </div>

        <Link
          to="/captains"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-flag-500 dark:text-emerald-400 hover:text-flag-600 dark:hover:text-emerald-300 transition-colors shrink-0"
        >
          <span>{t.playerDetail.allCaptainsLink}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Combined Career Captaincy Summary (shown when captained in 2+ formats) */}
      {sorted.length > 1 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 p-4 rounded-xl bg-flag-50/70 dark:bg-emerald-950/35 border border-flag-100 dark:border-emerald-900/50 tabular-nums">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
              {t.playerDetail.matchesLed}
            </p>
            <p className="text-xl font-black text-gray-900 dark:text-slate-100 mt-0.5">
              {formatNumber(totalMatches, lang)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
              {t.playerDetail.winsTotal}
            </p>
            <p className="text-xl font-black text-flag-600 dark:text-emerald-400 mt-0.5">
              {formatNumber(totalWon, lang)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
              {t.playerDetail.winRate}
            </p>
            <p className="text-xl font-black text-gray-900 dark:text-slate-100 mt-0.5">
              {formatDecimal(overallWinPct, lang, 1)}%
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
              {t.playerDetail.formatsLed}
            </p>
            <p className="text-xl font-black text-amber-600 dark:text-amber-400 mt-0.5">
              {formatNumber(sorted.length, lang)}
            </p>
          </div>
        </div>
      )}

      {/* Per-format Captaincy Records */}
      <div className={`grid grid-cols-1 ${sorted.length >= 2 ? 'md:grid-cols-2' : ''} gap-4`}>
        {sorted.map((record) => {
          const isCurrent = /present/i.test(record.tenure || '');
          const winPct =
            typeof record.winPercentage === 'number'
              ? record.winPercentage
              : record.matches > 0
                ? (record.won / record.matches) * 100
                : 0;
          const clampedPct = Math.max(0, Math.min(100, winPct));

          return (
            <div
              key={`${record.id}-${record.format}`}
              className="p-5 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-700/80 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-1 rounded-lg bg-flag-500 text-white text-xs font-black uppercase tracking-wider">
                    {translateFormat(record.format, lang)}
                  </span>
                  {isCurrent && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[10px] font-black uppercase tracking-wider">
                      {t.playerDetail.currentTenureBadge}
                    </span>
                  )}
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-slate-400 tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" aria-hidden="true" />
                  <span>{translateCaptainTenure(record.tenure, lang)}</span>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center py-2.5 px-2 rounded-lg bg-white dark:bg-slate-900/80 border border-gray-100 dark:border-slate-700/60 tabular-nums">
                <div>
                  <p className="text-base font-black text-gray-900 dark:text-slate-100">
                    {formatNumber(record.matches, lang)}
                  </p>
                  <p className="text-[10px] font-bold uppercase text-gray-400 dark:text-slate-400">
                    {t.common.matches}
                  </p>
                </div>
                <div>
                  <p className="text-base font-black text-flag-600 dark:text-emerald-400">
                    {formatNumber(record.won, lang)}
                  </p>
                  <p className="text-[10px] font-bold uppercase text-gray-400 dark:text-slate-400">
                    {t.captainsPage.won}
                  </p>
                </div>
                <div>
                  <p className="text-base font-black text-flag-red-500 dark:text-rose-400">
                    {formatNumber(record.lost, lang)}
                  </p>
                  <p className="text-[10px] font-bold uppercase text-gray-400 dark:text-slate-400">
                    {t.captainsPage.lost}
                  </p>
                </div>
                <div>
                  <p className="text-base font-black text-gray-600 dark:text-slate-300">
                    {formatNumber(record.drawn || 0, lang)}
                  </p>
                  <p className="text-[10px] font-bold uppercase text-gray-400 dark:text-slate-400">
                    {t.playerDetail.drawnNrShort}
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                  <span className="font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">
                    {t.captainsPage.winPct}
                  </span>
                  <span className="font-black text-gray-900 dark:text-slate-100">
                    {formatDecimal(winPct, lang, 1)}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-gray-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-flag-500 to-emerald-400"
                    style={{ width: `${clampedPct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
