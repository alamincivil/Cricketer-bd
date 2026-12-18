import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber, translateDistrict } from '../i18n/translations';
import PlayerAvatar from './PlayerAvatar';

interface DistrictCardProps {
  district: string;
  count: number;
  index: number;
}

export default function DistrictCard({ district, count, index }: DistrictCardProps) {
  const { players } = useData();
  const { lang, t } = useLanguage();

  const districtPlayers = useMemo(
    () => players.filter((p) => p.district === district).slice(0, 3),
    [players, district]
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.1 }}
    >
      <Link 
        to={`/districts/${encodeURIComponent(district)}`}
        className="group block bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-xl hover:shadow-flag-500/10 hover:border-flag-200 dark:hover:border-emerald-800 transition-all transform hover:-translate-y-1"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="w-12 h-12 bg-flag-50 dark:bg-emerald-950/60 rounded-xl flex items-center justify-center group-hover:bg-flag-500 transition-colors">
            <MapPin className="w-6 h-6 text-flag-500 dark:text-emerald-400 group-hover:text-white transition-colors" />
          </div>
          <div className="text-right">
            <p className="text-2xl font-extrabold text-gray-900 dark:text-slate-100 leading-none tabular-nums">{formatNumber(count, lang)}</p>
            <p className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mt-1">{t.common.players}</p>
          </div>
        </div>
        
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-extrabold text-gray-900 dark:text-slate-100 group-hover:text-flag-500 dark:group-hover:text-emerald-400 transition-colors uppercase tracking-tight">
            {translateDistrict(district, lang)}
          </h3>
          <ArrowRight className="w-5 h-5 text-gray-400 dark:text-slate-500 group-hover:text-flag-500 dark:group-hover:text-emerald-400 transform group-hover:translate-x-1 transition-all" />
        </div>
        
        <div className="mt-4 pt-4 border-t border-gray-100 dark:border-slate-800 flex items-center">
          <div className="flex -space-x-2">
            {districtPlayers.map((player) => (
              <PlayerAvatar
                key={player.id}
                name={player.fullName}
                imageUrl={player.imageUrl}
                size="xs"
                className="shadow-none"
              />
            ))}
          </div>
          <span className="ml-3 text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">{t.home.localPride}</span>
        </div>
      </Link>
    </motion.div>
  );
}
