import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Users, Award, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  translateCaptainName,
  translateCaptainTenure,
  translateDivisionShort,
  translateFormat,
} from '../i18n/translations';
import { getPlayerDivision } from '../services/players';
import { PlayerDivision } from '../types/player';
import CaptainsTable from '../components/CaptainsTable';
import FormatTabs from '../components/FormatTabs';
import PlayerAvatar from '../components/PlayerAvatar';
import SEOHead from '../components/SEOHead';

type CaptainDivisionFilter = 'all' | Extract<PlayerDivision, 'men' | 'women'>;

export default function CaptainsPage() {
  const { captains: captainsData, players } = useData();
  const { lang, t } = useLanguage();
  const [division, setDivision] = useState<CaptainDivisionFilter>('all');
  const [activeFormat, setActiveFormat] = useState('All');

  const playerMap = useMemo(() => {
    const map = new Map<string, (typeof players)[number]>();
    players.forEach((p) => map.set(p.id, p));
    return map;
  }, [players]);

  const availableFormats = useMemo(
    () => (division === 'women' ? ['All', 'ODI', 'T20I'] : ['All', 'Test', 'ODI', 'T20I']),
    [division]
  );

  useEffect(() => {
    if (division === 'women' && activeFormat === 'Test') {
      setActiveFormat('All');
    }
  }, [division, activeFormat]);

  const divisionCaptains = useMemo(() => {
    if (division === 'all') return captainsData;
    return captainsData.filter((c) => {
      const player = playerMap.get(c.id);
      const playerDiv = player ? getPlayerDivision(player) : 'men';
      return playerDiv === division;
    });
  }, [captainsData, division, playerMap]);

  const filteredCaptains = useMemo(() => {
    if (activeFormat !== 'All') {
      return divisionCaptains.filter((c) => c.format === activeFormat);
    }

    const merged: Record<string, (typeof divisionCaptains)[number]> = {};
    divisionCaptains.forEach((c) => {
      if (!merged[c.id]) {
        merged[c.id] = { ...c, matches: 0, won: 0, lost: 0, drawn: 0 };
      }
      merged[c.id].matches += c.matches;
      merged[c.id].won += c.won;
      merged[c.id].lost += c.lost;
      merged[c.id].drawn += c.drawn || 0;
    });

    return Object.values(merged)
      .map((c) => ({
        ...c,
        winPercentage: c.matches > 0 ? (c.won / c.matches) * 100 : 0,
        isCurrent: divisionCaptains.some((x) => x.id === c.id && x.tenure.includes('Present')),
        tenure: divisionCaptains
          .filter((x) => x.id === c.id)
          .map((x) => translateFormat(x.format, lang))
          .join(' • '),
      }))
      .sort((a, b) => b.matches - a.matches);
  }, [activeFormat, divisionCaptains, lang]);

  const captainHighlights = useMemo(() => {
    const odiTop = [...divisionCaptains]
      .filter((c) => c.format === 'ODI')
      .sort((a, b) => b.won - a.won)[0];
    const testTop = [...divisionCaptains]
      .filter((c) => c.format === 'Test')
      .sort((a, b) => b.won - a.won)[0];
    const t20iTop = [...divisionCaptains]
      .filter((c) => c.format === 'T20I')
      .sort((a, b) => b.won - a.won)[0];

    const byId: Record<string, { id: string; name: string; won: number; formats: number }> = {};
    divisionCaptains.forEach((c) => {
      if (!byId[c.id]) byId[c.id] = { id: c.id, name: c.name, won: 0, formats: 0 };
      byId[c.id].won += c.won;
      byId[c.id].formats += 1;
    });
    const allFormatTop = Object.values(byId).sort(
      (a, b) => b.formats - a.formats || b.won - a.won
    )[0];

    const cards = [];
    if (odiTop) {
      cards.push({
        id: odiTop.id,
        name: translateCaptainName(odiTop.name, lang, odiTop.id),
        rawName: odiTop.name,
        tenure: translateCaptainTenure(odiTop.tenure, lang),
        stat: `${formatNumber(odiTop.won, lang)} ${t.captainsPage.odiWinsSuffix}`,
      });
    }
    if (testTop) {
      cards.push({
        id: testTop.id,
        name: translateCaptainName(testTop.name, lang, testTop.id),
        rawName: testTop.name,
        tenure: translateCaptainTenure(testTop.tenure, lang),
        stat: `${formatNumber(testTop.won, lang)} ${t.captainsPage.testWinsSuffix}`,
      });
    } else if (t20iTop) {
      cards.push({
        id: t20iTop.id,
        name: translateCaptainName(t20iTop.name, lang, t20iTop.id),
        rawName: t20iTop.name,
        tenure: translateCaptainTenure(t20iTop.tenure, lang),
        stat: `${formatNumber(t20iTop.won, lang)} ${t.captainsPage.t20iWinsSuffix}`,
      });
    }
    if (allFormatTop) {
      cards.push({
        id: allFormatTop.id,
        name: translateCaptainName(allFormatTop.name, lang, allFormatTop.id),
        rawName: allFormatTop.name,
        tenure: `${formatNumber(allFormatTop.formats, lang)} ${t.captainsPage.formatsWord}`,
        stat: `${formatNumber(allFormatTop.won, lang)} ${t.captainsPage.totalWinsSuffix}`,
      });
    }

    return {
      cards,
      odiTop,
      testTop,
      t20iTop,
      uniqueCount: Object.keys(byId).length,
    };
  }, [divisionCaptains, lang, t]);

  return (
    <div className="bg-gray-50 dark:bg-slate-950 min-h-screen pb-20">
      <SEOHead title={t.captainsPage.seoTitle} description={t.captainsPage.seoDesc} />

      {/* Hero Section */}
      <div className="bg-flag-500 dark:bg-[#043628] py-14 md:py-20 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-64 h-64 bg-white rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-flag-gold-400 rounded-full translate-x-1/3 translate-y-1/3 blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto px-4 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center px-4 py-1.5 bg-white/10 rounded-full backdrop-blur-sm border border-white/20 mb-5"
          >
            <Trophy className="w-3.5 h-3.5 text-flag-gold-400 mr-2" />
            <span className="text-xs font-bold uppercase tracking-wider text-white/90">
              {t.captainsPage.badge}
            </span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-6xl font-extrabold mb-4 tracking-tight leading-tight"
          >
            {t.captainsPage.titlePrefix}{' '}
            <span className="text-flag-gold-400">{t.captainsPage.titleHighlight}</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-base md:text-lg text-white/80 max-w-2xl mx-auto font-medium"
          >
            {t.captainsPage.subtitle}
          </motion.p>
        </div>
      </div>

      {/* Content Section */}
      <div className="max-w-7xl mx-auto px-4 -mt-10 relative z-20">
        {/* Division Switcher + Format Tabs */}
        <div className="flex flex-col items-center gap-4 mb-8">
          <div className="bg-white dark:bg-slate-900 p-1.5 rounded-2xl shadow-xl flex space-x-1 border border-gray-100 dark:border-slate-800">
            {(
              [
                { key: 'all', label: translateDivisionShort('all', lang) },
                { key: 'men', label: translateDivisionShort('men', lang) },
                { key: 'women', label: translateDivisionShort('women', lang) },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setDivision(tab.key)}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  division === tab.key
                    ? 'bg-flag-500 text-white shadow-md shadow-flag-500/25'
                    : 'text-gray-500 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <FormatTabs
            activeFormat={activeFormat}
            onFormatChange={setActiveFormat}
            formats={availableFormats}
          />
        </div>

        {/* Hall of Fame Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {captainHighlights.cards.map((captain, i) => {
            const matchedPlayer = playerMap.get(captain.id);
            return (
              <Link
                key={`${captain.id}-${i}`}
                to={`/players/${captain.id}`}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-5 flex items-center gap-4 hover:shadow-md hover:border-flag-200 dark:hover:border-emerald-700 transition-all group"
              >
                <PlayerAvatar
                  name={matchedPlayer?.fullName || captain.rawName}
                  imageUrl={matchedPlayer?.imageUrl}
                  division={matchedPlayer ? getPlayerDivision(matchedPlayer) : 'men'}
                  size="md"
                  className="!w-14 !h-14"
                />
                <div className="min-w-0">
                  <p className="font-extrabold text-gray-900 dark:text-slate-100 truncate group-hover:text-flag-500 dark:group-hover:text-emerald-400 transition-colors">
                    {captain.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-slate-400 font-medium">{captain.tenure}</p>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <span className="bg-flag-50 dark:bg-emerald-950/60 text-flag-600 dark:text-emerald-300 text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider tabular-nums">
                      {captain.stat}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Table Section */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${division}-${activeFormat}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
              <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-flag-50 dark:bg-emerald-950/60 rounded-xl flex items-center justify-center">
                    <Users className="w-5 h-5 text-flag-500 dark:text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-gray-900 dark:text-slate-100 tracking-tight">
                      {division !== 'all' ? `${translateDivisionShort(division, lang)} · ` : ''}
                      {translateFormat(activeFormat, lang)} {t.captainsPage.captainsWord}
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                      {t.captainsPage.historicalRecords}
                    </p>
                  </div>
                </div>

                <div className="hidden sm:flex items-center space-x-4">
                  <div className="flex items-center space-x-1.5">
                    <div className="w-3 h-3 bg-flag-gold-50 dark:bg-amber-950/70 border border-flag-gold-200 dark:border-amber-700 rounded" />
                    <span className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                      {t.captainsPage.currentCaptain}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <div className="w-3 h-3 bg-flag-red-50 dark:bg-rose-950/70 border border-flag-red-200 dark:border-rose-700 rounded" />
                    <span className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                      {t.captainsPage.mostWins}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-0">
                <CaptainsTable captains={filteredCaptains} showDivisionTag={division === 'all'} />
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Stats Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-10">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 flex items-center space-x-5 hover:shadow-md transition-shadow">
            <div className="w-14 h-14 bg-flag-50 dark:bg-emerald-950/60 rounded-xl flex items-center justify-center flex-shrink-0">
              <Star className="w-7 h-7 text-flag-500 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                {t.captainsPage.totalCaptains}
              </p>
              <p className="text-3xl font-extrabold text-gray-900 dark:text-slate-100 tabular-nums">
                {formatNumber(captainHighlights.uniqueCount, lang)}
              </p>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">{t.captainsPage.acrossFormats}</p>
            </div>
          </div>

          <div className="bg-flag-500 dark:bg-[#043628] p-6 rounded-2xl shadow-sm border border-transparent dark:border-emerald-800/60 flex items-center space-x-5 hover:shadow-md transition-shadow">
            <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
              <Award className="w-7 h-7 text-white" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-white/80 uppercase tracking-wider mb-1">
                {t.captainsPage.mostOdiWins}
              </p>
              <p className="text-3xl font-extrabold text-white tabular-nums">
                {formatNumber(captainHighlights.odiTop?.won ?? 0, lang)}
              </p>
              <p className="text-xs text-white/85 mt-1 font-bold uppercase tracking-wider">
                {captainHighlights.odiTop
                  ? translateCaptainName(
                      captainHighlights.odiTop.name,
                      lang,
                      captainHighlights.odiTop.id
                    )
                  : '—'}
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 flex items-center space-x-5 hover:shadow-md transition-shadow">
            <div className="w-14 h-14 bg-flag-gold-50 dark:bg-amber-950/60 rounded-xl flex items-center justify-center flex-shrink-0">
              <Trophy className="w-7 h-7 text-flag-gold-500 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                {captainHighlights.testTop
                  ? t.captainsPage.mostTestWins
                  : t.captainsPage.mostT20iWins}
              </p>
              <p className="text-3xl font-extrabold text-gray-900 dark:text-slate-100 tabular-nums">
                {formatNumber(
                  (captainHighlights.testTop ?? captainHighlights.t20iTop)?.won ?? 0,
                  lang
                )}
              </p>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 font-bold uppercase tracking-wider">
                {(() => {
                  const topCaptain = captainHighlights.testTop ?? captainHighlights.t20iTop;
                  return topCaptain
                    ? translateCaptainName(topCaptain.name, lang, topCaptain.id)
                    : '—';
                })()}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
