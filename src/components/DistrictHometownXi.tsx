import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ImageDown, MapPin, MessageCircle } from 'lucide-react';
import DreamXIPitchBoard from './DreamXIPitchBoard';
import StatCardModal from './StatCardModal';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  getLocalizedPlayerName,
} from '../i18n/translations';
import { findDistrictGeo } from '../data/bangladeshGeo';
import { Player } from '../types/player';
import { buildHometownXi } from '../utils/hometownXi';

interface DistrictHometownXiProps {
  allPlayers: Player[];
  selectedDistrict: string;
}

export default function DistrictHometownXi({
  allPlayers,
  selectedDistrict,
}: DistrictHometownXiProps) {
  const { lang } = useLanguage();
  const geo = useMemo(() => findDistrictGeo(selectedDistrict), [selectedDistrict]);

  // Default to division XI when a single district has fewer than 11 players so every fan sees a full 11!
  const districtCount = useMemo(() => {
    const canonical = geo ? geo.id : selectedDistrict;
    return allPlayers.filter((p) => {
      const pGeo = p.district ? findDistrictGeo(p.district) : undefined;
      return (pGeo ? pGeo.id : p.district?.trim()) === canonical;
    }).length;
  }, [allPlayers, selectedDistrict, geo]);

  const [scope, setScope] = useState<'district' | 'division'>(
    districtCount >= 11 ? 'district' : 'division'
  );
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [customCaptainId, setCustomCaptainId] = useState<string | null>(null);
  const [customVcId, setCustomVcId] = useState<string | null>(null);
  const [posterOpen, setPosterOpen] = useState(false);

  // Reset overrides when district changes
  useEffect(() => {
    setScope(districtCount >= 11 ? 'district' : 'division');
    setRemovedIds([]);
    setCustomCaptainId(null);
    setCustomVcId(null);
  }, [selectedDistrict, districtCount]);

  const generated = useMemo(
    () => buildHometownXi(allPlayers, selectedDistrict, scope),
    [allPlayers, selectedDistrict, scope]
  );

  const activePlayers = useMemo(
    () => generated.players.filter((p) => !removedIds.includes(p.id)),
    [generated.players, removedIds]
  );

  const captainId =
    customCaptainId && activePlayers.some((p) => p.id === customCaptainId)
      ? customCaptainId
      : activePlayers.some((p) => p.id === generated.captainId)
        ? generated.captainId
        : activePlayers[0]?.id || null;

  const viceCaptainId =
    customVcId && activePlayers.some((p) => p.id === customVcId) && customVcId !== captainId
      ? customVcId
      : activePlayers.some((p) => p.id === generated.viceCaptainId && generated.viceCaptainId !== captainId)
        ? generated.viceCaptainId
        : activePlayers.find((p) => p.id !== captainId)?.id || null;

  const squadName = lang === 'bn' ? generated.titleBn : generated.titleEn;

  const buildDreamXiBuilderUrl = (): string => {
    const params = new URLSearchParams();
    params.set('xi', 'all-time');
    params.set('p', activePlayers.map((p) => p.id).join(','));
    if (captainId) params.set('c', captainId);
    if (viceCaptainId) params.set('vc', viceCaptainId);
    params.set('name', squadName);
    return `/fanzone?${params.toString()}#dream-xi`;
  };

  const buildWhatsAppUrl = (): string => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://cricketer.bd';
    const deepLink = `${origin}${buildDreamXiBuilderUrl()}`;
    const names = activePlayers.map((p, idx) => {
      const n = getLocalizedPlayerName(p, lang, 'short');
      const badge = p.id === captainId ? ' (C)' : p.id === viceCaptainId ? ' (VC)' : '';
      return `${formatNumber(idx + 1, lang)}. ${n}${badge}`;
    });
    const text =
      lang === 'bn'
        ? `📍 ${squadName} (Cricketer.bd)\n\n${names.join('\n')}\n\nআপনার জেলার একাদশ দেখুন ও শেয়ার করুন:\n${deepLink}`
        : `📍 ${squadName} on Cricketer.bd\n\n${names.join('\n')}\n\nView & customize this Hometown XI:\n${deepLink}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  const handleSetCaptain = (id: string) => {
    if (id === customVcId || id === viceCaptainId) {
      setCustomVcId(captainId);
    }
    setCustomCaptainId(id);
  };

  const handleSetViceCaptain = (id: string) => {
    if (id === customCaptainId || id === captainId) {
      setCustomCaptainId(viceCaptainId);
    }
    setCustomVcId(id);
  };

  const handleSwapLeadership = () => {
    if (!captainId || !viceCaptainId) return;
    setCustomCaptainId(viceCaptainId);
    setCustomVcId(captainId);
  };

  return (
    <section
      aria-labelledby="hometown-xi-heading"
      className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-gray-100 dark:border-slate-800 p-5 sm:p-7 space-y-5"
    >
      {/* Header + Scope Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-gray-100 dark:border-slate-800">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-flag-600 dark:text-emerald-400 flex items-center gap-1.5 mb-1">
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {lang === 'bn' ? 'স্বয়ংক্রিয় হোমটাউন স্কোয়াড জেনারেটর' : 'AUTO-GENERATED HOMETOWN XI'}
            </span>
          </p>
          <h2
            id="hometown-xi-heading"
            className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight"
          >
            {squadName}
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 mt-1 tabular-nums">
            {lang === 'bn'
              ? `${formatNumber(activePlayers.length, 'bn')} জন ক্রিকেটার · মোট রান ${formatNumber(generated.totals.runs, 'bn')} · উইকেট ${formatNumber(generated.totals.wickets, 'bn')}`
              : `${activePlayers.length} players · ${generated.totals.runs.toLocaleString()} combined runs · ${generated.totals.wickets.toLocaleString()} wickets`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {geo && (
            <div
              className="inline-flex items-center p-1 rounded-xl bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
              role="tablist"
              aria-label={lang === 'bn' ? 'একাদশের পরিসর' : 'Hometown XI scope'}
            >
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'district'}
                onClick={() => {
                  setScope('district');
                  setRemovedIds([]);
                  setCustomCaptainId(null);
                  setCustomVcId(null);
                }}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  scope === 'district'
                    ? 'bg-flag-500 text-white shadow-xs'
                    : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {lang === 'bn'
                  ? `জেলা (${formatNumber(generated.districtPoolCount, 'bn')})`
                  : `District (${generated.districtPoolCount})`}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'division'}
                onClick={() => {
                  setScope('division');
                  setRemovedIds([]);
                  setCustomCaptainId(null);
                  setCustomVcId(null);
                }}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  scope === 'division'
                    ? 'bg-flag-500 text-white shadow-xs'
                    : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {lang === 'bn'
                  ? `বিভাগ (${formatNumber(generated.divisionPoolCount, 'bn')})`
                  : `Division (${generated.divisionPoolCount})`}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Live Interactive Pitch Board */}
      <DreamXIPitchBoard
        players={activePlayers}
        mode="all-time"
        captainId={captainId}
        viceCaptainId={viceCaptainId}
        onSetCaptain={handleSetCaptain}
        onSetViceCaptain={handleSetViceCaptain}
        onSwapLeadership={handleSwapLeadership}
        onRemovePlayer={(id) => setRemovedIds((prev) => [...prev, id])}
      />

      {/* Action Strip */}
      {activePlayers.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPosterOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-gray-900 dark:bg-emerald-500 hover:bg-black dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <ImageDown className="w-4 h-4" aria-hidden="true" />
              <span>{lang === 'bn' ? 'পিচ পোস্টার ডাউনলোড' : 'Export Pitch Poster'}</span>
            </button>

            <a
              href={buildWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>{lang === 'bn' ? 'হোয়াটসঅ্যাপ শেয়ার' : 'WhatsApp Share'}</span>
            </a>

            {removedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setRemovedIds([])}
                className="min-h-[40px] px-3 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white cursor-pointer"
              >
                {lang === 'bn' ? 'বাদ পড়া খেলোয়াড় ফেরান' : 'Restore Removed'}
              </button>
            )}
          </div>

          <Link
            to={buildDreamXiBuilderUrl()}
            className="inline-flex items-center gap-1.5 min-h-[40px] text-xs font-extrabold text-flag-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
          >
            <span>
              {lang === 'bn' ? 'ড্রিম XI বিল্ডারে সাজান' : 'Customize in Dream XI Builder'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      <StatCardModal
        mode="dream-xi"
        isOpen={posterOpen && activePlayers.length > 0}
        onClose={() => setPosterOpen(false)}
        players={activePlayers}
        squadMode="all-time"
        squadName={squadName}
        captainId={captainId}
        viceCaptainId={viceCaptainId}
        totals={generated.totals}
      />
    </section>
  );
}
