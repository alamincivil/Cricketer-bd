import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, History, Landmark, Trophy } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import SEOHead from '../components/SEOHead';
import TournamentsHub from '../components/TournamentsHub';

export default function TournamentsPage() {
  const { t } = useLanguage();

  return (
    <div className="bg-gray-50 dark:bg-slate-950 min-h-screen pb-20">
      <SEOHead
        title={t.tournamentsHub.seoTitle}
        description={t.tournamentsHub.seoDesc}
      />

      {/* Institutional Hero Header */}
      <section className="bg-flag-500 dark:bg-[#043628] text-white py-14 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-widest text-flag-gold-400 mb-3 flex items-center gap-2">
              <Trophy className="w-4 h-4" aria-hidden="true" />
              <span>{t.tournamentsHub.badge}</span>
            </p>
            <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-tight mb-4 text-balance">
              {t.tournamentsHub.titlePrefix}{' '}
              <span className="text-flag-gold-400">{t.tournamentsHub.titleHighlight}</span>
            </h1>
            <p className="text-white/80 text-base md:text-lg leading-relaxed mb-6">
              {t.tournamentsHub.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/milestones"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg text-sm font-bold text-white transition-colors whitespace-nowrap shrink-0"
              >
                <History className="w-4 h-4" aria-hidden="true" />
                <span>{t.tournamentsHub.viewTimelineBtn}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/domestic"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-flag-gold-400 hover:bg-flag-gold-300 text-gray-950 rounded-lg text-sm font-bold transition-colors whitespace-nowrap shrink-0"
              >
                <Landmark className="w-4 h-4" aria-hidden="true" />
                <span>{t.nav.domestic}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <TournamentsHub />
      </div>
    </div>
  );
}
