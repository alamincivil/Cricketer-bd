import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Facebook,
  ImageDown,
  Loader2,
  MessageCircle,
  Share2,
  Twitter,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useTrackEvent } from '../hooks/useTrackEvent';
import { translateCaptainName, translateFormat } from '../i18n/translations';
import { Player } from '../types/player';
import {
  ComparisonCardFormat,
  ComparisonCardStatsInput,
  GeneratedStatCard,
  PlayerCardScope,
  StatCardAspect,
  generateComparisonStatCardPng,
  generatePlayerStatCardPng,
} from '../utils/statCardCanvas';

interface BaseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface PlayerStatCardModalProps extends BaseModalProps {
  mode: 'player';
  player: Player;
}

interface ComparisonStatCardModalProps extends BaseModalProps {
  mode: 'comparison';
  playerA: Player;
  playerB: Player;
  format: ComparisonCardFormat;
  availableFormats?: ComparisonCardFormat[];
  onFormatChange?: (format: ComparisonCardFormat) => void;
  statsA: ComparisonCardStatsInput | null;
  statsB: ComparisonCardStatsInput | null;
  scorecard: { scoreA: number; scoreB: number; ties: number } | null;
}

export type StatCardModalProps = PlayerStatCardModalProps | ComparisonStatCardModalProps;

export default function StatCardModal(props: StatCardModalProps) {
  const { isOpen, onClose, mode } = props;
  const { lang, t } = useLanguage();
  const { track } = useTrackEvent();

  const [aspect, setAspect] = useState<StatCardAspect>('landscape');
  const [playerScope, setPlayerScope] = useState<PlayerCardScope>('Career');
  const [generated, setGenerated] = useState<GeneratedStatCard | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const playerId = mode === 'player' ? props.player.id : undefined;

  // Reset player scope when switching player
  useEffect(() => {
    setPlayerScope('Career');
  }, [playerId]);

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
        const result =
          mode === 'player'
            ? await generatePlayerStatCardPng({
                player: props.player,
                lang,
                scope: playerScope,
                aspect,
              })
            : await generateComparisonStatCardPng({
                playerA: props.playerA,
                playerB: props.playerB,
                statsA: props.statsA,
                statsB: props.statsB,
                scorecard: props.scorecard,
                format: props.format,
                lang,
                aspect,
              });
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
    lang,
    aspect,
    playerScope,
    mode === 'player' ? props.player : props.playerA,
    mode === 'comparison' ? props.playerB : null,
    mode === 'comparison' ? props.format : null,
    mode === 'comparison' ? props.statsA : null,
    mode === 'comparison' ? props.statsB : null,
    mode === 'comparison' ? props.scorecard : null,
  ]);

  if (!isOpen) return null;

  const fileName =
    mode === 'player'
      ? `cricketerbd-${props.player.id}-${playerScope.toLowerCase()}-${aspect}.png`
      : `cricketerbd-${props.playerA.id}-vs-${props.playerB.id}-${props.format.toLowerCase()}-${aspect}.png`;

  const shareTitle =
    mode === 'player'
      ? lang === 'bn'
        ? `${translateCaptainName(props.player.knownAs, 'bn', props.player.id)} — বাংলাদেশ ক্রিকেট পরিসংখ্যান`
        : `${props.player.knownAs} — Bangladesh Cricket Stat Card`
      : lang === 'bn'
        ? `${translateCaptainName(props.playerA.knownAs, 'bn', props.playerA.id)} বনাম ${translateCaptainName(props.playerB.knownAs, 'bn', props.playerB.id)}`
        : `${props.playerA.knownAs} vs ${props.playerB.knownAs} Head-to-Head`;

  const shareUrl =
    typeof window !== 'undefined'
      ? mode === 'player'
        ? `${window.location.origin}/players/${props.player.id}`
        : `${window.location.origin}/compare?a=${props.playerA.id}&b=${props.playerB.id}&f=${props.format}`
      : 'https://cricketer.bd';

  const shareCaption =
    lang === 'bn'
      ? `${shareTitle} — Cricketer.bd`
      : `${shareTitle} on Cricketer.bd`;

  const canCopyImage =
    typeof ClipboardItem !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.write === 'function' &&
    window.isSecureContext;

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const statCardKey =
    mode === 'player'
      ? `player_${props.player.id}_${playerScope}_${aspect}`
      : `cmp_${props.playerA.id}_${props.playerB.id}_${props.format}_${aspect}`;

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
      scope: mode === 'player' ? playerScope : props.format,
      action: 'download',
      cardKey: `${statCardKey}_dl`,
    });
  };

  const handleCopyImage = async () => {
    if (!generated || !canCopyImage) return;
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': generated.blob }),
      ]);
      track('stat_card_download', {
        mode,
        aspect,
        scope: mode === 'player' ? playerScope : props.format,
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

  const handleNativeShare = async () => {
    if (!generated || !canNativeShare) return;
    try {
      const file = new File([generated.blob], fileName, { type: 'image/png' });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: shareTitle,
          text: shareCaption,
        });
        track('stat_card_download', {
          mode,
          aspect,
          scope: mode === 'player' ? playerScope : props.format,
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

  return (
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
                {mode === 'player' ? t.statCard.modalTitlePlayer : t.statCard.modalTitleComparison}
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
            <button
              type="button"
              onClick={() => setAspect('landscape')}
              aria-pressed={aspect === 'landscape'}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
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
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                aspect === 'square'
                  ? 'bg-flag-500 text-white border-flag-500 shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-flag-500/50 dark:hover:border-emerald-500/60'
              }`}
            >
              {t.statCard.aspectSquare}
            </button>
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
        </div>

        {/* Preview Stage */}
        <div className="p-6 bg-gray-950/95 flex items-center justify-center min-h-[280px] sm:min-h-[360px]">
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
            <div className="relative flex items-center justify-center w-full">
              <img
                src={generated.dataUrl}
                alt={shareTitle}
                className={`rounded-2xl shadow-2xl border border-white/10 object-contain transition-opacity ${
                  rendering ? 'opacity-60' : 'opacity-100'
                } ${aspect === 'square' ? 'max-h-[420px] w-auto' : 'w-full max-h-[420px]'}`}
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
          ) : null}
        </div>

        {/* Export & Share Actions */}
        <div className="p-6 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!generated || rendering}
              onClick={handleDownload}
              className="flex-1 min-w-[165px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-flag-500 hover:bg-flag-600 disabled:opacity-50 text-white font-bold text-sm transition-colors cursor-pointer shadow-xs"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.statCard.downloadPng}</span>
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

            {canNativeShare && (
              <button
                type="button"
                disabled={!generated || rendering}
                onClick={() => void handleNativeShare()}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gray-900 dark:bg-slate-700 hover:bg-black dark:hover:bg-slate-600 disabled:opacity-50 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.statCard.shareImage}</span>
              </button>
            )}
          </div>

          <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-gray-500 dark:text-slate-400">{t.statCard.shareHint}</p>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={`https://api.whatsapp.com/send?text=${encodedText}%20${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#15803d] hover:bg-[#166534] text-white text-xs font-bold transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{lang === 'bn' ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold transition-colors"
              >
                <Facebook className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{lang === 'bn' ? 'ফেসবুক' : 'Facebook'}</span>
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 dark:bg-slate-800 hover:bg-black dark:hover:bg-slate-700 text-white text-xs font-bold transition-colors border border-transparent dark:border-slate-700"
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
}
