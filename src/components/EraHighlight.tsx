import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Star, History, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber, getLocalizedEra } from '../i18n/translations';

const ERA_STYLES: Record<string, { icon: typeof History; color: string; accent: string; fallbackDesc: string }> = {
  pioneers: {
    icon: History,
    color: 'bg-flag-red-500',
    accent: 'text-flag-red-100',
    fallbackDesc: 'The era of the first Test and the 1999 World Cup upset.',
  },
  'golden-era': {
    icon: Star,
    color: 'bg-flag-gold-400',
    accent: 'text-flag-gold-900',
    fallbackDesc: 'When Bangladesh gained Test status and produced its first superstars.',
  },
  'modern-stars': {
    icon: Zap,
    color: 'bg-flag-500',
    accent: 'text-flag-green-100',
    fallbackDesc: 'A decade of dominance and consistent victories in all formats.',
  },
};

export default function EraHighlight() {
  const { eras, players } = useData();
  const { lang, t } = useLanguage();

  const eraCards = useMemo(() => {
    return eras.map((era) => {
      const style = ERA_STYLES[era.slug] || ERA_STYLES['modern-stars'];
      const count = players.filter((p) => p.eraTags.some((t) => era.eraTags.includes(t))).length;
      const localized = getLocalizedEra(era, lang);
      const separator = lang === 'bn' ? '।' : '. ';
      const firstSentence = localized.story
        ? `${localized.story.split(separator)[0]}${lang === 'bn' ? '।' : '.'}`
        : style.fallbackDesc;
      return {
        id: era.slug,
        title: localized.title,
        description: firstSentence,
        icon: style.icon,
        color: style.color,
        accent: style.accent,
        label: localized.decade,
        count,
      };
    });
  }, [eras, players, lang]);

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 space-y-4 md:space-y-0">
        <div>
          <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight mb-2">
            {t.home.exploreEraPrefix} <span className="text-flag-500 dark:text-emerald-400">{t.home.exploreEraHighlight}</span>
          </h2>
          <p className="text-gray-600 dark:text-slate-400 font-medium max-w-xl text-base md:text-lg">
            {t.home.exploreEraDesc}
          </p>
        </div>
        <Link 
          to="/players" 
          className="inline-flex items-center space-x-2 text-flag-red-500 dark:text-rose-400 font-bold uppercase tracking-wider text-xs hover:text-flag-red-600 dark:hover:text-rose-300 transition-colors"
        >
          <span>{t.home.viewAllEras}</span>
          <History className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {eraCards.map((era, index) => (
          <motion.div
            key={era.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            viewport={{ once: true }}
          >
            <Link 
              to={`/era/${era.id}`}
              className={`${era.color} p-6 sm:p-8 rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1.5 block h-full relative overflow-hidden group`}
            >
              <div className="relative z-10 flex flex-col h-full justify-between">
                <div>
                  <div className="bg-white/20 p-3.5 rounded-xl w-fit mb-5 backdrop-blur-sm group-hover:scale-105 transition-transform">
                    <era.icon className={`w-7 h-7 ${era.accent}`} />
                  </div>
                  <h3 className={`text-2xl font-extrabold uppercase tracking-tight mb-2.5 ${era.accent}`}>
                    {era.title}
                  </h3>
                  <p className={`text-sm font-medium leading-relaxed ${era.accent} opacity-90`}>
                    {era.description}
                  </p>
                </div>
                <div className={`mt-6 pt-4 border-t border-white/15 flex items-center space-x-2 font-bold uppercase tracking-wider text-xs tabular-nums ${era.accent}`}>
                  <span>{t.home.exploreWord} {era.label} • {formatNumber(era.count, lang)} {t.home.tigersWord}</span>
                  <History className="w-4 h-4 shrink-0" />
                </div>
              </div>
              
              {/* Decorative background element */}
              <div className="absolute -right-8 -bottom-8 opacity-10 group-hover:scale-125 transition-transform duration-500">
                <era.icon className="w-48 h-48 text-white" />
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
