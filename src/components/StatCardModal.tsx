import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Download,
  Facebook,
  FileText,
  Globe,
  ImageDown,
  Loader2,
  MessageCircle,
  RotateCcw,
  Send,
  Share2,
  SlidersHorizontal,
  Twitter,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useTrackEvent } from '../hooks/useTrackEvent';
import {
  Language,
  formatNumber,
  translateCaptainName,
  translateFormat,
} from '../i18n/translations';
import { Player } from '../types/player';
import { HistoricMatch } from '../data/historicMatches';
import {
  ArcadeScoreCardPayload,
  CapCertificatePayload,
  ComparisonCardFormat,
  ComparisonCardStatsInput,
  DailyStreakCardPayload,
  DebateVerdictCardPayload,
  DreamXiPosterMode,
  DreamXiPosterTotals,
  FanPassportCardPayload,
  GeneratedStatCard,
  HonorCardPayload,
  JerseyCardPayload,
  MatchdayCardPayload,
  PartnershipCardPayload,
  PlayerCardScope,
  RecordBookCardPayload,
  RivalryCardPayload,
  StatCardAspect,
  StatCardImageFormat,
  StatCardScale,
  StatCardTheme,
  ThrillerCardPayload,
  TigressCardPayload,
  TrophyCardPayload,
  convertCardBlobFormat,
  generateArcadeScoreCardPng,
  generateCapCertificatePng,
  generateComparisonStatCardPng,
  generateDailyStreakCardPng,
  generateDebateCardPng,
  generateDreamXiPosterPng,
  generateFanPassportCardPng,
  generateHonorCardPng,
  generateJerseyCardPng,
  generateMatchMemoryCardPng,
  generateMatchdayCardPng,
  generatePartnershipCardPng,
  generatePlayerStatCardPng,
  generateRecordBookCardPng,
  generateRivalryCardPng,
  generateThrillerCardPng,
  generateTigressCardPng,
  generateTrophyCardPng,
} from '../utils/statCardCanvas';

const THEME_OPTIONS: Array<{
  id: StatCardTheme;
  labelEn: string;
  labelBn: string;
  swatchClass: string;
}> = [
  { id: 'emerald', labelEn: 'Emerald', labelBn: 'সবুজ', swatchClass: 'bg-[#006A4E]' },
  { id: 'crimson', labelEn: 'Crimson', labelBn: 'লাল', swatchClass: 'bg-[#B91C1C]' },
  { id: 'midnight', labelEn: 'Midnight', labelBn: 'মিডনাইট', swatchClass: 'bg-slate-900' },
  { id: 'ivory', labelEn: 'Ivory', labelBn: 'আইভরি', swatchClass: 'bg-[#F3EFE3] border border-gray-300' },
];

interface BaseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface PlayerStatCardModalProps extends BaseModalProps {
  mode: 'player';
  player: Player;
  initialScope?: PlayerCardScope;
}

interface ComparisonStatCardModalProps extends BaseModalProps {
  mode: 'comparison';
  playerA: Player;
  playerB: Player;
  playerC?: Player | null;
  format: ComparisonCardFormat;
  availableFormats?: ComparisonCardFormat[];
  onFormatChange?: (format: ComparisonCardFormat) => void;
  statsA: ComparisonCardStatsInput | null;
  statsB: ComparisonCardStatsInput | null;
  statsC?: ComparisonCardStatsInput | null;
  scorecard: { scoreA: number; scoreB: number; scoreC?: number; ties: number } | null;
  verdictLine?: string;
}

interface DreamXiStatCardModalProps extends BaseModalProps {
  mode: 'dream-xi';
  players: Player[];
  squadMode: DreamXiPosterMode;
  squadName: string;
  captainId: string | null;
  viceCaptainId: string | null;
  totals: DreamXiPosterTotals;
  shareUrl?: string;
}

interface MatchStatCardModalProps extends BaseModalProps {
  mode: 'match';
  match: HistoricMatch;
  playerOfMatch?: Player | null;
}

interface RecordStatCardModalProps extends BaseModalProps {
  mode: 'record';
  record: RecordBookCardPayload;
}

interface DailyStatCardModalProps extends BaseModalProps {
  mode: 'daily';
  daily: DailyStreakCardPayload;
}

interface CapStatCardModalProps extends BaseModalProps {
  mode: 'cap';
  cap: CapCertificatePayload;
}

interface MatchdayStatCardModalProps extends BaseModalProps {
  mode: 'matchday';
  matchday: MatchdayCardPayload;
}

interface DebateStatCardModalProps extends BaseModalProps {
  mode: 'debate';
  debate: DebateVerdictCardPayload;
}

interface PassportStatCardModalProps extends BaseModalProps {
  mode: 'passport';
  passport: FanPassportCardPayload;
}

interface RivalryStatCardModalProps extends BaseModalProps {
  mode: 'rivalry';
  rivalry: RivalryCardPayload;
}

interface PartnershipStatCardModalProps extends BaseModalProps {
  mode: 'partnership';
  partnership: PartnershipCardPayload;
}

interface ArcadeStatCardModalProps extends BaseModalProps {
  mode: 'arcade';
  arcade: ArcadeScoreCardPayload;
}

interface HonorStatCardModalProps extends BaseModalProps {
  mode: 'honor';
  honor: HonorCardPayload;
}

interface TigressStatCardModalProps extends BaseModalProps {
  mode: 'tigress';
  tigress: TigressCardPayload;
}

interface ThrillerStatCardModalProps extends BaseModalProps {
  mode: 'thriller';
  thriller: ThrillerCardPayload;
}

interface JerseyStatCardModalProps extends BaseModalProps {
  mode: 'jersey';
  jersey: JerseyCardPayload;
}

interface TrophyStatCardModalProps extends BaseModalProps {
  mode: 'trophy';
  trophy: TrophyCardPayload;
}

export type StatCardModalProps =
  | PlayerStatCardModalProps
  | ComparisonStatCardModalProps
  | DreamXiStatCardModalProps
  | MatchStatCardModalProps
  | RecordStatCardModalProps
  | DailyStatCardModalProps
  | CapStatCardModalProps
  | MatchdayStatCardModalProps
  | DebateStatCardModalProps
  | PassportStatCardModalProps
  | RivalryStatCardModalProps
  | PartnershipStatCardModalProps
  | ArcadeStatCardModalProps
  | HonorStatCardModalProps
  | TigressStatCardModalProps
  | ThrillerStatCardModalProps
  | JerseyStatCardModalProps
  | TrophyStatCardModalProps;

