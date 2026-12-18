import React from 'react';
import { VenueRecord } from '../data/venues';
import { Language } from '../i18n/translations';

interface VenueBlueprintVisualProps {
  venue: VenueRecord;
  lang: Language;
  caption?: string;
  compact?: boolean;
  className?: string;
}

export default function VenueBlueprintVisual({
  venue,
  lang,
  caption,
  compact = false,
  className = '',
}: VenueBlueprintVisualProps) {
  const shortName = lang === 'bn' ? venue.shortNameBn : venue.shortNameEn;
  const dimensions = lang === 'bn' ? venue.dimensionsBn : venue.dimensionsEn;
  const ends = lang === 'bn' ? venue.endsBn : venue.endsEn;

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-gradient-to-br from-[#062C22] via-[#0B3D2E] to-[#08241C] text-white select-none ${className}`}
      role="img"
      aria-label={lang === 'bn' ? venue.imageAltBn : venue.imageAltEn}
    >
      {/* Subtle Architectural Blueprint Grid */}
      <svg
        viewBox="0 0 640 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-cover"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id={`grid-${venue.id}`} width="32" height="32" patternUnits="userSpaceOnUse">
            <path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="1"
            />
          </pattern>
          <radialGradient id={`turf-${venue.id}`} cx="50%" cy="50%" r="52%">
            <stop offset="0%" stopColor="#12684B" stopOpacity="0.85" />
            <stop offset="72%" stopColor="#0A4734" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#06281F" stopOpacity="0.4" />
          </radialGradient>
        </defs>

        <rect width="640" height="360" fill={`url(#grid-${venue.id})`} />

        {/* Outer Stadium Bowl Tiers */}
        <ellipse
          cx="320"
          cy="180"
          rx="246"
          ry="146"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1.5"
          strokeDasharray="6 6"
        />
        <ellipse
          cx="320"
          cy="180"
          rx="222"
          ry="130"
          fill={`url(#turf-${venue.id})`}
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="2"
        />

        {/* Mowing Stripes inside Outfield */}
        <clipPath id={`oval-clip-${venue.id}`}>
          <ellipse cx="320" cy="180" rx="220" ry="128" />
        </clipPath>
        <g clipPath={`url(#oval-clip-${venue.id})`} opacity="0.12">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((stripe) => (
            <rect
              key={stripe}
              x={100 + stripe * 40}
              y="40"
              width="20"
              height="280"
              fill="#FFFFFF"
            />
          ))}
        </g>

        {/* 30-Yard Inner Circle */}
        <ellipse
          cx="320"
          cy="180"
          rx="116"
          ry="72"
          stroke="rgba(255,255,255,0.5)"
          strokeWidth="1.4"
          strokeDasharray="4 4"
        />

        {/* Pitch Square & Central 22-Yard Strip */}
        <rect
          x="306"
          y="142"
          width="28"
          height="76"
          rx="2"
          fill="#D7C39A"
          fillOpacity="0.92"
          stroke="rgba(255,255,255,0.7)"
          strokeWidth="1"
        />
        {/* Crease Lines */}
        <line x1="308" y1="152" x2="332" y2="152" stroke="#FFFFFF" strokeWidth="1.2" />
        <line x1="308" y1="208" x2="332" y2="208" stroke="#FFFFFF" strokeWidth="1.2" />
        {/* Stump Dots */}
        <circle cx="320" cy="148" r="2" fill="#062C22" />
        <circle cx="320" cy="212" r="2" fill="#062C22" />

        {/* Dimension Axis Guides */}
        <line
          x1="98"
          y1="180"
          x2="294"
          y2="180"
          stroke="rgba(250,204,21,0.45)"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <line
          x1="346"
          y1="180"
          x2="542"
          y2="180"
          stroke="rgba(250,204,21,0.45)"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <line
          x1="320"
          y1="52"
          x2="320"
          y2="136"
          stroke="rgba(250,204,21,0.45)"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <line
          x1="320"
          y1="224"
          x2="320"
          y2="308"
          stroke="rgba(250,204,21,0.45)"
          strokeWidth="1"
          strokeDasharray="3 3"
        />

        {/* Floodlight Tower Markers */}
        {venue.floodlights && (
          <g>
            {[
              [116, 78],
              [524, 78],
              [116, 282],
              [524, 282],
            ].map(([cx, cy], idx) => (
              <g key={idx}>
                <circle cx={cx} cy={cy} r="9" fill="rgba(250,204,21,0.16)" />
                <circle cx={cx} cy={cy} r="3.5" fill="#FACC15" />
              </g>
            ))}
          </g>
        )}

        {/* Compass North Indicator */}
        <g transform="translate(588, 42)">
          <circle cx="0" cy="0" r="14" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
          <path d="M0 -9 L3 2 L0 -1 L-3 2 Z" fill="#FACC15" />
          <text
            x="0"
            y="10"
            textAnchor="middle"
            fill="rgba(255,255,255,0.75)"
            fontSize="8"
            fontWeight="700"
            fontFamily="monospace"
          >
            N
          </text>
        </g>
      </svg>

      {/* Architectural Overlay Metadata */}
      {!compact && (
        <div className="absolute inset-x-0 top-0 p-4 sm:p-5 flex items-start justify-between gap-4 pointer-events-none">
          <div>
            {caption && (
              <p className="text-[11px] font-bold uppercase tracking-widest text-flag-gold-400">
                {caption}
              </p>
            )}
            <p className="text-xs font-mono text-white/75 mt-0.5 tabular-nums">
              {venue.coordinates}
            </p>
          </div>
          <p className="text-xs font-semibold text-white/80 text-right tabular-nums hidden sm:block">
            {dimensions}
          </p>
        </div>
      )}

      {!compact && (
        <div className="absolute inset-x-0 bottom-0 px-4 sm:px-5 py-3 bg-gradient-to-t from-black/70 via-black/30 to-transparent pointer-events-none flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white/80 truncate">{ends}</p>
          </div>
          <span className="text-[11px] font-mono text-white/70 shrink-0">{shortName}</span>
        </div>
      )}
    </div>
  );
}
