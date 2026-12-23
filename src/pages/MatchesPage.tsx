import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Check,
  ChevronRight,
  Copy,
  ImageDown,
  MapPin,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useData } from '../contexts/DataContext';
import {
  HistoricMatch,
  HistoricMatchCategory,
  HistoricMatchFormat,
} from '../data/historicMatches';
import {
  formatNumber,
  getLocalizedPlayerName,
  localizeStatFigure,
  translateFormat,
  translateRole,
} from '../i18n/translations';
import { getPlayerDivision } from '../services/players';
import { Player } from '../types/player';
import PlayerAvatar from '../components/PlayerAvatar';
import SEOHead from '../components/SEOHead';
import StatCardModal from '../components/StatCardModal';

type CategoryFilter = 'all' | HistoricMatchCategory;
type FormatFilter = 'all' | HistoricMatchFormat;

const FORMAT_FILTERS: FormatFilter[] = ['all', 'Test', 'ODI', 'T20I', 'Youth ODI', 'ICC Trophy'];

function formatMatchDate(isoDate: string, lang: 'en' | 'bn'): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const monthsEn = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const monthsBn = [
    'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
    'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
  ];
  if (lang === 'bn') {
    return `${formatNumber(day, 'bn')} ${monthsBn[monthIdx] || ''} ${formatNumber(year, 'bn')}`;
  }
  return `${day} ${monthsEn[monthIdx] || ''} ${year}`;
}

function getFormatLabel(format: HistoricMatchFormat, lang: 'en' | 'bn'): string {
  if (format === 'Test' || format === 'ODI' || format === 'T20I') {
    return translateFormat(format, lang);
  }
  if (lang === 'bn') {
    return format === 'Youth ODI' ? 'যুব ওয়ানডে' : 'আইসিসি ট্রফি';
  }
  return format;
}

