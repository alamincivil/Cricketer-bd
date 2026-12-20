import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../contexts/LanguageContext';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { t } = useLanguage();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!showIOSGuide) return;
    closeBtnRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowIOSGuide(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showIOSGuide]);

  const iosModal = showIOSGuide && (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto"
      onClick={() => setShowIOSGuide(false)}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-install-guide-title"
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-gray-100 dark:border-slate-800 text-gray-900 dark:text-slate-100 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-flag-50 dark:bg-emerald-950/60 text-flag-500 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 id="ios-install-guide-title" className="text-lg font-black tracking-tight text-gray-900 dark:text-slate-100">
              {t.pwa.iosGuideTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            aria-label={t.pwa.closeGuide}
            className="p-1.5 rounded-lg text-gray-400 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <ol className="space-y-3 text-sm text-gray-600 dark:text-slate-300 mb-6">
          <li className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-flag-500 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
              1
            </span>
            <span className="flex items-center gap-1.5 flex-wrap">
              <Share className="w-4 h-4 text-flag-500 dark:text-emerald-400 inline shrink-0" aria-hidden="true" />
              {t.pwa.iosStep1}
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-flag-500 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
              2
            </span>
            <span>{t.pwa.iosStep2}</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-flag-500 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
              3
            </span>
            <span>{t.pwa.iosStep3}</span>
          </li>
        </ol>

        <button
          ref={closeBtnRef}
          type="button"
          onClick={() => setShowIOSGuide(false)}
          className="w-full rounded-xl bg-flag-500 py-2.5 text-sm font-bold text-white hover:bg-flag-600 transition-colors cursor-pointer"
        >
          {t.pwa.closeGuide}
        </button>
      </div>
    </div>
  );

  if (variant === 'card') {
    if (isInstalled) {
      return (
        <div className="inline-flex items-center gap-2 rounded-xl bg-flag-50 dark:bg-emerald-950/60 border border-flag-200 dark:border-emerald-800/70 px-4 py-2.5 text-xs font-bold text-flag-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 text-flag-500 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{t.pwa.alreadyInstalled}</span>
        </div>
      );
    }

    if (isInstallable) {
      return (
        <button
          type="button"
          onClick={() => void install()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-flag-gold-400 hover:bg-flag-gold-500 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-gray-950 shadow-sm transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>{t.pwa.installApp}</span>
        </button>
      );
    }

    if (isIOS) {
      return (
        <>
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-flag-gold-400 hover:bg-flag-gold-500 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-gray-950 shadow-sm transition-colors cursor-pointer"
          >
            <Share className="w-4 h-4" aria-hidden="true" />
            <span>{t.pwa.installIOS}</span>
          </button>
          {iosModal}
        </>
      );
    }

    return (
      <p className="text-xs font-medium text-gray-500 dark:text-slate-400 max-w-xs leading-relaxed">
        {t.pwa.browserInstallHint}
      </p>
    );
  }

  // Header variant: suppress automatically if already installed
  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label={t.pwa.installApp}
        className="inline-flex items-center gap-1.5 rounded-lg bg-flag-gold-400 hover:bg-flag-gold-500 px-2.5 py-1.5 text-xs font-bold text-gray-950 shadow-xs transition-colors cursor-pointer shrink-0"
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        <span className={compact ? 'hidden sm:inline' : ''}>
          {compact ? t.pwa.installShort : t.pwa.installApp}
        </span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label={t.pwa.installIOS}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 px-2.5 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer shrink-0"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span className={compact ? 'hidden sm:inline' : ''}>{t.pwa.installShort}</span>
        </button>
        {iosModal}
      </>
    );
  }

  return null;
};

export default PWAInstallButton;
