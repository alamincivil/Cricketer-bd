import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLanguage } from '../contexts/LanguageContext';
import { translateEraTag, translateFormat, translateRole } from '../i18n/translations';
import { ROLE_FILTER_OPTIONS } from '../services/players';

export interface FilterState {
  formats: string[];
  roles: string[];
  eras: string[];
}

interface FilterPanelProps {
  onFilterChange: (filters: FilterState) => void;
  initialFilters: FilterState;
  isOpen: boolean;
  onClose: () => void;
}

export default function FilterPanel({ onFilterChange, initialFilters, isOpen, onClose }: FilterPanelProps) {
  const { lang, t } = useLanguage();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  const toggleFilter = (category: keyof FilterState, value: string) => {
    const newFilters = { ...initialFilters };
    if (newFilters[category].includes(value)) {
      newFilters[category] = newFilters[category].filter((v) => v !== value);
    } else {
      newFilters[category] = [...newFilters[category], value];
    }
    onFilterChange(newFilters);
  };

  const clearAll = () => {
    const cleared = { formats: [], roles: [], eras: [] };
    onFilterChange(cleared);
  };

  const categories = [
    {
      id: 'formats' as const,
      label: t.playersPage.filterFormat,
      options: ['Test', 'ODI', 'T20I', 'Domestic'],
      formatOption: (opt: string) => translateFormat(opt, lang),
    },
    {
      id: 'roles' as const,
      label: t.playersPage.filterRole,
      options: [...ROLE_FILTER_OPTIONS],
      formatOption: (opt: string) => translateRole(opt, lang),
    },
    {
      id: 'eras' as const,
      label: t.playersPage.filterEra,
      options: ['1990s', '2000s', '2010s', '2020s'],
      formatOption: (opt: string) => translateEraTag(opt, lang),
    },
  ];

  const renderFiltersContent = (isMobile: boolean) => (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm lg:sticky lg:top-24 h-full lg:h-auto overflow-y-auto">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100">{t.playersPage.filtersTitle}</h3>
        <div className="flex items-center space-x-4">
          <button
            type="button"
            onClick={clearAll}
            className="text-xs font-bold text-flag-red-500 dark:text-rose-400 hover:underline uppercase"
          >
            {t.playersPage.clearAll}
          </button>
          {isMobile && (
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label={t.a11y.closeFilters}
              className="lg:hidden p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full"
            >
              <X className="w-5 h-5 text-gray-500 dark:text-slate-400" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-8">
        {categories.map((cat) => (
          <fieldset key={cat.id}>
            <legend className="text-sm font-bold text-gray-400 dark:text-slate-400 uppercase tracking-wider mb-4">
              {cat.label}
            </legend>
            <div className="space-y-3">
              {cat.options.map((opt) => (
                <label key={opt} className="flex items-center group cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-gray-300 dark:border-slate-600 dark:bg-slate-800 text-flag-red-500 focus:ring-flag-red-500 cursor-pointer"
                    checked={initialFilters[cat.id].includes(opt)}
                    onChange={() => toggleFilter(cat.id, opt)}
                  />
                  <span className="ml-3 text-sm text-gray-600 dark:text-slate-300 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">
                    {cat.formatOption(opt)}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside aria-label={t.playersPage.filtersTitle} className="hidden lg:block w-64 flex-shrink-0">
        {renderFiltersContent(false)}
      </aside>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              aria-hidden="true"
              className="lg:hidden fixed inset-0 bg-black/50 z-50 backdrop-blur-sm"
            />
            <motion.div
              id="mobile-filter-drawer"
              role="dialog"
              aria-modal="true"
              aria-label={t.playersPage.filtersTitle}
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="lg:hidden fixed inset-y-0 left-0 w-[80%] max-w-sm z-50"
            >
              {renderFiltersContent(true)}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
