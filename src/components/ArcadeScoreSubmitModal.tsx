import React, { useEffect, useState } from 'react';
import { BadgeCheck, Check, Loader2, Send, Trophy, X } from 'lucide-react';
import { useFanSync } from '../contexts/FanSyncContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import {
  ArcadeScoreEntry,
  loadSavedArcadeIdentity,
  submitArcadeScore,
} from '../services/arcadeLeaderboard';
import { playGameSound } from '../utils/cricketMiniGames';
import { ArcadeScoreReport } from './TigersGridGame';

interface ArcadeScoreSubmitModalProps {
  isOpen: boolean;
  report: ArcadeScoreReport | null;
  soundEnabled?: boolean;
  onClose: () => void;
  onSubmitted: (entry: ArcadeScoreEntry) => void;
}

export default function ArcadeScoreSubmitModal({
  isOpen,
  report,
  soundEnabled = true,
  onClose,
  onSubmitted,
}: ArcadeScoreSubmitModalProps) {
  const { lang } = useLanguage();
  const { passport } = useFanSync();

  const [nickname, setNickname] = useState('');
  const [district, setDistrict] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usedPassport, setUsedPassport] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const saved = loadSavedArcadeIdentity();
    const passportName =
      passport.fanName && passport.fanName !== 'Tiger Fan' ? passport.fanName : '';
    const bestName = passportName || saved.nickname || '';
    const bestDistrict = passport.homeDistrict || saved.district || '';
    setNickname(bestName);
    setDistrict(bestDistrict);
    setUsedPassport(Boolean(passportName));
    setError(null);
  }, [isOpen, passport.fanName, passport.homeDistrict]);

  if (!isOpen || !report) return null;

  const gameLabel =
    report.game === 'grid'
      ? lang === 'bn'
        ? 'টাইগার্স গ্রিড ৩×৩'
        : 'Tigers Grid 3×3'
      : report.game === 'duel'
        ? lang === 'bn'
          ? 'স্ট্যাট ডুয়েল'
          : 'Stat Duel'
        : lang === 'bn'
          ? 'টাইগার অনুমান'
          : 'Guess the Tiger';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (trimmed.length < 2) {
      playGameSound('wrong', soundEnabled);
      setError(
        lang === 'bn'
          ? 'কমপক্ষে ২ অক্ষরের একটি নাম লিখুন।'
          : 'Please enter a nickname of at least 2 characters.'
      );
      return;
    }

    setError(null);
    setSubmitting(true);
    const created = await submitArcadeScore({
      game: report.game,
      nickname: trimmed,
      district: district.trim(),
      score: report.score,
      detailLabel: report.detailLabel,
    });
    setSubmitting(false);

    if (!created) {
      playGameSound('wrong', soundEnabled);
      setError(
        lang === 'bn'
          ? 'স্কোর পোস্ট করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
          : 'Unable to post your score right now. Please try again.'
      );
      return;
    }
    onSubmitted(created);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200 dark:border-slate-800 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 bg-flag-600 dark:bg-[#043628] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Trophy className="w-5 h-5 text-flag-gold-400 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h3 className="text-base font-black tracking-tight truncate">
                {lang === 'bn' ? 'লিডারবোর্ডে স্কোর পোস্ট করুন' : 'Post to Global Leaderboard'}
              </h3>
              <p className="text-xs text-white/75 truncate">
                {gameLabel} · {formatNumber(report.score, lang)}{' '}
                {report.game === 'duel'
                  ? lang === 'bn'
                    ? 'স্ট্রিক'
                    : 'Streak'
                  : lang === 'bn'
                    ? 'পয়েন্ট'
                    : 'PTS'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4">
          {usedPassport && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs font-bold text-emerald-800 dark:text-emerald-300">
              <BadgeCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'bn'
                  ? 'আপনার ফ্যান পাসপোর্ট থেকে স্বয়ংক্রিয়ভাবে পূরণ করা হয়েছে'
                  : 'Auto-filled from your Tigers Fan Passport'}
              </span>
            </div>
          )}

          <div>
            <label
              htmlFor="arcade-nickname"
              className="block text-xs font-extrabold uppercase tracking-wider text-gray-600 dark:text-slate-400 mb-1.5"
            >
              {lang === 'bn' ? 'আপনার নাম / ডাকনাম' : 'Display Nickname'}
            </label>
            <input
              id="arcade-nickname"
              type="text"
              maxLength={30}
              required
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder={lang === 'bn' ? 'যেমন: রাকিব টাইগার' : 'e.g. Rakib Tiger'}
              className="w-full px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-sm font-semibold text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-flag-500"
            />
          </div>

          <div>
            <label
              htmlFor="arcade-district"
              className="block text-xs font-extrabold uppercase tracking-wider text-gray-600 dark:text-slate-400 mb-1.5"
            >
              {lang === 'bn' ? 'জেলা (ঐচ্ছিক)' : 'Home District (Optional)'}
            </label>
            <input
              id="arcade-district"
              type="text"
              maxLength={40}
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder={lang === 'bn' ? 'যেমন: ঢাকা / চট্টগ্রাম' : 'e.g. Dhaka / Sylhet'}
              className="w-full px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-sm font-semibold text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-flag-500"
            />
          </div>

          {error && (
            <p className="text-xs font-bold text-red-600 dark:text-red-400">{error}</p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold border border-stone-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {lang === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-flag-600 hover:bg-flag-700 disabled:opacity-60 text-white text-xs font-black transition-colors cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {submitting
                  ? lang === 'bn'
                    ? 'জমা হচ্ছে...'
                    : 'Posting...'
                  : lang === 'bn'
                    ? 'পোস্ট করুন'
                    : 'Post Score'}
              </span>
            </button>
          </div>

          <p className="text-[11px] text-gray-400 dark:text-slate-500 flex items-center gap-1">
            <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'bn'
                ? 'কোনো ইমেইল বা ব্যক্তিগত তথ্য সংরক্ষণ করা হয় না।'
                : 'No email or private account details are shared publicly.'}
            </span>
          </p>
        </form>
      </div>
    </div>
  );
}
