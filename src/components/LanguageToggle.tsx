import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';

interface LanguageToggleProps {
  variant?: 'light' | 'header';
  compact?: boolean;
}

export default function LanguageToggle({ variant = 'light', compact = false }: LanguageToggleProps) {
  const { lang, setLang, t } = useLanguage();

  if (variant === 'header') {
    return (
      <div
        className="inline-flex items-center bg-white/10 rounded-full p-0.5 border border-white/20 shrink-0"
        role="group"
        aria-label={t.a11y.languageSelector}
      >
        <button
          type="button"
          onClick={() => setLang('en')}
          aria-pressed={lang === 'en'}
          className={`${
            compact ? 'px-2 py-1 text-[11px]' : 'px-3 py-1 text-xs'
          } rounded-full font-bold transition-all whitespace-nowrap cursor-pointer ${
            lang === 'en'
              ? 'bg-flag-red-500 text-white shadow-sm'
              : 'text-white/80 hover:text-white'
          }`}
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => setLang('bn')}
          aria-pressed={lang === 'bn'}
          className={`${
            compact ? 'px-2 py-1 text-[11px]' : 'px-3 py-1 text-xs'
          } rounded-full font-bold transition-all whitespace-nowrap cursor-pointer ${
            lang === 'bn'
              ? 'bg-flag-gold-400 text-gray-900 shadow-sm'
              : 'text-white/80 hover:text-white'
          }`}
        >
          বাংলা
        </button>
      </div>
    );
  }

  return (
    <div
      className="inline-flex items-center bg-gray-100 dark:bg-slate-800 rounded-full p-1 border border-gray-200 dark:border-slate-700 shrink-0"
      role="group"
      aria-label={t.a11y.languageSelector}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className="px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer data-[active=true]:bg-flag-red-500 data-[active=true]:text-white data-[active=true]:shadow-sm text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200"
        data-active={lang === 'en'}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('bn')}
        aria-pressed={lang === 'bn'}
        className="px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer data-[active=true]:bg-flag-500 data-[active=true]:text-white data-[active=true]:shadow-sm text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200"
        data-active={lang === 'bn'}
      >
        বাংলা
      </button>
    </div>
  );
}
