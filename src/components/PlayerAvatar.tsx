import React, { useEffect, useState } from 'react';
import { PlayerDivision } from '../types/player';

interface PlayerAvatarProps {
  name: string;
  imageUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  division?: PlayerDivision;
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'w-6 h-6 text-[10px] border-2',
  sm: 'w-10 h-10 text-xs border-2',
  md: 'w-16 h-16 text-lg border-4',
  lg: 'w-32 h-32 text-3xl border-4',
  xl: 'w-48 h-48 text-5xl border-4',
};

// High-contrast (>= 4.5:1 with #FFFFFF) heritage monogram palettes
const HERITAGE_GRADIENTS = [
  'bg-gradient-to-br from-[#006A4E] to-[#004633]',
  'bg-gradient-to-br from-[#B91C1C] to-[#7F1D1D]',
  'bg-gradient-to-br from-[#134E4A] to-[#0F2F2D]',
  'bg-gradient-to-br from-[#1E293B] to-[#0F172A]',
  'bg-gradient-to-br from-[#78350F] to-[#451A03]',
];

const DIVISION_GRADIENTS: Record<PlayerDivision, string[]> = {
  men: [
    'bg-gradient-to-br from-[#006A4E] to-[#004633]',
    'bg-gradient-to-br from-[#065F46] to-[#022C22]',
    'bg-gradient-to-br from-[#134E4A] to-[#0F2F2D]',
  ],
  women: [
    'bg-gradient-to-br from-[#B91C1C] to-[#7F1D1D]',
    'bg-gradient-to-br from-[#9F1239] to-[#4C0519]',
    'bg-gradient-to-br from-[#006A4E] to-[#064E3B]',
  ],
  domestic: [
    'bg-gradient-to-br from-[#1E293B] to-[#0F172A]',
    'bg-gradient-to-br from-[#334155] to-[#0F172A]',
    'bg-gradient-to-br from-[#134E4A] to-[#0F2F2D]',
  ],
};

const DIVISION_RING: Record<PlayerDivision, string> = {
  men: 'ring-amber-200/35',
  women: 'ring-rose-200/40',
  domestic: 'ring-teal-200/35',
};

export default function PlayerAvatar({
  name,
  imageUrl,
  size = 'md',
  division,
  className = '',
}: PlayerAvatarProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [imageUrl]);

  const initials = name
    .split(' ')
    .filter((n) => n.length > 0)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const nameHash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const palette = division ? DIVISION_GRADIENTS[division] : HERITAGE_GRADIENTS;
  const gradientClass = palette[nameHash % palette.length];
  const ringClass = division ? DIVISION_RING[division] : 'ring-white/25';

  if (imageUrl && !imgError) {
    return (
      <img
        src={imageUrl}
        alt={name}
        loading="lazy"
        onError={() => setImgError(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover object-top border-white dark:border-slate-800 shadow-md flex-shrink-0 ${className}`}
        referrerPolicy="no-referrer"
      />
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} ${gradientClass} relative overflow-hidden rounded-full flex items-center justify-center text-white font-bold tracking-wide select-none border-white dark:border-slate-800 ring-1 ring-inset ${ringClass} shadow-md flex-shrink-0 ${className}`}
      aria-label={name}
    >
      {size !== 'xs' && (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.18]"
        >
          {/* Minimal cricket stumps & crest silhouette */}
          <rect x="21" y="16" width="3.5" height="34" rx="1.75" fill="currentColor" />
          <rect x="30.25" y="14" width="3.5" height="36" rx="1.75" fill="currentColor" />
          <rect x="39.5" y="16" width="3.5" height="34" rx="1.75" fill="currentColor" />
          <rect x="20" y="13.5" width="10.5" height="2.6" rx="1.3" fill="currentColor" />
          <rect x="33.5" y="13.5" width="10.5" height="2.6" rx="1.3" fill="currentColor" />
          <circle cx="47" cy="44" r="5" fill="currentColor" />
        </svg>
      )}
      <span className="relative z-10 drop-shadow-sm">{initials || '?'}</span>
    </div>
  );
}
