import React from 'react';
import { Link } from 'react-router-dom';
import { Home, Search } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { useLanguage } from '../contexts/LanguageContext';

export default function NotFoundPage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 bg-gray-50 dark:bg-slate-950">
      <SEOHead title={t.notFoundPage.seoTitle} noIndex />
      <div className="text-center">
        <div className="relative inline-block mb-8">
          <h1 className="text-9xl font-black text-gray-100 dark:text-slate-800">404</h1>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="bg-flag-red-500 p-4 rounded-full shadow-lg animate-bounce">
              <Search className="w-12 h-12 text-white" />
            </div>
          </div>
        </div>
        
        <h2 className="text-3xl font-bold text-gray-900 dark:text-slate-100 mb-4">{t.notFoundPage.heading}</h2>
        <p className="text-gray-500 dark:text-slate-400 text-lg mb-10 max-w-md mx-auto">
          {t.notFoundPage.desc}
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/"
            className="flex items-center bg-flag-500 text-white px-8 py-3 rounded-full font-bold hover:bg-flag-600 transition-all w-full sm:w-auto justify-center"
          >
            <Home className="w-5 h-5 mr-2" /> {t.common.backToHome}
          </Link>
          <Link
            to="/players"
            className="flex items-center bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 px-8 py-3 rounded-full font-bold hover:bg-gray-50 dark:hover:bg-slate-800 transition-all w-full sm:w-auto justify-center"
          >
            {t.common.browsePlayers}
          </Link>
        </div>
      </div>
    </div>
  );
}
