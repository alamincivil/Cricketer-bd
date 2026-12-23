import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { WifiOff, Wifi, BookOpen, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useLanguage } from '../contexts/LanguageContext';

export const OfflineIndicator: React.FC = () => {
  const { isOnline, justReconnected } = useOnlineStatus();
  const { t } = useLanguage();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!isOnline) {
      setDismissed(false);
    }
  }, [isOnline]);

  if (isOnline && !justReconnected) {
    return null;
  }

  if (!isOnline && dismissed) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] lg:bottom-4 left-4 right-4 sm:right-auto z-50 flex items-center justify-between sm:justify-start gap-3 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-2xl border backdrop-blur-md transition-colors ${
        !isOnline
          ? 'bg-gray-900/95 text-amber-100 border-amber-400/40'
          : 'bg-flag-600/95 text-white border-emerald-300/40'
      }`}
    >
      <div className="flex items-center gap-2.5">
        {!isOnline ? (
          <WifiOff className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
        ) : (
          <Wifi className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
        )}
        <span>{!isOnline ? t.pwa.offlineBanner : t.pwa.backOnlineBanner}</span>
      </div>

      {!isOnline && (
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/fanzone#offline-reading"
            className="inline-flex items-center gap-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/30 px-2.5 py-1 text-[11px] font-bold text-amber-200 transition-colors"
          >
            <BookOpen className="w-3 h-3" aria-hidden="true" />
            <span>{t.pwa.openOfflineLibrary}</span>
          </Link>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label={t.pwa.dismissNotice}
            className="p-1 rounded-md text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};

export default OfflineIndicator;
