import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { ThemeMode, useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';

interface ThemeToggleProps {
  variant?: 'header' | 'segmented';
  compact?: boolean;
  surface?: 'auto' | 'dark';
}

export default function ThemeToggle({
  variant = 'header',
  compact = false,
  surface = 'auto',
}: ThemeToggleProps) {
  const { theme, isDark, setTheme, toggleTheme } = useTheme();
  const { t } = useLanguage();

  if (variant === 'segmented') {
    const options: Array<{ key: ThemeMode; label: string; icon: typeof Sun }> = [
      { key: 'light', label: t.theme.light, icon: Sun },
      { key: 'dark', label: t.theme.dark, icon: Moon },
      { key: 'system', label: t.theme.system, icon: Monitor },
    ];

    const isDarkSurface = surface === 'dark';

    return (
      <div
        role="group"
        aria-label={t.theme.selectorLabel}
        className={`inline-flex items-center p-1 rounded-xl border ${
          isDarkSurface
            ? 'bg-white/8 border-white/15'
            : 'bg-gray-100 dark:bg-slate-800 border-gray-200 dark:border-slate-700'
        }`}
      >
        {options.map((opt) => {
          const active = theme === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setTheme(opt.key)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                isDarkSurface
                  ? active
                    ? 'bg-flag-gold-400 text-gray-950 shadow-xs'
                    : 'text-slate-300 hover:text-white'
                  : active
                    ? 'bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 shadow-xs'
                    : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100'
              }`}
            >
              <opt.icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const label = isDark ? t.theme.switchToLight : t.theme.switchToDark;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      aria-pressed={isDark}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
        compact ? 'p-2' : 'px-2.5 py-1.5 text-xs font-bold'
      }`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-flag-gold-400" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4 text-white" aria-hidden="true" />
      )}
    </button>
  );
}
