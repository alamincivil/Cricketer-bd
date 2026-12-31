import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Trophy,
  Heart,
  Shield,
  Globe,
  Users,
  Star,
  Zap,
  MapPin,
  GitCompare,
  Brain,
  Mail,
  ArrowRight,
  Search,
  X,
  Swords,
  Flame,
  Award,
  Handshake,
  Shirt,
  Landmark,
  ScrollText,
  Gamepad2,
  Calendar,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';
import { getHistoryYearsSpan } from '../services/players';
import CorrectionModal from '../components/CorrectionModal';
import SEOHead from '../components/SEOHead';

type ArchiveGroup = 'all' | 'stats' | 'vaults' | 'play';

export default function AboutPage() {
  const { players, milestones, quizQuestions } = useData();
  const { lang, t } = useLanguage();
  const [contributorOpen, setContributorOpen] = useState(false);
  const [archiveGroup, setArchiveGroup] = useState<ArchiveGroup>('all');
  const [directoryQuery, setDirectoryQuery] = useState('');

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

  const allArchiveHubs = useMemo(
    () => [
      { group: 'stats' as const, icon: Users, to: '/players', color: 'bg-flag-500', labelEn: 'Players Directory', labelBn: 'ক্রিকেটার তালিকা', descEn: profilesDesc, descBn: profilesDesc },
      { group: 'stats' as const, icon: GitCompare, to: '/compare', color: 'bg-flag-red-500', labelEn: 'Head-to-Head Compare', labelBn: 'খেলোয়াড় তুলনা', descEn: t.aboutPage.featCompareDesc, descBn: t.aboutPage.featCompareDesc },
      { group: 'stats' as const, icon: Trophy, to: '/records', color: 'bg-amber-500', labelEn: 'Records & Leaders', labelBn: 'রেকর্ড ও শীর্ষ তালিকা', descEn: 'All-time batting, bowling, and format leaders across Bangladesh history.', descBn: 'টেস্ট, ওয়ানডে ও টি-টোয়েন্টির সর্বকালের ব্যাটিং-বোলিং রেকর্ড।' },
      { group: 'stats' as const, icon: Award, to: '/captains', color: 'bg-emerald-600', labelEn: 'Captains Archive', labelBn: 'অধিনায়ক আর্কাইভ', descEn: 'Every Men’s and Women’s skipper ranked by matches, wins, and win %.', descBn: 'পুরুষ ও নারী দলের সব অধিনায়কের ম্যাচ, জয় ও জয়ের হার।' },
      { group: 'stats' as const, icon: Star, to: '/tigresses', color: 'bg-rose-600', labelEn: 'Tigresses Hub', labelBn: 'টাইগ্রেস হাব', descEn: 'Dedicated archive for Bangladesh Women’s cricket stars and trophies.', descBn: 'বাংলাদেশ নারী ক্রিকেট দলের তারকা ও ঐতিহাসিক সাফল্যের আর্কাইভ।' },
      { group: 'stats' as const, icon: Landmark, to: '/domestic', color: 'bg-teal-600', labelEn: 'Domestic & BPL', labelBn: 'ঘরোয়া ও বিপিএল', descEn: 'BPL seasons, NCL history, and domestic district talent pipeline.', descBn: 'বিপিএল মৌসুম, এনসিএল ও ঘরোয়া ক্রিকেটের প্রতিভার তালিকা।' },
      { group: 'stats' as const, icon: MapPin, to: '/districts', color: 'bg-flag-red-500', labelEn: '64 Districts Map', labelBn: '৬৪ জেলা মানচিত্র', descEn: t.aboutPage.featDistrictsDesc, descBn: t.aboutPage.featDistrictsDesc },
      { group: 'stats' as const, icon: Calendar, to: '/fixtures', color: 'bg-sky-600', labelEn: 'Live & Fixtures', labelBn: 'লাইভ স্কোর ও সূচি', descEn: 'Live Bangladesh matches, upcoming fixtures, and recent results.', descBn: 'লাইভ ম্যাচ স্কোর, আসন্ন সূচি ও সাম্প্রতিক ফলাফল।' },
      { group: 'vaults' as const, icon: ScrollText, to: '/matches', color: 'bg-flag-600', labelEn: 'Classic Scorecards', labelBn: 'ঐতিহাসিক স্কোরকার্ড', descEn: 'Full innings memory scorecards and shareable match recap cards.', descBn: 'স্মরণীয় ম্যাচের পূর্ণাঙ্গ স্কোরকার্ড ও শেয়ারযোগ্য রিক্যাপ কার্ড।' },
      { group: 'vaults' as const, icon: Swords, to: '/rivalries', color: 'bg-rose-700', labelEn: 'Rivalries Dossiers', labelBn: 'প্রতিদ্বন্দ্বিতা ডসিয়ার', descEn: 'Complete head-to-head ledgers vs 10 Test nations plus Tigresses.', descBn: '১০টি টেস্ট দেশ ও টাইগ্রেসদের স্মরণীয় প্রতিদ্বন্দ্বিতার পূর্ণাঙ্গ রেকর্ড।' },
      { group: 'vaults' as const, icon: Flame, to: '/thrillers', color: 'bg-amber-600', labelEn: 'Hat-Tricks & Thrillers', labelBn: 'হ্যাটট্রিক ও থ্রিলার', descEn: 'Ball-by-ball strips and drama ratings for last-over classics.', descBn: 'শেষ ওভারের রোমাঞ্চকর জয় ও হ্যাটট্রিকের বল-বাই-বল আর্কাইভ।' },
      { group: 'vaults' as const, icon: Award, to: '/honors', color: 'bg-flag-500', labelEn: '100s & 5-Fers Registry', labelBn: 'সেঞ্চুরি ও ৫ উইকেট', descEn: 'Iconic double tons, centuries, and match-winning five-wicket hauls.', descBn: 'স্মরণীয় ডাবল সেঞ্চুরি, শতক ও ম্যাচজয়ী ৫ উইকেট স্পেল।' },
      { group: 'vaults' as const, icon: Handshake, to: '/partnerships', color: 'bg-emerald-700', labelEn: 'Partnerships Vault', labelBn: 'জুটি ও যুগলবন্দি', descEn: 'Greatest batting stands, bowling tandems, and contribution splits.', descBn: 'সর্বকালের সেরা ব্যাটিং ও বোলিং জুটির অবদান বিভাজনসহ আর্কাইভ।' },
      { group: 'vaults' as const, icon: Trophy, to: '/cabinet', color: 'bg-amber-500', labelEn: 'Trophy Cabinet', labelBn: 'ট্রফি ক্যাবিনেট', descEn: 'Illustrated museum shelves for global titles, Banglawash, and Test wins.', descBn: 'বৈশ্বিক শিরোপা, বাংলাওয়াশ ও ঐতিহাসিক টেস্ট জয়ের ডিজিটাল জাদুঘর।' },
      { group: 'vaults' as const, icon: Shirt, to: '/jerseys', color: 'bg-flag-600', labelEn: 'Jerseys Archive', labelBn: 'জার্সি বিবর্তন', descEn: 'Interactive front/back kit gallery spanning 1997 to 2024.', descBn: '১৯৯৭ থেকে ২০২৪ পর্যন্ত বাংলাদেশের আইকনিক জার্সি গ্যালারি।' },
      { group: 'vaults' as const, icon: Shield, to: '/venues', color: 'bg-teal-700', labelEn: 'Stadiums & Pitches', labelBn: 'স্টেডিয়াম ও পিচ', descEn: 'Pitch DNA ratings, capacities, floodlights, and historic grounds.', descBn: 'ভেন্যুর পিচ রেটিং, ধারণক্ষমতা, ফ্লাডলাইট ও ঐতিহাসিক ম্যাচ।' },
      { group: 'vaults' as const, icon: Star, to: '/milestones', color: 'bg-flag-500', labelEn: 'Timeline & Tournaments', labelBn: 'টাইমলাইন ও টুর্নামেন্ট', descEn: milestonesDesc, descBn: milestonesDesc },
      { group: 'play' as const, icon: Brain, to: '/quiz', color: 'bg-flag-gold-400', labelEn: 'Cricket Quiz', labelBn: 'ক্রিকেট কুইজ', descEn: quizDesc, descBn: quizDesc },
      { group: 'play' as const, icon: Gamepad2, to: '/games', color: 'bg-emerald-600', labelEn: 'Mini Games', labelBn: 'মিনি গেমস', descEn: 'Fun bilingual cricket trivia, guessing, and streak challenges.', descBn: 'বাংলাদেশ ক্রিকেট নিয়ে মজার কুইজ ও গেমিং চ্যালেঞ্জ।' },
      { group: 'play' as const, icon: Heart, to: '/fanzone', color: 'bg-flag-red-500', labelEn: 'Fan Zone & Debates', labelBn: 'ফ্যান জোন ও বিতর্ক', descEn: t.aboutPage.featFanZoneDesc, descBn: t.aboutPage.featFanZoneDesc },
    ],
    [profilesDesc, quizDesc, milestonesDesc, t.aboutPage.featCompareDesc, t.aboutPage.featDistrictsDesc, t.aboutPage.featFanZoneDesc]
  );

  const filteredHubs = useMemo(() => {
    const q = directoryQuery.trim().toLowerCase();
    return allArchiveHubs.filter((hub) => {
      if (archiveGroup !== 'all' && hub.group !== archiveGroup) return false;
      if (q) {
        const hay = `${hub.labelEn} ${hub.labelBn} ${hub.descEn} ${hub.descBn} ${hub.to}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allArchiveHubs, archiveGroup, directoryQuery]);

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

      {/* SECTION 4 — Interactive Archive Directory */}
      <section className="bg-gray-50 dark:bg-slate-900/50 py-14 md:py-16 border-y border-gray-100 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-flag-500 dark:text-emerald-400 mb-3 block">{t.aboutPage.whatWeOffer}</span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight">
              {t.aboutPage.exploreFeaturesPrefix} <span className="text-flag-500 dark:text-emerald-400">{t.aboutPage.exploreFeaturesHighlight}</span>
            </h2>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-4 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', en: `All (${allArchiveHubs.length})`, bn: `সব (${formatNumber(allArchiveHubs.length, 'bn')})` },
                  { id: 'stats', en: 'Stats & Profiles', bn: 'পরিসংখ্যান ও তারকা' },
                  { id: 'vaults', en: 'Heritage Vaults', bn: 'ঐতিহাসিক ভল্ট' },
                  { id: 'play', en: 'Play & Fan Zone', bn: 'কুইজ ও ফ্যান জোন' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={archiveGroup === tab.id}
                  onClick={() => setArchiveGroup(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    archiveGroup === tab.id
                      ? 'bg-flag-500 text-white'
                      : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {lang === 'bn' ? tab.bn : tab.en}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72 shrink-0">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="text"
                value={directoryQuery}
                onChange={(e) => setDirectoryQuery(e.target.value)}
                placeholder={lang === 'bn' ? 'যেকোনো বিভাগ খুঁজুন...' : 'Find any Cricketer.bd hub...'}
                className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-slate-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-flag-500"
              />
              {directoryQuery && (
                <button
                  type="button"
                  onClick={() => setDirectoryQuery('')}
                  aria-label={lang === 'bn' ? 'সার্চ মুছুন' : 'Clear search'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {filteredHubs.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-gray-300 dark:border-slate-700 p-10 text-center">
              <p className="text-sm font-bold text-gray-600 dark:text-slate-300">
                {lang === 'bn' ? 'এই সার্চে কোনো বিভাগ পাওয়া যায়নি।' : 'No archive hubs match your search.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setArchiveGroup('all');
                  setDirectoryQuery('');
                }}
                className="mt-3 text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                {lang === 'bn' ? 'সব বিভাগ দেখান' : 'Show all hubs'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredHubs.map((feature) => (
                <Link
                  key={feature.to}
                  to={feature.to}
                  className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-flag-400 dark:hover:border-emerald-600 transition-all group flex flex-col justify-between"
                >
                  <div>
                    <div className={`w-10 h-10 ${feature.color} rounded-xl flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform`}>
                      <feature.icon className="w-5 h-5 text-white" />
                    </div>
                    <h3 className="font-extrabold text-gray-900 dark:text-slate-100 tracking-tight mb-1.5">
                      {lang === 'bn' ? feature.labelBn : feature.labelEn}
                    </h3>
                    <p className="text-xs text-gray-600 dark:text-slate-400 leading-relaxed mb-4">
                      {lang === 'bn' ? feature.descBn : feature.descEn}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-flag-500 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                    <span>{lang === 'bn' ? 'দেখুন' : 'Explore'}</span>
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                  </span>
                </Link>
              ))}
            </div>
          )}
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
