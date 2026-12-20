import React, { useMemo } from 'react';
import { Users, Calendar, MapPin } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import { getHistoryYearsSpan } from '../services/players';

export default function StatsHighlight() {
  const { players, milestones } = useData();
  const { lang, t } = useLanguage();
  const yearsSpan = getHistoryYearsSpan(milestones);
  const districtsCount = useMemo(
    () =>
      new Set(
        players
          .map((p) => (typeof p.district === 'string' ? p.district.trim() : ''))
          .filter(Boolean)
      ).size,
    [players]
  );

  const stats = [
    {
      label: t.home.documentedPlayers,
      value: formatNumber(players.length, lang),
      icon: Users,
      color: 'bg-flag-500',
    },
    {
      label: t.home.yearsHistory,
      value: `${formatNumber(yearsSpan, lang)}+`,
      icon: Calendar,
      color: 'bg-flag-red-500',
    },
    {
      label: t.home.districtsRepresented,
      value: formatNumber(districtsCount, lang),
      icon: MapPin,
      color: 'bg-flag-gold-400',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {stats.map((stat, index) => (
        <div 
          key={index} 
          className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 flex items-center space-x-5 hover:shadow-md transition-shadow"
        >
          <div className={`${stat.color} p-3.5 rounded-xl text-white shrink-0`}>
            <stat.icon className="w-7 h-7" />
          </div>
          <div>
            <p className="text-3xl font-extrabold text-gray-900 dark:text-slate-100 tabular-nums leading-tight">{stat.value}</p>
            <p className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mt-1">{stat.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