export default function StatCardModal(props: StatCardModalProps) {
  const { isOpen, onClose, mode } = props;
  const { lang, t } = useLanguage();
  const { track } = useTrackEvent();

  const [aspect, setAspect] = useState<StatCardAspect>(() =>
    mode === 'dream-xi' ? 'poster' : 'landscape'
  );
  const [cardLang, setCardLang] = useState<Language>(lang);
  const [playerScope, setPlayerScope] = useState<PlayerCardScope>(() =>
    mode === 'player' && props.initialScope ? props.initialScope : 'Career'
  );
  const [theme, setTheme] = useState<StatCardTheme>('emerald');
  const [imageFormat, setImageFormat] = useState<StatCardImageFormat>('png');
  const [exportScale, setExportScale] = useState<StatCardScale>(1);
  const [customTagline, setCustomTagline] = useState('');
  const [debouncedTagline, setDebouncedTagline] = useState('');
  const [showDistrict, setShowDistrict] = useState(true);
  const [showFullName, setShowFullName] = useState(true);
  const [showFormatBadges, setShowFormatBadges] = useState(true);
  const [showProfileUrl, setShowProfileUrl] = useState(true);
  const [showCustomize, setShowCustomize] = useState(false);

  const [generated, setGenerated] = useState<GeneratedStatCard | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const captionTimerRef = useRef<number | null>(null);

  const playerId = mode === 'player' ? props.player.id : undefined;
  const initialScopeProp = mode === 'player' ? props.initialScope : undefined;

  // Debounce custom tagline so typing doesn't thrash canvas rendering
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedTagline(customTagline);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [customTagline]);

  // Keep default aspect valid when switching modal mode
  useEffect(() => {
    setAspect((prev) => {
      if (mode === 'dream-xi') {
        return prev === 'landscape' ? 'landscape' : 'poster';
      }
      if (mode === 'comparison' || mode === 'player') {
        return prev === 'square' || prev === 'story' ? prev : 'landscape';
      }
      return prev === 'square' ? 'square' : 'landscape';
    });
  }, [mode]);

  // Reset player scope when switching player or opening with an initialScope
  useEffect(() => {
    if (isOpen && mode === 'player') {
      setPlayerScope(initialScopeProp || 'Career');
    } else if (mode === 'player') {
      setPlayerScope('Career');
    }
  }, [isOpen, playerId, mode, initialScopeProp]);

  // Sync card language with global app language when modal opens or app language changes
  useEffect(() => {
    if (isOpen) {
      setCardLang(lang);
    }
  }, [isOpen, lang]);

  const dreamXiRenderSig =
    mode === 'dream-xi'
      ? `${props.squadMode}|${props.squadName}|${props.captainId || ''}|${props.viceCaptainId || ''}|${props.players
          .map((p) => p.id)
          .join(',')}|${props.totals.runs}:${props.totals.wickets}:${props.totals.hundreds}:${props.totals.fiveWickets}`
      : '';

  // Available scopes in player mode
  const availablePlayerScopes = useMemo<PlayerCardScope[]>(() => {
    if (mode !== 'player') return ['Career'];
    const p = props.player;
    const scopes: PlayerCardScope[] = ['Career'];
    if (p.formats.includes('Test') && p.statsSummary.test?.matches) scopes.push('Test');
    if (p.formats.includes('ODI') && p.statsSummary.odi?.matches) scopes.push('ODI');
    if (p.formats.includes('T20I') && p.statsSummary.t20i?.matches) scopes.push('T20I');
    return scopes;
  }, [mode, mode === 'player' ? props.player : null]);

  // Body scroll lock and Escape key
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (captionTimerRef.current !== null) {
        window.clearTimeout(captionTimerRef.current);
      }
    };
  }, []);

  // Render PNG on canvas whenever modal is open or options change
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setRendering(true);
    setRenderError(false);

    const run = async () => {
      try {
        const baseResult =
          mode === 'player'
            ? await generatePlayerStatCardPng({
                player: props.player,
                lang: cardLang,
                scope: playerScope,
                aspect:
                  aspect === 'square'
                    ? 'square'
                    : aspect === 'story'
                      ? 'story'
                      : 'landscape',
                theme,
                customTagline: debouncedTagline,
                showDistrict,
                showFullName,
                showFormatBadges,
                showProfileUrl,
                imageFormat,
                scale: exportScale,
              })
            : mode === 'comparison'
              ? await generateComparisonStatCardPng({
                  playerA: props.playerA,
                  playerB: props.playerB,
                  playerC: props.playerC ?? null,
                  statsA: props.statsA,
                  statsB: props.statsB,
                  statsC: props.statsC ?? null,
                  scorecard: props.scorecard,
                  format: props.format,
                  lang: cardLang,
                  aspect:
                    aspect === 'square'
                      ? 'square'
                      : aspect === 'story'
                        ? 'story'
                        : 'landscape',
                  verdictLine: props.verdictLine,
                })
              : mode === 'match'
                ? await generateMatchMemoryCardPng({
                    match: props.match,
                    playerOfMatch: props.playerOfMatch,
                    lang: cardLang,
                    aspect: aspect === 'square' ? 'square' : 'landscape',
                  })
                : mode === 'record'
                  ? await generateRecordBookCardPng({
                      record: props.record,
                      lang: cardLang,
                      aspect: aspect === 'square' ? 'square' : 'landscape',
                    })
                  : mode === 'daily'
                    ? await generateDailyStreakCardPng({
                        daily: props.daily,
                        lang: cardLang,
                        aspect: aspect === 'square' ? 'square' : 'landscape',
                      })
                    : mode === 'cap'
                      ? await generateCapCertificatePng({
                          cap: props.cap,
                          lang: cardLang,
                          aspect: aspect === 'square' ? 'square' : 'landscape',
                        })
                      : mode === 'matchday'
                        ? await generateMatchdayCardPng({
                            matchday: props.matchday,
                            lang: cardLang,
                            aspect: aspect === 'square' ? 'square' : 'landscape',
                          })
                        : mode === 'debate'
                          ? await generateDebateCardPng({
                              debate: props.debate,
                              lang: cardLang,
                              aspect: aspect === 'square' ? 'square' : 'landscape',
                            })
                          : mode === 'passport'
                            ? await generateFanPassportCardPng({
                                passport: props.passport,
                                lang: cardLang,
                                aspect: aspect === 'square' ? 'square' : 'landscape',
                              })
                            : mode === 'rivalry'
                              ? await generateRivalryCardPng({
                                  rivalry: props.rivalry,
                                  lang: cardLang,
                                  aspect: aspect === 'square' ? 'square' : 'landscape',
                                })
                              : mode === 'partnership'
                                ? await generatePartnershipCardPng({
                                    partnership: props.partnership,
                                    lang: cardLang,
                                    aspect: aspect === 'square' ? 'square' : 'landscape',
                                  })
                                : mode === 'arcade'
                                  ? await generateArcadeScoreCardPng({
                                      arcade: props.arcade,
                                      lang: cardLang,
                                      aspect: aspect === 'square' ? 'square' : 'landscape',
                                    })
                                  : mode === 'honor'
                                    ? await generateHonorCardPng({
                                        honor: props.honor,
                                        lang: cardLang,
                                        aspect: aspect === 'square' ? 'square' : 'landscape',
                                      })
                                    : mode === 'tigress'
                                      ? await generateTigressCardPng({
                                          tigress: props.tigress,
                                          lang: cardLang,
                                          aspect: aspect === 'square' ? 'square' : 'landscape',
                                        })
                                      : mode === 'thriller'
                                        ? await generateThrillerCardPng({
                                            thriller: props.thriller,
                                            lang: cardLang,
                                            aspect: aspect === 'square' ? 'square' : 'landscape',
                                          })
                                        : mode === 'jersey'
                                          ? await generateJerseyCardPng({
                                              jersey: props.jersey,
                                              lang: cardLang,
                                              aspect: aspect === 'square' ? 'square' : 'landscape',
                                            })
                                          : mode === 'trophy'
                                            ? await generateTrophyCardPng({
                                                trophy: props.trophy,
                                                lang: cardLang,
                                                aspect: aspect === 'square' ? 'square' : 'landscape',
                                              })
                                        : await generateDreamXiPosterPng({
                                      players: props.players,
                                      mode: props.squadMode,
                                      squadName: props.squadName,
                                      captainId: props.captainId,
                                      viceCaptainId: props.viceCaptainId,
                                      totals: props.totals,
                                      lang: cardLang,
                                      aspect:
                                        aspect === 'landscape'
                                          ? 'landscape'
                                          : aspect === 'story'
                                            ? 'story'
                                            : 'poster',
                                    });
        const result =
          mode === 'player'
            ? baseResult
            : await convertCardBlobFormat(baseResult, imageFormat, exportScale);
        if (!cancelled) {
          setGenerated(result);
        }
      } catch {
        if (!cancelled) {
          setRenderError(true);
          setGenerated(null);
        }
      } finally {
        if (!cancelled) {
          setRendering(false);
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    mode,
    cardLang,
    aspect,
    playerScope,
    theme,
    imageFormat,
    exportScale,
    debouncedTagline,
    showDistrict,
    showFullName,
    showFormatBadges,
    showProfileUrl,
    dreamXiRenderSig,
    mode === 'player' ? props.player : mode === 'comparison' ? props.playerA : null,
    mode === 'comparison' ? props.playerB : null,
    mode === 'comparison' ? props.playerC : null,
    mode === 'comparison' ? props.format : null,
    mode === 'comparison' ? props.statsA : null,
    mode === 'comparison' ? props.statsB : null,
    mode === 'comparison' ? props.statsC : null,
    mode === 'comparison' ? props.scorecard : null,
    mode === 'comparison' ? props.verdictLine : null,
    mode === 'match' ? props.match.id : null,
    mode === 'match' ? props.playerOfMatch?.id : null,
    mode === 'record' ? props.record.id : null,
    mode === 'daily' ? `${props.daily.dateKey}_${props.daily.attempts}_${props.daily.currentStreak}` : null,
    mode === 'cap' ? `${props.cap.id}_${props.cap.capNumber}` : null,
    mode === 'matchday'
      ? `${props.matchday.fixtureId}_${props.matchday.winnerPickLabelEn}_${props.matchday.starNameEn || ''}_${props.matchday.totalWinnerVotes}`
      : null,
    mode === 'debate'
      ? `${props.debate.debateId}_${props.debate.userVote || 'none'}_${props.debate.totalVotes}`
      : null,
    mode === 'passport'
      ? `${props.passport.passportCode}_${props.passport.fanName}_${props.passport.totalXp}_${props.passport.unlockedBadges}`
      : null,
    mode === 'rivalry'
      ? `${props.rivalry.rivalryId}_${props.rivalry.confidencePct ?? 'none'}_${props.rivalry.confidenceVotes}`
      : null,
    mode === 'partnership'
      ? `${props.partnership.id}_${props.partnership.votes}`
      : null,
    mode === 'arcade'
      ? `${props.arcade.game}_${props.arcade.score}_${props.arcade.nickname}`
      : null,
    mode === 'honor'
      ? `${props.honor.id}_${props.honor.votes}`
      : null,
    mode === 'tigress'
      ? `${props.tigress.id}_${props.tigress.votes}`
      : null,
    mode === 'thriller'
      ? `${props.thriller.id}_${props.thriller.votes}`
      : null,
    mode === 'jersey'
      ? `${props.jersey.id}_${props.jersey.votes}`
      : null,
    mode === 'trophy'
      ? `${props.trophy.id}_${props.trophy.votes}`
      : null,
  ]);

  if (!isOpen) return null;

  const fileExt = imageFormat === 'jpeg' ? 'jpg' : imageFormat;
  const baseFileName =
    mode === 'player'
      ? `cricketerbd-${props.player.id}-${playerScope.toLowerCase()}-${aspect}-${theme}-${cardLang}`
      : mode === 'comparison'
        ? `cricketerbd-${props.playerA.id}-vs-${props.playerB.id}${props.playerC ? `-vs-${props.playerC.id}` : ''}-${props.format.toLowerCase()}-${aspect}-${cardLang}`
        : mode === 'match'
          ? `cricketerbd-match-${props.match.id}-${aspect}-${cardLang}`
          : mode === 'record'
            ? `cricketerbd-record-${props.record.id}-${aspect}-${cardLang}`
            : mode === 'daily'
              ? `cricketerbd-daily-tiger-${props.daily.puzzleNumber}-${aspect}-${cardLang}`
              : mode === 'cap'
                ? `cricketerbd-cap-${props.cap.formatKey}-${props.cap.capNumber}-${aspect}-${cardLang}`
                : mode === 'matchday'
                  ? `cricketerbd-matchday-${props.matchday.fixtureId}-${aspect}-${cardLang}`
                  : mode === 'debate'
                    ? `cricketerbd-debate-${props.debate.debateId}-${aspect}-${cardLang}`
                    : mode === 'passport'
                      ? `cricketerbd-passport-${props.passport.passportCode.toLowerCase()}-${aspect}-${cardLang}`
                      : mode === 'rivalry'
                        ? `cricketerbd-rivalry-${props.rivalry.rivalryId}-${aspect}-${cardLang}`
                        : mode === 'partnership'
                          ? `cricketerbd-partnership-${props.partnership.id}-${aspect}-${cardLang}`
                          : mode === 'arcade'
                            ? `cricketerbd-arcade-${props.arcade.game}-${props.arcade.score}-${aspect}-${cardLang}`
                            : mode === 'honor'
                              ? `cricketerbd-honor-${props.honor.id}-${aspect}-${cardLang}`
                              : mode === 'tigress'
                                ? `cricketerbd-tigress-${props.tigress.id}-${aspect}-${cardLang}`
                                : mode === 'thriller'
                                  ? `cricketerbd-thriller-${props.thriller.id}-${aspect}-${cardLang}`
                                  : mode === 'jersey'
                                    ? `cricketerbd-jersey-${props.jersey.id}-${aspect}-${cardLang}`
                                    : mode === 'trophy'
                                      ? `cricketerbd-trophy-${props.trophy.id}-${aspect}-${cardLang}`
                                      : `cricketerbd-dream-xi-${props.squadMode}-${aspect}-${cardLang}`;
  const fileName = `${baseFileName}${exportScale === 2 ? '-2x' : ''}.${fileExt}`;

  const shareTitle =
    mode === 'player'
      ? cardLang === 'bn'
        ? `${translateCaptainName(props.player.knownAs, 'bn', props.player.id)} — বাংলাদেশ ক্রিকেট পরিসংখ্যান`
        : `${props.player.knownAs} — Bangladesh Cricket Stat Card`
      : mode === 'comparison'
        ? cardLang === 'bn'
          ? `${translateCaptainName(props.playerA.knownAs, 'bn', props.playerA.id)} বনাম ${translateCaptainName(props.playerB.knownAs, 'bn', props.playerB.id)}${props.playerC ? ` বনাম ${translateCaptainName(props.playerC.knownAs, 'bn', props.playerC.id)}` : ''}`
          : `${props.playerA.knownAs} vs ${props.playerB.knownAs}${props.playerC ? ` vs ${props.playerC.knownAs}` : ''} Head-to-Head`
        : mode === 'match'
          ? cardLang === 'bn'
            ? `${props.match.titleBn} — ${props.match.resultBn}`
            : `${props.match.titleEn} — ${props.match.resultEn}`
          : mode === 'record'
            ? cardLang === 'bn'
              ? `${props.record.titleBn} (${props.record.figure})`
              : `${props.record.titleEn} (${props.record.figure})`
            : mode === 'daily'
              ? cardLang === 'bn'
                ? `দৈনিক টাইগার চ্যালেঞ্জ #${props.daily.puzzleNumber} (${props.daily.won ? `${props.daily.attempts}/${props.daily.maxAttempts}` : `X/${props.daily.maxAttempts}`})`
                : `Daily Mystery Tiger #${props.daily.puzzleNumber} (${props.daily.won ? `${props.daily.attempts}/${props.daily.maxAttempts}` : `X/${props.daily.maxAttempts}`})`
              : mode === 'cap'
                ? cardLang === 'bn'
                  ? `${props.cap.playerNameBn} — বাংলাদেশ ${props.cap.shortFormatBn} #${props.cap.capNumber}`
                  : `${props.cap.playerNameEn} — Bangladesh ${props.cap.shortFormatEn} #${props.cap.capNumber}`
                : mode === 'matchday'
                  ? cardLang === 'bn'
                    ? `${props.matchday.seriesBn} — আমার ম্যাচডে প্রেডিকশন: ${props.matchday.winnerPickLabelBn}`
                    : `${props.matchday.seriesEn} — My Matchday Pick: ${props.matchday.winnerPickLabelEn}`
                  : mode === 'debate'
                    ? cardLang === 'bn'
                      ? `${props.debate.titleBn} — বিতর্ক মঞ্চের রায়`
                      : `${props.debate.titleEn} — Debate Arena Verdict`
                    : mode === 'passport'
                      ? cardLang === 'bn'
                        ? `${props.passport.fanName} — ${props.passport.rankTitleBn} (${props.passport.unlockedBadges}/${props.passport.totalBadges} ব্যাজ)`
                        : `${props.passport.fanName} — ${props.passport.rankTitleEn} (${props.passport.unlockedBadges}/${props.passport.totalBadges} Badges)`
                      : mode === 'rivalry'
                        ? cardLang === 'bn'
                          ? `বাংলাদেশ বনাম ${props.rivalry.opponentBn} — প্রতিদ্বন্দ্বিতা ডসিয়ার`
                          : `Bangladesh vs ${props.rivalry.opponentEn} — Rivalry Dossier`
                        : mode === 'partnership'
                          ? cardLang === 'bn'
                            ? `${props.partnership.titleBn} (${props.partnership.headlineStatBn})`
                            : `${props.partnership.titleEn} (${props.partnership.headlineStatEn})`
                          : mode === 'arcade'
                            ? cardLang === 'bn'
                              ? `${props.arcade.nickname} — ক্রিকেটার.বিডি আর্কেড স্কোর (${props.arcade.score})`
                              : `${props.arcade.nickname} — Cricketer.bd Arcade Score (${props.arcade.score})`
                            : mode === 'honor'
                              ? cardLang === 'bn'
                                ? `${props.honor.playerNameBn} — ${props.honor.figureBn} (${props.honor.opponentBn})`
                                : `${props.honor.playerNameEn} — ${props.honor.figureEn} (${props.honor.opponentEn})`
                              : mode === 'tigress'
                                ? cardLang === 'bn'
                                  ? `${props.tigress.nameBn} — বাংলাদেশ নারী ক্রিকেট হাব`
                                  : `${props.tigress.nameEn} — Tigresses Women’s Cricket Hub`
                                : mode === 'thriller'
                                  ? cardLang === 'bn'
                                    ? `${props.thriller.titleBn} — হ্যাটট্রিক ও থ্রিলার ভল্ট`
                                    : `${props.thriller.titleEn} — Hat-Tricks & Thrillers Vault`
                                  : mode === 'jersey'
                                    ? cardLang === 'bn'
                                      ? `${props.jersey.titleBn} — জার্সি আর্কাইভ`
                                      : `${props.jersey.titleEn} — Kit Evolution Archive`
                                    : mode === 'trophy'
                                      ? cardLang === 'bn'
                                        ? `${props.trophy.titleBn} — ট্রফি ক্যাবিনেট`
                                        : `${props.trophy.titleEn} — Trophy Cabinet Vault`
                                  : cardLang === 'bn'
                                    ? `${props.squadName} — বাংলাদেশ ড্রিম একাদশ`
                                    : `${props.squadName} — Bangladesh Dream XI`;

  const shareUrl =
    mode === 'dream-xi' && props.shareUrl
      ? props.shareUrl
      : typeof window !== 'undefined'
        ? mode === 'player'
          ? `${window.location.origin}/players/${props.player.id}`
          : mode === 'comparison'
            ? `${window.location.origin}/compare?a=${props.playerA.id}&b=${props.playerB.id}${props.playerC ? `&c=${props.playerC.id}` : ''}&f=${props.format}`
            : mode === 'match'
              ? `${window.location.origin}/matches/${props.match.id}`
              : mode === 'record'
                ? `${window.location.origin}/records`
                : mode === 'daily'
                  ? `${window.location.origin}/daily`
                  : mode === 'cap'
                    ? `${window.location.origin}/caps?format=${props.cap.formatKey}&cap=${props.cap.capNumber}`
                    : mode === 'matchday'
                      ? `${window.location.origin}/fixtures`
                      : mode === 'debate'
                        ? `${window.location.origin}/debates#${props.debate.debateId}`
                        : mode === 'passport'
                          ? `${window.location.origin}/passport`
                          : mode === 'rivalry'
                            ? `${window.location.origin}/rivalries/${props.rivalry.rivalryId}`
                            : mode === 'partnership'
                              ? `${window.location.origin}/partnerships#${props.partnership.id}`
                              : mode === 'arcade'
                                ? `${window.location.origin}/games?game=${props.arcade.game}`
                                : mode === 'honor'
                                  ? `${window.location.origin}/honors#${props.honor.id}`
                                  : mode === 'tigress'
                                    ? `${window.location.origin}/tigresses`
                                    : mode === 'thriller'
                                      ? `${window.location.origin}/thrillers#${props.thriller.id}`
                                      : mode === 'jersey'
                                        ? `${window.location.origin}/jerseys#${props.jersey.id}`
                                        : mode === 'trophy'
                                          ? `${window.location.origin}/cabinet#${props.trophy.id}`
                                        : `${window.location.origin}/fanzone#dream-xi`
        : 'https://cricketer.bd';

  const shareCaption =
    mode === 'comparison' && props.verdictLine
      ? `${shareTitle} — ${props.verdictLine} (${cardLang === 'bn' ? 'Cricketer.bd-এ' : 'on Cricketer.bd'})`
      : cardLang === 'bn'
        ? `${shareTitle} — Cricketer.bd`
        : `${shareTitle} on Cricketer.bd`;

  const canCopyImage =
    typeof ClipboardItem !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.write === 'function' &&
    window.isSecureContext;

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const trackingScope =
    mode === 'player'
      ? playerScope
      : mode === 'comparison'
        ? props.format
        : mode === 'match'
          ? props.match.format
          : mode === 'record'
            ? props.record.formatLabelEn
            : mode === 'daily'
              ? `daily_${props.daily.puzzleNumber}`
              : mode === 'cap'
                ? props.cap.formatKey
                : mode === 'matchday'
                  ? props.matchday.team
                  : mode === 'debate'
                    ? props.debate.categoryEn
                    : mode === 'passport'
                      ? `rank_${props.passport.rankLevel}`
                      : mode === 'rivalry'
                        ? props.rivalry.rivalryId
                        : mode === 'partnership'
                          ? props.partnership.category
                          : mode === 'arcade'
                            ? props.arcade.game
                            : mode === 'honor'
                              ? props.honor.category
                              : mode === 'tigress'
                                ? props.tigress.pollGroup
                                : mode === 'thriller'
                                  ? props.thriller.category
                                  : mode === 'jersey'
                                    ? props.jersey.category
                                    : mode === 'trophy'
                                      ? props.trophy.category
                                    : props.squadMode;

  const statCardKey =
    mode === 'player'
      ? `player_${props.player.id}_${playerScope}_${aspect}`
      : mode === 'comparison'
        ? `cmp_${props.playerA.id}_${props.playerB.id}${props.playerC ? `_${props.playerC.id}` : ''}_${props.format}_${aspect}`
        : mode === 'match'
          ? `match_${props.match.id}_${aspect}`
          : mode === 'record'
            ? `record_${props.record.id}_${aspect}`
            : mode === 'daily'
              ? `daily_${props.daily.dateKey}_${aspect}`
              : mode === 'cap'
                ? `cap_${props.cap.id}_${aspect}`
                : mode === 'matchday'
                  ? `matchday_${props.matchday.fixtureId}_${aspect}`
                  : mode === 'debate'
                    ? `debate_${props.debate.debateId}_${aspect}`
                    : mode === 'passport'
                      ? `passport_${props.passport.passportCode}_${aspect}`
                      : mode === 'rivalry'
                        ? `rivalry_${props.rivalry.rivalryId}_${aspect}`
                        : mode === 'partnership'
                          ? `partnership_${props.partnership.id}_${aspect}`
                          : mode === 'arcade'
                            ? `arcade_${props.arcade.game}_${props.arcade.score}_${aspect}`
                            : mode === 'honor'
                              ? `honor_${props.honor.id}_${aspect}`
                              : mode === 'tigress'
                                ? `tigress_${props.tigress.id}_${aspect}`
                                : mode === 'thriller'
                                  ? `thriller_${props.thriller.id}_${aspect}`
                                  : mode === 'jersey'
                                    ? `jersey_${props.jersey.id}_${aspect}`
                                    : mode === 'trophy'
                                      ? `trophy_${props.trophy.id}_${aspect}`
                                    : `dreamxi_${props.squadMode}_${aspect}_${props.players.length}`;

  const handleDownload = () => {
    if (!generated) return;
    const blobUrl = URL.createObjectURL(generated.blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    track('stat_card_download', {
      mode,
      aspect,
      scope: trackingScope,
      action: 'download',
      cardKey: `${statCardKey}_dl`,
    });
  };

  const handleCopyImage = async () => {
    if (!generated || !canCopyImage) return;
    try {
      const pngCard =
        (generated.format ?? 'png') === 'png'
          ? generated
          : await convertCardBlobFormat(generated, 'png', 1);
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': pngCard.blob }),
      ]);
      track('stat_card_download', {
        mode,
        aspect,
        scope: trackingScope,
        action: 'copy',
        cardKey: `${statCardKey}_cp`,
      });
      setCopiedImage(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedImage(false);
        copyTimerRef.current = null;
      }, 2500);
    } catch {
      // Clipboard image permission denied or unsupported
    }
  };

  const handleCopyCaption = async () => {
    const captionWithUrl = `${shareCaption}\n${shareUrl}`;
    const markCaptionCopied = () => {
      setCopiedCaption(true);
      if (captionTimerRef.current !== null) {
        window.clearTimeout(captionTimerRef.current);
      }
      captionTimerRef.current = window.setTimeout(() => {
        setCopiedCaption(false);
        captionTimerRef.current = null;
      }, 2500);
    };

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(captionWithUrl);
        markCaptionCopied();
        return;
      }
    } catch {
      // Fall through to legacy textarea copy
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = captionWithUrl;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      if (ok) markCaptionCopied();
    } catch {
      // Ignore if clipboard access is blocked
    }
  };

  const defaultAspect: StatCardAspect = mode === 'dream-xi' ? 'poster' : 'landscape';
  const hasCustomOptions =
    cardLang !== lang ||
    aspect !== defaultAspect ||
    imageFormat !== 'png' ||
    exportScale !== 1 ||
    (mode === 'player' &&
      (playerScope !== 'Career' ||
        theme !== 'emerald' ||
        customTagline.trim().length > 0 ||
        !showDistrict ||
        !showFullName ||
        !showFormatBadges ||
        !showProfileUrl));

  const handleResetOptions = () => {
    setCardLang(lang);
    setAspect(defaultAspect);
    setImageFormat('png');
    setExportScale(1);
    if (mode === 'player') {
      setPlayerScope('Career');
      setTheme('emerald');
      setCustomTagline('');
      setShowDistrict(true);
      setShowFullName(true);
      setShowFormatBadges(true);
      setShowProfileUrl(true);
    }
  };

  const handleNativeShare = async () => {
    if (!generated || !canNativeShare) return;
    try {
      const mimeType =
        generated.mimeType ||
        (imageFormat === 'jpeg' ? 'image/jpeg' : imageFormat === 'webp' ? 'image/webp' : 'image/png');
      const file = new File([generated.blob], fileName, { type: mimeType });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: shareTitle,
          text: shareCaption,
        });
        track('stat_card_download', {
          mode,
          aspect,
          scope: trackingScope,
          action: 'native_share',
          cardKey: `${statCardKey}_sh`,
        });
        return;
      }
      await navigator.share({
        title: shareTitle,
        text: shareCaption,
        url: shareUrl,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }
  };

  const encodedText = encodeURIComponent(shareCaption);
  const encodedUrl = encodeURIComponent(shareUrl);

  const comparisonFormats: ComparisonCardFormat[] =
    mode === 'comparison'
      ? props.availableFormats && props.availableFormats.length > 0
        ? props.availableFormats
        : ['All', 'Test', 'ODI', 'T20I']
      : [];

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/75 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stat-card-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-slate-800 w-full max-w-4xl overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-flag-500 dark:bg-[#043628] text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <ImageDown className="w-5 h-5 text-flag-gold-400" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="stat-card-modal-title"
                className="text-base sm:text-lg font-black uppercase tracking-tight truncate"
              >
                {mode === 'player'
                  ? t.statCard.modalTitlePlayer
                  : mode === 'comparison'
                    ? t.statCard.modalTitleComparison
                    : mode === 'match'
                      ? t.statCard.modalTitleMatch
                      : mode === 'record'
                        ? t.statCard.modalTitleRecord
                        : mode === 'daily'
                          ? t.statCard.modalTitleDaily
                          : mode === 'cap'
                            ? t.statCard.modalTitleCap
                            : mode === 'matchday'
                              ? t.statCard.modalTitleMatchday
                              : mode === 'debate'
                                ? t.statCard.modalTitleDebate
                                : mode === 'passport'
                                  ? t.statCard.modalTitlePassport
                                  : mode === 'rivalry'
                                    ? t.statCard.modalTitleRivalry
                                    : mode === 'partnership'
                                      ? t.statCard.modalTitlePartnership
                                      : mode === 'arcade'
                                        ? t.statCard.modalTitleArcade
                                        : mode === 'honor'
                                          ? t.statCard.modalTitleHonor
                                          : mode === 'tigress'
                                            ? t.statCard.modalTitleTigress
                                            : mode === 'thriller'
                                              ? t.statCard.modalTitleThriller
                                              : mode === 'jersey'
                                                ? t.statCard.modalTitleJersey
                                                : mode === 'trophy'
                                                  ? t.statCard.modalTitleTrophy
                                                : t.statCard.modalTitleDreamXi}
              </h2>
              <p className="text-xs text-white/75 truncate">{shareTitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.statCard.closeModal}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Options Bar */}
        <div className="px-6 py-4 bg-gray-50 dark:bg-slate-800/70 border-b border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Aspect Ratio Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400 mr-1">
              {t.statCard.aspectLabel}:
            </span>
            {mode === 'dream-xi' ? (
              <>
                <button
                  type="button"
                  onClick={() => setAspect('poster')}
                  aria-pressed={aspect === 'poster'}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
                    aspect === 'poster'
                      ? 'bg-flag-500 text-white border-flag-500 shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-flag-500/50 dark:hover:border-emerald-500/60'
                  }`}
                >
                  {t.statCard.aspectPoster}
                </button>
                <button
                  type="button"
                  onClick={() => setAspect('story')}
                  aria-pressed={aspect === 'story'}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
                    aspect === 'story'
                      ? 'bg-flag-500 text-white border-flag-500 shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-flag-500/50 dark:hover:border-emerald-500/60'
                  }`}
                >
                  {lang === 'bn' ? 'স্টোরি (৯:১৬)' : 'Story (9:16)'}
                </button>
                <button
                  type="button"
                  onClick={() => setAspect('landscape')}
                  aria-pressed={aspect === 'landscape'}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
                    aspect === 'landscape'
                      ? 'bg-flag-500 text-white border-flag-500 shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-flag-500/50 dark:hover:border-emerald-500/60'
                  }`}
                >
                  {t.statCard.aspectLandscape}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setAspect('landscape')}
                  aria-pressed={aspect === 'landscape'}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
                    aspect === 'landscape'
                      ? 'bg-flag-500 text-white border-flag-500 shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-flag-500/50 dark:hover:border-emerald-500/60'
                  }`}
                >
                  {t.statCard.aspectLandscape}
                </button>
                <button
                  type="button"
                  onClick={() => setAspect('square')}
                  aria-pressed={aspect === 'square'}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
                    aspect === 'square'
                      ? 'bg-flag-500 text-white border-flag-500 shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-flag-500/50 dark:hover:border-emerald-500/60'
                  }`}
                >
                  {t.statCard.aspectSquare}
                </button>
                {(mode === 'comparison' || mode === 'player') && (
                  <button
                    type="button"
                    onClick={() => setAspect('story')}
                    aria-pressed={aspect === 'story'}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
                      aspect === 'story'
                        ? 'bg-flag-500 text-white border-flag-500 shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-flag-500/50 dark:hover:border-emerald-500/60'
                    }`}
                  >
                    {lang === 'bn' ? 'পোর্ট্রেট (৪:৫)' : 'Portrait (4:5)'}
                  </button>
                )}
              </>
            )}
          </div>

          {/* Scope / Format Switcher */}
          {mode === 'player' && availablePlayerScopes.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400 mr-1">
                {t.statCard.formatLabel}:
              </span>
              {availablePlayerScopes.map((scope) => (
                <button
                  key={scope}
                  type="button"
                  onClick={() => setPlayerScope(scope)}
                  aria-pressed={playerScope === scope}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                    playerScope === scope
                      ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 border-gray-900 dark:border-slate-100'
                      : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-400 dark:hover:border-slate-500'
                  }`}
                >
                  {scope === 'Career' ? t.statCard.careerScope : translateFormat(scope, lang)}
                </button>
              ))}
            </div>
          )}

          {mode === 'comparison' && props.onFormatChange && comparisonFormats.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400 mr-1">
                {t.statCard.formatLabel}:
              </span>
              {comparisonFormats.map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => props.onFormatChange?.(fmt)}
                  aria-pressed={props.format === fmt}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                    props.format === fmt
                      ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 border-gray-900 dark:border-slate-100'
                      : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-400 dark:hover:border-slate-500'
                  }`}
                >
                  {translateFormat(fmt, lang)}
                </button>
              ))}
            </div>
          )}
          {/* Card Language & Quick Reset */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5"
              role="group"
              aria-label={lang === 'bn' ? 'কার্ডের ভাষা' : 'Card language'}
            >
              <span className="pl-2 pr-1 text-gray-400 dark:text-slate-500" aria-hidden="true">
                <Globe className="w-3.5 h-3.5" />
              </span>
              {(['en', 'bn'] as const).map((code) => {
                const active = cardLang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setCardLang(code)}
                    aria-pressed={active}
                    className={`min-h-[30px] px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-flag-500 text-white shadow-xs'
                        : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    {code === 'en' ? 'EN' : 'বাংলা'}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowCustomize((prev) => !prev)}
              aria-expanded={showCustomize}
              className={`min-h-[34px] px-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                showCustomize
                  ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 border-gray-900 dark:border-slate-100'
                  : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-flag-500/50 dark:hover:border-emerald-500/60'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'bn' ? 'কাস্টমাইজ' : 'Customize'}</span>
            </button>

            {hasCustomOptions && (
              <button
                type="button"
                onClick={handleResetOptions}
                className="min-h-[34px] px-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-gray-600 dark:text-slate-300 hover:text-flag-600 dark:hover:text-emerald-400 hover:border-flag-500/40 dark:hover:border-emerald-500/50 inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Customization Studio Panel */}
        {showCustomize && (
          <div className="px-6 py-4 bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              {mode === 'player' && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400 mr-1">
                    {lang === 'bn' ? 'থিম' : 'Theme'}:
                  </span>
                  {THEME_OPTIONS.map((opt) => {
                    const active = theme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTheme(opt.id)}
                        aria-pressed={active}
                        aria-label={lang === 'bn' ? opt.labelBn : opt.labelEn}
                        className={`min-h-[34px] px-2.5 rounded-xl border inline-flex items-center gap-1.5 text-xs font-bold transition-all cursor-pointer ${
                          active
                            ? 'border-flag-500 dark:border-emerald-400 bg-flag-50 dark:bg-emerald-950/50 text-flag-600 dark:text-emerald-300 shadow-xs'
                            : 'border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-slate-300 hover:border-gray-400'
                        }`}
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-full shrink-0 ${opt.swatchClass}`}
                          aria-hidden="true"
                        />
                        <span>{lang === 'bn' ? opt.labelBn : opt.labelEn}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                {/* Export File Format */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400">
                    {lang === 'bn' ? 'ফাইল' : 'File'}:
                  </span>
                  {(['png', 'jpeg', 'webp'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setImageFormat(fmt)}
                      aria-pressed={imageFormat === fmt}
                      className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold uppercase border transition-colors cursor-pointer ${
                        imageFormat === fmt
                          ? 'bg-flag-500 text-white border-flag-500'
                          : 'bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-flag-500/40'
                      }`}
                    >
                      {fmt === 'jpeg' ? 'JPG' : fmt.toUpperCase()}
                    </button>
                  ))}
                </div>

                {/* Output Resolution Scale */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400">
                    {lang === 'bn' ? 'রেজোলিউশন' : 'Scale'}:
                  </span>
                  {([1, 2] as const).map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => setExportScale(sc)}
                      aria-pressed={exportScale === sc}
                      className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                        exportScale === sc
                          ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 border-gray-900 dark:border-slate-100'
                          : 'bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-gray-400'
                      }`}
                    >
                      {sc === 2 ? '2× HD' : '1×'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {mode === 'player' && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 border-t border-gray-100 dark:border-slate-800">
                <label className="flex-1 min-w-[200px] block">
                  <span className="sr-only">
                    {lang === 'bn' ? 'কাস্টম ট্যাগলাইন লিখুন' : 'Custom card tagline'}
                  </span>
                  <input
                    type="text"
                    maxLength={60}
                    value={customTagline}
                    onChange={(e) => setCustomTagline(e.target.value)}
                    placeholder={
                      lang === 'bn'
                        ? 'কাস্টম ট্যাগলাইন লিখুন (যেমন: বাংলাদেশের গর্ব)'
                        : 'Add custom tagline (e.g. Pride of Bengal)'
                    }
                    className="w-full min-h-[38px] px-3.5 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs font-medium text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-flag-500/40 dark:focus:ring-emerald-500/40"
                  />
                </label>

                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    {
                      active: showDistrict,
                      toggle: () => setShowDistrict((v) => !v),
                      label: lang === 'bn' ? 'জেলা' : 'District',
                    },
                    {
                      active: showFullName,
                      toggle: () => setShowFullName((v) => !v),
                      label: lang === 'bn' ? 'পূর্ণ নাম' : 'Full name',
                    },
                    {
                      active: showFormatBadges,
                      toggle: () => setShowFormatBadges((v) => !v),
                      label: lang === 'bn' ? 'ফরম্যাট' : 'Formats',
                    },
                    {
                      active: showProfileUrl,
                      toggle: () => setShowProfileUrl((v) => !v),
                      label: lang === 'bn' ? 'লিংক' : 'Link',
                    },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={chip.toggle}
                      aria-pressed={chip.active}
                      className={`min-h-[34px] px-2.5 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                        chip.active
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-flag-500/50 dark:border-emerald-500/60 text-flag-600 dark:text-emerald-300'
                          : 'bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-400 dark:text-slate-500 line-through'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Preview Stage */}
        <div className="p-6 bg-gray-950/95 flex flex-col items-center justify-center min-h-[280px] sm:min-h-[360px] gap-3">
          {rendering && !generated ? (
            <div className="flex flex-col items-center gap-3 text-white/80 py-12">
              <Loader2 className="w-8 h-8 animate-spin text-flag-gold-400" aria-hidden="true" />
              <p className="text-sm font-medium">{t.statCard.generating}</p>
            </div>
          ) : renderError ? (
            <div className="text-center text-white/80 py-12 max-w-sm">
              <p className="text-sm font-semibold">{t.errorRecovery.titleUnexpected}</p>
            </div>
          ) : generated ? (
            <>
              <div className="relative flex items-center justify-center w-full">
                <img
                  src={generated.dataUrl}
                  alt={shareTitle}
                  className={`rounded-2xl shadow-2xl border border-white/10 object-contain transition-opacity ${
                    rendering ? 'opacity-60' : 'opacity-100'
                  } ${
                    aspect === 'poster' || aspect === 'story'
                      ? 'max-h-[460px] w-auto'
                      : aspect === 'square'
                        ? 'max-h-[420px] w-auto'
                        : 'w-full max-h-[420px]'
                  }`}
                />
                {rendering && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="px-4 py-2 rounded-full bg-gray-950/80 text-white text-xs font-bold flex items-center gap-2 border border-white/15">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-flag-gold-400" aria-hidden="true" />
                      <span>{t.statCard.generating}</span>
                    </div>
                  </div>
                )}
              </div>
              <p className="text-[11px] font-semibold text-white/60 tabular-nums tracking-wide">
                {formatNumber(generated.width, lang)}×{formatNumber(generated.height, lang)} px ·{' '}
                {imageFormat === 'jpeg' ? 'JPG' : imageFormat.toUpperCase()} ·{' '}
                {formatNumber(Math.max(1, Math.round(generated.blob.size / 1024)), lang)} KB
              </p>
            </>
          ) : null}
        </div>

        {/* Export & Share Actions */}
        <div className="p-6 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!generated || rendering}
              onClick={handleDownload}
              className="flex-1 min-w-[165px] min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-flag-500 hover:bg-flag-600 disabled:opacity-50 text-white font-bold text-sm transition-colors cursor-pointer shadow-xs"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {imageFormat === 'png'
                  ? t.statCard.downloadPng
                  : lang === 'bn'
                    ? `${imageFormat === 'jpeg' ? 'JPG' : 'WebP'} ডাউনলোড করুন`
                    : `Download ${imageFormat === 'jpeg' ? 'JPG' : 'WebP'}`}
              </span>
            </button>

            {canCopyImage && (
              <button
                type="button"
                disabled={!generated || rendering}
                onClick={() => void handleCopyImage()}
                aria-live="polite"
                className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border font-bold text-sm transition-colors cursor-pointer disabled:opacity-50 ${
                  copiedImage
                    ? 'bg-flag-50 dark:bg-emerald-950/60 border-flag-500 dark:border-emerald-500 text-flag-600 dark:text-emerald-400'
                    : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-400 hover:text-flag-600 dark:hover:text-emerald-400'
                }`}
              >
                {copiedImage ? (
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{copiedImage ? t.statCard.imageCopied : t.statCard.copyImage}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleCopyCaption()}
              aria-live="polite"
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border font-bold text-sm transition-colors cursor-pointer ${
                copiedCaption
                  ? 'bg-flag-50 dark:bg-emerald-950/60 border-flag-500 dark:border-emerald-500 text-flag-600 dark:text-emerald-400'
                  : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-400 hover:text-flag-600 dark:hover:text-emerald-400'
              }`}
            >
              {copiedCaption ? (
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {copiedCaption
                  ? lang === 'bn'
                    ? 'ক্যাপশন কপি হয়েছে'
                    : 'Caption copied'
                  : lang === 'bn'
                    ? 'ক্যাপশন কপি'
                    : 'Copy caption'}
              </span>
            </button>

            {canNativeShare && (
              <button
                type="button"
                disabled={!generated || rendering}
                onClick={() => void handleNativeShare()}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gray-900 dark:bg-slate-700 hover:bg-black dark:hover:bg-slate-600 disabled:opacity-50 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.statCard.shareImage}</span>
              </button>
            )}
          </div>

          <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-gray-500 dark:text-slate-400 min-w-0 truncate" title={shareCaption}>
              {t.statCard.shareHint}
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={`https://api.whatsapp.com/send?text=${encodedText}%20${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#15803d] hover:bg-[#166534] text-white text-xs font-bold transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{lang === 'bn' ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold transition-colors"
              >
                <Facebook className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{lang === 'bn' ? 'ফেসবুক' : 'Facebook'}</span>
              </a>
              <a
                href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-bold transition-colors"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{lang === 'bn' ? 'টেলিগ্রাম' : 'Telegram'}</span>
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 dark:bg-slate-800 hover:bg-black dark:hover:bg-slate-700 text-white text-xs font-bold transition-colors border border-transparent dark:border-slate-700"
              >
                <Twitter className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{lang === 'bn' ? 'এক্স' : 'X'}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent;
}
