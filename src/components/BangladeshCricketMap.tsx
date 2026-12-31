import React, { useMemo, useRef, useState } from 'react';
import { Compass, Layers, RotateCcw, Search, Shuffle, X, ZoomIn, ZoomOut } from 'lucide-react';
import {
  BANGLADESH_DISTRICTS,
  BANGLADESH_DIVISIONS,
  BangladeshDivisionId,
  DistrictGeo,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  coordsToSvgPath,
  getDivisionBox,
  projectLatLng,
} from '../data/bangladeshGeo';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { formatNumber, translateCaptainName } from '../i18n/translations';
import { Player } from '../types/player';

interface BangladeshCricketMapProps {
  selectedDistrict: string;
  onSelectDistrict: (districtId: string) => void;
  allPlayers: Player[];
}

interface DistrictNode extends DistrictGeo {
  x: number;
  y: number;
  count: number;
  players: Player[];
}

function normalizeDistrictKey(raw?: string | null): string {
  return (raw || '').trim().toLowerCase();
}

export default function BangladeshCricketMap({
  selectedDistrict,
  onSelectDistrict,
  allPlayers,
}: BangladeshCricketMapProps) {
  const { lang, t } = useLanguage();
  const { isDark } = useTheme();
  const [activeDivision, setActiveDivision] = useState<'all' | BangladeshDivisionId>('all');
  const [showAllDistricts, setShowAllDistricts] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOrigin, setDragOrigin] = useState<{
    clientX: number;
    clientY: number;
    panX: number;
    panY: number;
    moved: boolean;
  } | null>(null);
  const justDraggedRef = useRef(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [districtQuery, setDistrictQuery] = useState('');

  // Map players to canonical DistrictGeo entries (handling Dhaka/Chattogram/Cumilla/Barishal/Bogura/Jashore aliases)
  const districtPlayersMap = useMemo(() => {
    const map = new Map<string, Player[]>();
    BANGLADESH_DISTRICTS.forEach((d) => map.set(d.id, []));

    const aliasLookup = new Map<string, string>();
    BANGLADESH_DISTRICTS.forEach((d) => {
      aliasLookup.set(normalizeDistrictKey(d.id), d.id);
      aliasLookup.set(normalizeDistrictKey(d.nameEn), d.id);
      d.aliases?.forEach((a) => aliasLookup.set(normalizeDistrictKey(a), d.id));
    });

    allPlayers.forEach((player) => {
      const canonical = aliasLookup.get(normalizeDistrictKey(player.district));
      if (canonical) {
        const list = map.get(canonical);
        if (list) list.push(player);
      }
    });

    return map;
  }, [allPlayers]);

  const districtNodes = useMemo<DistrictNode[]>(() => {
    return BANGLADESH_DISTRICTS.map((geo) => {
      const { x, y } = projectLatLng(geo.lat, geo.lng);
      const list = districtPlayersMap.get(geo.id) || [];
      const sorted = [...list].sort((a, b) => {
        const matchesA =
          (a.statsSummary.test?.matches || 0) +
          (a.statsSummary.odi?.matches || 0) +
          (a.statsSummary.t20i?.matches || 0);
        const matchesB =
          (b.statsSummary.test?.matches || 0) +
          (b.statsSummary.odi?.matches || 0) +
          (b.statsSummary.t20i?.matches || 0);
        return matchesB - matchesA;
      });
      return {
        ...geo,
        x,
        y,
        count: sorted.length,
        players: sorted,
      };
    });
  }, [districtPlayersMap]);

  const divisionPlayerCounts = useMemo(() => {
    const counts: Record<BangladeshDivisionId, number> = {
      rangpur: 0,
      rajshahi: 0,
      mymensingh: 0,
      sylhet: 0,
      dhaka: 0,
      khulna: 0,
      barishal: 0,
      chattogram: 0,
    };
    districtNodes.forEach((n) => {
      counts[n.division] += n.count;
    });
    return counts;
  }, [districtNodes]);

  const representedCount = useMemo(
    () => districtNodes.filter((n) => n.count > 0).length,
    [districtNodes]
  );

  // Determine current viewBox from division focus + manual zoom + pan
  const currentViewBox = useMemo(() => {
    const baseBox =
      activeDivision === 'all'
        ? { x: 0, y: 0, w: MAP_VIEWBOX_WIDTH, h: MAP_VIEWBOX_HEIGHT }
        : (() => {
            const div = BANGLADESH_DIVISIONS.find((d) => d.id === activeDivision);
            return div
              ? getDivisionBox(div)
              : { x: 0, y: 0, w: MAP_VIEWBOX_WIDTH, h: MAP_VIEWBOX_HEIGHT };
          })();

    // Preserve SVG aspect ratio (560 / 740)
    const targetAspect = MAP_VIEWBOX_WIDTH / MAP_VIEWBOX_HEIGHT;
    let fitW = baseBox.w;
    let fitH = baseBox.h;
    if (fitW / fitH > targetAspect) {
      fitH = fitW / targetAspect;
    } else {
      fitW = fitH * targetAspect;
    }

    const cx = baseBox.x + baseBox.w / 2;
    const cy = baseBox.y + baseBox.h / 2;

    const finalW = fitW / zoomScale;
    const finalH = fitH / zoomScale;
    const minX = Math.max(-40, Math.min(MAP_VIEWBOX_WIDTH - finalW + 40, cx - finalW / 2 + panOffset.x));
    const minY = Math.max(-40, Math.min(MAP_VIEWBOX_HEIGHT - finalH + 40, cy - finalH / 2 + panOffset.y));

    return {
      x: minX,
      y: minY,
      w: finalW,
      h: finalH,
      str: `${minX.toFixed(1)} ${minY.toFixed(1)} ${finalW.toFixed(1)} ${finalH.toFixed(1)}`,
    };
  }, [activeDivision, zoomScale, panOffset]);

  const handleDivisionSelect = (divId: 'all' | BangladeshDivisionId) => {
    setActiveDivision(divId);
    setZoomScale(1);
    setPanOffset({ x: 0, y: 0 });
  };

  const handleResetView = () => {
    setActiveDivision('all');
    setZoomScale(1);
    setPanOffset({ x: 0, y: 0 });
  };

  const handleRandomDistrict = () => {
    const hubs = districtNodes.filter((n) => n.count > 0);
    if (hubs.length === 0) return;
    const pool = hubs.filter((n) => n.id !== selectedDistrict);
    const list = pool.length > 0 ? pool : hubs;
    const pick = list[Math.floor(Math.random() * list.length)];
    onSelectDistrict(pick.id);
    setActiveDivision(pick.division);
    setZoomScale(1.15);
    setPanOffset({ x: 0, y: 0 });
  };

  const matchedSearchNodes = useMemo(() => {
    const q = districtQuery.trim().toLowerCase();
    if (!q) return [];
    return districtNodes
      .filter((n) => {
        if (n.nameEn.toLowerCase().includes(q)) return true;
        if (n.nameBn.toLowerCase().includes(q)) return true;
        if (n.id.toLowerCase().includes(q)) return true;
        return Boolean(n.aliases?.some((a) => a.toLowerCase().includes(q)));
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [districtNodes, districtQuery]);

  const handleZoomIn = () => {
    setZoomScale((prev) => Math.min(3, Math.round((prev + 0.45) * 100) / 100));
  };

  const handleZoomOut = () => {
    setZoomScale((prev) => {
      const next = Math.max(1, Math.round((prev - 0.45) * 100) / 100);
      if (next === 1) setPanOffset({ x: 0, y: 0 });
      return next;
    });
  };

  const visibleNodes = useMemo(() => {
    const selectedNormalized = normalizeDistrictKey(selectedDistrict);
    return districtNodes
      .filter((node) => {
        const isSelected =
          normalizeDistrictKey(node.id) === selectedNormalized ||
          normalizeDistrictKey(node.nameEn) === selectedNormalized ||
          Boolean(node.aliases?.some((a) => normalizeDistrictKey(a) === selectedNormalized));
        if (isSelected) return true;
        if (activeDivision !== 'all' && node.division !== activeDivision) {
          return showAllDistricts || node.count > 0;
        }
        return showAllDistricts || node.count > 0;
      })
      // Render empty nodes first, active nodes middle, selected node last on top
      .sort((a, b) => {
        const aSel = normalizeDistrictKey(a.id) === selectedNormalized ? 1 : 0;
        const bSel = normalizeDistrictKey(b.id) === selectedNormalized ? 1 : 0;
        if (aSel !== bSel) return aSel - bSel;
        return a.count - b.count;
      });
  }, [districtNodes, selectedDistrict, activeDivision, showAllDistricts]);

  const inspectedNode = useMemo(() => {
    if (hoveredId) {
      return districtNodes.find((n) => n.id === hoveredId) || null;
    }
    const selNorm = normalizeDistrictKey(selectedDistrict);
    return (
      districtNodes.find(
        (n) =>
          normalizeDistrictKey(n.id) === selNorm ||
          normalizeDistrictKey(n.nameEn) === selNorm ||
          Boolean(n.aliases?.some((a) => normalizeDistrictKey(a) === selNorm))
      ) || districtNodes[0]
    );
  }, [hoveredId, selectedDistrict, districtNodes]);

  const inspectedDivision = useMemo(
    () =>
      inspectedNode
        ? BANGLADESH_DIVISIONS.find((d) => d.id === inspectedNode.division) || null
        : null,
    [inspectedNode]
  );

  const getDivisionFill = (divId: BangladeshDivisionId) => {
    const count = divisionPlayerCounts[divId] || 0;
    const isFocused = activeDivision === divId;
    if (isDark) {
      if (activeDivision !== 'all' && !isFocused) {
        return '#0F172A';
      }
      if (count >= 30) return isFocused ? '#065F46' : '#064E3B';
      if (count >= 12) return isFocused ? '#064E3B' : '#0A3D31';
      if (count >= 5) return isFocused ? '#0B3B2E' : '#0F2E28';
      return '#13242A';
    }
    if (activeDivision !== 'all' && !isFocused) {
      return '#F1F5F9';
    }
    if (count >= 30) return isFocused ? '#CBECE0' : '#D9F2E8';
    if (count >= 12) return isFocused ? '#D8F1E7' : '#E5F7F0';
    if (count >= 5) return isFocused ? '#E2F5ED' : '#EDF9F4';
    return '#F3F8F5';
  };

  const getNodeColor = (count: number, isSelected: boolean, isHovered: boolean) => {
    if (isSelected) return '#F42A41';
    if (isHovered) return '#F59E0B';
    if (count >= 9) return isDark ? '#10B981' : '#006A4E';
    if (count >= 3) return isDark ? '#34D399' : '#059669';
    if (count >= 1) return isDark ? '#6EE7B7' : '#34D399';
    return isDark ? '#64748B' : '#94A3B8';
  };

  const getNodeRadius = (count: number, isSelected: boolean) => {
    const base = count === 0 ? 4.2 : Math.min(17.5, 6 + Math.sqrt(count) * 1.55);
    const scaleComp = Math.max(0.55, 1 / Math.sqrt(zoomScale));
    return (isSelected ? Math.max(base, 9) : base) * scaleComp;
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (zoomScale <= 1 && activeDivision === 'all') return;
    if ((e.target as HTMLElement).closest('[data-district-node="true"]')) return;
    setIsDragging(true);
    setDragOrigin({
      clientX: e.clientX,
      clientY: e.clientY,
      panX: panOffset.x,
      panY: panOffset.y,
      moved: false,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging || !dragOrigin) return;
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dxPx = e.clientX - dragOrigin.clientX;
    const dyPx = e.clientY - dragOrigin.clientY;
    const moved = Math.abs(dxPx) > 3 || Math.abs(dyPx) > 3;

    const dxSvg = (dxPx / rect.width) * currentViewBox.w;
    const dySvg = (dyPx / rect.height) * currentViewBox.h;

    setDragOrigin((prev) => (prev ? { ...prev, moved: prev.moved || moved } : null));
    setPanOffset({
      x: dragOrigin.panX - dxSvg,
      y: dragOrigin.panY - dySvg,
    });
  };

  const handlePointerUp = () => {
    if (dragOrigin?.moved) {
      justDraggedRef.current = true;
      window.setTimeout(() => {
        justDraggedRef.current = false;
      }, 50);
    }
    setIsDragging(false);
    setDragOrigin(null);
  };

  const isSelectedNode = (node: DistrictNode) => {
    const sel = normalizeDistrictKey(selectedDistrict);
    return (
      normalizeDistrictKey(node.id) === sel ||
      normalizeDistrictKey(node.nameEn) === sel ||
      Boolean(node.aliases?.some((a) => normalizeDistrictKey(a) === sel))
    );
  };

  const showLabelOnNode = (node: DistrictNode, selected: boolean, hovered: boolean) => {
    if (selected || hovered) return true;
    if (activeDivision !== 'all' && node.division === activeDivision && (node.count > 0 || zoomScale >= 1.4)) {
      return true;
    }
    if (zoomScale >= 1.75 && node.count > 0) return true;
    return node.count >= 6;
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-gray-100 dark:border-slate-800 overflow-hidden">
      {/* Map Header & Controls */}
      <div className="px-6 py-5 border-b border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-flag-500 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <h2 className="text-xl font-black text-gray-900 dark:text-slate-100 tracking-tight">
              {t.districtsPage.mapTitle}
            </h2>
          </div>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">{t.districtsPage.mapSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRandomDistrict}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-flag-50 dark:hover:bg-emerald-950/60 text-xs font-bold text-gray-700 dark:text-slate-200 hover:text-flag-600 dark:hover:text-emerald-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{lang === 'bn' ? 'র‍্যান্ডম জেলা' : 'Random Hub'}</span>
          </button>
          <div className="inline-flex items-center p-1 bg-gray-100 dark:bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setShowAllDistricts(false)}
              aria-pressed={!showAllDistricts}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                !showAllDistricts
                  ? 'bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 shadow-xs'
                  : 'text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200'
              }`}
            >
              {t.districtsPage.activeHubsBtn} ({formatNumber(representedCount, lang)})
            </button>
            <button
              type="button"
              onClick={() => setShowAllDistricts(true)}
              aria-pressed={showAllDistricts}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                showAllDistricts
                  ? 'bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 shadow-xs'
                  : 'text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200'
              }`}
            >
              {t.districtsPage.allDistrictsBtn}
            </button>
          </div>
        </div>
      </div>

      {/* Division Filter Strip */}
      <div className="px-6 py-3 bg-gray-50/80 dark:bg-slate-950/60 border-b border-gray-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto">
        <button
          type="button"
          onClick={() => handleDivisionSelect('all')}
          aria-pressed={activeDivision === 'all'}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            activeDivision === 'all'
              ? 'bg-flag-500 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border border-gray-200 dark:border-slate-700 hover:border-flag-500/40 dark:hover:border-emerald-400/50'
          }`}
        >
          {t.districtsPage.allDivisions}
        </button>
        {BANGLADESH_DIVISIONS.map((div) => {
          const isActive = activeDivision === div.id;
          const count = divisionPlayerCounts[div.id] || 0;
          return (
            <button
              key={div.id}
              type="button"
              onClick={() => handleDivisionSelect(isActive ? 'all' : div.id)}
              aria-pressed={isActive}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                isActive
                  ? 'bg-flag-500 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border border-gray-200 dark:border-slate-700 hover:border-flag-500/40 dark:hover:border-emerald-400/50'
              }`}
            >
              <span>{lang === 'bn' ? div.nameBn.replace(' বিভাগ', '') : div.nameEn.replace(' Division', '')}</span>
              <span
                className={`text-[10px] tabular-nums ${
                  isActive ? 'text-white/80' : 'text-gray-400 dark:text-slate-500'
                }`}
              >
                {formatNumber(count, lang)}
              </span>
            </button>
          );
        })}
      </div>

      {/* District Quick-Search Strip */}
      <div className="px-6 py-2.5 bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center gap-2">
        <div className="relative w-full sm:w-64 shrink-0">
          <Search
            className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={districtQuery}
            onChange={(e) => setDistrictQuery(e.target.value)}
            placeholder={lang === 'bn' ? 'জেলা খুঁজে জুম করুন...' : 'Find & zoom to district...'}
            aria-label={lang === 'bn' ? 'জেলা খুঁজে জুম করুন' : 'Find and zoom to district'}
            className="w-full min-h-[36px] pl-8 pr-8 py-1 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-medium text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-flag-500/30 focus:border-flag-500"
          />
          {districtQuery && (
            <button
              type="button"
              onClick={() => setDistrictQuery('')}
              aria-label={lang === 'bn' ? 'খোঁজ মুছুন' : 'Clear search'}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {districtQuery.trim() && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {matchedSearchNodes.length === 0 ? (
              <span className="text-xs font-medium text-gray-400 dark:text-slate-500">
                {lang === 'bn' ? 'কোনো জেলা পাওয়া যায়নি' : 'No matching districts'}
              </span>
            ) : (
              matchedSearchNodes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    onSelectDistrict(n.id);
                    setActiveDivision(n.division);
                    setZoomScale(1.2);
                    setPanOffset({ x: 0, y: 0 });
                    setDistrictQuery('');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-flag-50 dark:bg-emerald-950/60 border border-flag-200 dark:border-emerald-800 text-xs font-bold text-flag-700 dark:text-emerald-300 hover:bg-flag-100 dark:hover:bg-emerald-900/60 transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                >
                  {lang === 'bn' ? n.nameBn : n.nameEn} ({formatNumber(n.count, lang)})
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Interactive SVG Map Canvas */}
      <div className="relative bg-gradient-to-b from-slate-50 via-slate-50 to-sky-50/70 dark:from-slate-950 dark:via-slate-900 dark:to-[#071822]">
        {/* Zoom & View Toolbar */}
        <div className="absolute top-4 right-4 z-20 flex flex-col gap-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs p-1.5 rounded-2xl border border-gray-200/80 dark:border-slate-700 shadow-sm">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label={t.districtsPage.zoomIn}
            title={t.districtsPage.zoomIn}
            className="p-2 rounded-xl text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-flag-500 dark:hover:text-emerald-400 transition-colors cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoomScale <= 1}
            aria-label={t.districtsPage.zoomOut}
            title={t.districtsPage.zoomOut}
            className="p-2 rounded-xl text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-flag-500 dark:hover:text-emerald-400 disabled:opacity-35 transition-colors cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            aria-label={t.districtsPage.resetView}
            title={t.districtsPage.resetView}
            className="p-2 rounded-xl text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-flag-500 dark:hover:text-emerald-400 transition-colors cursor-pointer border-t border-gray-100 dark:border-slate-800"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Hover / Active District Floating Inspector */}
        {inspectedNode && (
          <div className="absolute top-4 left-4 z-20 max-w-[260px] sm:max-w-[290px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs rounded-2xl border border-gray-200/90 dark:border-slate-700 shadow-md p-3.5 pointer-events-none">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-400">
                  {inspectedDivision
                    ? lang === 'bn'
                      ? inspectedDivision.nameBn
                      : inspectedDivision.nameEn
                    : ''}
                </p>
                <h3 className="text-base font-black text-gray-900 dark:text-slate-100 truncate">
                  {lang === 'bn' ? inspectedNode.nameBn : inspectedNode.nameEn}
                </h3>
              </div>
              <span
                className={`shrink-0 px-2 py-0.5 rounded-lg text-xs font-black tabular-nums ${
                  inspectedNode.count > 0
                    ? 'bg-flag-500 text-white'
                    : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'
                }`}
              >
                {formatNumber(inspectedNode.count, lang)}
              </span>
            </div>

            {inspectedNode.players.length > 0 ? (
              <p className="text-xs text-gray-600 dark:text-slate-300 mt-1.5 line-clamp-2 leading-snug">
                {inspectedNode.players
                  .slice(0, 3)
                  .map((p) => (lang === 'bn' ? translateCaptainName(p.knownAs, 'bn', p.id) : p.knownAs))
                  .join(' · ')}
                {inspectedNode.players.length > 3
                  ? ` +${formatNumber(inspectedNode.players.length - 3, lang)}`
                  : ''}
              </p>
            ) : (
              <p className="text-[11px] text-gray-400 dark:text-slate-400 mt-1">
                {t.districtsPage.legendZero} · {t.districtsPage.clickToExplore}
              </p>
            )}

            {(inspectedNode.cricketNoteEn || inspectedNode.cricketNoteBn) && (
              <p className="text-[11px] text-flag-600 dark:text-emerald-400 font-medium mt-1.5 leading-snug">
                {lang === 'bn' ? inspectedNode.cricketNoteBn : inspectedNode.cricketNoteEn}
              </p>
            )}
          </div>
        )}

        {/* SVG Map */}
        <div className="w-full h-[500px] sm:h-[580px] lg:h-[620px] select-none overflow-hidden">
          <svg
            viewBox={currentViewBox.str}
            className={`w-full h-full ${
              zoomScale > 1 || activeDivision !== 'all'
                ? isDragging
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
                : 'cursor-default'
            }`}
            role="img"
            aria-label={t.districtsPage.mapTitle}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          >
            {/* Subtle Cartographic Graticule */}
            <g stroke={isDark ? '#1E293B' : '#E2E8F0'} strokeWidth={0.7 / Math.sqrt(zoomScale)} strokeDasharray="3 4" opacity={isDark ? 0.85 : 0.75}>
              {[21, 22, 23, 24, 25, 26].map((lat) => {
                const p1 = projectLatLng(lat, 87.92);
                const p2 = projectLatLng(lat, 92.76);
                return <line key={`lat-${lat}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} />;
              })}
              {[88, 89, 90, 91, 92].map((lng) => {
                const p1 = projectLatLng(26.72, lng);
                const p2 = projectLatLng(20.62, lng);
                return <line key={`lng-${lng}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} />;
              })}
            </g>

            {/* Bay of Bengal Subtle Water Label */}
            <text
              x={235}
              y={698}
              textAnchor="middle"
              fill={isDark ? '#94A3B8' : '#64748B'}
              opacity={isDark ? 0.4 : 0.45}
              fontSize={12 / Math.sqrt(zoomScale)}
              fontWeight={700}
              letterSpacing={2.5}
            >
              {t.districtsPage.bayOfBengal.toUpperCase()}
            </text>

            {/* Division Polygons */}
            <g>
              {BANGLADESH_DIVISIONS.map((div) => {
                const pathD = coordsToSvgPath(div.coords);
                const isFocused = activeDivision === div.id;
                const labelPos = projectLatLng(div.labelLatLng[0], div.labelLatLng[1]);
                return (
                  <g key={div.id}>
                    <path
                      d={pathD}
                      fill={getDivisionFill(div.id)}
                      stroke={
                        isFocused
                          ? isDark
                            ? '#34D399'
                            : '#006A4E'
                          : isDark
                            ? '#334155'
                            : '#94A3B8'
                      }
                      strokeWidth={(isFocused ? 1.8 : 1.1) / Math.sqrt(zoomScale)}
                      strokeLinejoin="round"
                      className="transition-colors duration-200 cursor-pointer hover:brightness-95 dark:hover:brightness-110"
                      onClick={() => {
                        if (!justDraggedRef.current) {
                          handleDivisionSelect(isFocused ? 'all' : div.id);
                        }
                      }}
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      textAnchor="middle"
                      fill={
                        isFocused
                          ? isDark
                            ? '#A7F3D0'
                            : '#064E3B'
                          : isDark
                            ? '#CBD5E1'
                            : '#475569'
                      }
                      opacity={activeDivision === 'all' || isFocused ? 0.6 : 0.3}
                      fontSize={(isFocused ? 10 : 9.5) / Math.sqrt(zoomScale)}
                      fontWeight={800}
                      letterSpacing={1.2}
                      pointerEvents="none"
                    >
                      {(lang === 'bn'
                        ? div.nameBn.replace(' বিভাগ', '')
                        : div.nameEn.replace(' Division', '')
                      ).toUpperCase()}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* District Nodes */}
            <g>
              {visibleNodes.map((node) => {
                const selected = isSelectedNode(node);
                const hovered = hoveredId === node.id;
                const radius = getNodeRadius(node.count, selected);
                const color = getNodeColor(node.count, selected, hovered);
                const strokeW = (selected ? 2.4 : 1.4) / Math.sqrt(zoomScale);
                const showLabel = showLabelOnNode(node, selected, hovered);
                const labelText = lang === 'bn' ? node.nameBn : node.nameEn;

                return (
                  <g
                    key={node.id}
                    data-district-node="true"
                    tabIndex={0}
                    role="button"
                    aria-label={`${labelText} — ${formatNumber(node.count, lang)} ${t.common.players}`}
                    aria-pressed={selected}
                    className="cursor-pointer focus:outline-none"
                    onMouseEnter={() => setHoveredId(node.id)}
                    onMouseLeave={() => setHoveredId((prev) => (prev === node.id ? null : prev))}
                    onFocus={() => setHoveredId(node.id)}
                    onBlur={() => setHoveredId((prev) => (prev === node.id ? null : prev))}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectDistrict(node.id);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectDistrict(node.id);
                      }
                    }}
                  >
                    {/* Selected outer halo */}
                    {selected && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={radius + 5.5 / Math.sqrt(zoomScale)}
                        fill="rgba(244, 42, 65, 0.2)"
                        stroke="#F42A41"
                        strokeWidth={1.2 / Math.sqrt(zoomScale)}
                      />
                    )}

                    {/* Gold outer crown ring for top cricket hubs (9+) */}
                    {node.count >= 9 && !selected && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={radius + 2.5 / Math.sqrt(zoomScale)}
                        fill="none"
                        stroke="#FACC15"
                        strokeWidth={1.6 / Math.sqrt(zoomScale)}
                      />
                    )}

                    {/* Main district node */}
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={radius}
                      fill={color}
                      stroke={isDark ? '#0F172A' : '#FFFFFF'}
                      strokeWidth={strokeW}
                      className="transition-transform duration-150"
                    />

                    {/* Count inside large nodes */}
                    {node.count >= 4 && (
                      <text
                        x={node.x}
                        y={node.y + 0.5 / Math.sqrt(zoomScale)}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={isDark && !selected && !hovered && node.count < 9 ? '#064E3B' : '#FFFFFF'}
                        fontSize={(node.count >= 10 ? 8.5 : 8) / Math.sqrt(zoomScale)}
                        fontWeight={900}
                        pointerEvents="none"
                      >
                        {formatNumber(node.count, lang)}
                      </text>
                    )}

                    {/* Readable District Label */}
                    {showLabel && (
                      <text
                        x={node.x}
                        y={node.y - radius - 4 / Math.sqrt(zoomScale)}
                        textAnchor="middle"
                        fill={
                          selected
                            ? isDark
                              ? '#FDA4AF'
                              : '#991B1B'
                            : isDark
                              ? '#F1F5F9'
                              : '#0F172A'
                        }
                        stroke={isDark ? '#0F172A' : '#FFFFFF'}
                        strokeWidth={3 / Math.sqrt(zoomScale)}
                        strokeLinejoin="round"
                        paintOrder="stroke"
                        fontSize={(selected ? 10.5 : 9) / Math.sqrt(zoomScale)}
                        fontWeight={selected ? 900 : 700}
                        pointerEvents="none"
                      >
                        {labelText}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      </div>

      {/* Density Legend & Coverage Summary */}
      <div className="px-6 py-4 bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-gray-600 dark:text-slate-300 font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400 dark:bg-slate-500 inline-block" />
            {t.districtsPage.legendZero}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#34D399] dark:bg-[#6EE7B7] inline-block" />
            {t.districtsPage.legendLow}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-full bg-[#059669] dark:bg-[#34D399] inline-block" />
            {t.districtsPage.legendMed}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full bg-[#006A4E] dark:bg-[#10B981] ring-2 ring-flag-gold-400 inline-block" />
            {t.districtsPage.legendHigh}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-full bg-[#F42A41] inline-block" />
            {t.districtsPage.legendSelected}
          </span>
        </div>

        <div className="flex items-center gap-2 text-gray-700 dark:text-slate-200 font-bold tabular-nums">
          <Layers className="w-4 h-4 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
          <span>
            {formatNumber(representedCount, lang)} / {formatNumber(BANGLADESH_DISTRICTS.length, lang)}{' '}
            {t.districtsPage.representedLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