export default function MatchesPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { players, historicMatches } = useData();

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [posterMatch, setPosterMatch] = useState<HistoricMatch | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const playerById = useMemo(() => {
    const map = new Map<string, Player>();
    players.forEach((p) => map.set(p.id, p));
    return map;
  }, [players]);

  const selectedMatch = useMemo(
    () => (id ? historicMatches.find((m) => m.id === id) : undefined),
    [id, historicMatches]
  );

  // Scroll cleanly to top when switching between vault and a specific match scorecard
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const filteredMatches = useMemo(() => {
    return historicMatches
      .filter((m) => {
        if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
        if (formatFilter !== 'all' && m.format !== formatFilter) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [historicMatches, categoryFilter, formatFilter]);

  const handleCopyMatchLink = async (matchId: string) => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}/matches/${matchId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(matchId);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedId(null);
        copyTimerRef.current = null;
      }, 2400);
    } catch {
      // Clipboard unsupported
    }
  };

  const getCategoryLabel = (cat: HistoricMatchCategory): string => {
    if (cat === 'women') return t.matchesVault.catWomen;
    if (cat === 'u19') return t.matchesVault.catU19;
    return t.matchesVault.catMen;
  };

  const posterPomPlayer = posterMatch?.playerOfMatchId
    ? playerById.get(posterMatch.playerOfMatchId) || null
    : null;

  // Detail View when /matches/:id matches a valid scorecard
  if (selectedMatch) {
    const pomPlayer = selectedMatch.playerOfMatchId
      ? playerById.get(selectedMatch.playerOfMatchId)
      : undefined;
    const linkedPlayers = selectedMatch.linkedPlayerIds
      .map((pid) => playerById.get(pid))
      .filter((p): p is Player => Boolean(p));

    const matchIndex = historicMatches.findIndex((m) => m.id === selectedMatch.id);
    const prevMatch =
      matchIndex > 0
        ? historicMatches[matchIndex - 1]
        : historicMatches[historicMatches.length - 1];
    const nextMatch =
      matchIndex < historicMatches.length - 1
        ? historicMatches[matchIndex + 1]
        : historicMatches[0];

    const titleText = lang === 'bn' ? selectedMatch.titleBn : selectedMatch.titleEn;
    const resultText = lang === 'bn' ? selectedMatch.resultBn : selectedMatch.resultEn;
    const summaryScore = lang === 'bn' ? selectedMatch.summaryScoreBn : selectedMatch.summaryScoreEn;
    const tournamentText = lang === 'bn' ? selectedMatch.tournamentBn : selectedMatch.tournamentEn;
    const venueText = lang === 'bn' ? selectedMatch.venueBn : selectedMatch.venueEn;
    const tossText = lang === 'bn' ? selectedMatch.tossBn : selectedMatch.tossEn;
    const pomName = lang === 'bn' ? selectedMatch.playerOfMatchBn : selectedMatch.playerOfMatchEn;
    const pomFigures =
      lang === 'bn' ? selectedMatch.playerOfMatchFiguresBn : selectedMatch.playerOfMatchFiguresEn;
    const turningPoint = lang === 'bn' ? selectedMatch.turningPointBn : selectedMatch.turningPointEn;
    const legacy = lang === 'bn' ? selectedMatch.legacyBn : selectedMatch.legacyEn;

    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-950 pb-24">
        <SEOHead
          title={`${titleText} | ${t.matchesVault.seoTitle}`}
          description={`${resultText}. ${summaryScore}. ${turningPoint}`}
          article
        />

        {/* Scorecard Hero Header */}
        <section className="bg-flag-500 dark:bg-[#043628] text-white border-b border-flag-600/40 dark:border-emerald-900/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10 sm:pt-8 sm:pb-12">
            {/* Top Back & Action Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <button
                type="button"
                onClick={() => navigate('/matches')}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-white/85 hover:text-flag-gold-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>{t.matchesVault.backToVault}</span>
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleCopyMatchLink(selectedMatch.id)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {copiedId === selectedMatch.id ? (
                    <Check className="w-3.5 h-3.5 text-flag-gold-400" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {copiedId === selectedMatch.id
                      ? t.matchesVault.matchLinkCopied
                      : t.matchesVault.shareMatchLink}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setPosterMatch(selectedMatch)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-flag-gold-400 hover:bg-flag-gold-300 text-gray-950 text-xs sm:text-sm font-black transition-colors cursor-pointer shadow-sm whitespace-nowrap shrink-0"
                >
                  <ImageDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.matchesVault.downloadPoster}</span>
                </button>
              </div>
            </div>

            {/* Archival Metadata Eyebrow */}
            <p className="text-xs font-extrabold uppercase tracking-widest text-flag-gold-300 mb-3">
              {getFormatLabel(selectedMatch.format, lang)}
              <span className="mx-2 text-white/40">·</span>
              {getCategoryLabel(selectedMatch.category)}
              <span className="mx-2 text-white/40">·</span>
              {tournamentText}
            </p>

            {/* Title */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-[1.08] max-w-4xl">
              {titleText}
            </h1>

            {/* Result + Scoreline Band */}
            <div className="mt-6 p-5 sm:p-6 rounded-2xl bg-black/25 border border-flag-gold-400/35 backdrop-blur-xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <p className="text-lg sm:text-2xl font-black text-flag-gold-300 leading-snug">
                    {resultText}
                  </p>
                  <p className="mt-1.5 text-sm sm:text-base font-bold text-white/95 tabular-nums">
                    {summaryScore}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row lg:flex-col gap-1.5 text-xs sm:text-sm text-white/80 lg:text-right shrink-0">
                  <span className="inline-flex items-center lg:justify-end gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-flag-gold-400 shrink-0" aria-hidden="true" />
                    <span>{formatMatchDate(selectedMatch.date, lang)}</span>
                  </span>
                  <span className="inline-flex items-center lg:justify-end gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-flag-gold-400 shrink-0" aria-hidden="true" />
                    <span>{venueText}</span>
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs text-white/75">
                <span>
                  <strong className="text-white/95">{t.matchesVault.tossLabel}:</strong> {tossText}
                </span>
                <Link
                  to="/milestones"
                  className="inline-flex items-center gap-1 font-bold text-flag-gold-300 hover:text-white transition-colors"
                >
                  <span>{t.matchesVault.relatedMilestoneCta}</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Main Scorecard Body */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 space-y-8">
          {/* Player of the Match Spotlight */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <PlayerAvatar
                name={selectedMatch.playerOfMatchEn}
                imageUrl={pomPlayer?.imageUrl}
                division={
                  selectedMatch.category === 'women'
                    ? 'women'
                    : pomPlayer
                      ? getPlayerDivision(pomPlayer)
                      : 'men'
                }
                size="md"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-400">
                  <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.matchesVault.playerOfMatch}</span>
                </div>
                {pomPlayer ? (
                  <Link
                    to={`/players/${pomPlayer.id}`}
                    className="mt-0.5 block text-xl sm:text-2xl font-black text-gray-900 dark:text-white hover:text-flag-600 dark:hover:text-emerald-400 transition-colors truncate"
                  >
                    {pomName}
                  </Link>
                ) : (
                  <p className="mt-0.5 text-xl sm:text-2xl font-black text-gray-900 dark:text-white truncate">
                    {pomName}
                  </p>
                )}
                <p className="text-sm font-bold text-flag-600 dark:text-emerald-400 tabular-nums mt-0.5">
                  {pomFigures}
                </p>
              </div>
            </div>

            {pomPlayer && (
              <Link
                to={`/players/${pomPlayer.id}`}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-flag-500 hover:text-white dark:hover:bg-emerald-600 text-gray-800 dark:text-slate-100 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
              >
                <span>{t.common.viewProfile}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}
          </div>

          {/* Innings Highlights Scorecards */}
          <section aria-labelledby="innings-scorecard-heading" className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2
                id="innings-scorecard-heading"
                className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight"
              >
                {t.matchesVault.inningsScorecardTitle}
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {selectedMatch.innings.map((inn, idx) => {
                const teamName = lang === 'bn' ? inn.teamBn : inn.teamEn;
                const inningsLabel = lang === 'bn' ? inn.inningsLabelBn : inn.inningsLabelEn;
                const oversSuffix = lang === 'bn' ? 'ওভার' : 'overs';

                return (
                  <article
                    key={`${selectedMatch.id}-inn-${idx}`}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 overflow-hidden shadow-xs flex flex-col"
                  >
                    {/* Innings Banner */}
                    <div
                      className={`px-5 py-4 border-b flex items-center justify-between gap-3 ${
                        inn.isBangladesh
                          ? 'bg-flag-50/80 dark:bg-emerald-950/45 border-flag-200/70 dark:border-emerald-900/60'
                          : 'bg-gray-50 dark:bg-slate-800/60 border-gray-200/70 dark:border-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <p
                          className={`text-[11px] font-black uppercase tracking-widest ${
                            inn.isBangladesh
                              ? 'text-flag-600 dark:text-emerald-400'
                              : 'text-gray-500 dark:text-slate-400'
                          }`}
                        >
                          {teamName}
                          {inningsLabel ? ` · ${inningsLabel}` : ''}
                        </p>
                        <p className="text-2xl font-black text-gray-900 dark:text-white tabular-nums mt-0.5">
                          {localizeStatFigure(inn.score, lang)}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-gray-600 dark:text-slate-300 tabular-nums whitespace-nowrap shrink-0">
                        {localizeStatFigure(inn.overs, lang)} {oversSuffix}
                      </span>
                    </div>

                    {/* Batting Table */}
                    <div className="p-5 space-y-5 flex-1">
                      <div>
                        <h3 className="text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400 mb-2.5">
                          {t.matchesVault.battingHeading}
                        </h3>
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b border-gray-100 dark:border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                                <th className="text-left pb-2 pr-3">{t.matchesVault.batterCol}</th>
                                <th className="text-right pb-2 px-2">{t.matchesVault.runsCol}</th>
                                <th className="text-right pb-2 px-2">{t.matchesVault.ballsCol}</th>
                                <th className="text-right pb-2 px-2">{t.matchesVault.foursCol}</th>
                                <th className="text-right pb-2 pl-2">{t.matchesVault.sixesCol}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
                              {inn.topBatters.map((batter, bIdx) => {
                                const bName = lang === 'bn' ? batter.nameBn : batter.nameEn;
                                const bNote = lang === 'bn' ? batter.noteBn : batter.noteEn;
                                const hasProfile = Boolean(batter.playerId && playerById.has(batter.playerId));
                                return (
                                  <tr key={`${batter.nameEn}-${bIdx}`}>
                                    <td className="py-2.5 pr-3 font-semibold text-gray-900 dark:text-slate-100">
                                      {hasProfile && batter.playerId ? (
                                        <Link
                                          to={`/players/${batter.playerId}`}
                                          className="text-flag-600 dark:text-emerald-400 hover:underline font-bold"
                                        >
                                          {bName}
                                        </Link>
                                      ) : (
                                        <span>{bName}</span>
                                      )}
                                      {bNote && (
                                        <span className="ml-1.5 text-[11px] font-medium text-gray-500 dark:text-slate-400">
                                          ({bNote})
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-2.5 px-2 text-right font-black text-gray-900 dark:text-white tabular-nums">
                                      {formatNumber(batter.runs, lang)}
                                      {batter.notOut ? '*' : ''}
                                    </td>
                                    <td className="py-2.5 px-2 text-right text-gray-600 dark:text-slate-300 tabular-nums">
                                      {formatNumber(batter.balls, lang)}
                                    </td>
                                    <td className="py-2.5 px-2 text-right text-gray-600 dark:text-slate-400 tabular-nums">
                                      {batter.fours !== undefined ? formatNumber(batter.fours, lang) : '–'}
                                    </td>
                                    <td className="py-2.5 pl-2 text-right text-gray-600 dark:text-slate-400 tabular-nums">
                                      {batter.sixes !== undefined ? formatNumber(batter.sixes, lang) : '–'}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Bowling Table */}
                      <div className="pt-4 border-t border-gray-100 dark:border-slate-800">
                        <h3 className="text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400 mb-2.5">
                          {t.matchesVault.bowlingHeading}
                        </h3>
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b border-gray-100 dark:border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                                <th className="text-left pb-2 pr-3">{t.matchesVault.bowlerCol}</th>
                                <th className="text-right pb-2 px-2">{t.matchesVault.oversCol}</th>
                                <th className="text-right pb-2 px-2">{t.matchesVault.maidensCol}</th>
                                <th className="text-right pb-2 px-2">{t.matchesVault.runsCol}</th>
                                <th className="text-right pb-2 pl-2">{t.matchesVault.wicketsCol}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
                              {inn.topBowlers.map((bowler, bwIdx) => {
                                const bwName = lang === 'bn' ? bowler.nameBn : bowler.nameEn;
                                const hasProfile = Boolean(bowler.playerId && playerById.has(bowler.playerId));
                                return (
                                  <tr key={`${bowler.nameEn}-${bwIdx}`}>
                                    <td className="py-2.5 pr-3 font-semibold text-gray-900 dark:text-slate-100">
                                      {hasProfile && bowler.playerId ? (
                                        <Link
                                          to={`/players/${bowler.playerId}`}
                                          className="text-flag-600 dark:text-emerald-400 hover:underline font-bold"
                                        >
                                          {bwName}
                                        </Link>
                                      ) : (
                                        <span>{bwName}</span>
                                      )}
                                    </td>
                                    <td className="py-2.5 px-2 text-right text-gray-600 dark:text-slate-300 tabular-nums">
                                      {localizeStatFigure(bowler.overs, lang)}
                                    </td>
                                    <td className="py-2.5 px-2 text-right text-gray-600 dark:text-slate-400 tabular-nums">
                                      {bowler.maidens !== undefined ? formatNumber(bowler.maidens, lang) : '–'}
                                    </td>
                                    <td className="py-2.5 px-2 text-right text-gray-600 dark:text-slate-300 tabular-nums">
                                      {formatNumber(bowler.runs, lang)}
                                    </td>
                                    <td className="py-2.5 pl-2 text-right font-black text-flag-600 dark:text-emerald-400 tabular-nums">
                                      {formatNumber(bowler.wickets, lang)}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Editorial Context: Turning Point & Why It Mattered */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <article className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 p-6 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-flag-600 dark:text-emerald-400 mb-3">
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.matchesVault.turningPointTitle}</span>
              </div>
              <p className="text-sm sm:text-base text-gray-700 dark:text-slate-300 leading-relaxed">
                {turningPoint}
              </p>
            </article>

            <article className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 p-6 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-amber-600 dark:text-amber-400 mb-3">
                <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.matchesVault.legacyTitle}</span>
              </div>
              <p className="text-sm sm:text-base text-gray-700 dark:text-slate-300 leading-relaxed">
                {legacy}
              </p>
            </article>
          </div>

          {/* Tigers in This Match */}
          {linkedPlayers.length > 0 && (
            <section
              aria-labelledby="featured-tigers-heading"
              className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 p-6 shadow-xs"
            >
              <div className="flex items-center gap-2 mb-5">
                <Users className="w-4 h-4 text-flag-600 dark:text-emerald-400" aria-hidden="true" />
                <h2
                  id="featured-tigers-heading"
                  className="text-lg font-black text-gray-900 dark:text-white tracking-tight"
                >
                  {t.matchesVault.featuredTigersTitle}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {linkedPlayers.map((p) => (
                  <Link
                    key={p.id}
                    to={`/players/${p.id}`}
                    className="group flex items-center gap-3 p-3 rounded-xl border border-gray-100 dark:border-slate-800 hover:border-flag-500/40 dark:hover:border-emerald-500/40 bg-gray-50/70 dark:bg-slate-800/50 transition-all"
                  >
                    <PlayerAvatar
                      name={p.fullName}
                      imageUrl={p.imageUrl}
                      division={getPlayerDivision(p)}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-flag-600 dark:group-hover:text-emerald-400 transition-colors truncate">
                        {getLocalizedPlayerName(p, lang)}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-slate-400 truncate">
                        {translateRole(p.role, lang)}
                      </p>
                    </div>
                    <ChevronRight
                      className="w-4 h-4 text-gray-400 group-hover:text-flag-600 dark:group-hover:text-emerald-400 shrink-0 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Previous / Next Match Navigation */}
          <nav
            aria-label="Adjacent historic matches"
            className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2"
          >
            <Link
              to={`/matches/${prevMatch.id}`}
              className="group p-4 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800 hover:border-flag-500/50 dark:hover:border-emerald-500/50 transition-all flex items-center gap-3"
            >
              <ArrowLeft
                className="w-4 h-4 text-gray-400 group-hover:text-flag-600 dark:group-hover:text-emerald-400 shrink-0"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400 tabular-nums">
                  {formatNumber(prevMatch.year, lang)} · {getFormatLabel(prevMatch.format, lang)}
                </p>
                <p className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-flag-600 dark:group-hover:text-emerald-400 truncate">
                  {lang === 'bn' ? prevMatch.titleBn : prevMatch.titleEn}
                </p>
              </div>
            </Link>

            <Link
              to={`/matches/${nextMatch.id}`}
              className="group p-4 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800 hover:border-flag-500/50 dark:hover:border-emerald-500/50 transition-all flex items-center justify-between gap-3 text-right"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400 tabular-nums">
                  {formatNumber(nextMatch.year, lang)} · {getFormatLabel(nextMatch.format, lang)}
                </p>
                <p className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-flag-600 dark:group-hover:text-emerald-400 truncate">
                  {lang === 'bn' ? nextMatch.titleBn : nextMatch.titleEn}
                </p>
              </div>
              <ArrowRight
                className="w-4 h-4 text-gray-400 group-hover:text-flag-600 dark:group-hover:text-emerald-400 shrink-0"
                aria-hidden="true"
              />
            </Link>
          </nav>
        </div>

        {/* Bilingual Match Memory Card PNG Modal */}
        {posterMatch && (
          <StatCardModal
            mode="match"
            isOpen={Boolean(posterMatch)}
            onClose={() => setPosterMatch(null)}
            match={posterMatch}
            playerOfMatch={posterPomPlayer}
          />
        )}
      </div>
    );
  }

  // Vault Index View (/matches)
  const uniqueFormatsCount = new Set(historicMatches.map((m) => m.format)).size;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 pb-24">
      <SEOHead
        title={t.matchesVault.seoTitle}
        description={t.matchesVault.seoDesc}
      />

      {/* Archival Institutional Hero */}
      <section className="bg-flag-500 dark:bg-[#043628] text-white border-b border-flag-600/40 dark:border-emerald-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="max-w-3xl">
            <p className="text-xs font-extrabold uppercase tracking-widest text-flag-gold-300 mb-3">
              {t.matchesVault.kicker}
            </p>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.08]">
              {t.matchesVault.titlePrefix}{' '}
              <span className="text-flag-gold-300">{t.matchesVault.titleHighlight}</span>
            </h1>
            <p className="mt-4 text-sm sm:text-base text-white/85 leading-relaxed">
              {t.matchesVault.subtitle}
            </p>
          </div>

          {/* 4-KPI Archival Strip */}
          <div className="mt-8 pt-6 border-t border-white/15 grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div>
              <p className="text-2xl sm:text-3xl font-black text-flag-gold-300 tabular-nums">
                {formatNumber(historicMatches.length, lang)}
              </p>
              <p className="text-xs font-bold uppercase tracking-wider text-white/75 mt-1">
                {t.matchesVault.kpiMatches}
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-white tabular-nums">
                {formatNumber(uniqueFormatsCount, lang)}
              </p>
              <p className="text-xs font-bold uppercase tracking-wider text-white/75 mt-1">
                {t.matchesVault.kpiFormats}
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-white tabular-nums">
                {formatNumber(3, lang)}
              </p>
              <p className="text-xs font-bold uppercase tracking-wider text-white/75 mt-1">
                {t.matchesVault.kpiDivisions}
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-white tabular-nums">
                {lang === 'bn' ? '১৯৯৭–২০২৪' : '1997–2024'}
              </p>
              <p className="text-xs font-bold uppercase tracking-wider text-white/75 mt-1">
                {t.matchesVault.kpiSpan}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Controls */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
          {/* Category Segmented Control */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: t.matchesVault.allMatches },
                { id: 'men', label: t.matchesVault.catMen },
                { id: 'women', label: t.matchesVault.catWomen },
                { id: 'u19', label: t.matchesVault.catU19 },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                aria-pressed={categoryFilter === cat.id}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
                  categoryFilter === cat.id
                    ? 'bg-flag-500 text-white border-flag-500 shadow-xs'
                    : 'bg-gray-50 dark:bg-slate-800/70 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-flag-500/50 dark:hover:border-emerald-500/50'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Format Filter Row */}
          <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
            {FORMAT_FILTERS.map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormatFilter(fmt)}
                aria-pressed={formatFilter === fmt}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
                  formatFilter === fmt
                    ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 border-gray-900 dark:border-slate-100'
                    : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-400 dark:hover:border-slate-500'
                }`}
              >
                {fmt === 'all' ? t.matchesVault.formatAll : getFormatLabel(fmt, lang)}
              </button>
            ))}
          </div>
        </div>

        {/* Vault Grid */}
        {filteredMatches.length === 0 ? (
          <div className="mt-10 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 p-10 text-center">
            <Trophy className="w-10 h-10 text-gray-300 dark:text-slate-700 mx-auto mb-3" aria-hidden="true" />
            <p className="text-base font-bold text-gray-900 dark:text-white">
              {t.matchesVault.noMatchesFilter}
            </p>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('all');
                setFormatFilter('all');
              }}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.matchesVault.resetFilters}
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredMatches.map((match) => {
              const titleText = lang === 'bn' ? match.titleBn : match.titleEn;
              const resultText = lang === 'bn' ? match.resultBn : match.resultEn;
              const summaryScore = lang === 'bn' ? match.summaryScoreBn : match.summaryScoreEn;
              const venueText = lang === 'bn' ? match.venueBn : match.venueEn;
              const pomName = lang === 'bn' ? match.playerOfMatchBn : match.playerOfMatchEn;
              const pomFigures =
                lang === 'bn' ? match.playerOfMatchFiguresBn : match.playerOfMatchFiguresEn;
              const pomPlayer = match.playerOfMatchId
                ? playerById.get(match.playerOfMatchId)
                : undefined;

              return (
                <article
                  key={match.id}
                  className="group bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 hover:border-flag-500/50 dark:hover:border-emerald-500/50 shadow-xs hover:shadow-md transition-all flex flex-col overflow-hidden"
                >
                  <div className="p-5 sm:p-6 flex-1 flex flex-col">
                    {/* Eyebrow Kicker */}
                    <div className="flex items-center justify-between gap-2 text-[11px] font-black uppercase tracking-widest">
                      <span className="text-flag-600 dark:text-emerald-400 truncate">
                        {getFormatLabel(match.format, lang)}
                        <span className="mx-1.5 text-gray-300 dark:text-slate-600">·</span>
                        {getCategoryLabel(match.category)}
                      </span>
                      <span className="text-gray-500 dark:text-slate-400 tabular-nums shrink-0">
                        {formatNumber(match.year, lang)}
                      </span>
                    </div>

                    {/* Title */}
                    <Link
                      to={`/matches/${match.id}`}
                      className="mt-2.5 block text-xl font-black text-gray-900 dark:text-white group-hover:text-flag-600 dark:group-hover:text-emerald-400 transition-colors leading-snug"
                    >
                      {titleText}
                    </Link>

                    {/* Result & Scoreline */}
                    <div className="mt-3 p-3.5 rounded-xl bg-flag-50/70 dark:bg-emerald-950/35 border border-flag-200/60 dark:border-emerald-900/50">
                      <p className="text-sm font-black text-flag-700 dark:text-emerald-300">
                        {resultText}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-gray-700 dark:text-slate-300 tabular-nums">
                        {summaryScore}
                      </p>
                    </div>

                    {/* Date & Venue */}
                    <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-flag-500 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                        <span>{formatMatchDate(match.date, lang)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-flag-500 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                        <span>{venueText}</span>
                      </span>
                    </div>

                    {/* Player of the Match compact strip */}
                    <div className="mt-4 pt-3.5 border-t border-gray-100 dark:border-slate-800 flex items-center gap-3">
                      <PlayerAvatar
                        name={match.playerOfMatchEn}
                        imageUrl={pomPlayer?.imageUrl}
                        division={
                          match.category === 'women'
                            ? 'women'
                            : pomPlayer
                              ? getPlayerDivision(pomPlayer)
                              : 'men'
                        }
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-400">
                          {t.matchesVault.playerOfMatch}
                        </p>
                        <p className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white truncate">
                          {pomName}{' '}
                          <span className="font-semibold text-gray-500 dark:text-slate-400 tabular-nums">
                            · {pomFigures}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="px-5 py-3.5 bg-gray-50/80 dark:bg-slate-800/50 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <Link
                      to={`/matches/${match.id}`}
                      className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black text-flag-600 dark:text-emerald-400 hover:text-flag-700 dark:hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>{t.matchesVault.viewScorecard}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => setPosterMatch(match)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-500 text-xs font-bold text-gray-700 dark:text-slate-200 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ImageDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.matchesVault.downloadPoster}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Bilingual Match Memory Card PNG Modal */}
      {posterMatch && (
        <StatCardModal
          mode="match"
          isOpen={Boolean(posterMatch)}
          onClose={() => setPosterMatch(null)}
          match={posterMatch}
          playerOfMatch={posterPomPlayer}
        />
      )}
    </div>
  );
}
