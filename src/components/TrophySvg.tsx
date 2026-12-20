import React, { useId } from 'react';
import { TrophyEntry, TrophyMetal } from '../data/trophyCabinet';

interface TrophySvgProps {
  trophy: TrophyEntry;
  className?: string;
}

const METAL_STOPS: Record<
  TrophyMetal,
  { hi: string; mid: string; lo: string; deep: string; stroke: string; enamel: string }
> = {
  gold: {
    hi: '#FEF08A',
    mid: '#F59E0B',
    lo: '#B45309',
    deep: '#78350F',
    stroke: '#FDE68A',
    enamel: '#065F46',
  },
  silver: {
    hi: '#F8FAFC',
    mid: '#CBD5E1',
    lo: '#64748B',
    deep: '#334155',
    stroke: '#E2E8F0',
    enamel: '#065F46',
  },
  'emerald-gold': {
    hi: '#FDE68A',
    mid: '#D97706',
    lo: '#065F46',
    deep: '#022C22',
    stroke: '#FACC15',
    enamel: '#DC2626',
  },
  'rose-gold': {
    hi: '#FDE68A',
    mid: '#E11D48',
    lo: '#9F1239',
    deep: '#4C0519',
    stroke: '#FCD34D',
    enamel: '#065F46',
  },
};

/**
 * Custom museum-grade illustrated SVG trophy renderer perched on a walnut plinth.
 */
