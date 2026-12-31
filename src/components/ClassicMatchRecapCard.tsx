import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Copy,
  Flame,
  ImageDown,
  MessageCircle,
  Sparkles,
  Swords,
} from 'lucide-react';
import type { HistoricMatch } from '../data/historicMatches';
import { RIVALRY_DOSSIERS } from '../data/rivalries';
import { formatNumber, translateFormat } from '../i18n/translations';

interface ClassicMatchRecapCardProps {
  match: HistoricMatch;
  lang: 'en' | 'bn';
  onOpenPoster: (match: HistoricMatch) => void;
}

function getFormatText(format: HistoricMatch['format'], lang: 'en' | 'bn'): string {
  if (format === 'Test' || format === 'ODI' || format === 'T20I') {
    return translateFormat(format, lang);
  }
  if (lang === 'bn') {
    return format === 'Youth ODI' ? 'যুব ওয়ানডে' : 'আইসিসি ট্রফি';
  }
  return format;
}

function formatShortDate(isoDate: string, lang: 'en' | 'bn'): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const monthsEn = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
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

export function findMatchingRivalry(match: HistoricMatch) {
  const opp = match.opponentEn.trim().toLowerCase();
  if (!opp) return null;

  return (
    RIVALRY_DOSSIERS.find((r) => {
      if (match.category === 'women') {
        return (
          r.division === 'women' &&
          r.opponentEn.toLowerCase().replace(/\s+women$/i, '') ===
            opp.replace(/\s+women$/i, '')
        );
      }
      if (match.category === 'men') {
        return r.division === 'men' && r.opponentEn.toLowerCase() === opp;
      }
      return false;
    }) || null
  );
}

export function buildMatchRecapShareText(
  match: HistoricMatch,
  lang: 'en' | 'bn',
  origin: string
): string {
  const url = `${origin}/matches/${match.id}`;
  const dateLabel = formatShortDate(match.date, lang);
  if (lang === 'bn') {
    return [
      `ক্রিকেটার.বিডি · ঐতিহাসিক ম্যাচ রিক্যাপ`,
      `${match.titleBn}`,
      `${match.resultBn}`,
      `${match.summaryScoreBn}`,
      `ম্যাচ সেরা: ${match.playerOfMatchBn} (${match.playerOfMatchFiguresBn})`,
      `${dateLabel} · ${match.venueBn}`,
      `পুরো স্কোরকার্ড: ${url}`,
    ].join('\n');
  }
  return [
    `Cricketer.bd · Classic Match Recap`,
    `${match.titleEn}`,
    `${match.resultEn}`,
    `${match.summaryScoreEn}`,
    `Player of the Match: ${match.playerOfMatchEn} (${match.playerOfMatchFiguresEn})`,
    `${dateLabel} · ${match.venueEn}`,
    `Full Scorecard: ${url}`,
  ].join('\n');
}

