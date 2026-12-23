import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Trophy, Calendar, MapPin, Award, Star, ExternalLink, Languages, Medal, GitCompare, BookmarkCheck, Download, ImageDown, Crown } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  computeCareerDeeperStats,
  getCanonicalDistrictDisplay,
  getConnectedPlayers,
  getPlayerDivision,
  resolveEraTagRoute,
} from '../services/players';
import {
  formatNumber,
  getLocalizedAward,
  getLocalizedPlayerName,
  localizeStatFigure,
  translateBirthPlace,
  translateDistrict,
  translateDivision,
  translateEraTag,
  translateFormat,
  translateRole,
} from '../i18n/translations';
import PlayerAvatar from '../components/PlayerAvatar';
import PlayerStatsTable from '../components/PlayerStatsTable';
import PlayerCareerCharts from '../components/PlayerCareerCharts';
import PlayerCareerTimeline from '../components/PlayerCareerTimeline';
import PlayerCaptaincySection from '../components/PlayerCaptaincySection';
import PlayerMilestonesSection from '../components/PlayerMilestonesSection';
import PlayerHistoricMatchesSection from '../components/PlayerHistoricMatchesSection';
import PlayerDomesticHeritageSection from '../components/PlayerDomesticHeritageSection';
import ConnectedTigersSection from '../components/ConnectedTigersSection';
import ShareButtons from '../components/ShareButtons';
import LanguageToggle from '../components/LanguageToggle';
import FavoriteButton from '../components/FavoriteButton';
import NotFoundPage from './NotFoundPage';
import SEOHead from '../components/SEOHead';
import { useTrackEvent } from '../hooks/useTrackEvent';
import FeedbackButton from '../components/FeedbackButton';
import { useRecentlyViewed } from '../hooks/useRecentlyViewed';
import { useOfflineReading } from '../hooks/useOfflineReading';
import StatCardModal from '../components/StatCardModal';
import {
  CAP_FORMAT_META,
  CapWallEntry,
  formatCapDebutDate,
  getPlayerOfficialCaps,
} from '../data/capWall';
import { CapCertificatePayload } from '../utils/statCardCanvas';

