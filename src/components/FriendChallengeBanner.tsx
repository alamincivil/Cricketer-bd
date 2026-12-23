import React, { useMemo } from 'react';
import { MessageCircle, RotateCcw, Swords, Trophy, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import {
  ChallengeOutcome,
  FriendChallengePayload,
  buildWhatsAppChallengeUrl,
  describeChallengeTarget,
  evaluateChallengeOutcome,
} from '../utils/challengeLinks';

interface FriendChallengeBannerProps {
  challenge: FriendChallengePayload;
  playerResult?: { score: number; total?: number; won?: boolean } | null;
  rematchPayload?: FriendChallengePayload | null;
  onDismiss: () => void;
}

function getGameLabel(game: FriendChallengePayload['game'], lang: 'en' | 'bn'): string {
  switch (game) {
    case 'daily':
      return lang === 'bn' ? 'দৈনিক টাইগার' : 'Daily Mystery Tiger';
    case 'guess':
      return lang === 'bn' ? 'টাইগার অনুমান (একই খেলোয়াড়)' : 'Guess the Tiger Head-to-Head';
    case 'duel':
      return lang === 'bn' ? 'স্ট্যাট ডুয়েল' : 'Stat Duel';
    case 'grid':
      return lang === 'bn' ? 'টাইগার্স গ্রিড ৩×৩' : 'Tigers Grid 3×3';
    case 'quiz':
      return lang === 'bn' ? 'ক্রিকেট কুইজ চ্যালেঞ্জ' : 'Cricket Trivia Quiz';
  }
}

function getQuizCategoryLabel(
  cat: FriendChallengePayload['qCat'],
  lang: 'en' | 'bn'
): string | null {
  if (!cat || cat === 'all') return null;
  switch (cat) {
    case 'world-cups':
      return lang === 'bn' ? 'বিশ্বকাপ' : 'World Cups';
    case 'womens-tigers':
      return lang === 'bn' ? 'নারী দল' : "Women's Tigers";
    case 'test-history':
      return lang === 'bn' ? 'টেস্ট ইতিহাস' : 'Test History';
    case 'captains':
      return lang === 'bn' ? 'অধিনায়ক' : 'Captains';
  }
}

export default function FriendChallengeBanner({
  challenge,
  playerResult,
  rematchPayload,
  onDismiss,
}: FriendChallengeBannerProps) {
  const { lang } = useLanguage();

  const outcome: ChallengeOutcome | null = useMemo(() => {
    if (!playerResult) return null;
    return evaluateChallengeOutcome(challenge, playerResult);
  }, [challenge, playerResult]);

  const targetSummary = describeChallengeTarget(challenge, lang);
  const gameLabel = getGameLabel(challenge.game, lang);

  const rematchUrl = rematchPayload ? buildWhatsAppChallengeUrl(rematchPayload, lang) : null;

  const metaParts: string[] = [gameLabel];
  if (challenge.game === 'daily' && challenge.puzzle) {
    metaParts.push(
      lang === 'bn'
        ? `পাজল #${formatNumber(challenge.puzzle, 'bn')}`
        : `Puzzle #${challenge.puzzle}`
    );
  }
  if (challenge.game === 'duel' && challenge.fmt) {
    metaParts.push(challenge.fmt === 'All' ? (lang === 'bn' ? 'সব ফরম্যাট' : 'All Formats') : challenge.fmt);
  }
  if (challenge.game === 'grid' && typeof challenge.cells === 'number') {
    metaParts.push(
      lang === 'bn'
        ? `${formatNumber(challenge.cells, 'bn')}/৯ সঠিক`
        : `${challenge.cells}/9 solved`
    );
  }
  if (challenge.game === 'quiz') {
    const qCatLabel = getQuizCategoryLabel(challenge.qCat, lang);
    if (qCatLabel) metaParts.push(qCatLabel);
    if (challenge.qDiff) {
      metaParts.push(
        challenge.qDiff === 'blitz'
          ? lang === 'bn'
            ? 'ব্লিটজ (১৫ সে.)'
            : 'Blitz 15s'
          : lang === 'bn'
            ? 'স্ট্যান্ডার্ড'
            : 'Standard'
      );
    }
    if (challenge.total) {
      metaParts.push(
        lang === 'bn'
          ? `${formatNumber(challenge.total, 'bn')} প্রশ্ন`
          : `${challenge.total} questions`
      );
    }
  }

  const containerStyle =
    outcome === 'won'
      ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-300 dark:border-emerald-700'
      : outcome === 'lost'
        ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800'
        : outcome === 'tied'
          ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-300 dark:border-amber-700'
          : 'bg-white dark:bg-slate-900 border-flag-500/40 dark:border-emerald-600/50';

  const heading = outcome
    ? outcome === 'won'
      ? lang === 'bn'
        ? `আপনি ${challenge.from}-কে হারিয়েছেন!`
        : `You beat ${challenge.from}!`
      : outcome === 'tied'
        ? lang === 'bn'
          ? `${challenge.from}-এর সাথে ড্র!`
          : `All square with ${challenge.from}!`
        : lang === 'bn'
          ? `${challenge.from} এই রাউন্ডে জিতেছেন`
          : `${challenge.from} holds this round`
    : lang === 'bn'
      ? `${challenge.from} আপনাকে চ্যালেঞ্জ করেছেন`
      : `${challenge.from} challenged you`;

  return (
    <div
      role="status"
      className={`rounded-2xl border p-4 sm:p-5 transition-colors ${containerStyle}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              outcome === 'won'
                ? 'bg-emerald-600 text-white'
                : outcome === 'lost'
                  ? 'bg-flag-red-500 text-white'
                  : 'bg-flag-600 dark:bg-emerald-600 text-white'
            }`}
            aria-hidden="true"
          >
            {outcome === 'won' ? (
              <Trophy className="w-5 h-5" />
            ) : (
              <Swords className="w-5 h-5" />
            )}
          </div>

          <div className="min-w-0">
            <div className="text-xs text-gray-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
              {metaParts.map((part, idx) => (
                <React.Fragment key={part}>
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <span>{part}</span>
                </React.Fragment>
              ))}
            </div>
            <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white leading-snug mt-0.5">
              {heading}
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300 mt-0.5 tabular-nums">
              {outcome ? (
                challenge.game === 'quiz' && playerResult?.total && challenge.total ? (
                  lang === 'bn' ? (
                    <>
                      আপনি: {formatNumber(playerResult.score, 'bn')}/
                      {formatNumber(playerResult.total, 'bn')} ({formatNumber(Math.round((playerResult.score / playerResult.total) * 100), 'bn')}%)
                      {' · '}
                      {challenge.from}: {formatNumber(challenge.score, 'bn')}/
                      {formatNumber(challenge.total, 'bn')} ({formatNumber(Math.round((challenge.score / challenge.total) * 100), 'bn')}%)
                    </>
                  ) : (
                    <>
                      You: {playerResult.score}/{playerResult.total} (
                      {Math.round((playerResult.score / playerResult.total) * 100)}%) ·{' '}
                      {challenge.from}: {challenge.score}/{challenge.total} (
                      {Math.round((challenge.score / challenge.total) * 100)}%)
                    </>
                  )
                ) : (
                  <>
                    {lang === 'bn' ? 'লক্ষ্য ছিল:' : 'Target was:'} {targetSummary}
                  </>
                )
              ) : (
                <>{targetSummary}</>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {outcome && rematchUrl && (
            <a
              href={rematchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
            >
              {outcome === 'lost' ? (
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {outcome === 'won'
                  ? lang === 'bn'
                    ? 'জয়ের খবর পাঠান'
                    : 'Send Result'
                  : lang === 'bn'
                    ? 'রি-ম্যাচ পাঠান'
                    : 'Send Rematch'}
              </span>
            </a>
          )}

          <button
            type="button"
            onClick={onDismiss}
            aria-label={lang === 'bn' ? 'চ্যালেঞ্জ বন্ধ করুন' : 'Dismiss challenge'}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-xl border border-gray-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800 text-xs font-semibold text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{lang === 'bn' ? 'বন্ধ' : 'Dismiss'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
