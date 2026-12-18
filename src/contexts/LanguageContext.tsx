import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Language, translations } from '../i18n/translations';
import { useTrackEvent } from '../hooks/useTrackEvent';

interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  toggleLang: () => void;
  t: (typeof translations)[Language];
}

const STORAGE_KEY = 'preferred_lang';

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

function readInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'bn' ? 'bn' : 'en';
  } catch {
    return 'en';
  }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const { track } = useTrackEvent();
  const [lang, setLangState] = useState<Language>(readInitialLanguage);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
    window.dispatchEvent(new Event('languageChange'));
  }, [lang]);

  const setLang = useCallback(
    (next: Language) => {
      setLangState((prev) => {
        if (prev !== next) {
          track('language_toggle', { language: next });
        }
        return next;
      });
    },
    [track]
  );

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: Language = prev === 'en' ? 'bn' : 'en';
      track('language_toggle', { language: next });
      return next;
    });
  }, [track]);

  const value: LanguageContextValue = {
    lang,
    setLang,
    toggleLang,
    t: translations[lang],
  };

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
