import React, { useId } from 'react';
import { JerseyEntry } from '../data/jerseys';

interface JerseySvgProps {
  jersey: JerseyEntry;
  side?: 'front' | 'back';
  className?: string;
}

/**
 * Museum-grade illustrated SVG cricket jersey renderer.
 * Supports tailored collars, clipped historic patterns, front crest & wordmark,
 * and back player name/number view.
 */
export const JerseySvg: React.FC<JerseySvgProps> = ({
  jersey,
  side = 'front',
  className = 'w-full h-auto',
}) => {
  const uid = useId().replace(/:/g, '');
  const clipId = `jersey-clip-${uid}`;
  const shadeId = `jersey-shade-${uid}`;
  const meshId = `jersey-mesh-${uid}`;

  const { primary, secondary, accent, collar, trim, text, chestWordmark } = jersey.palette;
  const isLight = primary.toUpperCase() === '#FFFFFF' || primary.toUpperCase() === '#F8F7F2' || primary.toUpperCase() === '#F1F5F9';

  const bodyPath =
    'M 64 24 C 76 16, 124 16, 136 24 L 168 38 L 194 74 L 166 96 L 152 78 L 152 212 C 152 218, 146 222, 138 222 L 62 222 C 54 222, 48 218, 48 212 L 48 78 L 34 96 L 6 74 L 32 38 Z';

  const renderPattern = () => {
    if (side === 'back' && jersey.pattern !== 'polo-white' && jersey.pattern !== 'piped-white') {
      // Subtle back-shoulder echo keeping number readable
      return (
        <g opacity="0.88">
          <path d="M 6 74 L 32 38 L 64 24 L 64 60 L 48 78 L 34 96 Z" fill={secondary} opacity="0.45" />
          <path d="M 194 74 L 168 38 L 136 24 L 136 60 L 152 78 L 166 96 Z" fill={secondary} opacity="0.45" />
          <rect x="48" y="208" width="104" height="16" fill={secondary} opacity="0.28" />
        </g>
      );
    }

    switch (jersey.pattern) {
      case 'classic-band':
        return (
          <g>
            <rect x="42" y="88" width="116" height="30" fill={secondary} />
            <rect x="42" y="84" width="116" height="3" fill={collar} opacity="0.85" />
            <rect x="42" y="121" width="116" height="2.5" fill={accent} opacity="0.9" />
            <path d="M 6 74 L 34 96 L 40 90 L 12 68 Z" fill={secondary} />
            <path d="M 194 74 L 166 96 L 160 90 L 188 68 Z" fill={secondary} />
          </g>
        );
      case 'diagonal-flash':
        return (
          <g>
            <polygon points="44,148 158,64 158,92 44,176" fill={secondary} />
            <polygon points="44,178 158,94 158,103 44,187" fill={accent} />
            <polygon points="44,136 158,52 158,59 44,143" fill={accent} opacity="0.7" />
          </g>
        );
      case 'shoulder-arc':
        return (
          <g>
            <path d="M 4 74 L 32 36 L 76 18 C 68 56, 56 78, 34 96 Z" fill={secondary} />
            <path d="M 196 74 L 168 36 L 124 18 C 132 56, 144 78, 166 96 Z" fill={secondary} />
            <path d="M 76 18 C 68 56, 56 78, 34 96" fill="none" stroke={accent} strokeWidth="3" />
            <path d="M 124 18 C 132 56, 144 78, 166 96" fill="none" stroke={accent} strokeWidth="3" />
          </g>
        );
      case 'tiger-stripe':
        return (
          <g>
            {[0, 1, 2, 3, 4].map((i) => (
              <path
                key={i}
                d={`M 42 ${118 + i * 20} Q 74 ${106 + i * 20}, 100 ${122 + i * 20} Q 126 ${106 + i * 20}, 158 ${118 + i * 20} L 158 ${128 + i * 20} Q 126 ${116 + i * 20}, 100 ${132 + i * 20} Q 74 ${116 + i * 20}, 42 ${128 + i * 20} Z`}
                fill={secondary}
                opacity={0.78 - i * 0.08}
              />
            ))}
            <path d="M 6 74 L 32 38 L 62 24 L 48 80 L 34 96 Z" fill={secondary} opacity="0.65" />
            <path d="M 194 74 L 168 38 L 138 24 L 152 80 L 166 96 Z" fill={secondary} opacity="0.65" />
          </g>
        );
      case 'geometric-wave':
        return (
          <g>
            <polygon points="44,102 100,132 156,102 156,126 100,156 44,126" fill={secondary} opacity="0.92" />
            <polygon points="44,132 100,162 156,132 156,139 100,169 44,139" fill={accent} opacity="0.85" />
            <path d="M 4 74 L 32 38 L 60 28 L 48 78 L 32 98 Z" fill={secondary} />
            <path d="M 196 74 L 168 38 L 140 28 L 152 78 L 168 98 Z" fill={secondary} />
          </g>
        );
      case 'jamdani-panel':
        return (
          <g>
            <path d="M 4 74 L 32 36 L 64 24 L 54 78 L 34 96 Z" fill={secondary} />
            <path d="M 196 74 L 168 36 L 136 24 L 146 78 L 166 96 Z" fill={secondary} />
            <rect x="44" y="128" width="112" height="96" fill={secondary} opacity="0.16" />
            {[0, 1, 2, 3].map((row) =>
              [0, 1, 2, 3, 4, 5].map((col) => {
                const cx = 54 + col * 18 + (row % 2 === 1 ? 9 : 0);
                const cy = 136 + row * 20;
                return (
                  <polygon
                    key={`${row}-${col}`}
                    points={`${cx},${cy - 7} ${cx + 6},${cy} ${cx},${cy + 7} ${cx - 6},${cy}`}
                    fill="none"
                    stroke={accent}
                    strokeWidth="1.2"
                    opacity="0.45"
                  />
                );
              })
            )}
            <line x1="44" y1="126" x2="156" y2="126" stroke={accent} strokeWidth="2.5" opacity="0.8" />
          </g>
        );
      case 'crimson-blocks':
        return (
          <g>
            <path d="M 4 74 L 32 36 L 68 20 L 68 62 L 48 80 L 34 96 Z" fill={secondary} />
            <path d="M 196 74 L 168 36 L 132 20 L 132 62 L 152 80 L 166 96 Z" fill={secondary} />
            <rect x="44" y="198" width="112" height="24" fill={secondary} opacity="0.22" />
            <rect x="44" y="196" width="112" height="2" fill={trim} opacity="0.6" />
          </g>
        );
      case 'polo-white':
        return (
          <g>
            <rect x="46" y="78" width="10" height="148" fill={secondary} opacity="0.14" />
            <rect x="144" y="78" width="10" height="148" fill={secondary} opacity="0.14" />
            <path d="M 6 74 L 34 96 L 39 90 L 11 68 Z" fill={secondary} />
            <path d="M 194 74 L 166 96 L 161 90 L 189 68 Z" fill={secondary} />
          </g>
        );
      case 'piped-white':
        return (
          <g>
            <line x1="56" y1="30" x2="56" y2="224" stroke={secondary} strokeWidth="2.5" opacity="0.7" />
            <line x1="144" y1="30" x2="144" y2="224" stroke={secondary} strokeWidth="2.5" opacity="0.7" />
            <line x1="59.5" y1="30" x2="59.5" y2="224" stroke={accent} strokeWidth="1" opacity="0.75" />
            <line x1="140.5" y1="30" x2="140.5" y2="224" stroke={accent} strokeWidth="1" opacity="0.75" />
          </g>
        );
      case 'side-panels':
        return (
          <g>
            <path d="M 48 78 L 62 84 L 58 224 L 44 224 Z" fill={secondary} />
            <path d="M 152 78 L 138 84 L 142 224 L 156 224 Z" fill={secondary} />
            <line x1="63" y1="84" x2="59" y2="224" stroke={accent} strokeWidth="2" />
            <line x1="137" y1="84" x2="141" y2="224" stroke={accent} strokeWidth="2" />
          </g>
        );
      case 'chevron':
        return (
          <g>
            <polygon points="44,82 100,118 156,82 156,104 100,140 44,104" fill={secondary} />
            <polygon points="44,107 100,143 156,107 156,113 100,149 44,113" fill={accent} />
            <path d="M 6 74 L 34 96 L 39 90 L 11 68 Z" fill={secondary} />
            <path d="M 194 74 L 166 96 L 161 90 L 189 68 Z" fill={secondary} />
          </g>
        );
      case 'sunburst':
        return (
          <g>
            <circle cx="100" cy="212" r="78" fill={secondary} opacity="0.28" />
            {[-48, -28, -10, 10, 28, 48].map((deg) => (
              <line
                key={deg}
                x1="100"
                y1="224"
                x2={100 + Math.sin((deg * Math.PI) / 180) * 112}
                y2={224 - Math.cos((deg * Math.PI) / 180) * 112}
                stroke={secondary}
                strokeWidth="7"
                opacity="0.55"
              />
            ))}
            <circle cx="100" cy="218" r="38" fill={secondary} opacity="0.72" />
            <circle cx="100" cy="218" r="24" fill={accent} opacity="0.25" />
          </g>
        );
      case 'rays':
        return (
          <g>
            <polygon points="100,82 40,224 62,224" fill={secondary} opacity="0.7" />
            <polygon points="100,82 138,224 160,224" fill={secondary} opacity="0.7" />
            <polygon points="100,82 78,224 90,224" fill={accent} opacity="0.25" />
            <polygon points="100,82 110,224 122,224" fill={accent} opacity="0.25" />
            <path d="M 6 74 L 34 96 L 40 90 L 12 68 Z" fill={accent} />
            <path d="M 194 74 L 166 96 L 160 90 L 188 68 Z" fill={accent} />
          </g>
        );
      case 'modern-stripes':
        return (
          <g>
            <polygon points="6,74 32,38 56,28 42,84 34,96" fill={secondary} />
            <polygon points="194,74 168,38 144,28 158,84 166,96" fill={secondary} />
            <rect x="44" y="138" width="112" height="4" fill={secondary} opacity="0.45" />
            <rect x="44" y="150" width="112" height="2" fill={accent} opacity="0.5" />
            <rect x="44" y="160" width="112" height="4" fill={secondary} opacity="0.35" />
            <rect x="44" y="172" width="112" height="2" fill={secondary} opacity="0.25" />
          </g>
        );
      case 'jamdani-shoulder':
        return (
          <g>
            <path d="M 4 74 L 32 36 C 58 26, 78 44, 100 54 C 122 44, 142 26, 168 36 L 196 74 L 166 96 L 152 78 C 134 62, 118 68, 100 72 C 82 68, 66 62, 48 78 L 34 96 Z" fill={secondary} />
            <path d="M 34 96 L 48 78 C 66 62, 82 68, 100 72 C 118 68, 134 62, 152 78 L 166 96" fill="none" stroke={accent} strokeWidth="2.5" />
          </g>
        );
      case 'diagonal-slash':
        return (
          <g>
            <polygon points="44,44 102,44 156,164 156,192 44,72" fill={secondary} opacity="0.88" />
            <polygon points="44,76 156,196 156,204 44,84" fill={accent} />
          </g>
        );
      default:
        return null;
    }
  };

  const renderCollar = () => {
    if (side === 'back') {
      return (
        <g>
          <path d="M 64 24 C 78 34, 122 34, 136 24 L 132 17 C 118 23, 82 23, 68 17 Z" fill={collar} stroke={isLight ? '#CBD5E1' : 'rgba(0,0,0,0.22)'} strokeWidth="0.8" />
          <path d="M 76 26 C 88 30, 112 30, 124 26" fill="none" stroke={trim} strokeWidth="2" />
        </g>
      );
    }

    if (jersey.collarStyle === 'polo') {
      return (
        <g>
          {/* Inner neck hollow */}
          <path d="M 74 22 C 86 38, 114 38, 126 22 C 114 17, 86 17, 74 22 Z" fill="#0F172A" opacity="0.52" />
          {/* Placket */}
          <rect x="95" y="34" width="10" height="34" rx="2" fill={collar} stroke={isLight ? '#CBD5E1' : 'rgba(0,0,0,0.22)'} strokeWidth="0.7" />
          <circle cx="100" cy="43" r="1.5" fill={accent} />
          <circle cx="100" cy="54" r="1.5" fill={accent} />
          {/* Folded collar wings */}
          <path d="M 62 24 L 74 20 L 96 42 L 72 48 Z" fill={collar} stroke={trim} strokeWidth="1.2" />
          <path d="M 138 24 L 126 20 L 104 42 L 128 48 Z" fill={collar} stroke={trim} strokeWidth="1.2" />
        </g>
      );
    }

    if (jersey.collarStyle === 'v-neck') {
      return (
        <g>
          <path d="M 72 22 L 100 58 L 128 22 C 115 17, 85 17, 72 22 Z" fill="#0F172A" opacity="0.5" />
          <path d="M 68 24 L 100 62 L 132 24" fill="none" stroke={collar} strokeWidth="7" strokeLinejoin="round" />
          <path d="M 70 24 L 100 59 L 130 24" fill="none" stroke={trim} strokeWidth="1.8" strokeLinejoin="round" />
        </g>
      );
    }

    if (jersey.collarStyle === 'mandarin') {
      return (
        <g>
          <path d="M 73 21 C 86 35, 114 35, 127 21 L 127 28 C 114 42, 86 42, 73 28 Z" fill={collar} stroke={trim} strokeWidth="1.2" />
          <path d="M 76 21 C 88 28, 112 28, 124 21 C 112 16, 88 16, 76 21 Z" fill="#0F172A" opacity="0.48" />
          <rect x="96.5" y="34" width="7" height="24" rx="1.5" fill={collar} />
          <circle cx="100" cy="40" r="1.4" fill={accent} />
        </g>
      );
    }

    // Crew neck
    return (
      <g>
        <path d="M 72 22 C 84 42, 116 42, 128 22 C 114 17, 86 17, 72 22 Z" fill="#0F172A" opacity="0.5" />
        <path d="M 69 23 C 83 45, 117 45, 131 23" fill="none" stroke={collar} strokeWidth="6.5" strokeLinecap="round" />
        <path d="M 70 23 C 84 42, 116 42, 130 23" fill="none" stroke={trim} strokeWidth="1.6" strokeLinecap="round" />
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 200 240"
      className={className}
      role="img"
      aria-label={`${jersey.titleEn} (${side} view)`}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={bodyPath} />
        </clipPath>
        <linearGradient id={shadeId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.22" />
          <stop offset="18%" stopColor="#000000" stopOpacity="0.03" />
          <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.08" />
          <stop offset="82%" stopColor="#000000" stopOpacity="0.03" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.24" />
        </linearGradient>
        <pattern id={meshId} width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="0.6" fill={isLight ? '#000000' : '#FFFFFF'} opacity="0.06" />
        </pattern>
      </defs>

      {/* Subtle grounded shadow */}
      <ellipse cx="100" cy="228" rx="52" ry="6" fill="#000000" opacity="0.18" />

      {/* Main clipped torso + sleeves */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="200" height="240" fill={primary} />
        {renderPattern()}
        <rect x="0" y="0" width="200" height="240" fill={`url(#${meshId})`} />
        <rect x="0" y="0" width="200" height="240" fill={`url(#${shadeId})`} />
        {/* Sleeve seam lines */}
        <path d="M 48 78 L 60 32" fill="none" stroke={isLight ? '#000000' : '#FFFFFF'} strokeWidth="0.8" opacity="0.16" />
        <path d="M 152 78 L 140 32" fill="none" stroke={isLight ? '#000000' : '#FFFFFF'} strokeWidth="0.8" opacity="0.16" />
        {/* Bottom stitched hem */}
        <line
          x1="48"
          y1="214"
          x2="152"
          y2="214"
          stroke={isLight ? '#334155' : '#FFFFFF'}
          strokeWidth="0.9"
          strokeDasharray="3 2"
          opacity="0.32"
        />
      </g>

      {/* Outer silhouette contour */}
      <path
        d={bodyPath}
        fill="none"
        stroke={isLight ? 'rgba(15,23,42,0.22)' : 'rgba(255,255,255,0.22)'}
        strokeWidth="1.4"
      />

      {/* Collar */}
      {renderCollar()}

      {/* Front details vs Back Name/Number */}
      {side === 'front' ? (
        <g>
          {/* Heritage Shield Crest (left chest) */}
          <g transform="translate(120, 62)">
            <path d="M 0 0 L 16 0 L 16 11 C 16 17, 11 21, 8 23 C 5 21, 0 17, 0 11 Z" fill="#064E3B" stroke={accent} strokeWidth="1.3" />
            <circle cx="8" cy="10" r="4.2" fill="#DC2626" />
            <circle cx="8" cy="10" r="1.6" fill={accent} />
          </g>

          {/* Small subtle year badge on opposite chest */}
          <g transform="translate(64, 66)">
            <rect x="0" y="0" width="24" height="11" rx="2" fill={isLight ? '#064E3B' : 'rgba(0,0,0,0.34)'} stroke={accent} strokeWidth="0.7" />
            <text
              x="12"
              y="8"
              textAnchor="middle"
              fill={accent}
              fontSize="6.5"
              fontWeight="800"
              letterSpacing="0.4"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              {jersey.year}
            </text>
          </g>

          {/* Bold archival chest wordmark */}
          <text
            x="100"
            y={jersey.pattern === 'classic-band' ? '109' : jersey.pattern === 'chevron' ? '106' : '116'}
            textAnchor="middle"
            fill={jersey.pattern === 'classic-band' || jersey.pattern === 'chevron' ? '#FFFFFF' : text}
            fontSize="12.5"
            fontWeight="900"
            letterSpacing="1.6"
            fontFamily="system-ui, -apple-system, sans-serif"
            style={{
              textShadow: isLight ? 'none' : '0 1px 2px rgba(0,0,0,0.38)',
            }}
          >
            {chestWordmark}
          </text>
        </g>
      ) : (
        <g>
          {/* Back Player Name */}
          <text
            x="100"
            y="76"
            textAnchor="middle"
            fill={text}
            fontSize={jersey.sampleName.length > 9 ? '10.5' : '12'}
            fontWeight="900"
            letterSpacing="1.4"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            {jersey.sampleName}
          </text>
          {/* Back Oversized Squad Number */}
          <text
            x="100"
            y="148"
            textAnchor="middle"
            fill={text}
            stroke={jersey.pattern === 'polo-white' || jersey.pattern === 'piped-white' ? accent : secondary}
            strokeWidth="1.2"
            fontSize="62"
            fontWeight="900"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            {jersey.sampleNumber}
          </text>
        </g>
      )}
    </svg>
  );
};

export default JerseySvg;
