import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, ArrowRight, Compass, Moon, Sun, Trophy } from 'lucide-react';
import { BANGLADESH_VENUES, VenueRecord } from '../data/venues';
import { formatNumber } from '../i18n/translations';

interface VenueCompareExplorerProps {
  lang: 'en' | 'bn';
  activeVenueId: string;
  onSelectVenue: (venueId: string) => void;
  getPlayerCount: (venue: VenueRecord) => number;
}

const RATING_ROWS: Array<{
  key: 'spin' | 'pace' | 'batting' | 'dew';
  en: string;
  bn: string;
  barClass: string;
}> = [
  { key: 'spin', en: 'Spin Assistance', bn: 'স্পিন সহায়তা', barClass: 'bg-emerald-500' },
  { key: 'pace', en: 'Pace & Bounce', bn: 'পেস ও বাউন্স', barClass: 'bg-sky-500' },
  { key: 'batting', en: 'Batting Ease', bn: 'ব্যাটিং বান্ধব', barClass: 'bg-amber-500' },
  { key: 'dew', en: 'Evening Dew Factor', bn: 'সন্ধ্যার শিশির প্রভাব', barClass: 'bg-indigo-500' },
];

export default function VenueCompareExplorer({
  lang,
  activeVenueId,
  onSelectVenue,
  getPlayerCount,
}: VenueCompareExplorerProps) {
  const [venueAId, setVenueAId] = useState<string>(
    BANGLADESH_VENUES.some((v) => v.id === activeVenueId)
      ? activeVenueId
      : BANGLADESH_VENUES[0].id
  );
  const [venueBId, setVenueBId] = useState<string>(() => {
    const other = BANGLADESH_VENUES.find((v) => v.id !== activeVenueId);
    return other ? other.id : BANGLADESH_VENUES[1]?.id || BANGLADESH_VENUES[0].id;
  });

  const venueA = useMemo(
    () => BANGLADESH_VENUES.find((v) => v.id === venueAId) || BANGLADESH_VENUES[0],
    [venueAId]
  );
  const venueB = useMemo(
    () =>
      BANGLADESH_VENUES.find((v) => v.id === venueBId) ||
      BANGLADESH_VENUES[1] ||
      BANGLADESH_VENUES[0],
    [venueBId]
  );

  const maxCapacity = Math.max(1, venueA.capacity, venueB.capacity);
  const playersA = getPlayerCount(venueA);
  const playersB = getPlayerCount(venueB);

  const handleSwap = () => {
    setVenueAId(venueB.id);
    setVenueBId(venueA.id);
  };

  return (
    <section
      aria-labelledby="venue-compare-heading"
      className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-flag-600 dark:text-emerald-400">
            <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{lang === 'bn' ? 'স্টেডিয়াম তুলনা এক্সপ্লোরার' : 'Ground vs Ground Explorer'}</span>
          </p>
          <h2
            id="venue-compare-heading"
            className="mt-1 text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-slate-100 tracking-tight"
          >
            {lang === 'bn'
              ? 'যেকোনো দুটি মাঠ পাশাপাশি তুলনা করুন'
              : 'Compare Any Two Stadiums Side by Side'}
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 mt-1">
            {lang === 'bn'
              ? 'ধারণক্ষমতা, পিচ চরিত্র, গড় প্রথম ইনিংসের স্কোর ও ফ্লাডলাইট সুবিধা এক নজরে দেখুন।'
              : 'Inspect capacity, pitch ratings, first-innings par scores, lighting, and local stars across any pair of grounds.'}
          </p>
        </div>

        {venueA.id !== activeVenueId && (
          <button
            type="button"
            onClick={() => setVenueAId(activeVenueId)}
            className="self-start px-3 py-2 rounded-xl border border-flag-200 dark:border-emerald-800 bg-flag-50 dark:bg-emerald-950/40 text-xs font-bold text-flag-700 dark:text-emerald-300 hover:bg-flag-100 dark:hover:bg-emerald-900/50 cursor-pointer whitespace-nowrap"
          >
            {lang === 'bn' ? 'বর্তমান মাঠ তুলনা করুন' : 'Load Active Venue'}
          </button>
        )}
      </div>

      {/* Pickers + Swap */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2.5 items-end">
        <label className="block space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
            {lang === 'bn' ? 'মাঠ ১' : 'Venue A'}
          </span>
          <select
            value={venueA.id}
            onChange={(e) => setVenueAId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-950 text-sm font-bold text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-flag-500/40 cursor-pointer"
          >
            {BANGLADESH_VENUES.map((v) => (
              <option key={v.id} value={v.id}>
                {lang === 'bn' ? `${v.shortNameBn} (${v.cityBn})` : `${v.shortNameEn} (${v.cityEn})`}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={handleSwap}
          aria-label={lang === 'bn' ? 'মাঠ অদলবদল করুন' : 'Swap venues'}
          className="min-h-[42px] px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
        >
          <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="sm:hidden">{lang === 'bn' ? 'অদলবদল' : 'Swap'}</span>
        </button>

        <label className="block space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
            {lang === 'bn' ? 'মাঠ ২' : 'Venue B'}
          </span>
          <select
            value={venueB.id}
            onChange={(e) => setVenueBId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-950 text-sm font-bold text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-flag-500/40 cursor-pointer"
          >
            {BANGLADESH_VENUES.map((v) => (
              <option key={v.id} value={v.id}>
                {lang === 'bn' ? `${v.shortNameBn} (${v.cityBn})` : `${v.shortNameEn} (${v.cityEn})`}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Side-by-Side Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { venue: venueA, other: venueB, playerCount: playersA },
          { venue: venueB, other: venueA, playerCount: playersB },
        ].map(({ venue, other, playerCount }) => {
          const capLead = venue.capacity > other.capacity;
          return (
            <div
              key={venue.id}
              className="rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-950/60 p-4 sm:p-5 space-y-4 flex flex-col"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-lg font-black text-gray-900 dark:text-white truncate">
                    {lang === 'bn' ? venue.shortNameBn : venue.shortNameEn}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">
                    {lang === 'bn' ? venue.cityBn : venue.cityEn} ·{' '}
                    {lang === 'bn'
                      ? `প্রতিষ্ঠিত ${formatNumber(venue.established, 'bn')}`
                      : `Est. ${venue.established}`}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 shrink-0">
                  {venue.floodlights ? (
                    <Moon className="w-3 h-3 text-amber-500" aria-hidden="true" />
                  ) : (
                    <Sun className="w-3 h-3 text-sky-500" aria-hidden="true" />
                  )}
                  <span>
                    {venue.floodlights
                      ? lang === 'bn'
                        ? 'ফ্লাডলাইট'
                        : 'Lights'
                      : lang === 'bn'
                        ? 'শুধু দিন'
                        : 'Day Only'}
                  </span>
                </span>
              </div>

              {/* Capacity Bar */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="font-semibold text-gray-600 dark:text-slate-300 inline-flex items-center gap-1">
                    {lang === 'bn' ? 'ধারণক্ষমতা' : 'Capacity'}
                    {capLead && (
                      <Trophy className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    )}
                  </span>
                  <span className="text-base font-black text-gray-900 dark:text-white">
                    {formatNumber(venue.capacity, lang)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-gray-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-flag-500 dark:bg-emerald-500 transition-all duration-300"
                    style={{ width: `${Math.round((venue.capacity / maxCapacity) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Pitch DNA 1–5 Ratings */}
              <div className="space-y-2.5">
                {RATING_ROWS.map((row) => {
                  const val = venue.pitchRatings[row.key];
                  return (
                    <div key={row.key} className="space-y-1">
                      <div className="flex justify-between text-[11px] font-semibold tabular-nums">
                        <span className="text-gray-600 dark:text-slate-300">
                          {lang === 'bn' ? row.bn : row.en}
                        </span>
                        <span className="text-gray-900 dark:text-slate-100 font-bold">
                          {formatNumber(val, lang)}/{formatNumber(5, lang)}
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-1">
                        {[1, 2, 3, 4, 5].map((step) => (
                          <span
                            key={step}
                            className={`h-1.5 rounded-full transition-colors ${
                              step <= val ? row.barClass : 'bg-gray-200 dark:bg-slate-800'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Par Scores */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-200/80 dark:border-slate-800 text-center tabular-nums">
                <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800">
                  <p className="text-[10px] font-bold uppercase text-gray-400">
                    {lang === 'bn' ? 'টেস্ট পার' : 'Test Par'}
                  </p>
                  <p className="text-sm font-black text-gray-900 dark:text-white mt-0.5">
                    {venue.parScores.testFirstInnings
                      ? formatNumber(venue.parScores.testFirstInnings, lang)
                      : '—'}
                  </p>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800">
                  <p className="text-[10px] font-bold uppercase text-gray-400">
                    {lang === 'bn' ? 'ওয়ানডে পার' : 'ODI Par'}
                  </p>
                  <p className="text-sm font-black text-gray-900 dark:text-white mt-0.5">
                    {venue.parScores.odiFirstInnings
                      ? formatNumber(venue.parScores.odiFirstInnings, lang)
                      : '—'}
                  </p>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800">
                  <p className="text-[10px] font-bold uppercase text-gray-400">
                    {lang === 'bn' ? 'টি-২০ পার' : 'T20 Par'}
                  </p>
                  <p className="text-sm font-black text-gray-900 dark:text-white mt-0.5">
                    {venue.parScores.t20FirstInnings
                      ? formatNumber(venue.parScores.t20FirstInnings, lang)
                      : '—'}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] font-semibold text-gray-500 dark:text-slate-400 tabular-nums">
                <span>
                  {lang === 'bn'
                    ? `${formatNumber(venue.historicMatches.length, 'bn')}টি স্মরণীয় ম্যাচ`
                    : `${venue.historicMatches.length} classic matches`}
                </span>
                <span>
                  {lang === 'bn'
                    ? `${formatNumber(playerCount, 'bn')} জন তারকা`
                    : `${playerCount} linked stars`}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onSelectVenue(venue.id)}
                className="mt-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-500 text-xs font-bold text-gray-800 dark:text-slate-100 transition-colors cursor-pointer"
              >
                <span>
                  {lang === 'bn'
                    ? `${venue.shortNameBn} ডসিয়ার দেখুন`
                    : `Inspect ${venue.shortNameEn}`}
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
