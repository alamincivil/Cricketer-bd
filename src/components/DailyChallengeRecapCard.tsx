import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Clock,
  Copy,
  Flame,
  Gamepad2,
  Grid3x3,
  ImageDown,
  MessageCircle,
  Trophy,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import {
  GuessEvaluation,
  MAX_GUESS_ATTEMPTS,
  MatchStatus,
  buildGuessShareText,
} from '../utils/cricketMiniGames';
import {
  FriendChallengePayload,
  buildChallengeUrl,
} from '../utils/challengeLinks';

interface DailyChallengeRecapCardProps {
  puzzleNumber: number;
  won: boolean;
  attempts: number;
  evaluations: GuessEvaluation[];
  currentStreak: number;
  bestStreak: number;
  solveRatePct: number;
  countdownFormatted: string;
  senderName: string;
  onOpenPoster: () => void;
}

function tileClass(status: MatchStatus): string {
  if (status === 'exact') return 'bg-emerald-500 border-emerald-400/50';
  if (status === 'close') return 'bg-amber-400 border-amber-300/60';
  return 'bg-slate-600/80 border-slate-500/40';
}

export default function DailyChallengeRecapCard({
  puzzleNumber,
  won,
  attempts,
  evaluations,
  currentStreak,
  bestStreak,
  solveRatePct,
  countdownFormatted,
  senderName,
  onOpenPoster,
}: DailyChallengeRecapCardProps) {
  const { lang } = useLanguage();
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const challengePayload = useMemo<FriendChallengePayload>(
    () => ({
      v: 1,
      game: 'daily',
      from: senderName || (lang === 'bn' ? 'টাইগার ফ্যান' : 'Tiger Fan'),
      score: won ? attempts : 0,
      won,
      puzzle: puzzleNumber,
    }),
    [senderName, lang, won, attempts, puzzleNumber]
  );

  const shareMessageWithChallenge = useMemo(() => {
    const baseText = buildGuessShareText({
      mode: 'daily',
      puzzleNumber,
      won,
      evaluations,
      lang,
      streak: currentStreak,
    });
    const rematchUrl = buildChallengeUrl(challengePayload);
    const ctaLine =
      lang === 'bn'
        ? won
          ? `আমার ${formatNumber(attempts, 'bn')}/৬ স্কোর হারাতে পারবেন? রিম্যাচ খেলুন:`
          : 'আপনি কি আজকের টাইগারকে ধরতে পারবেন? খেলুন:'
        : won
          ? `Can you beat my ${attempts}/6? Take the rematch:`
          : 'Can you crack today’s Tiger? Play the challenge:';
    // Replace trailing bare daily URL with full rematch link
    const stripped = baseText.replace(/https:\/\/cricketer\.bd\/daily\s*$/, '').trim();
    return `${stripped}\n\n${ctaLine}\n${rematchUrl}`;
  }, [puzzleNumber, won, evaluations, lang, currentStreak, challengePayload, attempts]);

  const whatsappUrl = useMemo(
    () => `https://api.whatsapp.com/send?text=${encodeURIComponent(shareMessageWithChallenge)}`,
    [shareMessageWithChallenge]
  );

  const handleCopy = async () => {
    const markCopied = () => {
      setCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, 2400);
    };
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareMessageWithChallenge);
        markCopied();
        return;
      }
    } catch {
      // Fallback below
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = shareMessageWithChallenge;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      if (ok) markCopied();
    } catch {
      // Clipboard blocked
    }
  };

  const headline = (() => {
    if (won) {
      if (attempts <= 2) {
        return lang === 'bn'
          ? `অসাধারণ! ${formatNumber(attempts, 'bn')}/${formatNumber(MAX_GUESS_ATTEMPTS, 'bn')} চেষ্টায় বাজিমাত`
          : `Brilliant! Solved in ${attempts}/${MAX_GUESS_ATTEMPTS}`;
      }
      if (attempts === MAX_GUESS_ATTEMPTS) {
        return lang === 'bn'
          ? `শেষ বলে জয়! ${formatNumber(attempts, 'bn')}/${formatNumber(MAX_GUESS_ATTEMPTS, 'bn')}`
          : `Last-Ball Winner! ${attempts}/${MAX_GUESS_ATTEMPTS}`;
      }
      return lang === 'bn'
        ? `দারুণ! ${formatNumber(attempts, 'bn')}/${formatNumber(MAX_GUESS_ATTEMPTS, 'bn')} চেষ্টায় সমাধান`
        : `Solved in ${attempts}/${MAX_GUESS_ATTEMPTS}!`;
    }
    return lang === 'bn'
      ? `আজকের পাজল মিস (${formatNumber(MAX_GUESS_ATTEMPTS, 'bn')}/${formatNumber(MAX_GUESS_ATTEMPTS, 'bn')})`
      : `Tough One Today (X/${MAX_GUESS_ATTEMPTS})`;
  })();

  return (
    <section
      aria-label={lang === 'bn' ? 'আজকের ফলাফল ও রিম্যাচ কার্ড' : 'Today’s recap and rematch card'}
      className="rounded-3xl overflow-hidden border border-emerald-900/20 dark:border-emerald-700/40 bg-gradient-to-br from-[#042A20] via-[#06382B] to-[#0F172A] text-white shadow-lg"
    >
      <div className="p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Left: Result + Spoiler-free visual grid */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 min-w-0">
          {/* Mini Spoiler-Free Grid Preview */}
          <div
            className="p-3 rounded-2xl bg-white/10 border border-white/15 shrink-0 w-fit"
            aria-label={lang === 'bn' ? 'স্পয়লার-মুক্ত অনুমান গ্রিড' : 'Spoiler-free guess grid'}
          >
            <div className="space-y-1.5">
              {evaluations.map((ev, rowIdx) => {
                const cols: MatchStatus[] = [
                  ev.role.status,
                  ev.district.status,
                  ev.era.status,
                  ev.formats.status,
                  ev.matches.status,
                  ev.runs.status,
                ];
                return (
                  <div key={rowIdx} className="flex items-center gap-1.5">
                    {cols.map((status, colIdx) => (
                      <span
                        key={colIdx}
                        className={`w-4 h-4 rounded-xs border ${tileClass(status)}`}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="min-w-0 space-y-2">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-amber-400 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'bn'
                  ? `দৈনিক রিক্যাপ · পাজল #${formatNumber(puzzleNumber, 'bn')}`
                  : `Daily Recap · Puzzle #${puzzleNumber}`}
              </span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
              {headline}
            </h2>

            {/* 4 Compact Tabular KPIs */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-emerald-100/85 tabular-nums pt-1">
              <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {formatNumber(currentStreak, lang)}{' '}
                {lang === 'bn' ? 'দিনের ধারা' : 'streak'}
              </span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span>
                {lang === 'bn' ? 'সেরা' : 'Best'} {formatNumber(bestStreak, lang)}
              </span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span>
                {formatNumber(solveRatePct, lang)}%{' '}
                {lang === 'bn' ? 'সফল' : 'solved'}
              </span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
                {lang === 'bn' ? 'পরবর্তী:' : 'Next:'} {countdownFormatted}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Share & Rematch Actions */}
        <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0 lg:w-64">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-4 rounded-xl bg-[#25D366] hover:bg-[#1fbd5a] text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'bn' ? 'হোয়াটসঅ্যাপ রিম্যাচ পাঠান' : 'WhatsApp Rematch Link'}
            </span>
          </a>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopy}
              aria-live="polite"
              className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                copied
                  ? 'bg-emerald-500 border-emerald-400 text-white'
                  : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
              }`}
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>
                {copied
                  ? lang === 'bn'
                    ? 'কপি হয়েছে'
                    : 'Copied'
                  : lang === 'bn'
                    ? 'গ্রিড কপি'
                    : 'Copy Grid'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenPoster}
              className="min-h-[42px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ImageDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{lang === 'bn' ? 'PNG কার্ড' : 'PNG Card'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Next-Play Bar */}
      <div className="px-5 sm:px-7 py-3 bg-black/25 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-white/70 font-medium">
          {lang === 'bn' ? 'ধারা চালু রাখতে পরের গেম খেলুন:' : 'Keep the streak warm:'}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/games?game=duel"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold transition-colors whitespace-nowrap"
          >
            <Gamepad2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{lang === 'bn' ? 'স্ট্যাট ডুয়েল' : 'Stat Duel'}</span>
          </Link>
          <Link
            to="/games?game=grid"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold transition-colors whitespace-nowrap"
          >
            <Grid3x3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{lang === 'bn' ? 'টাইগার্স গ্রিড' : 'Tigers Grid'}</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