export const TrophySvg: React.FC<TrophySvgProps> = ({
  trophy,
  className = 'w-full h-auto',
}) => {
  const uid = useId().replace(/:/g, '');
  const metalId = `metal-${uid}`;
  const plinthId = `plinth-${uid}`;
  const glowId = `glow-${uid}`;

  const pal = METAL_STOPS[trophy.metal];

  const renderShape = () => {
    switch (trophy.shape) {
      case 'world-cup':
        return (
          <g>
            {/* Three sleek upward pillars cradling a golden cricket orb */}
            <path d="M 62 128 C 52 96, 54 68, 66 48 L 76 52 C 66 72, 66 96, 74 128 Z" fill={`url(#${metalId})`} stroke={pal.stroke} strokeWidth="0.8" />
            <path d="M 118 128 C 128 96, 126 68, 114 48 L 104 52 C 114 72, 114 96, 106 128 Z" fill={`url(#${metalId})`} stroke={pal.stroke} strokeWidth="0.8" />
            <path d="M 84 128 L 86 64 L 94 64 L 96 128 Z" fill={`url(#${metalId})`} opacity="0.92" />
            {/* Crown Cricket Orb */}
            <circle cx="90" cy="40" r="20" fill={`url(#${metalId})`} stroke={pal.stroke} strokeWidth="1.2" />
            <path d="M 73 33 Q 90 48, 107 33" fill="none" stroke={pal.enamel} strokeWidth="1.8" strokeDasharray="3 2" />
            <path d="M 73 47 Q 90 32, 107 47" fill="none" stroke={pal.enamel} strokeWidth="1.5" strokeDasharray="3 2" opacity="0.7" />
            {/* Collar Ring */}
            <ellipse cx="90" cy="128" rx="22" ry="5" fill={`url(#${metalId})`} stroke={pal.deep} strokeWidth="0.9" />
          </g>
        );
      case 'asia-cup':
        return (
          <g>
            {/* Sweeping lotus-wing chalice */}
            <path d="M 52 38 C 46 76, 62 104, 82 114 L 82 128 L 98 128 L 98 114 C 118 104, 134 76, 128 38 Z" fill={`url(#${metalId})`} stroke={pal.stroke} strokeWidth="1.1" />
            <path d="M 52 38 L 36 28 C 34 62, 48 82, 68 88 L 62 74 C 50 66, 46 52, 52 38 Z" fill={`url(#${metalId})`} opacity="0.9" />
            <path d="M 128 38 L 144 28 C 146 62, 132 82, 112 88 L 118 74 C 130 66, 134 52, 128 38 Z" fill={`url(#${metalId})`} opacity="0.9" />
            {/* Center crest emblem */}
            <circle cx="90" cy="70" r="11" fill={pal.enamel} stroke={pal.hi} strokeWidth="1.5" />
            <circle cx="90" cy="70" r="5" fill="#DC2626" />
            <ellipse cx="90" cy="38" rx="38" ry="6" fill={pal.hi} opacity="0.45" />
          </g>
        );
      case 'goblet':
        return (
          <g>
            <path d="M 58 34 L 122 34 C 122 76, 108 100, 96 106 L 96 124 L 112 132 L 68 132 L 84 124 L 84 106 C 72 100, 58 76, 58 34 Z" fill={`url(#${metalId})`} stroke={pal.stroke} strokeWidth="1" />
            {/* Ornate scroll handles */}
            <path d="M 58 44 C 36 42, 34 78, 62 84" fill="none" stroke={`url(#${metalId})`} strokeWidth="6" strokeLinecap="round" />
            <path d="M 122 44 C 144 42, 146 78, 118 84" fill="none" stroke={`url(#${metalId})`} strokeWidth="6" strokeLinecap="round" />
            <ellipse cx="90" cy="34" rx="32" ry="5" fill={pal.hi} opacity="0.55" />
            <rect x="64" y="56" width="52" height="10" rx="2" fill={pal.enamel} opacity="0.88" />
          </g>
        );
      case 'urn':
        return (
          <g>
            {/* Classic Test heritage urn */}
            <ellipse cx="90" cy="24" rx="8" ry="4" fill={`url(#${metalId})`} />
            <path d="M 78 28 L 102 28 L 99 42 L 81 42 Z" fill={`url(#${metalId})`} />
            <path d="M 81 42 C 52 54, 52 94, 78 112 L 78 128 L 102 128 L 102 112 C 128 94, 128 54, 99 42 Z" fill={`url(#${metalId})`} stroke={pal.stroke} strokeWidth="1" />
            <path d="M 60 56 C 44 60, 44 82, 62 90" fill="none" stroke={`url(#${metalId})`} strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 120 56 C 136 60, 136 82, 118 90" fill="none" stroke={`url(#${metalId})`} strokeWidth="4.5" strokeLinecap="round" />
            <rect x="66" y="72" width="48" height="14" rx="2" fill={pal.enamel} opacity="0.9" />
            <line x1="66" y1="79" x2="114" y2="79" stroke={pal.hi} strokeWidth="1" opacity="0.65" />
          </g>
        );
      case 'shield':
        return (
          <g>
            {/* Heraldic Championship Shield */}
            <path d="M 48 32 L 132 32 L 132 76 C 132 108, 110 128, 90 136 C 70 128, 48 108, 48 76 Z" fill={`url(#${metalId})`} stroke={pal.stroke} strokeWidth="1.4" />
            <path d="M 56 40 L 124 40 L 124 74 C 124 100, 106 117, 90 125 C 74 117, 56 100, 56 74 Z" fill={pal.enamel} stroke={pal.hi} strokeWidth="1.2" />
            <circle cx="90" cy="74" r="14" fill="#DC2626" opacity="0.92" />
            <polygon points="90,62 94,71 103,71 96,77 98,86 90,81 82,86 84,77 77,71 86,71" fill={pal.hi} />
          </g>
        );
      case 'plate':
        return (
          <g>
            {/* Engraved Champion Salver Plate */}
            <circle cx="90" cy="78" r="46" fill={`url(#${metalId})`} stroke={pal.stroke} strokeWidth="1.5" />
            <circle cx="90" cy="78" r="36" fill="none" stroke={pal.deep} strokeWidth="1.5" opacity="0.55" />
            <circle cx="90" cy="78" r="24" fill={pal.enamel} stroke={pal.hi} strokeWidth="1.5" />
            <circle cx="90" cy="78" r="9" fill="#DC2626" />
          </g>
        );
      default:
        // Classic Cup
        return (
          <g>
            <path d="M 52 28 L 128 28 C 126 74, 110 96, 98 104 L 98 124 L 116 132 L 64 132 L 82 124 L 82 104 C 70 96, 54 74, 52 28 Z" fill={`url(#${metalId})`} stroke={pal.stroke} strokeWidth="1.1" />
            <path d="M 52 38 C 30 38, 28 74, 58 82" fill="none" stroke={`url(#${metalId})`} strokeWidth="5.5" strokeLinecap="round" />
            <path d="M 128 38 C 150 38, 152 74, 122 82" fill="none" stroke={`url(#${metalId})`} strokeWidth="5.5" strokeLinecap="round" />
            <path d="M 60 36 L 68 88" fill="none" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.42" strokeLinecap="round" />
            <circle cx="90" cy="60" r="9" fill={pal.enamel} stroke={pal.hi} strokeWidth="1.2" />
            <ellipse cx="90" cy="28" rx="38" ry="5.5" fill={pal.hi} opacity="0.5" />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 180 180"
      className={className}
      role="img"
      aria-label={`${trophy.titleEn} illustrated trophy`}
    >
      <defs>
        <linearGradient id={metalId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={pal.hi} />
          <stop offset="38%" stopColor={pal.mid} />
          <stop offset="76%" stopColor={pal.lo} />
          <stop offset="100%" stopColor={pal.deep} />
        </linearGradient>
        <linearGradient id={plinthId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#1E130B" />
          <stop offset="35%" stopColor="#452715" />
          <stop offset="70%" stopColor="#2B180D" />
          <stop offset="100%" stopColor="#140C07" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="42%" r="48%">
          <stop offset="0%" stopColor="#FACC15" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FACC15" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft museum spotlight behind trophy */}
      <circle cx="90" cy="76" r="66" fill={`url(#${glowId})`} />

      {/* Trophy body */}
      {renderShape()}

      {/* Walnut & Brass Exhibition Plinth */}
      <rect x="52" y="132" width="76" height="28" rx="3" fill={`url(#${plinthId})`} stroke="#78512A" strokeWidth="1" />
      <rect x="44" y="160" width="92" height="8" rx="2" fill="#180F09" />
      {/* Brass engraved year plaque */}
      <rect x="64" y="139" width="52" height="14" rx="1.5" fill="#FDE68A" stroke="#92400E" strokeWidth="0.8" />
      <text
        x="90"
        y="149"
        textAnchor="middle"
        fill="#451A03"
        fontSize="8.5"
        fontWeight="900"
        letterSpacing="0.8"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {trophy.year}
      </text>
    </svg>
  );
};

export default TrophySvg;
