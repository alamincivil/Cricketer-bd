import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, ChevronUp, BookOpen } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface EraStoryProps {
  story: string;
  title: string;
}

export default function EraStory({ story, title }: EraStoryProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { t } = useLanguage();

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden relative group">
      {/* Background Gradient Accent */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-flag-500/5 dark:bg-emerald-500/10 rounded-full -mr-32 -mt-32 blur-3xl group-hover:bg-flag-500/10 dark:group-hover:bg-emerald-500/15 transition-colors duration-500" />
      
      <div className="p-6 sm:p-8 relative z-10">
        <div className="flex items-center space-x-3.5 mb-6">
          <div className="w-11 h-11 bg-flag-50 dark:bg-emerald-950/60 rounded-xl flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5 text-flag-500 dark:text-emerald-400" />
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight">
            {t.eraPage.storyOf} <span className="text-flag-500 dark:text-emerald-400">{title}</span>
          </h2>
        </div>

        <div className="prose prose-base sm:prose-lg max-w-none text-gray-600 dark:text-slate-300 font-medium leading-relaxed">
          <AnimatePresence initial={false}>
            <motion.div
              initial={false}
              animate={{ height: isExpanded ? 'auto' : '150px' }}
              className="overflow-hidden relative"
            >
              <p className="whitespace-pre-line">{story}</p>
              
              {!isExpanded && (
                <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white dark:from-slate-900 to-transparent" />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="mt-6 flex items-center space-x-2 text-flag-500 dark:text-emerald-400 font-bold uppercase tracking-wider text-xs hover:text-flag-600 dark:hover:text-emerald-300 transition-colors cursor-pointer"
        >
          {isExpanded ? (
            <>
              <span>{t.eraPage.readLess}</span>
              <ChevronUp className="w-4 h-4" />
            </>
          ) : (
            <>
              <span>{t.eraPage.readFullStory}</span>
              <ChevronDown className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