export default function PlayerDetailPage() {
  const { id } = useParams();
  const { players, captains, milestones, eras } = useData();
  const { lang, t } = useLanguage();
  const { track } = useTrackEvent();
  const { addRecent } = useRecentlyViewed();
  const { isSavedOffline, toggleOfflinePlayer } = useOfflineReading();
  const [statCardOpen, setStatCardOpen] = useState(false);
  const [selectedCapCertificate, setSelectedCapCertificate] =
    useState<CapCertificatePayload | null>(null);
  const player = players.find((p) => p.id === id);

  const officialCaps = useMemo(
    () => (player ? getPlayerOfficialCaps(player.id) : []),
    [player]
  );

  const playerCaptaincy = useMemo(
    () => (player ? captains.filter((c) => c.id === player.id) : []),
    [captains, player]
  );

  const isCurrentCaptain = useMemo(
    () => playerCaptaincy.some((c) => /present/i.test(c.tenure || '')),
    [playerCaptaincy]
  );

  const playerMilestones = useMemo(
    () =>
      player
        ? milestones.filter((m) => Array.isArray(m.players) && m.players.includes(player.id))
        : [],
    [milestones, player]
  );

  const connectedBundle = useMemo(
    () =>
      player
        ? getConnectedPlayers(player, players, milestones, {
            maxDistrict: 6,
            maxTeammates: 6,
            maxCombined: 6,
          })
        : { sameDistrict: [], teammatesAndSimilar: [], combined: [], totalSameDistrictCount: 0 },
    [player, players, milestones]
  );

  useEffect(() => {
    if (player?.id) {
      addRecent(player.id);
      track('player_view', { player_id: player.id, player_name: player.fullName });
    }
  }, [player?.id, player?.fullName, addRecent, track]);

  if (!player) {
    return <NotFoundPage />;
  }

  const division = getPlayerDivision(player);
  const displayName = getLocalizedPlayerName(player, lang, 'short');
  const displayFullName = getLocalizedPlayerName(player, lang, 'full');
  const heroSubtitle =
    lang === 'bn'
      ? displayFullName !== displayName
        ? displayFullName
        : player.fullName
      : player.fullName;
  const bio = lang === 'en' ? player.bioEn : (player.bioBn || player.bioEn);
  const achievements = lang === 'en' ? player.achievementsEn : (player.achievementsBn || player.achievementsEn);

  const formattedDob = (() => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((player.dob || '').trim());
    if (!match) return player.dob;
    const utcDate = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    return utcDate.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });
  })();

  const careerAgg = computeCareerDeeperStats(player.statsSummary);
  const totalRuns = careerAgg.runs;
  const totalWickets = careerAgg.wickets;
  const totalMatches = careerAgg.matches;

  const handleOpenCapCertificate = (entry: CapWallEntry) => {
    const meta = CAP_FORMAT_META[entry.formatKey];
    setSelectedCapCertificate({
      id: entry.id,
      formatKey: entry.formatKey,
      division: meta.division,
      capNumber: entry.capNumber,
      formatLabelEn: meta.labelEn,
      formatLabelBn: meta.labelBn,
      shortFormatEn: meta.shortLabelEn,
      shortFormatBn: meta.shortLabelBn,
      playerNameEn: player.knownAs,
      playerNameBn: getLocalizedPlayerName(player, 'bn', 'short'),
      debutDateFormattedEn: formatCapDebutDate(entry.debutDate, 'en'),
      debutDateFormattedBn: formatCapDebutDate(entry.debutDate, 'bn'),
      opponentEn: entry.opponentEn,
      opponentBn: entry.opponentBn,
      venueEn: entry.venueEn,
      venueBn: entry.venueBn,
      inaugural: entry.inaugural,
      highlightEn: entry.debutHighlightEn,
      highlightBn: entry.debutHighlightBn,
      imageUrl: player.imageUrl,
      roleEn: player.role,
      roleBn: translateRole(player.role, 'bn'),
    });
    track('cap_certificate_open', {
      format: entry.formatKey,
      cap_number: entry.capNumber,
      player_id: player.id,
      source: 'player_profile',
    });
  };

  return (
      <div className="bg-gray-50 dark:bg-slate-950 min-h-screen pb-20">
        <SEOHead 
          title={displayFullName}
          image={player.imageUrl}
          article={true}
          player={player}
        />
        {/* Header/Banner */}
        <div className="bg-flag-500 dark:bg-[#043628] pt-8 pb-28 md:pb-36 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-flag-600 via-flag-500 to-flag-500/80 dark:from-[#03251B] dark:via-[#043628] dark:to-slate-950/90" />
          <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-white/5" />
          <div className="absolute -left-8 -bottom-8 w-48 h-48 rounded-full bg-white/5" />
          <div className="absolute right-0 bottom-0 w-96 h-96 rounded-full bg-black/10 translate-x-1/3 translate-y-1/3" />

          {/* Navigation row */}
          <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-8 flex items-center justify-between">
            <Link to="/players" className="text-white flex items-center hover:text-flag-gold-400 transition-colors">
              <ArrowLeft className="w-5 h-5 mr-2" /> {t.common.backToPlayers}
            </Link>
            <div className="flex items-center space-x-2.5 sm:space-x-3">
              <button
                type="button"
                onClick={() => void toggleOfflinePlayer(player)}
                aria-pressed={isSavedOffline(player.id)}
                aria-label={isSavedOffline(player.id) ? t.pwa.removeOfflineAria : t.pwa.saveOfflineAria}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-colors border cursor-pointer ${
                  isSavedOffline(player.id)
                    ? 'bg-flag-gold-400 text-gray-950 border-flag-gold-300 shadow-xs'
                    : 'bg-white/10 hover:bg-white/20 text-white border-white/25'
                }`}
              >
                {isSavedOffline(player.id) ? (
                  <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {isSavedOffline(player.id) ? t.pwa.savedOffline : t.pwa.saveOffline}
                </span>
              </button>
              <FavoriteButton player={player} />
              <LanguageToggle variant="header" />
            </div>
          </div>

          {/* Player name block */}
          <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-8 mt-8">
            <div className="flex items-end justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 bg-white/15 border border-white/20 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest text-white/80">
                    {translateDivision(division, lang)} · {translateRole(player.role, lang)}
                  </span>
                  {playerCaptaincy.length > 0 && (
                    <a
                      href="#player-captaincy-heading"
                      className="inline-flex items-center gap-1.5 bg-flag-gold-400/20 border border-flag-gold-300/40 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest text-flag-gold-300 hover:bg-flag-gold-400/30 transition-colors"
                    >
                      <Crown className="w-3 h-3" aria-hidden="true" />
                      <span>
                        {isCurrentCaptain
                          ? t.playerDetail.currentCaptainBadge
                          : t.playerDetail.captainBadge}
                      </span>
                    </a>
                  )}
                </div>
                <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-white leading-none">
                  {displayName}
                </h1>
                <p className="text-white/60 text-sm font-medium mt-2">{heroSubtitle}</p>
              </div>
              <div className="hidden md:flex items-center gap-2">
                {player.formats.map(format => (
                  <span key={format} className="bg-white/15 border border-white/20 text-white text-[10px] font-black px-3 py-1.5 rounded-full uppercase tracking-widest">
                    {translateFormat(format, lang)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 -mt-20 md:-mt-28 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column: Profile Image & Basic Info */}
            <div className="lg:col-span-1">
              <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl overflow-hidden border border-gray-100 dark:border-slate-800">
                <div className="p-8 flex flex-col items-center text-center">
                  <div className="ring-4 ring-flag-500/20 dark:ring-emerald-400/25 ring-offset-4 dark:ring-offset-slate-900 rounded-full">
                    <PlayerAvatar name={player.fullName} imageUrl={player.imageUrl} division={division} size="xl" />
                  </div>
                  
                  <h2 className="mt-6 text-3xl font-bold text-gray-900 dark:text-slate-100 mb-2">{displayName}</h2>
                  <p className="text-flag-500 dark:text-emerald-400 font-bold uppercase tracking-widest text-sm">{translateRole(player.role, lang)}</p>
                  <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 mt-1">{translateDivision(division, lang)}</p>
                  
                  {player.district && (
                    <Link
                      to={`/districts/${encodeURIComponent(getCanonicalDistrictDisplay(player.district))}`}
                      className="flex items-center gap-1.5 mt-2 bg-flag-50 dark:bg-emerald-950/60 hover:bg-flag-100 dark:hover:bg-emerald-900/70 px-3 py-1 rounded-full transition-colors"
                    >
                      <MapPin className="w-3 h-3 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
                      <span className="text-xs font-bold text-flag-500 dark:text-emerald-300">
                        {translateDistrict(player.district, lang)}
                      </span>
                    </Link>
                  )}
                  
                  <div className="w-full space-y-4 text-left mt-6">
                    <div className="flex items-center text-gray-600 dark:text-slate-300">
                      <Calendar className="w-5 h-5 mr-3 text-gray-400 dark:text-slate-500" />
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase font-bold text-gray-400 dark:text-slate-400">{t.playerDetail.dob}</span>
                        <span className="text-sm font-medium tabular-nums">{formattedDob}</span>
                      </div>
                    </div>
                    <div className="flex items-center text-gray-600 dark:text-slate-300">
                      <MapPin className="w-5 h-5 mr-3 text-gray-400 dark:text-slate-500" />
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase font-bold text-gray-400 dark:text-slate-400">{t.playerDetail.birthPlace}</span>
                        <span className="text-sm font-medium">{translateBirthPlace(player.birthPlace, lang, player.birthPlaceBn)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="w-full mt-8 pt-8 border-t border-gray-100 dark:border-slate-800">
                    <h3 className="font-bold text-gray-900 dark:text-slate-100 mb-4 text-left">{t.playerDetail.formatsPlayed}</h3>
                    <div className="flex flex-wrap gap-2">
                      {player.formats.map(format => (
                        <span key={format} className="px-3 py-1 bg-flag-500 text-white text-xs font-bold rounded-full uppercase">
                          {translateFormat(format, lang)}
                        </span>
                      ))}
                    </div>
                  </div>

                  {officialCaps.length > 0 && (
                    <div className="w-full mt-6 pt-6 border-t border-gray-100 dark:border-slate-800 text-left">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <h3 className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-slate-400">
                          {lang === 'bn' ? 'অফিশিয়াল বাংলাদেশ ক্যাপ' : 'Official Bangladesh Caps'}
                        </h3>
                        <Link
                          to={`/caps?format=${officialCaps[0].formatKey}&cap=${officialCaps[0].capNumber}`}
                          className="text-[11px] font-bold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                        >
                          {lang === 'bn' ? 'ক্যাপ ওয়াল →' : 'Cap Wall →'}
                        </Link>
                      </div>
                      <div className="space-y-2">
                        {officialCaps.map((capEntry) => {
                          const meta = CAP_FORMAT_META[capEntry.formatKey];
                          const isWomenCap = meta.division === 'women';
                          return (
                            <div
                              key={capEntry.id}
                              className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-200/80 dark:border-slate-700/80"
                            >
                              <Link
                                to={`/caps?format=${capEntry.formatKey}&cap=${capEntry.capNumber}`}
                                className="min-w-0 flex-1 group"
                              >
                                <div className="flex items-baseline gap-2">
                                  <span
                                    className={`text-sm font-black tabular-nums ${
                                      isWomenCap
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : 'text-flag-600 dark:text-emerald-400'
                                    }`}
                                  >
                                    #{formatNumber(capEntry.capNumber, lang)}
                                  </span>
                                  <span className="text-xs font-bold text-gray-900 dark:text-slate-100 group-hover:text-flag-600 dark:group-hover:text-emerald-400 transition-colors truncate">
                                    {lang === 'bn' ? meta.shortLabelBn : meta.shortLabelEn}
                                  </span>
                                </div>
                                <p className="text-[11px] text-gray-500 dark:text-slate-400 truncate tabular-nums mt-0.5">
                                  {formatCapDebutDate(capEntry.debutDate, lang)} ·{' '}
                                  {lang === 'bn'
                                    ? `বনাম ${capEntry.opponentBn}`
                                    : `vs ${capEntry.opponentEn}`}
                                </p>
                              </Link>
                              <button
                                type="button"
                                onClick={() => handleOpenCapCertificate(capEntry)}
                                title={
                                  lang === 'bn'
                                    ? 'ক্যাপ সার্টিফিকেট ডাউনলোড (PNG)'
                                    : 'Download Cap Certificate (PNG)'
                                }
                                aria-label={
                                  lang === 'bn'
                                    ? `${meta.shortLabelBn} #${capEntry.capNumber} সার্টিফিকেট`
                                    : `${meta.shortLabelEn} #${capEntry.capNumber} Certificate`
                                }
                                className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 hover:border-flag-500 dark:hover:border-emerald-400 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors cursor-pointer shrink-0"
                              >
                                <ImageDown className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="w-full mt-6 bg-gray-50 dark:bg-slate-800/70 rounded-2xl p-4">
                    {totalMatches > 0 ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div>
                            <p className="text-lg font-black text-gray-900 dark:text-slate-100 tabular-nums">{formatNumber(totalRuns, lang)}</p>
                            <p className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase">{t.common.runs}</p>
                          </div>
                          <div>
                            <p className="text-lg font-black text-gray-900 dark:text-slate-100 tabular-nums">{formatNumber(totalWickets, lang)}</p>
                            <p className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase">{t.common.wickets}</p>
                          </div>
                          <div>
                            <p className="text-lg font-black text-gray-900 dark:text-slate-100 tabular-nums">{formatNumber(totalMatches, lang)}</p>
                            <p className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase">{t.common.matches}</p>
                          </div>
                        </div>

                        {(careerAgg.highScore || careerAgg.bestBowling || careerAgg.hundreds > 0 || careerAgg.fifties > 0) && (
                          <div className="grid grid-cols-3 gap-2 text-center pt-2.5 border-t border-gray-200/70 dark:border-slate-700 tabular-nums">
                            <div>
                              <p className="text-xs font-bold text-gray-900 dark:text-slate-100">
                                {localizeStatFigure(careerAgg.highScore, lang)}
                              </p>
                              <p className="text-[9px] font-bold text-gray-400 dark:text-slate-400 uppercase">{t.common.hsShort}</p>
                            </div>
                            <div>
                              <p className="text-xs font-bold text-gray-900 dark:text-slate-100">
                                {totalRuns > 0
                                  ? `${formatNumber(careerAgg.hundreds, lang)}/${formatNumber(careerAgg.fifties, lang)}`
                                  : '—'}
                              </p>
                              <p className="text-[9px] font-bold text-gray-400 dark:text-slate-400 uppercase">{t.common.hundredsFifties}</p>
                            </div>
                            <div>
                              <p className="text-xs font-bold text-gray-900 dark:text-slate-100">
                                {localizeStatFigure(careerAgg.bestBowling, lang)}
                              </p>
                              <p className="text-[9px] font-bold text-gray-400 dark:text-slate-400 uppercase">{t.common.bbiShort}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-1">
                        <p className="text-xs font-black text-flag-500 dark:text-emerald-400 uppercase tracking-wider">
                          {division === 'domestic' ? t.common.domesticCircuit : t.common.squadMember}
                        </p>
                        <p className="text-[11px] font-medium text-gray-500 dark:text-slate-400 mt-1">
                          {t.playerDetail.noIntlCapsSummary}
                        </p>
                      </div>
                    )}
                  </div>

                  {player.sourceUrls.length > 0 && (
                    <div className="w-full mt-6">
                      <a 
                        href={player.sourceUrls[0]} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center justify-center w-full py-2 px-4 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
                      >
                        {t.playerDetail.cricinfoProfile} <ExternalLink className="ml-2 w-4 h-4" />
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Bio & Stats */}
            <div className="lg:col-span-2 space-y-8">
              {/* Biography */}
              <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 flex items-center">
                    <Star className="w-6 h-6 mr-2 text-flag-gold-400 fill-flag-gold-400" />
                    {t.playerDetail.biography}
                  </h2>
                  <div className="flex items-center space-x-2 text-xs font-bold text-gray-400 dark:text-slate-400 uppercase tracking-widest">
                    <Languages className="w-4 h-4" />
                    <span>{lang === 'en' ? t.common.english : t.common.bangla}</span>
                  </div>
                </div>
                <p className={`text-gray-600 dark:text-slate-300 leading-relaxed text-lg ${lang === 'bn' ? 'font-medium' : ''}`}>
                  {bio}
                </p>
              </div>

              {/* Achievements */}
              {achievements && achievements.length > 0 && (
                <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-6 flex items-center">
                    <Medal className="w-6 h-6 mr-2 text-flag-gold-400" />
                    {t.playerDetail.achievements}
                  </h2>
                  <ul className="space-y-4">
                    {achievements.map((achievement, index) => (
                      <li key={index} className="flex items-start">
                        <div className="flex-shrink-0 w-6 h-6 rounded-full bg-flag-gold-50 dark:bg-amber-950/60 flex items-center justify-center mr-3 mt-1">
                          <span className="text-flag-gold-600 dark:text-amber-300 text-xs font-bold tabular-nums">{formatNumber(index + 1, lang)}</span>
                        </div>
                        <span className={`text-gray-700 dark:text-slate-200 ${lang === 'bn' ? 'font-medium' : ''}`}>{achievement}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Awards & Accolades */}
              {player.awards && player.awards.length > 0 && (
                <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-6 flex items-center">
                    <Award className="w-6 h-6 mr-2 text-flag-500 dark:text-emerald-400" />
                    {t.playerDetail.awards}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[...player.awards]
                      .sort((a, b) => b.year - a.year)
                      .map((award, index) => {
                        const localizedAward = getLocalizedAward(award, lang);
                        return (
                          <div key={index} className="p-4 bg-gray-50 dark:bg-slate-800/70 rounded-xl border border-gray-100 dark:border-slate-700/80 hover:border-flag-200 dark:hover:border-emerald-700 transition-colors group">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-black text-flag-500 dark:text-emerald-400 uppercase tracking-widest tabular-nums">
                                {lang === 'bn' ? award.year.toLocaleString('bn-BD', { useGrouping: false }) : award.year}
                              </span>
                              <Trophy className="w-4 h-4 text-gray-300 dark:text-slate-600 group-hover:text-flag-gold-400 transition-colors" />
                            </div>
                            <h3 className="font-bold text-gray-900 dark:text-slate-100 mb-1">{localizedAward.name}</h3>
                            <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed">{localizedAward.significance}</p>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Compare CTA */}
              <div className="bg-gradient-to-r from-flag-500 to-flag-600 dark:from-[#043628] dark:to-[#06523C] p-6 rounded-2xl text-white flex items-center justify-between gap-4 border border-transparent dark:border-emerald-800/60">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-white/60 mb-1">{t.playerDetail.headToHead}</p>
                  <h3 className="text-xl font-black uppercase tracking-tight">
                    {t.playerDetail.comparePlayer} {displayName}
                  </h3>
                  <p className="text-white/70 text-sm mt-1">
                    {t.playerDetail.compareDescPrefix} {displayName}{lang === 'bn' ? '' : ' '}
                    {t.playerDetail.compareDescSuffix}
                  </p>
                </div>
                <Link
                  to={`/compare?a=${player.id}`}
                  className="flex-shrink-0 bg-white text-flag-500 px-5 py-3 rounded-xl font-bold text-sm hover:bg-flag-50 transition-colors flex items-center gap-2"
                >
                  <GitCompare className="w-4 h-4" />
                  {t.nav.compare}
                </Link>
              </div>

              {/* Career Stats */}
              <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 flex items-center">
                    <Trophy className="w-6 h-6 mr-2 text-flag-red-500 dark:text-rose-400" />
                    {t.playerDetail.careerStats}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setStatCardOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shadow-xs"
                  >
                    <ImageDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.statCard.openBtn}</span>
                  </button>
                </div>
                
                <PlayerStatsTable
                  stats={player.statsSummary}
                  role={player.role}
                  division={division}
                  formats={player.formats}
                  sourceUrl={player.sourceUrls?.[0]}
                />
              </div>

              {/* Visual Career Charts (Format Breakdown & Impact Radar) */}
              <PlayerCareerCharts player={player} />

              {/* Chronological Career Form & Milestone Timeline */}
              <PlayerCareerTimeline
                player={player}
                officialCaps={officialCaps}
                captaincy={playerCaptaincy}
                milestones={playerMilestones}
              />

              {/* Captaincy Record (automatically populated from captains.json / live catalog) */}
              <PlayerCaptaincySection records={playerCaptaincy} />

              {/* Historic Moments (automatically populated from milestones.json / live catalog) */}
              <PlayerMilestonesSection
                milestones={playerMilestones}
                currentPlayerId={player.id}
                allPlayers={players}
                eras={eras}
              />

              {/* Historic Match Scorecards Played */}
              <PlayerHistoricMatchesSection player={player} />

              {/* Domestic & BPL Heritage Context */}
              <PlayerDomesticHeritageSection player={player} />

              {/* Era Tags */}
              <div className="flex flex-wrap gap-3">
                {player.eraTags.map((tag) => {
                  const isDecadeTag = /^\d{4}s$/i.test(tag.trim());
                  return (
                    <Link
                      key={tag}
                      to={resolveEraTagRoute(tag, eras)}
                      className="bg-white dark:bg-slate-900 px-5 py-2.5 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 flex items-center space-x-2 hover:border-flag-500 dark:hover:border-emerald-500 hover:bg-flag-50 dark:hover:bg-emerald-950/50 transition-all group"
                    >
                      <Award className="w-4 h-4 text-flag-gold-400" />
                      <span className="text-sm font-bold text-gray-700 dark:text-slate-200 group-hover:text-flag-500 dark:group-hover:text-emerald-400 uppercase tracking-wide">
                        {translateEraTag(tag, lang)}
                        {isDecadeTag && t.playerDetail.eraSuffix ? ` ${t.playerDetail.eraSuffix}` : ''}
                      </span>
                    </Link>
                  );
                })}
              </div>

              {/* Share Buttons */}
              <ShareButtons 
                title={
                  lang === 'bn'
                    ? `${displayFullName} - বাংলাদেশ ক্রিকেটার প্রোফাইল`
                    : `${player.fullName} - Bangladesh Cricketer Profile`
                }
                url={window.location.href} 
                playerName={displayFullName}
              />
            </div>
          </div>

          {/* Teammates & Same-District Tigers (shown on every profile page) */}
          <ConnectedTigersSection currentPlayer={player} bundle={connectedBundle} />
        </div>

        {/* Feedback Button */}
        <FeedbackButton playerId={player.id} playerName={displayFullName} />

        {/* Downloadable PNG Stat Card Modal */}
        <StatCardModal
          isOpen={statCardOpen}
          onClose={() => setStatCardOpen(false)}
          mode="player"
          player={player}
        />

        {/* Downloadable PNG Cap Certificate Modal */}
        {selectedCapCertificate && (
          <StatCardModal
            isOpen={Boolean(selectedCapCertificate)}
            onClose={() => setSelectedCapCertificate(null)}
            mode="cap"
            cap={selectedCapCertificate}
          />
        )}
      </div>
  );
}
