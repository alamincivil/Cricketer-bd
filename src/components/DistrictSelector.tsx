import React, { useState } from 'react';
import { Search, MapPin, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber, translateDistrict } from '../i18n/translations';

interface DistrictSelectorProps {
  districts: string[];
  selectedDistrict: string;
  onSelect: (district: string) => void;
  stats: { district: string; count: number }[];
}

export default function DistrictSelector({ districts, selectedDistrict, onSelect, stats }: DistrictSelectorProps) {
  const [search, setSearch] = useState('');
  const { lang, t } = useLanguage();

  const filteredDistricts = districts.filter(d => {
    const query = search.toLowerCase();
    return d.toLowerCase().includes(query) || translateDistrict(d, 'bn').includes(search);
  });

  const topDistricts = stats.slice(0, 8);

  return (
    <div className="space-y-8">
      {/* Search Input */}
      <div className="relative group">
        <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-gray-400 dark:text-slate-400 group-focus-within:text-flag-500 dark:group-focus-within:text-emerald-400 transition-colors" aria-hidden="true" />
        </div>
        <input
          type="text"
          aria-label={t.a11y.districtSearchLabel}
          placeholder={t.districtsPage.searchPlaceholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && search) {
              setSearch('');
            }
          }}
          className="block w-full pl-14 pr-12 py-5 bg-white dark:bg-slate-800/80 border border-gray-100 dark:border-slate-700 rounded-3xl text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-flag-500/10 dark:focus:ring-emerald-400/20 focus:border-flag-500 dark:focus:border-emerald-400 transition-all shadow-sm text-lg font-medium"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            aria-label={t.a11y.clearSearch}
            className="absolute inset-y-0 right-0 pr-6 flex items-center text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Popular Districts Chips */}
      <div className="space-y-4">
        <p className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-widest ml-1">{t.districtsPage.popularDistricts}</p>
        <div className="flex flex-wrap gap-2">
          {topDistricts.map(({ district, count }) => (
            <button
              key={district}
              type="button"
              aria-pressed={selectedDistrict === district}
              onClick={() => onSelect(district)}
              className={`px-5 py-2.5 rounded-2xl text-sm font-bold transition-all flex items-center cursor-pointer ${
                selectedDistrict === district
                  ? 'bg-flag-500 text-white shadow-lg shadow-flag-500/30'
                  : 'bg-white dark:bg-slate-800/70 text-gray-600 dark:text-slate-300 border border-gray-100 dark:border-slate-700 hover:border-flag-200 dark:hover:border-emerald-500/50 hover:bg-flag-50/30 dark:hover:bg-emerald-950/50'
              }`}
            >
              <MapPin aria-hidden="true" className={`w-3.5 h-3.5 mr-2 ${selectedDistrict === district ? 'text-white' : 'text-flag-500 dark:text-emerald-400'}`} />
              {translateDistrict(district, lang)}
              <span className={`ml-2 text-[10px] px-1.5 py-0.5 rounded-md tabular-nums ${
                selectedDistrict === district ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-slate-700 text-gray-400 dark:text-slate-300'
              }`}>
                {formatNumber(count, lang)}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Search Results / All Districts */}
      {search && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-700 shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="max-h-60 overflow-y-auto divide-y divide-gray-50 dark:divide-slate-800" role="listbox" aria-label={t.a11y.districtSearchLabel}>
            {filteredDistricts.length > 0 ? (
              filteredDistricts.map(district => (
                <button
                  key={district}
                  type="button"
                  role="option"
                  aria-selected={selectedDistrict === district}
                  onClick={() => {
                    onSelect(district);
                    setSearch('');
                  }}
                  className="w-full px-6 py-4 text-left hover:bg-gray-50 dark:hover:bg-slate-800/80 flex items-center justify-between group transition-colors cursor-pointer"
                >
                  <div className="flex items-center">
                    <MapPin className="w-4 h-4 text-gray-300 dark:text-slate-500 group-hover:text-flag-500 dark:group-hover:text-emerald-400 mr-3 transition-colors" aria-hidden="true" />
                    <span className="font-bold text-gray-700 dark:text-slate-200 group-hover:text-gray-900 dark:group-hover:text-white">{translateDistrict(district, lang)}</span>
                  </div>
                  <span className="text-xs font-bold text-gray-300 dark:text-slate-500 group-hover:text-gray-400 dark:group-hover:text-slate-300 tabular-nums">
                    {formatNumber(stats.find(s => s.district === district)?.count || 0, lang)} {t.common.players}
                  </span>
                </button>
              ))
            ) : (
              <div className="px-6 py-8 text-center text-gray-400 dark:text-slate-400 font-medium">
                {t.districtsPage.noDistricts} &quot;{search}&quot;
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
