import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { X, MessageSquare, CheckCircle2, AlertCircle, Send } from 'lucide-react';
import { CorrectionCategory, submitCorrection } from '../services/firestoreData';
import { useLanguage } from '../contexts/LanguageContext';

interface CorrectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  playerId?: string;
  playerName?: string;
  initialCategory?: CorrectionCategory;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function CorrectionModal({
  isOpen,
  onClose,
  playerId,
  playerName,
  initialCategory,
}: CorrectionModalProps) {
  const location = useLocation();
  const { t } = useLanguage();
  const defaultCategory: CorrectionCategory =
    initialCategory || (playerName ? 'player_stats' : 'other');

  const categoryOptions: Array<{ value: CorrectionCategory; label: string }> = [
    { value: 'player_stats', label: t.feedback.catStats },
    { value: 'player_bio', label: t.feedback.catBio },
    { value: 'missing_player', label: t.feedback.catMissing },
    { value: 'contributor', label: t.feedback.catContributor },
    { value: 'other', label: t.feedback.catOther },
  ];

  const [category, setCategory] = useState<CorrectionCategory>(defaultCategory);
  const [message, setMessage] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [reporterContact, setReporterContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCategory(initialCategory || (playerName ? 'player_stats' : 'other'));
      setError(null);
      setSubmittedId(null);
    }
  }, [isOpen, initialCategory, playerName]);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      const container = dialogRef.current;
      if (!container) return;
      const focusable = container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusable.length > 0) {
        // Focus first form field if present, else first focusable control
        const firstField = container.querySelector<HTMLElement>('select, textarea, input');
        (firstField || focusable[0]).focus();
      }
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
        return;
      }

      if (e.key === 'Tab') {
        const container = dialogRef.current;
        if (!container) return;
        const focusable = Array.from(
          container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !container.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !container.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const resetAndClose = () => {
    if (submitting) return;
    setMessage('');
    setReporterName('');
    setReporterContact('');
    setError(null);
    setSubmittedId(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (trimmed.length < 10) {
      setError(t.feedback.minLengthError);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const id = await submitCorrection({
        category,
        message: trimmed,
        playerId,
        playerName,
        pagePath: location.pathname,
        reporterName,
        reporterContact,
      });
      setSubmittedId(id);
      setMessage('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t.feedback.submitError
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 dark:bg-slate-950/75 backdrop-blur-xs"
      onClick={resetAndClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="correction-modal-title"
    >
      <div
        ref={dialogRef}
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-gray-100 dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-flag-500 dark:bg-[#043628] px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-5 h-5 text-flag-gold-400" aria-hidden="true" />
            <h2 id="correction-modal-title" className="text-lg font-bold tracking-tight">
              {playerName ? `${t.feedback.modalTitlePlayerPrefix} ${playerName}` : t.feedback.modalTitleDefault}
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            disabled={submitting}
            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors disabled:opacity-50 cursor-pointer"
            aria-label={t.common.cancel}
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {submittedId ? (
          <div className="p-6 sm:p-8 text-center space-y-4">
            <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100">{t.feedback.thankYou}</h3>
            <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
              {t.feedback.queued}
            </p>
            <p className="text-xs font-mono text-gray-400 dark:text-slate-400">{t.feedback.refId} {submittedId}</p>
            <button
              type="button"
              onClick={resetAndClose}
              className="mt-2 inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-flag-500 text-white text-sm font-bold hover:bg-flag-600 transition-colors cursor-pointer"
            >
              {t.common.done}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {playerName && (
              <div className="bg-flag-50 dark:bg-emerald-950/60 border border-flag-500/20 dark:border-emerald-800/70 rounded-xl px-4 py-2.5 text-xs text-flag-600 dark:text-emerald-300 font-medium flex items-center justify-between">
                <span>{t.feedback.linkedProfile} {playerName}</span>
                {playerId && <span className="font-mono text-flag-500/70 dark:text-emerald-400/80">/{playerId}</span>}
              </div>
            )}

            <div>
              <label
                htmlFor="correction-category"
                className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-slate-300 mb-1.5"
              >
                {t.feedback.categoryLabel}
              </label>
              <select
                id="correction-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as CorrectionCategory)}
                className="w-full rounded-xl border border-gray-200 dark:border-slate-700 px-3.5 py-2.5 text-sm text-gray-900 dark:text-slate-100 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-flag-500 dark:focus:ring-emerald-400"
              >
                {categoryOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="correction-message"
                  className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-slate-300"
                >
                  {t.feedback.detailsLabel} <span className="text-flag-red-500 dark:text-rose-400">*</span>
                </label>
                <span className="text-[11px] text-gray-400 dark:text-slate-400 tabular-nums">
                  {message.trim().length} / 1500
                </span>
              </div>
              <textarea
                id="correction-message"
                required
                rows={4}
                maxLength={1500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  category === 'contributor'
                    ? t.feedback.placeholderContributor
                    : t.feedback.placeholderDefault
                }
                className="w-full rounded-xl border border-gray-200 dark:border-slate-700 px-3.5 py-2.5 text-sm text-gray-900 dark:text-slate-100 bg-white dark:bg-slate-800 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-flag-500 dark:focus:ring-emerald-400 resize-y"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="correction-reporter-name"
                  className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-slate-300 mb-1.5"
                >
                  {t.feedback.nameLabel}
                </label>
                <input
                  id="correction-reporter-name"
                  type="text"
                  maxLength={80}
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder={t.feedback.namePlaceholder}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 px-3.5 py-2 text-sm text-gray-900 dark:text-slate-100 bg-white dark:bg-slate-800 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-flag-500 dark:focus:ring-emerald-400"
                />
              </div>
              <div>
                <label
                  htmlFor="correction-reporter-contact"
                  className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-slate-300 mb-1.5"
                >
                  {t.feedback.contactLabel}
                </label>
                <input
                  id="correction-reporter-contact"
                  type="text"
                  maxLength={160}
                  value={reporterContact}
                  onChange={(e) => setReporterContact(e.target.value)}
                  placeholder={t.feedback.contactPlaceholder}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 px-3.5 py-2 text-sm text-gray-900 dark:text-slate-100 bg-white dark:bg-slate-800 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-flag-500 dark:focus:ring-emerald-400"
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-red-50 dark:bg-rose-950/60 border border-red-200 dark:border-rose-800/70 px-3.5 py-2.5 text-xs text-red-700 dark:text-rose-300"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={resetAndClose}
                disabled={submitting}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-flag-500 text-white text-sm font-bold hover:bg-flag-600 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                {submitting ? t.common.submitting : t.common.submit}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
