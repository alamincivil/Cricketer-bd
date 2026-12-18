import React, { useEffect, useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';

interface Score {
  r: number;
  w: number;
  o: number;
  inning: string;
}

interface Match {
  id: string;
  name: string;
  status: string;
  venue: string;
  date: string;
  dateTimeGMT: string;
  teams: string[];
  score: Score[];
  matchStarted: boolean;
  matchEnded: boolean;
}

export default function LiveScores() {
  const { lang, t } = useLanguage();
  const [matches, setMatches] = useState<Match[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
      setIsLoading(false);
    }, 5000);

    fetch('/api/live-scores', { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) return { matches: [] };
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) return { matches: [] };
        return (await res.json()) as { matches?: Match[] };
      })
      .then((data) => {
        clearTimeout(timeout);
        setMatches(Array.isArray(data?.matches) ? data.matches.slice(0, 4) : []);
        setIsLoading(false);
      })
      .catch(() => {
        clearTimeout(timeout);
        setMatches([]);
        setIsLoading(false);
      });

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  if (isLoading || matches.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-3xl font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight">
            {t.home.liveTitlePrefix} <span className="text-flag-500 dark:text-emerald-400">{t.home.liveTitleHighlight}</span>
          </h2>
          <p className="text-gray-500 dark:text-slate-400 font-medium text-sm">{t.home.liveSubtitle}</p>
        </div>
        <div className="flex items-center gap-2 bg-flag-red-50 dark:bg-rose-950/60 border border-flag-red-100 dark:border-rose-900 px-3 py-1.5 rounded-full">
          <span className="w-2 h-2 rounded-full bg-flag-red-500 animate-pulse" />
          <span className="text-xs font-bold text-flag-red-500 dark:text-rose-300 uppercase tracking-widest">{t.home.liveBadge}</span>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {matches.map((match) => {
          const isLive = match.matchStarted && !match.matchEnded;
          const isUpcoming = !match.matchStarted;
          const isRecent = match.matchEnded;

          const dateObj = new Date(match.dateTimeGMT);
          const formattedDate = Number.isNaN(dateObj.getTime())
            ? ''
            : dateObj.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short' });

          return (
            <div
              key={match.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-center mb-4">
                  {isLive && (
                    <span className="bg-flag-red-500 text-white text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full flex items-center gap-1">
                      <span className="w-1 h-1 bg-white rounded-full animate-pulse" />
                      {t.home.liveBadge}
                    </span>
                  )}
                  {isUpcoming && (
                    <span className="bg-flag-500 text-white text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full">
                      {t.home.upcomingBadge}
                    </span>
                  )}
                  {isRecent && (
                    <span className="bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400 text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full">
                      {t.home.recentBadge}
                    </span>
                  )}
                  <span className="text-xs font-bold text-gray-400 dark:text-slate-400">{formattedDate}</span>
                </div>

                <h3 className="font-bold text-gray-900 dark:text-slate-100 mb-3 line-clamp-1" title={match.name}>
                  {match.name}
                </h3>

                {match.matchStarted ? (
                  <div className="space-y-1.5">
                    {match.score?.map((s, idx) => (
                      <p key={idx} className="text-sm text-gray-700 dark:text-slate-200 font-medium tabular-nums">
                        {s.inning}: <span className="font-bold">{formatNumber(s.r, lang)}/{formatNumber(s.w, lang)}</span> ({formatNumber(s.o, lang)} {t.home.oversShort})
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 dark:text-slate-400 italic">{match.venue}</p>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-gray-50 dark:border-slate-800">
                <p className="text-xs text-gray-500 dark:text-slate-400 font-medium">{match.status}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
