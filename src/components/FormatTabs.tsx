import React, { useRef } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { translateFormat } from '../i18n/translations';

interface FormatTabsProps {
  activeFormat: string;
  onFormatChange: (format: string) => void;
  formats: string[];
}

export default function FormatTabs({ activeFormat, onFormatChange, formats }: FormatTabsProps) {
  const { lang, t } = useLanguage();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (formats.length <= 1) return;
    let nextIndex = index;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % formats.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + formats.length) % formats.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = formats.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    onFormatChange(formats[nextIndex]);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div className="flex justify-center mb-8">
      <div
        role="tablist"
        aria-label={t.common.formats}
        className="bg-white dark:bg-slate-900 p-1.5 rounded-2xl shadow-xl flex space-x-1 border border-gray-100 dark:border-slate-800 overflow-x-auto max-w-full"
      >
        {formats.map((format, index) => {
          const selected = activeFormat === format;
          return (
            <button
              key={format}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => onFormatChange(format)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`px-6 sm:px-8 py-3 rounded-xl text-sm font-bold transition-all duration-300 whitespace-nowrap ${
                selected
                  ? 'bg-flag-500 text-white shadow-lg shadow-flag-500/30'
                  : 'text-gray-500 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {translateFormat(format, lang)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
