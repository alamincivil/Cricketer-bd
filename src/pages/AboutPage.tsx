import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Heart, Shield, Globe, Users, Star, Zap, MapPin, GitCompare, Brain, Mail, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import { getHistoryYearsSpan } from '../services/players';
import CorrectionModal from '../components/CorrectionModal';
import SEOHead from '../components/SEOHead';

export default function AboutPage() {
  const { players, milestones, quizQuestions } = useData();
  const { lang, t } = useLanguage();
  const [contributorOpen, setContributorOpen] = useState(false);

  const districtCount = new Set(players.map((p) => p.district).filter(Boolean)).size;
  const yearsSpan = getHistoryYearsSpan(milestones);

  const profilesDesc =
    lang === 'bn'
      ? `${formatNumber(players.length, lang)} জন খেলোয়াড়ের বিস্তারিত জীবনী, ক্যারিয়ার পরিসংখ্যান, অর্জন ও পুরস্কার ইংরেজি এবং বাংলায়।`
      : `${players.length} detailed player biographies with career stats, achievements, and awards in English and Bangla.`;

  const quizDesc =
    lang === 'bn'
      ? `ঐতিহাসিক মাইলফলক নিয়ে ${formatNumber(quizQuestions.length, lang)}টি প্রশ্নের মাধ্যমে বাংলাদেশ ক্রিকেটের জ্ঞান যাচাই করুন।`
      : `Test your knowledge of Bangladesh cricket history with ${quizQuestions.length} questions about historic milestones.`;

  const milestonesDesc =
    lang === 'bn'
      ? `বাংলাদেশ ক্রিকেটের ${formatNumber(milestones.length, lang)}টি ঐতিহাসিক মুহূর্ত কালানুক্রমিক টাইমলাইনে দেখুন।`
      : `${milestones.length} historic moments in Bangladesh cricket documented in a beautiful chronological timeline.`;

  return (
    <div className="pb-20 bg-white dark:bg-slate-950">
      <SEOHead
        title={t.aboutPage.seoTitle}
        description={t.aboutPage.seoDesc}
      />
      {/* SECTION 1 — Hero */}
      <div className="bg-flag-500 dark:bg-[#043628] py-14 md:py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-flag-600 via-flag-500 to-flag-500/80 dark:from-[#03251B] dark:via-[#043628] dark:to-slate-950/90" />
        <div className="absolute -right-16 -top-16 w-96 h-96 rounded-full bg-white/5" />
        <div className="absolute -left-8 -bottom-8 w-64 h-64 rounded-full bg-white/5" />
        <div className="absolute right-1/4 top-1/2 w-32 h-32 rounded-full bg-white/5" />

        <div className="max-w-7xl mx-auto px-4 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white/90 mb-5"
          >
            <Trophy className="w-3.5 h-3.5 text-flag-gold-400" />
            {t.aboutPage.badge}
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-extrabold uppercase tracking-tight text-white leading-tight mb-4"
          >
            {t.aboutPage.titlePrefix} <span className="text-flag-gold-400">Cricketer.bd</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-base md:text-lg text-white/80 max-w-2xl mx-auto font-medium leading-relaxed"
          >
            {t.aboutPage.subtitle}
          </motion.p>
        </div>
      </div>

      {/* SECTION 2 — Stats Bar */}
      <div className="bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { value: formatNumber(players.length, lang), label: t.aboutPage.playersDoc, icon: Users },
              { value: formatNumber(milestones.length, lang), label: t.aboutPage.historicMilestones, icon: Trophy },
              { value: `${formatNumber(yearsSpan, lang)}+`, label: t.aboutPage.yearsHistory, icon: Star },
              { value: formatNumber(3, lang), label: t.aboutPage.cricketFormats, icon: Zap },
            ].map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="text-center"
              >
                <div className="w-11 h-11 bg-flag-50 dark:bg-emerald-950/60 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <stat.icon className="w-5 h-5 text-flag-500 dark:text-emerald-400" />
                </div>
                <p className="text-3xl font-extrabold text-gray-900 dark:text-slate-100 tabular-nums">{stat.value}</p>
                <p className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mt-1">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 3 — Our Mission */}
      <section className="max-w-7xl mx-auto px-4 py-14 md:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <span className="text-xs font-bold uppercase tracking-wider text-flag-500 dark:text-emerald-400 mb-3 block">{t.aboutPage.ourPurpose}</span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight mb-5">
              {t.aboutPage.ourMissionPrefix} <span className="text-flag-500 dark:text-emerald-400">{t.aboutPage.ourMissionHighlight}</span>
            </h2>
            <p className="text-gray-600 dark:text-slate-300 text-base md:text-lg leading-relaxed mb-5">
              {t.aboutPage.missionP1}
            </p>
            <p className="text-gray-600 dark:text-slate-300 text-base md:text-lg leading-relaxed mb-8">
              {t.aboutPage.missionP2}
            </p>
            <Link
              to="/players"
              className="inline-flex items-center gap-2 bg-flag-500 text-white px-6 py-3 rounded-full font-bold hover:bg-flag-600 transition-colors"
            >
              {t.aboutPage.explorePlayers} <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="grid grid-cols-2 gap-4 sm:gap-6"
          >
            {[
              { icon: Heart, label: t.aboutPage.passionTitle, desc: t.aboutPage.passionDesc, color: 'text-flag-red-500 dark:text-rose-400', bg: 'bg-flag-red-50 dark:bg-rose-950/60' },
              { icon: Shield, label: t.aboutPage.accuracyTitle, desc: t.aboutPage.accuracyDesc, color: 'text-flag-500 dark:text-emerald-400', bg: 'bg-flag-50 dark:bg-emerald-950/60' },
              { icon: Globe, label: t.aboutPage.reachTitle, desc: t.aboutPage.reachDesc, color: 'text-blue-500 dark:text-sky-400', bg: 'bg-blue-50 dark:bg-sky-950/60' },
              { icon: Trophy, label: t.aboutPage.excellenceTitle, desc: t.aboutPage.excellenceDesc, color: 'text-flag-gold-500 dark:text-amber-400', bg: 'bg-flag-gold-50 dark:bg-amber-950/60' },
            ].map((item, i) => (
              <div key={i} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
                <div className={`w-10 h-10 ${item.bg} rounded-xl flex items-center justify-center mb-4`}>
                  <item.icon className={`w-5 h-5 ${item.color}`} />
                </div>
                <h3 className="font-extrabold text-gray-900 dark:text-slate-100 mb-2 uppercase tracking-tight">{item.label}</h3>
                <p className="text-xs text-gray-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* SECTION 4 — Features Showcase */}
      <section className="bg-gray-50 dark:bg-slate-900/50 py-14 md:py-16 border-y border-gray-100 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-flag-500 dark:text-emerald-400 mb-3 block">{t.aboutPage.whatWeOffer}</span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight">
              {t.aboutPage.exploreFeaturesPrefix} <span className="text-flag-500 dark:text-emerald-400">{t.aboutPage.exploreFeaturesHighlight}</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Users, label: t.aboutPage.featProfiles, desc: profilesDesc, link: '/players', linkLabel: t.aboutPage.featProfilesLink, color: 'bg-flag-500' },
              { icon: GitCompare, label: t.aboutPage.featCompare, desc: t.aboutPage.featCompareDesc, link: '/compare', linkLabel: t.aboutPage.featCompareLink, color: 'bg-flag-red-500' },
              { icon: Brain, label: t.aboutPage.featQuiz, desc: quizDesc, link: '/quiz', linkLabel: t.aboutPage.featQuizLink, color: 'bg-flag-gold-400' },
              { icon: Trophy, label: t.aboutPage.featMilestones, desc: milestonesDesc, link: '/milestones', linkLabel: t.aboutPage.featMilestonesLink, color: 'bg-flag-500' },
              { icon: MapPin, label: t.aboutPage.featDistricts, desc: t.aboutPage.featDistrictsDesc, link: '/districts', linkLabel: t.aboutPage.featDistrictsLink, color: 'bg-flag-red-500' },
              { icon: Heart, label: t.aboutPage.featFanZone, desc: t.aboutPage.featFanZoneDesc, link: '/fanzone', linkLabel: t.aboutPage.featFanZoneLink, color: 'bg-flag-gold-400' },
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-lg transition-all group"
              >
                <div className={`w-11 h-11 ${feature.color} rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform`}>
                  <feature.icon className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight mb-2">{feature.label}</h3>
                <p className="text-sm text-gray-600 dark:text-slate-400 leading-relaxed mb-4">{feature.desc}</p>
                <Link to={feature.link} className="text-xs font-bold text-flag-500 dark:text-emerald-400 uppercase tracking-wider hover:text-flag-600 dark:hover:text-emerald-300 flex items-center gap-1 group/link">
                  {feature.linkLabel} <ArrowRight className="w-3 h-3 group-hover/link:translate-x-1 transition-transform" />
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5 — Join the Community */}
      <section className="max-w-7xl mx-auto px-4 py-14 md:py-16">
        <div className="bg-flag-500 dark:bg-[#043628] rounded-3xl p-8 sm:p-10 md:p-14 relative overflow-hidden dark:border dark:border-emerald-900/50">
          <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/10" />
          <div className="absolute -left-8 -bottom-8 w-48 h-48 rounded-full bg-white/10" />
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-extrabold text-white uppercase tracking-tight mb-4">
                {t.aboutPage.joinPrefix} <span className="text-flag-gold-400">{t.aboutPage.joinHighlight}</span>
              </h2>
              <p className="text-white/80 text-base md:text-lg leading-relaxed mb-6">
                {t.aboutPage.joinDesc}
              </p>
              
              <button
                type="button"
                onClick={() => setContributorOpen(true)}
                className="inline-flex items-center gap-2 bg-white dark:bg-slate-900 text-flag-500 dark:text-emerald-400 px-8 py-3 rounded-full font-bold hover:bg-flag-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Mail className="w-4 h-4" />
                {t.aboutPage.becomeContributor}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { value: formatNumber(players.length, lang), label: t.aboutPage.playerProfilesCount },
                { value: formatNumber(milestones.length, lang), label: t.aboutPage.milestonesCount },
                { value: formatNumber(2, lang), label: t.aboutPage.languagesCount },
                { value: formatNumber(districtCount, lang), label: t.aboutPage.districtsCount },
              ].map((stat, i) => (
                <div key={i} className="bg-white/10 border border-white/20 rounded-2xl p-5 text-center">
                  <p className="text-3xl font-extrabold text-white tabular-nums">{stat.value}</p>
                  <p className="text-[11px] font-bold text-white/75 uppercase tracking-wider mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <CorrectionModal
        isOpen={contributorOpen}
        onClose={() => setContributorOpen(false)}
        initialCategory="contributor"
      />
    </div>
  );
}
