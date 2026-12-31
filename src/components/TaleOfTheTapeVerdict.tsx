import React from 'react';
import {
  Crown,
  ImageDown,
  MessageCircle,
  Scale,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalizedPlayerName, translateFormat } from '../i18n/translations';
import { getPlayerDivision } from '../services/players';
import {
  ComparisonFormat,
  SlotKey,
  TaleOfTheTapeVerdictResult,
} from '../utils/comparisonVerdict';
import PlayerAvatar from './PlayerAvatar';

interface TaleOfTheTapeVerdictProps {
  verdict: TaleOfTheTapeVerdictResult;
  activeFormat: ComparisonFormat;
  onSelectFormat: (fmt: ComparisonFormat) => void;
  onOpenPoster: () => void;
  whatsappShareUrl: string;
  isTrioMode: boolean;
}

const SLOT_DOT: Record<SlotKey, string> = {
  A: 'bg-[#006a4e] dark:bg-emerald-400',
  B: 'bg-[#f42a41] dark:bg-rose-400',
  C: 'bg-amber-500 dark:bg-amber-400',
};

const SLOT_TEXT: Record<SlotKey, string> = {
  A: 'text-[#006a4e] dark:text-emerald-400',
  B: 'text-[#f42a41] dark:text-rose-400',
  C: 'text-amber-600 dark:text-amber-400',
};

function getEdgeIcon(key: 'batting' | 'bowling' | 'peak' | 'longevity') {
  switch (key) {
    case 'batting':
      return <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case 'bowling':
      return <Target className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case 'peak':
      return <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case 'longevity':
      return <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  }
}

export default function TaleOfTheTapeVerdict({
  verdict,
  activeFormat,
  onSelectFormat,
  onOpenPoster,
  whatsappShareUrl,
  isTrioMode,
}: TaleOfTheTapeVerdictProps) {
  const { lang } = useLanguage();
  const isTie = verdict.overallWinner === 'tie';

  return (
    <section
      aria-label={lang === 'bn' ? 'টেল অব দ্য টেপ রায়' : 'Tale of the Tape verdict'}
      className="mb-8 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden"
    >
      {/* Top Broadcast Verdict Header */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-[#042A20] via-[#0F172A] to-[#1E293B] text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {verdict.winnerPlayer ? (
            <div className="relative shrink-0">
              <PlayerAvatar
                name={getLocalizedPlayerName(verdict.winnerPlayer, lang)}
                imageUrl={verdict.winnerPlayer.imageUrl}
                division={getPlayerDivision(verdict.winnerPlayer)}
                size="sm"
              />
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-xs">
                <Crown className="w-3 h-3" aria-hidden="true" />
              </span>
            </div>
          ) : (
            <div className="w-11 h-11 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
              <Scale className="w-5 h-5" aria-hidden="true" />
            </div>
          )}

          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
              {lang === 'bn' ? 'টেল অব দ্য টেপ · রায়' : 'Tale of the Tape · Verdict'}
              {activeFormat !== 'All' && ` · ${translateFormat(activeFormat, lang)}`}
            </p>
            <h2 className="text-lg sm:text-xl font-black text-white leading-tight mt-0.5 truncate">
              {lang === 'bn' ? verdict.headlineBn : verdict.headlineEn}
            </h2>
            <p className="text-xs sm:text-sm text-white/75 mt-0.5 leading-snug">
              {lang === 'bn' ? verdict.summaryBn : verdict.summaryEn}
            </p>
          </div>
        </div>

        {/* Share & Poster Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenPoster}
            className="min-h-[42px] flex-1 md:flex-initial px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ImageDown className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {isTrioMode
                ? lang === 'bn'
                  ? 'ত্রিমুখী পোস্টার'
                  : 'Trio Poster'
                : lang === 'bn'
                  ? 'ভার্ডিক্ট পোস্টার'
                  : 'Verdict Poster'}
            </span>
          </button>

          <a
            href={whatsappShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] flex-1 md:flex-initial px-4 rounded-xl bg-[#25D366] hover:bg-[#1fbd5a] text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            aria-label={lang === 'bn' ? 'হোয়াটসঅ্যাপে শেয়ার করুন' : 'Share verdict on WhatsApp'}
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{lang === 'bn' ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
          </a>
        </div>
      </div>

      {/* Category Edges Breakdown */}
      <div className="p-4 sm:p-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
        {verdict.edges.map((edge) => {
          const isEdgeTie = edge.winnerSlot === 'tie';
          const slotDot =
            edge.winnerSlot && edge.winnerSlot !== 'tie' ? SLOT_DOT[edge.winnerSlot] : 'bg-amber-400';
          const slotText =
            edge.winnerSlot && edge.winnerSlot !== 'tie'
              ? SLOT_TEXT[edge.winnerSlot]
              : isEdgeTie
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-gray-400 dark:text-slate-500';

          return (
            <div
              key={edge.key}
              className="rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200/70 dark:border-slate-700/60 p-3 flex flex-col gap-1"
            >
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                {getEdgeIcon(edge.key)}
                <span className="truncate">{lang === 'bn' ? edge.labelBn : edge.labelEn}</span>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                {edge.winnerSlot && (
                  <span className={`w-2 h-2 rounded-full shrink-0 ${slotDot}`} aria-hidden="true" />
                )}
                <p className={`text-sm font-black truncate ${slotText}`}>
                  {lang === 'bn' ? edge.winnerNameBn : edge.winnerNameEn}
                </p>
              </div>
              <p className="text-[11px] font-medium text-gray-600 dark:text-slate-400 tabular-nums truncate">
                {lang === 'bn' ? edge.detailBn : edge.detailEn}
              </p>
            </div>
          );
        })}
      </div>

      {/* Format-by-Format Leaders Strip */}
      {verdict.formatLeaders.length > 0 && (
        <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-0">
          <div className="pt-3.5 border-t border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center gap-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 shrink-0">
              {lang === 'bn' ? 'ফরম্যাট ভিত্তিক এগিয়ে' : 'Format leaders'}
            </span>
            <div className="flex flex-wrap gap-2">
              {verdict.formatLeaders.map((item) => {
                const isSelected = activeFormat === item.format;
                const dotColor =
                  item.winnerSlot === 'tie'
                    ? 'bg-amber-400'
                    : SLOT_DOT[item.winnerSlot];
                return (
                  <button
                    key={item.format}
                    type="button"
                    onClick={() => onSelectFormat(item.format)}
                    className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      isSelected
                        ? 'bg-[#006a4e]/10 dark:bg-emerald-500/15 border-[#006a4e] dark:border-emerald-400 text-[#006a4e] dark:text-emerald-300'
                        : 'bg-gray-50 dark:bg-slate-800/60 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-[#006a4e]/40 dark:hover:border-emerald-400/50'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} aria-hidden="true" />
                    <span>{translateFormat(item.format, lang)}</span>
                    <span className="text-gray-400 dark:text-slate-500">·</span>
                    <span>
                      {lang === 'bn' ? item.winnerNameBn : item.winnerNameEn}
                    </span>
                    <span className="text-gray-500 dark:text-slate-400 font-semibold">
                      ({lang === 'bn' ? item.scoreLineBn : item.scoreLineEn})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          {isTie && (
            <p className="sr-only">
              {lang === 'bn' ? 'বর্তমান ফরম্যাটে সমতা রয়েছে' : 'Current format is tied'}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