export default function ClassicMatchRecapCard({
  match,
  lang,
  onOpenPoster,
}: ClassicMatchRecapCardProps) {
  const [copiedRecap, setCopiedRecap] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://cricketer.bd';

  const shareText = useMemo(
    () => buildMatchRecapShareText(match, lang, origin),
    [match, lang, origin]
  );

  const whatsappHref = useMemo(
    () => `https://wa.me/?text=${encodeURIComponent(shareText)}`,
    [shareText]
  );

  const matchingRivalry = useMemo(() => findMatchingRivalry(match), [match]);

  const handleCopyRecap = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedRecap(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopiedRecap(false);
        timerRef.current = null;
      }, 2400);
    } catch {
      // Clipboard unavailable
    }
  };

  const titleText = lang === 'bn' ? match.titleBn : match.titleEn;
  const resultText = lang === 'bn' ? match.resultBn : match.resultEn;
  const summaryScore = lang === 'bn' ? match.summaryScoreBn : match.summaryScoreEn;
  const pomName = lang === 'bn' ? match.playerOfMatchBn : match.playerOfMatchEn;
  const pomFigures =
    lang === 'bn' ? match.playerOfMatchFiguresBn : match.playerOfMatchFiguresEn;
  const venueText = lang === 'bn' ? match.venueBn : match.venueEn;

  return (
    <section
      aria-labelledby="classic-match-recap-heading"
      className="rounded-2xl bg-gradient-to-br from-flag-600 via-flag-500 to-emerald-800 dark:from-[#043628] dark:via-[#052e22] dark:to-slate-900 text-white border border-flag-400/30 dark:border-emerald-800/60 shadow-sm overflow-hidden"
    >
      <div className="p-5 sm:p-7 space-y-5">
        {/* Eyebrow & Heading */}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="min-w-0 space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-flag-gold-300">
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'bn'
                  ? 'শেয়ারযোগ্য ম্যাচ রিক্যাপ কার্ড'
                  : 'Shareable Classic Match Recap'}
              </span>
            </p>
            <h2
              id="classic-match-recap-heading"
              className="text-xl sm:text-2xl font-black tracking-tight leading-snug"
            >
              {titleText}
            </h2>
            <p className="text-xs sm:text-sm text-white/80 tabular-nums">
              {getFormatText(match.format, lang)}
              <span className="mx-1.5 text-white/40">·</span>
              {formatShortDate(match.date, lang)}
              <span className="mx-1.5 text-white/40">·</span>
              {venueText}
            </p>
          </div>

          <span className="self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/25 border border-white/15 text-xs font-bold text-flag-gold-300 tabular-nums whitespace-nowrap shrink-0">
            {formatNumber(match.year, lang)}
          </span>
        </div>

        {/* Recap Summary Strip */}
        <div className="rounded-xl bg-black/25 border border-white/15 p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2 space-y-1 min-w-0">
            <p className="text-[10px] font-black uppercase tracking-widest text-white/65">
              {lang === 'bn' ? 'চূড়ান্ত ফলাফল ও স্কোরলাইন' : 'Final Result & Scoreline'}
            </p>
            <p className="text-base sm:text-lg font-black text-flag-gold-300 leading-snug">
              {resultText}
            </p>
            <p className="text-xs sm:text-sm font-semibold text-white/90 tabular-nums">
              {summaryScore}
            </p>
          </div>

          <div className="sm:border-l sm:border-white/15 sm:pl-4 space-y-1 min-w-0">
            <p className="text-[10px] font-black uppercase tracking-widest text-white/65">
              {lang === 'bn' ? 'ম্যাচ সেরা' : 'Player of the Match'}
            </p>
            <p className="text-sm sm:text-base font-black text-white truncate">{pomName}</p>
            <p className="text-xs font-bold text-emerald-300 tabular-nums">{pomFigures}</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-flag-gold-400 hover:bg-flag-gold-300 text-gray-950 text-xs sm:text-sm font-black transition-colors whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{lang === 'bn' ? 'হোয়াটসঅ্যাপে শেয়ার করুন' : 'Share on WhatsApp'}</span>
          </a>

          <button
            type="button"
            onClick={() => void handleCopyRecap()}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedRecap ? (
              <Check className="w-4 h-4 text-flag-gold-300 shrink-0" aria-hidden="true" />
            ) : (
              <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {copiedRecap
                ? lang === 'bn'
                  ? 'রিক্যাপ কপি হয়েছে!'
                  : 'Recap Copied!'
                : lang === 'bn'
                  ? 'রিক্যাপ কপি করুন'
                  : 'Copy Recap'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenPoster(match)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ImageDown className="w-4 h-4 text-flag-gold-300 shrink-0" aria-hidden="true" />
            <span>{lang === 'bn' ? 'পোস্টার ডাউনলোড (PNG)' : 'Download Poster PNG'}</span>
          </button>
        </div>

        {/* Cross-Links to Rivalries & Thrillers */}
        <div className="pt-4 border-t border-white/15 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold">
          {matchingRivalry && (
            <Link
              to={`/rivalries/${matchingRivalry.id}`}
              className="inline-flex items-center gap-1.5 text-flag-gold-300 hover:text-white transition-colors"
            >
              <Swords className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'bn'
                  ? `বাংলাদেশ বনাম ${matchingRivalry.opponentBn} প্রতিদ্বন্দ্বিতা দেখুন`
                  : `Explore Bangladesh vs ${matchingRivalry.opponentEn} Rivalry`}
              </span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </Link>
          )}

          <Link
            to="/thrillers"
            className="inline-flex items-center gap-1.5 text-white/85 hover:text-flag-gold-300 transition-colors"
          >
            <Flame className="w-3.5 h-3.5 text-flag-red-400 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'bn'
                ? 'আরও হ্যাটট্রিক ও থ্রিলার দেখুন'
                : 'More Hat-Tricks & Thrillers'}
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
