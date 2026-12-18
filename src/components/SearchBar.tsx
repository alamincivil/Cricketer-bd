import React, { useState, useEffect, useRef } from 'react';
import { Search as MagnifyingGlassIcon, X, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { searchPlayers } from '../services/players';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalizedPlayerName, translateDistrict, translateRole } from '../i18n/translations';
import { Player } from '../types/player';

interface SearchBarProps {
  onSearch: (query: string) => void;
  initialValue?: string;
  value?: string;
}

export default function SearchBar({ onSearch, initialValue = '', value }: SearchBarProps) {
  const { catalogVersion } = useData();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  const [query, setQuery] = useState(value ?? initialValue);
  const [suggestions, setSuggestions] = useState<Player[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const didMountRef = useRef(false);

  useEffect(() => {
    if (value !== undefined && value !== query) {
      setQuery(value);
      if (!value) {
        setSuggestions([]);
        setShowDropdown(false);
        setActiveIndex(-1);
      }
    }
  }, [value]);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const handler = setTimeout(() => {
      onSearch(query);
    }, 200);

    return () => clearTimeout(handler);
  }, [query, onSearch]);

  useEffect(() => {
    if (query.length < 2) {
      setSuggestions([]);
      setActiveIndex(-1);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const handler = setTimeout(() => {
      const results = searchPlayers(query);
      setSuggestions(results.slice(0, 6));
      setActiveIndex(-1);
      setIsLoading(false);
    }, 200);

    return () => clearTimeout(handler);
  }, [query, catalogVersion]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleGlobalKey = (event: KeyboardEvent) => {
      if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const target = event.target as HTMLElement | null;
        const tag = target?.tagName;
        if (
          tag !== 'INPUT' &&
          tag !== 'TEXTAREA' &&
          tag !== 'SELECT' &&
          !target?.isContentEditable
        ) {
          event.preventDefault();
          inputRef.current?.focus();
        }
      }
    };

    document.addEventListener('keydown', handleGlobalKey);
    return () => document.removeEventListener('keydown', handleGlobalKey);
  }, []);

  const handleClear = () => {
    setQuery('');
    onSearch('');
    setShowDropdown(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const isDropdownVisible = showDropdown && query.length >= 2;

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setShowDropdown(false);
      setActiveIndex(-1);
      return;
    }

    if (!isDropdownVisible || suggestions.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (event.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
      event.preventDefault();
      const chosen = suggestions[activeIndex];
      setShowDropdown(false);
      setActiveIndex(-1);
      setQuery('');
      navigate(`/players/${chosen.id}`);
    }
  };

  return (
    <div className="relative w-full md:max-w-md" ref={containerRef} id="search-container">
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
        {isLoading ? (
          <Loader2 className="h-5 w-5 text-flag-500 dark:text-emerald-400 animate-spin" aria-hidden="true" />
        ) : (
          <MagnifyingGlassIcon className="h-5 w-5 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
        )}
      </div>
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isDropdownVisible}
        aria-controls="player-search-listbox"
        aria-activedescendant={
          activeIndex >= 0 && suggestions[activeIndex]
            ? `player-search-option-${suggestions[activeIndex].id}`
            : undefined
        }
        aria-label={t.a11y.searchLabel}
        className="block w-full pl-10 pr-10 py-3 border border-gray-200 dark:border-slate-700 rounded-xl leading-5 bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-flag-500 dark:focus:ring-emerald-400 focus:border-flag-500 dark:focus:border-emerald-400 sm:text-sm transition-all shadow-sm"
        placeholder={t.playersPage.searchPlaceholder}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setShowDropdown(true);
        }}
        onFocus={() => {
          if (query.length >= 2) setShowDropdown(true);
        }}
        onKeyDown={handleInputKeyDown}
      />
      {query && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 z-10"
          aria-label={t.a11y.clearSearch}
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      )}

      <AnimatePresence>
        {isDropdownVisible && (
          <motion.div
            id="player-search-listbox"
            role="listbox"
            aria-label={t.a11y.searchLabel}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute mt-2 w-full bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-gray-100 dark:border-slate-800 overflow-hidden z-[60]"
          >
            {suggestions.length > 0 ? (
              <div className="py-2">
                {suggestions.map((player, index) => {
                  const highlighted = index === activeIndex;
                  const displayName = getLocalizedPlayerName(player, lang, 'short');
                  return (
                    <Link
                      key={player.id}
                      id={`player-search-option-${player.id}`}
                      role="option"
                      aria-selected={highlighted}
                      to={`/players/${player.id}`}
                      onClick={() => {
                        setShowDropdown(false);
                        setActiveIndex(-1);
                        setQuery('');
                      }}
                      className={`flex items-center gap-3 px-4 py-3 transition-colors group ${
                        highlighted ? 'bg-[#006a4e]/10 dark:bg-emerald-950/60' : 'hover:bg-[#006a4e]/5 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex-shrink-0">
                        {player.imageUrl && !imageErrors[player.id] ? (
                          <img
                            src={player.imageUrl}
                            alt={displayName}
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-full object-cover border border-gray-100 dark:border-slate-700"
                            onError={() =>
                              setImageErrors((prev) => ({ ...prev, [player.id]: true }))
                            }
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-[#006a4e] flex items-center justify-center text-white text-xs font-bold">
                            {player.knownAs.charAt(0)}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-gray-900 dark:text-slate-100 truncate">{displayName}</p>
                        <p className="text-xs text-gray-400 dark:text-slate-400 truncate">
                          {translateRole(player.role, lang)}
                        </p>
                      </div>
                      <div className="text-xs text-gray-400 dark:text-slate-400 ml-auto">
                        {player.district ? translateDistrict(player.district, lang) : ''}
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              !isLoading && (
                <div className="px-4 py-6 text-center text-sm text-gray-400 dark:text-slate-400">
                  {t.playersPage.noPlayersFound}
                </div>
              )
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
