import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, MessageSquare, Brain, MapPin, TrendingUp } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import CorrectionModal from './CorrectionModal';
import ThemeToggle from './ThemeToggle';

export default function Footer() {
  const { players, milestones } = useData();
  const { lang, t } = useLanguage();
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const currentYear = new Date().getFullYear();
  const copyrightYear =
    lang === 'bn' ? currentYear.toLocaleString('bn-BD', { useGrouping: false }) : currentYear;

  return (
    <footer className="bg-gray-900 dark:bg-slate-950 dark:border-t dark:border-slate-800/80 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Footer Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 py-12">
          {/* COLUMN 1 — Brand */}
          <div className="lg:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <div className="bg-flag-red-500 p-1.5 rounded-full">
                <Trophy className="w-5 h-5 text-flag-gold-400" />
              </div>
              <span className="text-xl font-bold text-white">Cricketer.bd</span>
            </div>
            <p className="text-sm leading-relaxed max-w-md">{t.footer.tagline}</p>
            <div className="flex flex-wrap gap-2 mt-4">
              <span className="bg-white/10 px-3 py-1 rounded-full text-xs font-bold text-gray-400 tabular-nums">
                {formatNumber(players.length, lang)} {t.common.players}
              </span>
              <span className="bg-white/10 px-3 py-1 rounded-full text-xs font-bold text-gray-400 tabular-nums">
                {formatNumber(milestones.length, lang)} {t.milestonesPage.milestonesLabel}
              </span>
              <span className="bg-white/10 px-3 py-1 rounded-full text-xs font-bold text-gray-400 tabular-nums">
                {formatNumber(3, lang)} {t.common.formats}
              </span>
            </div>
          </div>

          {/* COLUMN 2 — Explore */}
          <div className="lg:col-span-1">
            <h3 className="text-white font-semibold mb-4 uppercase tracking-wider text-sm">{t.footer.explore}</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/" className="hover:text-flag-gold-400 transition-colors">{t.nav.home}</Link></li>
              <li><Link to="/players" className="hover:text-flag-gold-400 transition-colors">{t.nav.players}</Link></li>
              <li><Link to="/captains" className="hover:text-flag-gold-400 transition-colors">{t.nav.captains}</Link></li>
              <li><Link to="/leaders" className="hover:text-flag-gold-400 transition-colors">{t.nav.leaders}</Link></li>
              <li><Link to="/rivalries" className="hover:text-flag-gold-400 transition-colors">{t.nav.rivalries}</Link></li>
              <li><Link to="/records" className="hover:text-flag-gold-400 transition-colors">{t.nav.records}</Link></li>
              <li><Link to="/caps" className="hover:text-flag-gold-400 transition-colors">{t.nav.caps}</Link></li>
              <li><Link to="/milestones" className="hover:text-flag-gold-400 transition-colors">{t.nav.milestones}</Link></li>
              <li><Link to="/districts" className="hover:text-flag-gold-400 transition-colors">{t.nav.districts}</Link></li>
            </ul>
          </div>

          {/* COLUMN 3 — Features */}
          <div className="lg:col-span-1">
            <h3 className="text-white font-semibold mb-4 uppercase tracking-wider text-sm">{t.footer.features}</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/compare" className="hover:text-flag-gold-400 transition-colors">{t.footer.comparePlayers}</Link></li>
              <li><Link to="/fixtures" className="hover:text-flag-gold-400 transition-colors">{t.nav.fixtures}</Link></li>
              <li><Link to="/debates" className="hover:text-flag-gold-400 transition-colors">{t.nav.debates}</Link></li>
              <li><Link to="/daily" className="hover:text-flag-gold-400 transition-colors">{t.nav.daily}</Link></li>
              <li><Link to="/games" className="hover:text-flag-gold-400 transition-colors">{t.footer.miniGames}</Link></li>
              <li><Link to="/quiz" className="hover:text-flag-gold-400 transition-colors">{t.footer.cricketQuiz}</Link></li>
              <li><Link to="/fanzone" className="hover:text-flag-gold-400 transition-colors">{t.nav.fanZone}</Link></li>
              <li><Link to="/passport" className="hover:text-flag-gold-400 transition-colors">{t.nav.passport}</Link></li>
              <li><Link to="/era/pioneers" className="hover:text-flag-gold-400 transition-colors">{t.footer.eraStories}</Link></li>
              <li><Link to="/matches" className="hover:text-flag-gold-400 transition-colors">{t.footer.matchesVault}</Link></li>
              <li><Link to="/tournaments" className="hover:text-flag-gold-400 transition-colors">{t.footer.tournamentsHub}</Link></li>
              <li><Link to="/domestic" className="hover:text-flag-gold-400 transition-colors">{t.footer.domesticHub}</Link></li>
              <li><Link to="/venues" className="hover:text-flag-gold-400 transition-colors">{t.footer.venuesGuide}</Link></li>
              <li><Link to="/about" className="hover:text-flag-gold-400 transition-colors">{t.footer.aboutUs}</Link></li>
            </ul>
          </div>

          {/* COLUMN 4 — Community */}
          <div className="lg:col-span-1">
            <h3 className="text-white font-semibold mb-4 uppercase tracking-wider text-sm">{t.footer.community}</h3>
            <div className="flex flex-col space-y-3 text-sm">
              <Link to="/leaders" className="flex items-center gap-2 hover:text-flag-gold-400 transition-colors">
                <TrendingUp className="w-4 h-4" />
                <span>{t.footer.allTimeLeaders}</span>
              </Link>
              <Link to="/districts" className="flex items-center gap-2 hover:text-flag-gold-400 transition-colors">
                <MapPin className="w-4 h-4" />
                <span>{t.footer.districtPride}</span>
              </Link>
              <Link to="/quiz" className="flex items-center gap-2 hover:text-flag-gold-400 transition-colors">
                <Brain className="w-4 h-4" />
                <span>{t.footer.triviaChallenge}</span>
              </Link>
            </div>
            <button
              type="button"
              onClick={() => setCorrectionOpen(true)}
              className="flex items-center gap-2 mt-6 text-xs text-gray-400 hover:text-flag-gold-400 transition-colors cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              {t.footer.suggestCorrection}
            </button>
          </div>
        </div>

        {/* MIDDLE NAV BAR */}
        <div className="border-t border-gray-800 pt-8 pb-4">
          <div className="flex flex-wrap justify-center gap-6 text-xs text-gray-500">
            <Link to="/players" className="hover:text-gray-300 transition-colors">{t.nav.players}</Link>
            <Link to="/compare" className="hover:text-gray-300 transition-colors">{t.nav.compare}</Link>
            <Link to="/fixtures" className="hover:text-gray-300 transition-colors">{t.nav.fixtures}</Link>
            <Link to="/debates" className="hover:text-gray-300 transition-colors">{t.nav.debates}</Link>
            <Link to="/daily" className="hover:text-gray-300 transition-colors">{t.nav.daily}</Link>
            <Link to="/games" className="hover:text-gray-300 transition-colors">{t.nav.games}</Link>
            <Link to="/quiz" className="hover:text-gray-300 transition-colors">{t.nav.quiz}</Link>
            <Link to="/fanzone" className="hover:text-gray-300 transition-colors">{t.nav.fanZone}</Link>
            <Link to="/passport" className="hover:text-gray-300 transition-colors">{t.nav.passport}</Link>
            <Link to="/matches" className="hover:text-gray-300 transition-colors">{t.nav.matches}</Link>
            <Link to="/milestones" className="hover:text-gray-300 transition-colors">{t.nav.milestones}</Link>
            <Link to="/tournaments" className="hover:text-gray-300 transition-colors">{t.nav.tournaments}</Link>
            <Link to="/domestic" className="hover:text-gray-300 transition-colors">{t.nav.domestic}</Link>
            <Link to="/venues" className="hover:text-gray-300 transition-colors">{t.nav.venues}</Link>
            <Link to="/captains" className="hover:text-gray-300 transition-colors">{t.nav.captains}</Link>
            <Link to="/leaders" className="hover:text-gray-300 transition-colors">{t.nav.leaders}</Link>
            <Link to="/rivalries" className="hover:text-gray-300 transition-colors">{t.nav.rivalries}</Link>
            <Link to="/records" className="hover:text-gray-300 transition-colors">{t.nav.records}</Link>
            <Link to="/caps" className="hover:text-gray-300 transition-colors">{t.nav.caps}</Link>
            <Link to="/about" className="hover:text-gray-300 transition-colors">{t.nav.about}</Link>
            <Link to="/admin" className="hover:text-gray-300 transition-colors">{t.footer.admin}</Link>
          </div>
        </div>

        {/* COPYRIGHT BAR */}
        <div className="border-t border-gray-800 py-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-gray-400">
          <p>© {copyrightYear} Cricketer.bd. {t.footer.rights}</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <ThemeToggle variant="segmented" />
            <span className="hidden sm:inline">{t.footer.encyclopedia}</span>
            <span className="hidden sm:inline" aria-hidden="true">•</span>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-gray-300 hover:text-flag-gold-400 transition-colors font-semibold cursor-pointer"
            >
              {t.a11y.backToTop} ↑
            </button>
          </div>
        </div>
      </div>

      <CorrectionModal
        isOpen={correctionOpen}
        onClose={() => setCorrectionOpen(false)}
      />
    </footer>
  );
}
