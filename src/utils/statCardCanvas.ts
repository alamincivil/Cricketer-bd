import {
  Language,
  formatDecimal,
  formatNumber,
  getLocalizedPlayerName,
  localizeStatFigure,
  translateCaptainName,
  translateDistrict,
  translateDivision,
  translateFormat,
  translateRole,
  translations,
} from '../i18n/translations';
import {
  compareBestBowling,
  compareHighScores,
  computeCareerDeeperStats,
  getPlayerDivision,
  getPlayerRoleCategory,
} from '../services/players';
import { Player, PlayerDivision } from '../types/player';
import { HistoricMatch } from '../data/historicMatches';

export type StatCardAspect = 'landscape' | 'square' | 'poster';
export type PlayerCardScope = 'Career' | 'Test' | 'ODI' | 'T20I';
export type ComparisonCardFormat = 'All' | 'Test' | 'ODI' | 'T20I';
export type DreamXiPosterMode = 'all-time' | 'odi' | 't20i' | 'women';

export interface GeneratedStatCard {
  blob: Blob;
  dataUrl: string;
  width: number;
  height: number;
}

const FONT_STACK = `'Plus Jakarta Sans', 'Hind Siliguri', 'Noto Sans Bengali', system-ui, -apple-system, sans-serif`;

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

async function loadCorsSafeImage(url?: string): Promise<HTMLImageElement | null> {
  if (!url || !url.trim()) return null;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    let settled = false;

    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, 3000);

    img.onload = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(img);
      }
    };
    img.onerror = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(null);
      }
    };

    img.src = url;
  });
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter((n) => n.length > 0)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function drawAvatarCircle(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  name: string,
  division: PlayerDivision,
  cx: number,
  cy: number,
  radius: number,
  ringColor: string
) {
  ctx.save();
  // Outer ring
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
  ctx.fillStyle = ringColor;
  ctx.fill();

  // Clip circle
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    // Cover-crop biased slightly upward for portraits
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxSize = radius * 2;
    let drawW = boxSize;
    let drawH = boxSize;
    let drawX = cx - radius;
    let drawY = cy - radius;

    if (imgRatio > 1) {
      drawW = boxSize * imgRatio;
      drawX = cx - drawW / 2;
    } else {
      drawH = boxSize / imgRatio;
      drawY = cy - radius - (drawH - boxSize) * 0.2;
    }
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  } else {
    const grad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
    if (division === 'women') {
      grad.addColorStop(0, '#B91C1C');
      grad.addColorStop(1, '#7F1D1D');
    } else if (division === 'domestic') {
      grad.addColorStop(0, '#1E293B');
      grad.addColorStop(1, '#0F172A');
    } else {
      grad.addColorStop(0, '#006A4E');
      grad.addColorStop(1, '#003D2D');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    // Subtle stumps silhouette
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    const stumpW = radius * 0.11;
    const stumpH = radius * 1.05;
    ctx.fillRect(cx - radius * 0.35, cy - stumpH * 0.5, stumpW, stumpH);
    ctx.fillRect(cx - stumpW / 2, cy - stumpH * 0.55, stumpW, stumpH * 1.05);
    ctx.fillRect(cx + radius * 0.24, cy - stumpH * 0.5, stumpW, stumpH);

    // Initials
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(radius * 0.72)}px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getInitials(name) || 'BD', cx, cy + 2);
  }

  ctx.restore();
}

function fitTextToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

function drawBackgroundAtmosphere(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#03251B');
  bg.addColorStop(0.55, '#043829');
  bg.addColorStop(1, '#071B15');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle stadium radial highlight
  const radial = ctx.createRadialGradient(
    width * 0.85,
    height * 0.15,
    20,
    width * 0.85,
    height * 0.15,
    width * 0.6
  );
  radial.addColorStop(0, 'rgba(250, 204, 21, 0.12)');
  radial.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural cricket ring lines
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(width * 0.88, height * 0.2, width * 0.28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(width * 0.88, height * 0.2, width * 0.19, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Top tricolor accent line
  ctx.fillStyle = '#F42A41';
  ctx.fillRect(0, 0, width * 0.35, 6);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(width * 0.35, 0, width * 0.65, 6);
}

async function canvasToGeneratedCard(canvas: HTMLCanvasElement): Promise<GeneratedStatCard> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('Failed to export PNG blob'));
    }, 'image/png');
  });
  const dataUrl = canvas.toDataURL('image/png');
  return {
    blob,
    dataUrl,
    width: canvas.width,
    height: canvas.height,
  };
}

export async function generatePlayerStatCardPng(params: {
  player: Player;
  lang: Language;
  scope: PlayerCardScope;
  aspect: StatCardAspect;
}): Promise<GeneratedStatCard> {
  const { player, lang, scope, aspect } = params;
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available fonts
    }
  }

  const width = aspect === 'landscape' ? 1200 : 1080;
  const height = aspect === 'landscape' ? 630 : 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const tr = translations[lang];
  const division = getPlayerDivision(player);
  const avatarImg = await loadCorsSafeImage(player.imageUrl);
  const agg = computeCareerDeeperStats(
    player.statsSummary,
    scope === 'Career' ? undefined : scope
  );

  drawBackgroundAtmosphere(ctx, width, height);

  const pad = aspect === 'landscape' ? 54 : 56;
  const displayName =
    lang === 'bn' ? translateCaptainName(player.knownAs, 'bn', player.id) : player.knownAs;
  const roleLabel = translateRole(player.role, lang);
  const divisionLabel = translateDivision(division, lang);
  const districtLabel = player.district ? translateDistrict(player.district, lang) : '';
  const scopeLabel =
    scope === 'Career' ? tr.statCard.careerScope : translateFormat(scope, lang);

  // Header Brand & Scope
  ctx.fillStyle = '#FACC15';
  ctx.font = `800 18px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CRICKETER.BD', pad, pad + 10);

  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.font = `700 15px ${FONT_STACK}`;
  ctx.textAlign = 'right';
  ctx.fillText(
    `${scopeLabel.toUpperCase()} · ${divisionLabel.toUpperCase()}`,
    width - pad,
    pad + 10
  );

  // Divider below header
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, pad + 34);
  ctx.lineTo(width - pad, pad + 34);
  ctx.stroke();

  // Player Identity Block
  const avatarRadius = aspect === 'landscape' ? 76 : 92;
  const avatarCx = pad + avatarRadius;
  const avatarCy = aspect === 'landscape' ? pad + 132 : pad + 150;
  drawAvatarCircle(
    ctx,
    avatarImg,
    player.fullName,
    division,
    avatarCx,
    avatarCy,
    avatarRadius,
    'rgba(250, 204, 21, 0.85)'
  );

  const textX = avatarCx + avatarRadius + 32;
  const maxTextW = width - textX - pad;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${aspect === 'landscape' ? 46 : 48}px ${FONT_STACK}`;
  ctx.fillText(fitTextToWidth(ctx, displayName, maxTextW), textX, avatarCy - 56);

  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.font = `600 18px ${FONT_STACK}`;
  const fullNameLine =
    displayName !== player.fullName ? player.fullName : `${roleLabel}`;
  ctx.fillText(fitTextToWidth(ctx, fullNameLine, maxTextW), textX, avatarCy + 2);

  ctx.fillStyle = '#FACC15';
  ctx.font = `700 17px ${FONT_STACK}`;
  const metaItems = [roleLabel];
  if (districtLabel) metaItems.push(districtLabel);
  if (player.formats.length > 0) {
    metaItems.push(player.formats.map((f) => translateFormat(f, lang)).join(' / '));
  }
  ctx.fillText(fitTextToWidth(ctx, metaItems.join(' · '), maxTextW), textX, avatarCy + 34);

  // Stats Grid
  const hasStats = agg.matches > 0 || agg.runs > 0 || agg.wickets > 0;
  const statTiles = [
    { label: tr.common.matches, value: formatNumber(agg.matches, lang), accent: false },
    { label: tr.common.runs, value: formatNumber(agg.runs, lang), accent: agg.runs >= 1000 },
    {
      label: tr.common.battingAvg,
      value: agg.battingAvg !== null ? formatDecimal(agg.battingAvg, lang, 2) : '—',
      accent: false,
    },
    {
      label: tr.common.strikeRate,
      value: agg.strikeRate !== null ? formatDecimal(agg.strikeRate, lang, 2) : '—',
      accent: false,
    },
    {
      label: tr.common.highScore,
      value: localizeStatFigure(agg.highScore, lang),
      accent: false,
    },
    {
      label: tr.common.hundredsFifties,
      value: agg.runs > 0 ? `${formatNumber(agg.hundreds, lang)}/${formatNumber(agg.fifties, lang)}` : '—',
      accent: agg.hundreds > 0,
    },
    { label: tr.common.wickets, value: formatNumber(agg.wickets, lang), accent: agg.wickets >= 50 },
    {
      label: tr.common.economy,
      value: agg.economy !== null ? formatDecimal(agg.economy, lang, 2) : '—',
      accent: false,
    },
    {
      label: tr.common.bestBowling,
      value: localizeStatFigure(agg.bestBowling, lang),
      accent: false,
    },
    {
      label: tr.common.fiveWickets,
      value: agg.wickets > 0 ? formatNumber(agg.fiveWickets, lang) : '—',
      accent: agg.fiveWickets > 0,
    },
  ];

  const gridTop = aspect === 'landscape' ? 300 : 350;
  const cols = aspect === 'landscape' ? 5 : 2;
  const rows = Math.ceil(statTiles.length / cols);
  const gap = 14;
  const gridHeight = height - gridTop - 88;
  const tileW = (width - pad * 2 - gap * (cols - 1)) / cols;
  const tileH = Math.min(120, (gridHeight - gap * (rows - 1)) / rows);

  if (hasStats) {
    statTiles.forEach((tile, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = pad + col * (tileW + gap);
      const y = gridTop + row * (tileH + gap);

      roundRectPath(ctx, x, y, tileW, tileH, 14);
      ctx.fillStyle = tile.accent ? 'rgba(250, 204, 21, 0.12)' : 'rgba(255, 255, 255, 0.06)';
      ctx.fill();
      ctx.strokeStyle = tile.accent ? 'rgba(250, 204, 21, 0.45)' : 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.font = `700 13px ${FONT_STACK}`;
      ctx.fillText(fitTextToWidth(ctx, tile.label.toUpperCase(), tileW - 28), x + 16, y + 16);

      ctx.fillStyle = tile.accent ? '#FACC15' : '#FFFFFF';
      ctx.font = `900 ${aspect === 'landscape' ? 30 : 32}px ${FONT_STACK}`;
      ctx.fillText(fitTextToWidth(ctx, tile.value, tileW - 28), x + 16, y + (tileH > 95 ? 46 : 42));
    });
  } else {
    roundRectPath(ctx, pad, gridTop, width - pad * 2, 160, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 22px ${FONT_STACK}`;
    ctx.fillText(tr.statCard.noCapsYet, width / 2, gridTop + 56);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = `500 16px ${FONT_STACK}`;
    ctx.fillText(tr.playerDetail.noIntlCapsSummary, width / 2, gridTop + 100);
  }

  // Footer
  const footerY = height - 42;
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, footerY - 22);
  ctx.lineTo(width - pad, footerY - 22);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = `600 14px ${FONT_STACK}`;
  ctx.fillText(`cricketer.bd/players/${player.id}`, pad, footerY);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText(tr.statCard.cardTagline, width - pad, footerY);

  return canvasToGeneratedCard(canvas);
}

export interface ComparisonCardStatsInput {
  matches: number;
  runs: number;
  battingAvg: number | null;
  strikeRate: number | null;
  highScore: string | null;
  hundreds: number;
  fifties: number;
  wickets: number;
  economy: number | null;
  fiveWickets: number;
  bestBowling: string | null;
}

export async function generateComparisonStatCardPng(params: {
  playerA: Player;
  playerB: Player;
  statsA: ComparisonCardStatsInput | null;
  statsB: ComparisonCardStatsInput | null;
  scorecard: { scoreA: number; scoreB: number; ties: number } | null;
  format: ComparisonCardFormat;
  lang: Language;
  aspect: StatCardAspect;
}): Promise<GeneratedStatCard> {
  const { playerA, playerB, statsA, statsB, scorecard, format, lang, aspect } = params;

  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with loaded fonts
    }
  }

  const width = aspect === 'landscape' ? 1200 : 1080;
  const height = aspect === 'landscape' ? 630 : 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const tr = translations[lang];
  const [imgA, imgB] = await Promise.all([
    loadCorsSafeImage(playerA.imageUrl),
    loadCorsSafeImage(playerB.imageUrl),
  ]);

  // Dark stadium split background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#042A20');
  bg.addColorStop(0.5, '#0F172A');
  bg.addColorStop(1, '#3B0D14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Top split accent bar
  ctx.fillStyle = '#006A4E';
  ctx.fillRect(0, 0, width / 2, 7);
  ctx.fillStyle = '#F42A41';
  ctx.fillRect(width / 2, 0, width / 2, 7);

  const pad = 48;

  // Header
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FACC15';
  ctx.font = `800 17px ${FONT_STACK}`;
  ctx.fillText('CRICKETER.BD', pad, 36);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 16px ${FONT_STACK}`;
  ctx.fillText(
    `${tr.statCard.headToHeadBadge} · ${translateFormat(format, lang).toUpperCase()}`,
    width / 2,
    36
  );

  if (scorecard) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 16px ${FONT_STACK}`;
    const tiePart =
      scorecard.ties > 0
        ? ` (${formatNumber(scorecard.ties, lang)} ${tr.statCard.tiedSummary})`
        : '';
    ctx.fillText(
      `${formatNumber(scorecard.scoreA, lang)} – ${formatNumber(scorecard.scoreB, lang)}${tiePart}`,
      width - pad,
      36
    );
  }

  // Player A & Player B Identity Header
  const avatarR = aspect === 'landscape' ? 46 : 56;
  const headerY = aspect === 'landscape' ? 114 : 134;

  const nameA =
    lang === 'bn' ? translateCaptainName(playerA.knownAs, 'bn', playerA.id) : playerA.knownAs;
  const nameB =
    lang === 'bn' ? translateCaptainName(playerB.knownAs, 'bn', playerB.id) : playerB.knownAs;

  // Left: Player A
  drawAvatarCircle(
    ctx,
    imgA,
    playerA.fullName,
    getPlayerDivision(playerA),
    pad + avatarR,
    headerY,
    avatarR,
    '#10B981'
  );
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${aspect === 'landscape' ? 28 : 30}px ${FONT_STACK}`;
  ctx.fillText(
    fitTextToWidth(ctx, nameA, width / 2 - pad - avatarR * 2 - 56),
    pad + avatarR * 2 + 18,
    headerY - 26
  );
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = `600 14px ${FONT_STACK}`;
  ctx.fillText(
    fitTextToWidth(ctx, translateRole(playerA.role, lang), width / 2 - pad - avatarR * 2 - 56),
    pad + avatarR * 2 + 18,
    headerY + 12
  );

  // Center VS
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.font = `900 22px ${FONT_STACK}`;
  ctx.fillText('VS', width / 2, headerY);

  // Right: Player B
  drawAvatarCircle(
    ctx,
    imgB,
    playerB.fullName,
    getPlayerDivision(playerB),
    width - pad - avatarR,
    headerY,
    avatarR,
    '#F42A41'
  );
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${aspect === 'landscape' ? 28 : 30}px ${FONT_STACK}`;
  ctx.fillText(
    fitTextToWidth(ctx, nameB, width / 2 - pad - avatarR * 2 - 56),
    width - pad - avatarR * 2 - 18,
    headerY - 26
  );
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = `600 14px ${FONT_STACK}`;
  ctx.fillText(
    fitTextToWidth(ctx, translateRole(playerB.role, lang), width / 2 - pad - avatarR * 2 - 56),
    width - pad - avatarR * 2 - 18,
    headerY + 12
  );

  // Comparison Rows
  interface CompareRowDef {
    label: string;
    valA: string;
    valB: string;
    winner: 'A' | 'B' | 'tie' | 'zero';
  }

  const fmtNum = (n: number | null | undefined) =>
    n !== null && n !== undefined ? formatNumber(n, lang) : '—';
  const fmtDec = (n: number | null | undefined) =>
    n !== null && n !== undefined ? formatDecimal(n, lang, 2) : '—';

  const compareNumeric = (
    a: number | null | undefined,
    b: number | null | undefined,
    lowerBetter = false
  ): 'A' | 'B' | 'tie' | 'zero' => {
    if ((a === null || a === undefined) && (b === null || b === undefined)) return 'zero';
    if (a !== null && a !== undefined && (b === null || b === undefined)) return a > 0 ? 'A' : 'zero';
    if ((a === null || a === undefined) && b !== null && b !== undefined) return b > 0 ? 'B' : 'zero';
    const va = a as number;
    const vb = b as number;
    if (va === 0 && vb === 0) return 'zero';
    if (Math.abs(va - vb) < 0.001) return 'tie';
    return lowerBetter ? (va < vb ? 'A' : 'B') : (va > vb ? 'A' : 'B');
  };

  const rows: CompareRowDef[] = [
    {
      label: tr.common.matches,
      valA: fmtNum(statsA?.matches),
      valB: fmtNum(statsB?.matches),
      winner: compareNumeric(statsA?.matches, statsB?.matches),
    },
    {
      label: tr.common.runs,
      valA: fmtNum(statsA?.runs),
      valB: fmtNum(statsB?.runs),
      winner: compareNumeric(statsA?.runs, statsB?.runs),
    },
    {
      label: tr.common.battingAvg,
      valA: fmtDec(statsA?.battingAvg),
      valB: fmtDec(statsB?.battingAvg),
      winner: compareNumeric(statsA?.battingAvg, statsB?.battingAvg),
    },
    {
      label: tr.common.strikeRate,
      valA: fmtDec(statsA?.strikeRate),
      valB: fmtDec(statsB?.strikeRate),
      winner: compareNumeric(statsA?.strikeRate, statsB?.strikeRate),
    },
    {
      label: tr.common.highScore,
      valA: localizeStatFigure(statsA?.highScore, lang),
      valB: localizeStatFigure(statsB?.highScore, lang),
      winner:
        !statsA?.highScore && !statsB?.highScore
          ? 'zero'
          : (compareHighScores(statsA?.highScore, statsB?.highScore) ?? 'zero'),
    },
    {
      label: tr.common.hundreds,
      valA: fmtNum(statsA?.hundreds),
      valB: fmtNum(statsB?.hundreds),
      winner: compareNumeric(statsA?.hundreds, statsB?.hundreds),
    },
    {
      label: tr.common.wickets,
      valA: fmtNum(statsA?.wickets),
      valB: fmtNum(statsB?.wickets),
      winner: compareNumeric(statsA?.wickets, statsB?.wickets),
    },
    {
      label: tr.common.economy,
      valA: fmtDec(statsA?.economy),
      valB: fmtDec(statsB?.economy),
      winner: compareNumeric(statsA?.economy, statsB?.economy, true),
    },
    {
      label: tr.common.bestBowling,
      valA: localizeStatFigure(statsA?.bestBowling, lang),
      valB: localizeStatFigure(statsB?.bestBowling, lang),
      winner:
        !statsA?.bestBowling && !statsB?.bestBowling
          ? 'zero'
          : (compareBestBowling(statsA?.bestBowling, statsB?.bestBowling) ?? 'zero'),
    },
  ];

  const displayRows = aspect === 'landscape' ? rows.slice(0, 7) : rows;
  const tableTop = aspect === 'landscape' ? 196 : 230;
  const tableBottom = height - 74;
  const rowGap = aspect === 'landscape' ? 8 : 12;
  const rowH = (tableBottom - tableTop - rowGap * (displayRows.length - 1)) / displayRows.length;

  displayRows.forEach((row, idx) => {
    const y = tableTop + idx * (rowH + rowGap);
    roundRectPath(ctx, pad, y, width - pad * 2, rowH, 10);
    ctx.fillStyle = idx % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.035)';
    ctx.fill();

    const midY = y + rowH / 2;
    ctx.textBaseline = 'middle';

    // Value A
    ctx.textAlign = 'left';
    ctx.fillStyle =
      row.winner === 'A' ? '#34D399' : row.winner === 'tie' ? '#FACC15' : 'rgba(255,255,255,0.75)';
    ctx.font = `900 ${aspect === 'landscape' ? 22 : 26}px ${FONT_STACK}`;
    ctx.fillText(`${row.winner === 'A' ? '★ ' : ''}${row.valA}`, pad + 22, midY);

    // Label center
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = `700 ${aspect === 'landscape' ? 14 : 16}px ${FONT_STACK}`;
    ctx.fillText(row.label.toUpperCase(), width / 2, midY);

    // Value B
    ctx.textAlign = 'right';
    ctx.fillStyle =
      row.winner === 'B' ? '#FB7185' : row.winner === 'tie' ? '#FACC15' : 'rgba(255,255,255,0.75)';
    ctx.font = `900 ${aspect === 'landscape' ? 22 : 26}px ${FONT_STACK}`;
    ctx.fillText(`${row.valB}${row.winner === 'B' ? ' ★' : ''}`, width - pad - 22, midY);
  });

  // Footer
  const footerY = height - 36;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = `600 13px ${FONT_STACK}`;
  ctx.fillText(
    `cricketer.bd/compare?a=${playerA.id}&b=${playerB.id}&f=${format}`,
    pad,
    footerY
  );

  ctx.textAlign = 'right';
  ctx.fillText(tr.statCard.cardTagline, width - pad, footerY);

  return canvasToGeneratedCard(canvas);
}

export interface DreamXiPosterTotals {
  runs: number;
  wickets: number;
  hundreds: number;
  fiveWickets: number;
}

export interface DreamXiPosterInput {
  players: Player[];
  mode: DreamXiPosterMode;
  squadName: string;
  captainId: string | null;
  viceCaptainId: string | null;
  totals: DreamXiPosterTotals;
  lang: Language;
  aspect: 'poster' | 'landscape';
}

type PitchRoleBucket = 'bat' | 'wk' | 'ar' | 'bowl';

interface PitchNodeItem {
  player: Player;
  slotNumber: number;
  bucket: PitchRoleBucket;
}

function classifyPitchBucket(player: Player): PitchRoleBucket {
  const cat = getPlayerRoleCategory(player.role);
  if (cat === 'Wicketkeeper Batsman') return 'wk';
  if (cat === 'All-rounder') return 'ar';
  if (cat === 'Bowler') return 'bowl';
  return 'bat';
}

function chunkItems(items: PitchNodeItem[], maxPerRow: number): PitchNodeItem[][] {
  if (items.length === 0) return [];
  if (items.length <= maxPerRow) return [items];
  const rowCount = Math.ceil(items.length / maxPerRow);
  const rows: PitchNodeItem[][] = [];
  let cursor = 0;
  for (let i = 0; i < rowCount; i += 1) {
    const remaining = items.length - cursor;
    const rowsLeft = rowCount - i;
    const take = Math.ceil(remaining / rowsLeft);
    rows.push(items.slice(cursor, cursor + take));
    cursor += take;
  }
  return rows;
}

function buildPitchRows(players: Player[]): PitchNodeItem[][] {
  const annotated: PitchNodeItem[] = players.slice(0, 11).map((player, idx) => ({
    player,
    slotNumber: idx + 1,
    bucket: classifyPitchBucket(player),
  }));

  const batters = annotated.filter((n) => n.bucket === 'bat');
  const wks = annotated.filter((n) => n.bucket === 'wk');
  const ars = annotated.filter((n) => n.bucket === 'ar');
  const bowlers = annotated.filter((n) => n.bucket === 'bowl');

  const middleCombined = [...wks, ...ars];

  // Ideal symmetric 3-row formation when each tier fits cleanly (e.g. 4 BAT, 1 WK + 2 AR, 4 BOWL)
  if (
    batters.length > 0 &&
    batters.length <= 4 &&
    middleCombined.length > 0 &&
    middleCombined.length <= 4 &&
    bowlers.length > 0 &&
    bowlers.length <= 4
  ) {
    return [batters, middleCombined, bowlers];
  }

  // Otherwise keep natural role order while guaranteeing max 4 players per row and at most 4 rows
  const ordered = [...batters, ...wks, ...ars, ...bowlers];
  if (ordered.length <= 4) return [ordered];
  if (ordered.length <= 8) return chunkItems(ordered, 4);

  const tentativeRows = [
    ...chunkItems(batters, 4),
    ...chunkItems(middleCombined, 4),
    ...chunkItems(bowlers, 4),
  ].filter((r) => r.length > 0);

  if (tentativeRows.length <= 4) {
    return tentativeRows;
  }

  return chunkItems(ordered, 4);
}

function drawCricketPitchOval(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rx = w / 2 - 8;
  const ry = h / 2 - 8;

  ctx.save();

  // Subtle outer stadium bowl ring
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx + 7, ry + 7, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Main oval turf fill
  const turfGrad = ctx.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.12, cx, cy, Math.max(rx, ry));
  turfGrad.addColorStop(0, '#136B4A');
  turfGrad.addColorStop(0.58, '#0B4B34');
  turfGrad.addColorStop(1, '#063222');

  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = turfGrad;
  ctx.fill();

  // Clip inside oval for mowing bands and pitch markings
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();

  const stripeCount = 13;
  const stripeW = w / stripeCount;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.042)';
  for (let i = 0; i < stripeCount; i += 2) {
    ctx.fillRect(x + i * stripeW, y, stripeW, h);
  }

  // Concentric pitch ring glow
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.56, ry * 0.56, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([7, 7]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Central 22-yard clay pitch strip (subtle translucent tone so player cards stay legible)
  const pitchW = Math.max(30, Math.min(44, w * 0.045));
  const pitchH = Math.max(108, Math.min(180, h * 0.22));
  roundRectPath(ctx, cx - pitchW / 2, cy - pitchH / 2, pitchW, pitchH, 5);
  ctx.fillStyle = 'rgba(222, 202, 155, 0.26)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Popping creases
  const creaseInset = pitchH * 0.14;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - pitchW * 0.44, cy - pitchH / 2 + creaseInset);
  ctx.lineTo(cx + pitchW * 0.44, cy - pitchH / 2 + creaseInset);
  ctx.moveTo(cx - pitchW * 0.44, cy + pitchH / 2 - creaseInset);
  ctx.lineTo(cx + pitchW * 0.44, cy + pitchH / 2 - creaseInset);
  ctx.stroke();

  ctx.restore();

  // Boundary rope stroke
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.restore();
}

function getCompactPlayerPitchStat(
  player: Player,
  mode: DreamXiPosterMode,
  lang: Language
): string {
  const format = mode === 'odi' ? 'ODI' : mode === 't20i' ? 'T20I' : undefined;
  const agg = computeCareerDeeperStats(player.statsSummary, format);
  const tr = translations[lang];
  const bucket = classifyPitchBucket(player);

  if (bucket === 'bowl') {
    if (agg.wickets > 0) {
      return `${formatNumber(agg.wickets, lang)} ${tr.home.wktsShort}`;
    }
    return `${formatNumber(agg.matches, lang)} ${tr.common.matches}`;
  }
  if (bucket === 'ar') {
    if (agg.runs > 0 && agg.wickets > 0) {
      return `${formatNumber(agg.runs, lang)} · ${formatNumber(agg.wickets, lang)} ${tr.home.wktsShort}`;
    }
    return `${formatNumber(agg.runs, lang)} ${tr.home.runsShort}`;
  }
  if (agg.runs > 0) {
    return `${formatNumber(agg.runs, lang)} ${tr.home.runsShort}`;
  }
  return `${formatNumber(agg.matches, lang)} ${tr.common.matches}`;
}

function drawPitchPlayerNode(params: {
  ctx: CanvasRenderingContext2D;
  node: PitchNodeItem;
  img: HTMLImageElement | null;
  cx: number;
  cy: number;
  avatarR: number;
  plateW: number;
  plateH: number;
  isCaptain: boolean;
  isViceCaptain: boolean;
  mode: DreamXiPosterMode;
  lang: Language;
  compact: boolean;
}) {
  const {
    ctx,
    node,
    img,
    cx,
    cy,
    avatarR,
    plateW,
    plateH,
    isCaptain,
    isViceCaptain,
    mode,
    lang,
    compact,
  } = params;
  const tr = translations[lang];
  const isWk = node.bucket === 'wk';

  const ringColor = isCaptain
    ? '#FACC15'
    : isViceCaptain
      ? '#FB923C'
      : isWk
        ? '#34D399'
        : 'rgba(255, 255, 255, 0.85)';

  // Subtle drop shadow under avatar
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy + 4, avatarR + 4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.fill();
  ctx.restore();

  drawAvatarCircle(
    ctx,
    img,
    node.player.fullName,
    getPlayerDivision(node.player),
    cx,
    cy,
    avatarR,
    ringColor
  );

  // Top-left batting-order slot badge
  const orderR = compact ? 11 : 14;
  const orderX = cx - avatarR * 0.78;
  const orderY = cy - avatarR * 0.72;
  ctx.save();
  ctx.beginPath();
  ctx.arc(orderX, orderY, orderR, 0, Math.PI * 2);
  ctx.fillStyle = '#041F17';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${compact ? 11 : 13}px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(formatNumber(node.slotNumber, lang), orderX, orderY + 0.5);
  ctx.restore();

  // Top-right Captain / Vice-Captain / WK badge
  if (isCaptain || isViceCaptain || isWk) {
    const badgeText = isCaptain
      ? tr.dreamXI.captainShort
      : isViceCaptain
        ? tr.dreamXI.viceCaptainShort
        : tr.dreamXI.posterRoleWk;
    const badgeBg = isCaptain ? '#FACC15' : isViceCaptain ? '#F97316' : '#10B981';
    const badgeFg = isCaptain ? '#041F17' : '#FFFFFF';
    const badgeH = compact ? 20 : 25;
    ctx.save();
    ctx.font = `900 ${compact ? 10 : 12}px ${FONT_STACK}`;
    const textW = ctx.measureText(badgeText).width;
    const badgeW = Math.max(badgeH, textW + (compact ? 11 : 14));
    const bx = cx + avatarR * 0.45;
    const by = cy - avatarR * 0.96;

    roundRectPath(ctx, bx, by, badgeW, badgeH, badgeH / 2);
    ctx.fillStyle = badgeBg;
    ctx.fill();
    ctx.strokeStyle = '#041F17';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = badgeFg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, bx + badgeW / 2, by + badgeH / 2 + 0.5);
    ctx.restore();
  }

  // Nameplate below avatar
  const plateX = cx - plateW / 2;
  const plateY = cy + avatarR + (compact ? 6 : 8);

  ctx.save();
  roundRectPath(ctx, plateX, plateY, plateW, plateH, compact ? 9 : 11);
  ctx.fillStyle = 'rgba(3, 20, 15, 0.92)';
  ctx.fill();
  ctx.strokeStyle = isCaptain
    ? 'rgba(250, 204, 21, 0.72)'
    : isViceCaptain
      ? 'rgba(251, 146, 60, 0.65)'
      : 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = isCaptain || isViceCaptain ? 1.5 : 1;
  ctx.stroke();

  const displayName = getLocalizedPlayerName(node.player, lang, 'short');
  const statLine = getCompactPlayerPitchStat(node.player, mode, lang);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${compact ? 13 : 16}px ${FONT_STACK}`;
  ctx.fillText(
    fitTextToWidth(ctx, displayName, plateW - 14),
    cx,
    plateY + plateH * (compact ? 0.35 : 0.34)
  );

  ctx.fillStyle = isCaptain ? '#FACC15' : '#6EE7B7';
  ctx.font = `700 ${compact ? 11 : 13}px ${FONT_STACK}`;
  ctx.fillText(
    fitTextToWidth(ctx, statLine, plateW - 14),
    cx,
    plateY + plateH * (compact ? 0.74 : 0.73)
  );
  ctx.restore();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(fitTextToWidth(ctx, current, maxWidth));
  }
  if (lines.length === 0) {
    lines.push(fitTextToWidth(ctx, text, maxWidth));
  }
  return lines;
}

export async function generateDreamXiPosterPng(
  params: DreamXiPosterInput
): Promise<GeneratedStatCard> {
  const { players, mode, squadName, captainId, viceCaptainId, totals, lang, aspect } = params;

  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available fonts
    }
  }

  const isPoster = aspect === 'poster';
  const width = isPoster ? 1080 : 1200;
  const height = isPoster ? 1350 : 630;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const tr = translations[lang];

  // Preload up to 11 portraits in parallel (CORS-safe with monogram fallback)
  const clampedPlayers = players.slice(0, 11);
  const loadedImages = await Promise.all(
    clampedPlayers.map((p) => loadCorsSafeImage(p.imageUrl))
  );
  const imageById = new Map<string, HTMLImageElement | null>();
  clampedPlayers.forEach((p, idx) => imageById.set(p.id, loadedImages[idx]));

  drawBackgroundAtmosphere(ctx, width, height);

  const modeLabel =
    mode === 'odi'
      ? tr.dreamXI.modeOdi
      : mode === 't20i'
        ? tr.dreamXI.modeT20i
        : mode === 'women'
          ? tr.dreamXI.modeWomen
          : tr.dreamXI.modeAllTime;

  const roleCounts = { bat: 0, wk: 0, ar: 0, bowl: 0 };
  clampedPlayers.forEach((p) => {
    roleCounts[classifyPitchBucket(p)] += 1;
  });
  const roleSummaryLine = [
    `${formatNumber(roleCounts.bat, lang)} ${tr.dreamXI.posterRoleBat}`,
    `${formatNumber(roleCounts.wk, lang)} ${tr.dreamXI.posterRoleWk}`,
    `${formatNumber(roleCounts.ar, lang)} ${tr.dreamXI.posterRoleAr}`,
    `${formatNumber(roleCounts.bowl, lang)} ${tr.dreamXI.posterRoleBowl}`,
  ].join(' · ');

  const captainPlayer = clampedPlayers.find((p) => p.id === captainId) || null;
  const viceCaptainPlayer = clampedPlayers.find((p) => p.id === viceCaptainId) || null;

  const pitchRows = buildPitchRows(clampedPlayers);

  const statTiles = [
    { label: tr.dreamXI.combinedRuns, value: formatNumber(totals.runs, lang), accent: true },
    { label: tr.dreamXI.combinedWickets, value: formatNumber(totals.wickets, lang), accent: false },
    { label: tr.dreamXI.combinedHundreds, value: formatNumber(totals.hundreds, lang), accent: false },
    { label: tr.dreamXI.combinedFiveWi, value: formatNumber(totals.fiveWickets, lang), accent: false },
  ];

  if (isPoster) {
    const pad = 48;

    // Header bar
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 18px ${FONT_STACK}`;
    ctx.fillText('CRICKETER.BD', pad, 44);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = `700 15px ${FONT_STACK}`;
    ctx.fillText(
      `${tr.dreamXI.posterBadge} · ${modeLabel.toUpperCase()}`,
      width - pad,
      44
    );

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, 68);
    ctx.lineTo(width - pad, 68);
    ctx.stroke();

    // Squad Title & Leadership Subline
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 40px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, squadName, width - pad * 2), width / 2, 84);

    const subParts: string[] = [roleSummaryLine];
    if (captainPlayer) {
      subParts.push(
        `${tr.dreamXI.captainShort}: ${getLocalizedPlayerName(captainPlayer, lang, 'short')}`
      );
    }
    if (viceCaptainPlayer) {
      subParts.push(
        `${tr.dreamXI.viceCaptainShort}: ${getLocalizedPlayerName(viceCaptainPlayer, lang, 'short')}`
      );
    }
    ctx.fillStyle = '#FACC15';
    ctx.font = `700 16px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, subParts.join('  ·  '), width - pad * 2), width / 2, 138);

    // Pitch Oval Canvas Area
    const pitchX = pad;
    const pitchY = 176;
    const pitchW = width - pad * 2;
    const pitchH = 900;
    drawCricketPitchOval(ctx, pitchX, pitchY, pitchW, pitchH);

    // Place rows of players cleanly inside the oval
    const rowCount = Math.max(1, pitchRows.length);
    const avatarR = rowCount >= 4 ? 42 : 48;
    const plateH = rowCount >= 4 ? 48 : 52;
    const innerTop = pitchY + (rowCount >= 4 ? 86 : 112);
    const innerBottom = pitchY + pitchH - (rowCount >= 4 ? 96 : 122);
    const stepY = rowCount > 1 ? (innerBottom - innerTop) / (rowCount - 1) : 0;

    pitchRows.forEach((row, rIdx) => {
      const cy = rowCount === 1 ? pitchY + pitchH / 2 - 20 : innerTop + rIdx * stepY;
      // Slightly narrower horizontal span at top/bottom rows so nodes follow the oval curvature
      const normalizedFromCenter = rowCount > 1 ? Math.abs(rIdx / (rowCount - 1) - 0.5) * 2 : 0;
      const edgeInset = 76 + normalizedFromCenter * 52;
      const usableW = pitchW - edgeInset * 2;
      const plateW = row.length >= 4 ? 186 : 204;

      row.forEach((node, cIdx) => {
        const cx =
          row.length === 1
            ? pitchX + pitchW / 2
            : pitchX + edgeInset + (usableW * (cIdx + 0.5)) / row.length;

        drawPitchPlayerNode({
          ctx,
          node,
          img: imageById.get(node.player.id) ?? null,
          cx,
          cy,
          avatarR,
          plateW,
          plateH,
          isCaptain: node.player.id === captainId,
          isViceCaptain: node.player.id === viceCaptainId,
          mode,
          lang,
          compact: false,
        });
      });
    });

    // Combined Stats Strip (4 columns)
    const statsY = 1106;
    const statsH = 118;
    const gap = 16;
    const tileW = (width - pad * 2 - gap * 3) / 4;

    statTiles.forEach((tile, idx) => {
      const tx = pad + idx * (tileW + gap);
      roundRectPath(ctx, tx, statsY, tileW, statsH, 16);
      ctx.fillStyle = tile.accent ? 'rgba(250, 204, 21, 0.13)' : 'rgba(255, 255, 255, 0.06)';
      ctx.fill();
      ctx.strokeStyle = tile.accent ? 'rgba(250, 204, 21, 0.45)' : 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.font = `700 13px ${FONT_STACK}`;
      ctx.fillText(fitTextToWidth(ctx, tile.label.toUpperCase(), tileW - 20), tx + tileW / 2, statsY + 20);

      ctx.fillStyle = tile.accent ? '#FACC15' : '#FFFFFF';
      ctx.font = `900 34px ${FONT_STACK}`;
      ctx.fillText(fitTextToWidth(ctx, tile.value, tileW - 20), tx + tileW / 2, statsY + 52);
    });

    // Footer
    const footerY = height - 48;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, footerY - 26);
    ctx.lineTo(width - pad, footerY - 26);
    ctx.stroke();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = `600 15px ${FONT_STACK}`;
    ctx.fillText('cricketer.bd/fanzone#dream-xi', pad, footerY);

    ctx.textAlign = 'right';
    ctx.fillText(tr.statCard.cardTagline, width - pad, footerY);
  } else {
    // LANDSCAPE BROADCAST FORMATION (1200 x 630)
    const pad = 36;

    // Slim top header
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 16px ${FONT_STACK}`;
    ctx.fillText('CRICKETER.BD', pad, 34);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = `700 13px ${FONT_STACK}`;
    ctx.fillText(
      `${tr.dreamXI.posterBadge} · ${modeLabel.toUpperCase()}`,
      width - pad,
      34
    );

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, 54);
    ctx.lineTo(width - pad, 54);
    ctx.stroke();

    // Left: Cricket Pitch Oval (748 x 506)
    const pitchX = pad;
    const pitchY = 68;
    const pitchW = 748;
    const pitchH = 506;
    drawCricketPitchOval(ctx, pitchX, pitchY, pitchW, pitchH);

    const rowCount = Math.max(1, pitchRows.length);
    const avatarR = rowCount >= 4 ? 26 : 31;
    const plateH = rowCount >= 4 ? 36 : 40;
    const innerTop = pitchY + (rowCount >= 4 ? 54 : 74);
    const innerBottom = pitchY + pitchH - (rowCount >= 4 ? 66 : 84);
    const stepY = rowCount > 1 ? (innerBottom - innerTop) / (rowCount - 1) : 0;

    pitchRows.forEach((row, rIdx) => {
      const cy = rowCount === 1 ? pitchY + pitchH / 2 - 14 : innerTop + rIdx * stepY;
      const normalizedFromCenter = rowCount > 1 ? Math.abs(rIdx / (rowCount - 1) - 0.5) * 2 : 0;
      const edgeInset = 44 + normalizedFromCenter * 40;
      const usableW = pitchW - edgeInset * 2;
      const plateW = row.length >= 4 ? 148 : 164;

      row.forEach((node, cIdx) => {
        const cx =
          row.length === 1
            ? pitchX + pitchW / 2
            : pitchX + edgeInset + (usableW * (cIdx + 0.5)) / row.length;

        drawPitchPlayerNode({
          ctx,
          node,
          img: imageById.get(node.player.id) ?? null,
          cx,
          cy,
          avatarR,
          plateW,
          plateH,
          isCaptain: node.player.id === captainId,
          isViceCaptain: node.player.id === viceCaptainId,
          mode,
          lang,
          compact: true,
        });
      });
    });

    // Right: Broadcast Info & Combined Stats Panel
    const panelX = pitchX + pitchW + 26;
    const panelW = width - pad - panelX;
    const panelY = 68;
    const panelH = 506;

    roundRectPath(ctx, panelX, panelY, panelW, panelH, 18);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const innerPad = 24;
    const contentX = panelX + innerPad;
    const contentW = panelW - innerPad * 2;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 12px ${FONT_STACK}`;
    ctx.fillText(modeLabel.toUpperCase(), contentX, panelY + 24);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 26px ${FONT_STACK}`;
    const titleLines = wrapLines(ctx, squadName, contentW, 2);
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, contentX, panelY + 46 + idx * 32);
    });

    const afterTitleY = panelY + 52 + titleLines.length * 32;
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = `700 13px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, roleSummaryLine, contentW), contentX, afterTitleY);

    // Leadership Callout
    const leaderY = afterTitleY + 30;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(contentX, leaderY);
    ctx.lineTo(contentX + contentW, leaderY);
    ctx.stroke();

    let nextY = leaderY + 14;
    if (captainPlayer) {
      ctx.fillStyle = '#FACC15';
      ctx.font = `800 12px ${FONT_STACK}`;
      ctx.fillText(tr.dreamXI.posterCaptainLabel.toUpperCase(), contentX, nextY);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 16px ${FONT_STACK}`;
      ctx.fillText(
        fitTextToWidth(ctx, getLocalizedPlayerName(captainPlayer, lang, 'short'), contentW),
        contentX,
        nextY + 18
      );
      nextY += 48;
    }
    if (viceCaptainPlayer) {
      ctx.fillStyle = '#FB923C';
      ctx.font = `800 12px ${FONT_STACK}`;
      ctx.fillText(tr.dreamXI.posterViceCaptainLabel.toUpperCase(), contentX, nextY);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 16px ${FONT_STACK}`;
      ctx.fillText(
        fitTextToWidth(ctx, getLocalizedPlayerName(viceCaptainPlayer, lang, 'short'), contentW),
        contentX,
        nextY + 18
      );
    }

    // 2x2 Combined Stats Grid pinned neatly at bottom of panel
    const gridGap = 12;
    const gridTileW = (contentW - gridGap) / 2;
    const gridTileH = 84;
    const gridTop = panelY + panelH - innerPad - gridTileH * 2 - gridGap;

    statTiles.forEach((tile, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const tx = contentX + col * (gridTileW + gridGap);
      const ty = gridTop + row * (gridTileH + gridGap);

      roundRectPath(ctx, tx, ty, gridTileW, gridTileH, 12);
      ctx.fillStyle = tile.accent ? 'rgba(250, 204, 21, 0.13)' : 'rgba(255, 255, 255, 0.06)';
      ctx.fill();
      ctx.strokeStyle = tile.accent ? 'rgba(250, 204, 21, 0.45)' : 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.font = `700 11px ${FONT_STACK}`;
      ctx.fillText(fitTextToWidth(ctx, tile.label.toUpperCase(), gridTileW - 22), tx + 12, ty + 14);

      ctx.fillStyle = tile.accent ? '#FACC15' : '#FFFFFF';
      ctx.font = `900 24px ${FONT_STACK}`;
      ctx.fillText(fitTextToWidth(ctx, tile.value, gridTileW - 22), tx + 12, ty + 38);
    });

    // Footer
    const footerY = height - 26;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = `600 13px ${FONT_STACK}`;
    ctx.fillText('cricketer.bd/fanzone#dream-xi', pad, footerY);

    ctx.textAlign = 'right';
    ctx.fillText(tr.statCard.cardTagline, width - pad, footerY);
  }

  return canvasToGeneratedCard(canvas);
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ');
        lines.push(fitTextToWidth(ctx, rest, maxWidth));
        return lines;
      }
    }
  }
  lines.push(fitTextToWidth(ctx, current, maxWidth));
  return lines.slice(0, maxLines);
}

function formatMatchDateForCard(isoDate: string, lang: Language): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const monthsEn = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const monthsBn = [
    'জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
    'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে',
  ];
  if (lang === 'bn') {
    const m = monthsBn[monthIdx] || '';
    return `${formatNumber(day, 'bn')} ${m} ${formatNumber(year, 'bn')}`;
  }
  const m = monthsEn[monthIdx] || '';
  return `${day} ${m} ${year}`;
}

export async function generateMatchMemoryCardPng(params: {
  match: HistoricMatch;
  playerOfMatch?: Player | null;
  lang: Language;
  aspect: 'landscape' | 'square';
}): Promise<GeneratedStatCard> {
  const { match, playerOfMatch, lang, aspect } = params;
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available fonts
    }
  }

  const isLandscape = aspect === 'landscape';
  const width = isLandscape ? 1200 : 1080;
  const height = isLandscape ? 630 : 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const tr = translations[lang];
  const pomAvatarImg = await loadCorsSafeImage(playerOfMatch?.imageUrl);
  const pomDivision: PlayerDivision =
    match.category === 'women'
      ? 'women'
      : playerOfMatch
        ? getPlayerDivision(playerOfMatch)
        : 'men';

  drawBackgroundAtmosphere(ctx, width, height);

  // Subtle archival crimson glow at bottom-left
  const bottomGlow = ctx.createRadialGradient(
    width * 0.12,
    height * 0.92,
    10,
    width * 0.12,
    height * 0.92,
    width * 0.45
  );
  bottomGlow.addColorStop(0, 'rgba(244, 42, 65, 0.14)');
  bottomGlow.addColorStop(1, 'rgba(244, 42, 65, 0)');
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 0, width, height);

  const pad = isLandscape ? 48 : 56;
  const innerW = width - pad * 2;

  const titleText = lang === 'bn' ? match.titleBn : match.titleEn;
  const tournamentText = lang === 'bn' ? match.tournamentBn : match.tournamentEn;
  const venueText = lang === 'bn' ? match.venueBn : match.venueEn;
  const resultText = lang === 'bn' ? match.resultBn : match.resultEn;
  const summaryScoreText = lang === 'bn' ? match.summaryScoreBn : match.summaryScoreEn;
  const pomNameText = lang === 'bn' ? match.playerOfMatchBn : match.playerOfMatchEn;
  const pomFiguresText =
    lang === 'bn' ? match.playerOfMatchFiguresBn : match.playerOfMatchFiguresEn;
  const dateLabel = formatMatchDateForCard(match.date, lang);
  const formatLabel =
    match.format === 'Test' || match.format === 'ODI' || match.format === 'T20I'
      ? translateFormat(match.format, lang)
      : lang === 'bn'
        ? match.format === 'Youth ODI'
          ? 'যুব ওয়ানডে'
          : 'আইসিসি ট্রফি'
        : match.format;
  const categoryLabel =
    match.category === 'women'
      ? tr.matchesVault.catWomen
      : match.category === 'u19'
        ? tr.matchesVault.catU19
        : tr.matchesVault.catMen;

  // Header Brand & Archive Kicker
  ctx.fillStyle = '#FACC15';
  ctx.font = `800 18px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CRICKETER.BD', pad, pad + 8);

  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = `700 14px ${FONT_STACK}`;
  ctx.textAlign = 'right';
  ctx.fillText(
    fitTextToWidth(
      ctx,
      `${tr.statCard.matchCardBadge.toUpperCase()} · ${formatLabel.toUpperCase()} · ${categoryLabel.toUpperCase()}`,
      innerW * 0.72
    ),
    width - pad,
    pad + 8
  );

  // Header hairline divider
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, pad + 28);
  ctx.lineTo(width - pad, pad + 28);
  ctx.stroke();

  let cursorY = pad + 44;

  // Tournament · Date · Venue metadata line
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(250, 204, 21, 0.92)';
  ctx.font = `700 ${isLandscape ? 14 : 16}px ${FONT_STACK}`;
  ctx.fillText(
    fitTextToWidth(ctx, `${tournamentText}  ·  ${dateLabel}  ·  ${venueText}`, innerW),
    pad,
    cursorY
  );
  cursorY += isLandscape ? 26 : 32;

  // Bold Archival Match Title (1-2 lines)
  const titleFontSize = isLandscape ? 33 : 42;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${titleFontSize}px ${FONT_STACK}`;
  const titleLines = wrapCanvasLines(ctx, titleText, innerW, 2);
  titleLines.forEach((line) => {
    ctx.fillText(line, pad, cursorY);
    cursorY += isLandscape ? 39 : 50;
  });

  cursorY += isLandscape ? 8 : 14;

  // Result Banner + Scoreline Box
  const resultBoxH = isLandscape ? 78 : 104;
  roundRectPath(ctx, pad, cursorY, innerW, resultBoxH, 16);
  const bannerGrad = ctx.createLinearGradient(pad, cursorY, pad + innerW, cursorY);
  bannerGrad.addColorStop(0, 'rgba(250, 204, 21, 0.18)');
  bannerGrad.addColorStop(1, 'rgba(244, 42, 65, 0.14)');
  ctx.fillStyle = bannerGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Result headline inside banner
  ctx.fillStyle = '#FACC15';
  ctx.font = `900 ${isLandscape ? 22 : 26}px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(
    fitTextToWidth(ctx, resultText, innerW - 36),
    pad + 18,
    cursorY + (isLandscape ? 14 : 20)
  );

  // Scoreline summary
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = `700 ${isLandscape ? 15 : 18}px ${FONT_STACK}`;
  ctx.fillText(
    fitTextToWidth(ctx, summaryScoreText, innerW - 36),
    pad + 18,
    cursorY + (isLandscape ? 46 : 60)
  );

  cursorY += resultBoxH + (isLandscape ? 18 : 24);

  // Innings Highlights 2-column grid
  const colGap = isLandscape ? 18 : 22;
  const colW = (innerW - colGap) / 2;
  const inningsCardH = isLandscape ? 176 : 262;
  const inningsToDraw = match.innings.slice(0, 2);

  inningsToDraw.forEach((inn, idx) => {
    const x = pad + idx * (colW + colGap);
    const y = cursorY;

    roundRectPath(ctx, x, y, colW, inningsCardH, 16);
    ctx.fillStyle = inn.isBangladesh
      ? 'rgba(0, 106, 78, 0.34)'
      : 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.strokeStyle = inn.isBangladesh
      ? 'rgba(52, 211, 153, 0.42)'
      : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const teamName = lang === 'bn' ? inn.teamBn : inn.teamEn;
    const scoreDisplay = localizeStatFigure(inn.score, lang);
    const oversDisplay = localizeStatFigure(inn.overs, lang);
    const oversSuffix = lang === 'bn' ? 'ওভার' : 'ov';

    // Team name & score top row
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = inn.isBangladesh ? '#6EE7B7' : 'rgba(255,255,255,0.78)';
    ctx.font = `800 ${isLandscape ? 13 : 15}px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, teamName.toUpperCase(), colW - 32), x + 16, y + 14);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${isLandscape ? 23 : 28}px ${FONT_STACK}`;
    ctx.fillText(
      fitTextToWidth(ctx, `${scoreDisplay} (${oversDisplay} ${oversSuffix})`, colW - 32),
      x + 16,
      y + (isLandscape ? 34 : 38)
    );

    // Subtle divider inside innings card
    const sepY = y + (isLandscape ? 68 : 80);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 16, sepY);
    ctx.lineTo(x + colW - 16, sepY);
    ctx.stroke();

    let rowY = sepY + (isLandscape ? 12 : 16);
    const rowStep = isLandscape ? 22 : 30;
    const maxBatters = isLandscape ? 2 : 3;
    const maxBowlers = isLandscape ? 2 : 2;

    // Top Batters
    inn.topBatters.slice(0, maxBatters).forEach((b) => {
      const bName = lang === 'bn' ? b.nameBn : b.nameEn;
      const runsStr = `${formatNumber(b.runs, lang)}${b.notOut ? '*' : ''} (${formatNumber(b.balls, lang)})`;
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = `700 ${isLandscape ? 13 : 15}px ${FONT_STACK}`;
      ctx.fillText(fitTextToWidth(ctx, bName, colW * 0.58), x + 16, rowY);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#FACC15';
      ctx.font = `800 ${isLandscape ? 13 : 15}px ${FONT_STACK}`;
      ctx.fillText(runsStr, x + colW - 16, rowY);
      rowY += rowStep;
    });

    // Small gap before bowlers
    rowY += isLandscape ? 4 : 8;

    // Top Bowlers
    inn.topBowlers.slice(0, maxBowlers).forEach((bw) => {
      const bwName = lang === 'bn' ? bw.nameBn : bw.nameEn;
      const figStr = `${formatNumber(bw.wickets, lang)}/${formatNumber(bw.runs, lang)} (${localizeStatFigure(bw.overs, lang)})`;
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.font = `600 ${isLandscape ? 12.5 : 14}px ${FONT_STACK}`;
      ctx.fillText(fitTextToWidth(ctx, bwName, colW * 0.56), x + 16, rowY);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#6EE7B7';
      ctx.font = `700 ${isLandscape ? 12.5 : 14}px ${FONT_STACK}`;
      ctx.fillText(figStr, x + colW - 16, rowY);
      rowY += rowStep;
    });
  });

  cursorY += inningsCardH + (isLandscape ? 16 : 24);

  // Player of the Match Spotlight Bar
  const pomCardH = isLandscape ? 82 : 112;
  roundRectPath(ctx, pad, cursorY, innerW, pomCardH, 16);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const pomAvatarR = isLandscape ? 27 : 36;
  const pomAvatarCx = pad + 18 + pomAvatarR;
  const pomAvatarCy = cursorY + pomCardH / 2;
  drawAvatarCircle(
    ctx,
    pomAvatarImg,
    match.playerOfMatchEn,
    pomDivision,
    pomAvatarCx,
    pomAvatarCy,
    pomAvatarR,
    '#FACC15'
  );

  const pomTextX = pomAvatarCx + pomAvatarR + 18;
  const pomTextMaxW = innerW - (pomTextX - pad) - 20;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FACC15';
  ctx.font = `800 ${isLandscape ? 11.5 : 13}px ${FONT_STACK}`;
  ctx.fillText(
    tr.matchesVault.playerOfMatch.toUpperCase(),
    pomTextX,
    cursorY + (isLandscape ? 16 : 22)
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${isLandscape ? 21 : 26}px ${FONT_STACK}`;
  ctx.fillText(
    fitTextToWidth(ctx, pomNameText, pomTextMaxW * 0.55),
    pomTextX,
    cursorY + (isLandscape ? 36 : 46)
  );

  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#6EE7B7';
  ctx.font = `800 ${isLandscape ? 17 : 21}px ${FONT_STACK}`;
  ctx.fillText(
    fitTextToWidth(ctx, pomFiguresText, pomTextMaxW * 0.45),
    pad + innerW - 20,
    cursorY + pomCardH / 2 + 4
  );

  cursorY += pomCardH + (isLandscape ? 16 : 24);

  // On square poster, add Turning Point narrative card to fill the canvas with editorial richness
  if (!isLandscape) {
    const tpBoxH = height - cursorY - 68;
    if (tpBoxH >= 110) {
      roundRectPath(ctx, pad, cursorY, innerW, tpBoxH, 16);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#FACC15';
      ctx.font = `800 13px ${FONT_STACK}`;
      ctx.fillText(tr.matchesVault.turningPointTitle.toUpperCase(), pad + 22, cursorY + 18);

      const turningPoint = lang === 'bn' ? match.turningPointBn : match.turningPointEn;
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = `500 17px ${FONT_STACK}`;
      const tpLines = wrapCanvasLines(ctx, turningPoint, innerW - 44, 4);
      tpLines.forEach((line, idx) => {
        ctx.fillText(line, pad + 22, cursorY + 46 + idx * 27);
      });
    }
  }

  // Footer
  const footerY = height - (isLandscape ? 24 : 32);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, footerY - 18);
  ctx.lineTo(width - pad, footerY - 18);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = `600 ${isLandscape ? 13 : 14}px ${FONT_STACK}`;
  ctx.fillText(`cricketer.bd/matches/${match.id}`, pad, footerY);

  ctx.textAlign = 'right';
  ctx.fillText(tr.statCard.cardTagline, width - pad, footerY);

  return canvasToGeneratedCard(canvas);
}

// ============================================================================
// 5. Bangladesh Record Book & Milestone Watch PNG Card (Landscape & Square)
// ============================================================================

export interface RecordBookCardPayload {
  id: string;
  categoryLabelEn: string;
  categoryLabelBn: string;
  formatLabelEn: string;
  formatLabelBn: string;
  figure: string;
  figureLabelEn: string;
  figureLabelBn: string;
  titleEn: string;
  titleBn: string;
  holderEn: string;
  holderBn: string;
  metaLineEn: string;
  metaLineBn: string;
  contextEn: string;
  contextBn: string;
  accentTone?: 'emerald' | 'gold' | 'crimson';
  progressPct?: number;
  progressLabelEn?: string;
  progressLabelBn?: string;
}

export async function generateRecordBookCardPng(params: {
  record: RecordBookCardPayload;
  lang: Language;
  aspect: 'landscape' | 'square';
}): Promise<GeneratedStatCard> {
  const { record, lang, aspect } = params;

  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available fonts
    }
  }

  const isLandscape = aspect === 'landscape';
  const width = isLandscape ? 1200 : 1080;
  const height = isLandscape ? 630 : 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const tr = translations[lang];
  drawBackgroundAtmosphere(ctx, width, height);

  // Subtle archival radial glow keyed to accentTone
  const glowColor =
    record.accentTone === 'crimson'
      ? 'rgba(244, 42, 65, 0.16)'
      : record.accentTone === 'gold'
        ? 'rgba(250, 204, 21, 0.16)'
        : 'rgba(16, 185, 129, 0.16)';
  const accentGlow = ctx.createRadialGradient(
    width * 0.85,
    height * 0.22,
    20,
    width * 0.85,
    height * 0.22,
    width * 0.5
  );
  accentGlow.addColorStop(0, glowColor);
  accentGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = accentGlow;
  ctx.fillRect(0, 0, width, height);

  const pad = isLandscape ? 52 : 60;
  const innerW = width - pad * 2;

  const categoryText = lang === 'bn' ? record.categoryLabelBn : record.categoryLabelEn;
  const formatText = lang === 'bn' ? record.formatLabelBn : record.formatLabelEn;
  const figureText = localizeStatFigure(record.figure, lang);
  const figureLabelText = lang === 'bn' ? record.figureLabelBn : record.figureLabelEn;
  const titleText = lang === 'bn' ? record.titleBn : record.titleEn;
  const holderText = lang === 'bn' ? record.holderBn : record.holderEn;
  const metaLineText = lang === 'bn' ? record.metaLineBn : record.metaLineEn;
  const contextText = lang === 'bn' ? record.contextBn : record.contextEn;

  // Top Archival Brand Bar
  ctx.fillStyle = '#FACC15';
  ctx.font = `800 18px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CRICKETER.BD', pad, pad + 8);

  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = `700 14px ${FONT_STACK}`;
  ctx.textAlign = 'right';
  ctx.fillText(
    fitTextToWidth(
      ctx,
      `${tr.statCard.recordCardBadge.toUpperCase()} · ${formatText.toUpperCase()} · ${categoryText.toUpperCase()}`,
      innerW * 0.72
    ),
    width - pad,
    pad + 8
  );

  // Header hairline
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, pad + 30);
  ctx.lineTo(width - pad, pad + 30);
  ctx.stroke();

  if (isLandscape) {
    // Two-column editorial certificate: left giant figure plaque, right record narrative
    const topY = pad + 56;
    const bodyH = height - topY - 76;
    const plaqueW = 365;
    const rightX = pad + plaqueW + 34;
    const rightW = innerW - plaqueW - 34;

    // Left Figure Plaque
    roundRectPath(ctx, pad, topY, plaqueW, bodyH, 22);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
    ctx.fill();
    ctx.strokeStyle =
      record.accentTone === 'crimson'
        ? 'rgba(244, 42, 65, 0.48)'
        : 'rgba(250, 204, 21, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Top gold rule inside plaque
    ctx.fillStyle = record.accentTone === 'crimson' ? '#F42A41' : '#FACC15';
    roundRectPath(ctx, pad + 28, topY + 26, 60, 4, 2);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 13px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, formatText.toUpperCase(), plaqueW - 56), pad + 28, topY + 42);

    // Dynamic font sizing so longer figures like "60 Balls" or "359" look balanced
    const figFontSize =
      figureText.length <= 4 ? 104 : figureText.length <= 7 ? 74 : figureText.length <= 11 ? 56 : 44;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${figFontSize}px ${FONT_STACK}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(
      fitTextToWidth(ctx, figureText, plaqueW - 52),
      pad + 28,
      topY + bodyH * 0.48
    );

    ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#6EE7B7';
    ctx.font = `800 16px ${FONT_STACK}`;
    ctx.fillText(
      fitTextToWidth(ctx, figureLabelText.toUpperCase(), plaqueW - 56),
      pad + 28,
      topY + bodyH - 54
    );

    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = `600 13px ${FONT_STACK}`;
    ctx.fillText(
      fitTextToWidth(ctx, categoryText, plaqueW - 56),
      pad + 28,
      topY + bodyH - 26
    );

    // Right Column: Title, Holder, Meta, Progress/Context
    let curY = topY + 6;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    ctx.fillStyle = '#FACC15';
    ctx.font = `800 13px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, categoryText.toUpperCase(), rightW), rightX, curY);
    curY += 26;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 34px ${FONT_STACK}`;
    const titleLines = wrapCanvasLines(ctx, titleText, rightW, 2);
    titleLines.forEach((line) => {
      ctx.fillText(line, rightX, curY);
      curY += 42;
    });

    curY += 8;
    ctx.fillStyle = '#6EE7B7';
    ctx.font = `800 22px ${FONT_STACK}`;
    const holderLines = wrapCanvasLines(ctx, holderText, rightW, 2);
    holderLines.forEach((line) => {
      ctx.fillText(line, rightX, curY);
      curY += 30;
    });

    curY += 6;
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = `600 15px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, metaLineText, rightW), rightX, curY);
    curY += 34;

    if (typeof record.progressPct === 'number') {
      const barH = 14;
      const pct = Math.max(4, Math.min(100, record.progressPct));
      roundRectPath(ctx, rightX, curY, rightW, barH, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fill();

      roundRectPath(ctx, rightX, curY, Math.max(24, (rightW * pct) / 100), barH, 7);
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      curY += 24;

      const progLabel = lang === 'bn' ? record.progressLabelBn : record.progressLabelEn;
      if (progLabel) {
        ctx.fillStyle = '#FACC15';
        ctx.font = `700 14px ${FONT_STACK}`;
        ctx.fillText(fitTextToWidth(ctx, progLabel, rightW), rightX, curY);
        curY += 28;
      }
    }

    // Editorial Context Box
    const ctxBoxH = Math.max(92, topY + bodyH - curY);
    roundRectPath(ctx, rightX, curY, rightW, ctxBoxH, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = `500 16px ${FONT_STACK}`;
    const ctxLines = wrapCanvasLines(ctx, contextText, rightW - 36, 4);
    ctxLines.forEach((line, idx) => {
      ctx.fillText(line, rightX + 18, curY + 18 + idx * 24);
    });
  } else {
    // Square 1080×1080 Archival Poster Layout
    let curY = pad + 62;

    // Giant Figure Plaque
    const plaqueH = 310;
    roundRectPath(ctx, pad, curY, innerW, plaqueH, 24);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
    ctx.fill();
    ctx.strokeStyle =
      record.accentTone === 'crimson'
        ? 'rgba(244, 42, 65, 0.48)'
        : 'rgba(250, 204, 21, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 16px ${FONT_STACK}`;
    ctx.fillText(
      fitTextToWidth(ctx, `${categoryText.toUpperCase()} · ${formatText.toUpperCase()}`, innerW - 60),
      width / 2,
      curY + 32
    );

    const figFontSize =
      figureText.length <= 4 ? 136 : figureText.length <= 8 ? 96 : figureText.length <= 12 ? 72 : 56;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${figFontSize}px ${FONT_STACK}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(fitTextToWidth(ctx, figureText, innerW - 64), width / 2, curY + 158);

    ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#6EE7B7';
    ctx.font = `800 21px ${FONT_STACK}`;
    ctx.fillText(
      fitTextToWidth(ctx, figureLabelText.toUpperCase(), innerW - 64),
      width / 2,
      curY + plaqueH - 28
    );

    curY += plaqueH + 42;

    // Title & Holder
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 42px ${FONT_STACK}`;
    const titleLines = wrapCanvasLines(ctx, titleText, innerW, 2);
    titleLines.forEach((line) => {
      ctx.fillText(line, pad, curY);
      curY += 52;
    });

    curY += 12;
    ctx.fillStyle = '#6EE7B7';
    ctx.font = `800 28px ${FONT_STACK}`;
    const holderLines = wrapCanvasLines(ctx, holderText, innerW, 2);
    holderLines.forEach((line) => {
      ctx.fillText(line, pad, curY);
      curY += 38;
    });

    curY += 10;
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = `600 19px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, metaLineText, innerW), pad, curY);
    curY += 42;

    if (typeof record.progressPct === 'number') {
      const barH = 18;
      const pct = Math.max(4, Math.min(100, record.progressPct));
      roundRectPath(ctx, pad, curY, innerW, barH, 9);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fill();

      roundRectPath(ctx, pad, curY, Math.max(30, (innerW * pct) / 100), barH, 9);
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      curY += 30;

      const progLabel = lang === 'bn' ? record.progressLabelBn : record.progressLabelEn;
      if (progLabel) {
        ctx.fillStyle = '#FACC15';
        ctx.font = `700 17px ${FONT_STACK}`;
        ctx.fillText(fitTextToWidth(ctx, progLabel, innerW), pad, curY);
        curY += 36;
      }
    }

    // Archival Context Box
    const ctxBoxH = Math.max(130, height - curY - 76);
    roundRectPath(ctx, pad, curY, innerW, ctxBoxH, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `500 21px ${FONT_STACK}`;
    const ctxLines = wrapCanvasLines(ctx, contextText, innerW - 48, 5);
    ctxLines.forEach((line, idx) => {
      ctx.fillText(line, pad + 24, curY + 26 + idx * 32);
    });
  }

  // Footer
  const footerY = height - (isLandscape ? 24 : 32);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, footerY - 18);
  ctx.lineTo(width - pad, footerY - 18);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.74)';
  ctx.font = `600 ${isLandscape ? 13 : 15}px ${FONT_STACK}`;
  ctx.fillText('cricketer.bd/records', pad, footerY);

  ctx.textAlign = 'right';
  ctx.fillText(tr.statCard.cardTagline, width - pad, footerY);

  return canvasToGeneratedCard(canvas);
}

// ============================================================================
// 6. Spoiler-Free Daily Mystery Tiger Streak PNG Card (Landscape & Square)
// ============================================================================

export type DailyTileStatus = 'exact' | 'close' | 'miss';

export interface DailyStreakCardPayload {
  dateKey: string;
  puzzleNumber: number;
  won: boolean;
  attempts: number;
  maxAttempts: number;
  gridRows: DailyTileStatus[][];
  currentStreak: number;
  bestStreak: number;
  totalSolved: number;
  communitySolveRatePct?: number | null;
  communityTotalPlays?: number | null;
}

export async function generateDailyStreakCardPng(params: {
  daily: DailyStreakCardPayload;
  lang: Language;
  aspect: 'landscape' | 'square';
}): Promise<GeneratedStatCard> {
  const { daily, lang, aspect } = params;

  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available fonts
    }
  }

  const isLandscape = aspect === 'landscape';
  const width = isLandscape ? 1200 : 1080;
  const height = isLandscape ? 630 : 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const tr = translations[lang];
  drawBackgroundAtmosphere(ctx, width, height);

  // Warm gold or crimson celebratory glow
  const glow = ctx.createRadialGradient(
    width * 0.82,
    height * 0.2,
    20,
    width * 0.82,
    height * 0.2,
    width * 0.52
  );
  glow.addColorStop(0, daily.won ? 'rgba(250, 204, 21, 0.16)' : 'rgba(244, 42, 65, 0.14)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const pad = isLandscape ? 52 : 60;
  const innerW = width - pad * 2;

  // Brand Header
  ctx.fillStyle = '#FACC15';
  ctx.font = `800 18px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CRICKETER.BD', pad, pad + 8);

  const puzzleBadge =
    lang === 'bn'
      ? `${tr.statCard.dailyCardBadge} #${formatNumber(daily.puzzleNumber, 'bn')} · ${daily.dateKey}`
      : `${tr.statCard.dailyCardBadge} #${daily.puzzleNumber} · ${daily.dateKey}`;
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.font = `700 14px ${FONT_STACK}`;
  ctx.textAlign = 'right';
  ctx.fillText(fitTextToWidth(ctx, puzzleBadge, innerW * 0.72), width - pad, pad + 8);

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, pad + 30);
  ctx.lineTo(width - pad, pad + 30);
  ctx.stroke();

  const scoreLabel = daily.won
    ? `${formatNumber(daily.attempts, lang)}/${formatNumber(daily.maxAttempts, lang)}`
    : `X/${formatNumber(daily.maxAttempts, lang)}`;

  const headlineText = daily.won
    ? lang === 'bn'
      ? `${formatNumber(daily.attempts, 'bn')} চেষ্টায় টাইগার চিনেছি!`
      : `Solved in ${daily.attempts} of ${daily.maxAttempts}!`
    : lang === 'bn'
      ? 'আজকের টাইগার ছিল কঠিন!'
      : 'Tough Mystery Tiger Today!';

  const colLabels =
    lang === 'bn'
      ? ['ভূমিকা', 'জেলা', 'যুগ', 'ফরম্যাট', 'ম্যাচ', 'রান']
      : ['ROLE', 'DIST', 'ERA', 'FMT', 'MAT', 'RUNS'];

  const tileFill = (status: DailyTileStatus) => {
    if (status === 'exact') return '#10B981';
    if (status === 'close') return '#F59E0B';
    return 'rgba(255, 255, 255, 0.14)';
  };
  const tileBorder = (status: DailyTileStatus) => {
    if (status === 'exact') return '#34D399';
    if (status === 'close') return '#FBBF24';
    return 'rgba(255, 255, 255, 0.22)';
  };

  const drawClueGrid = (x: number, y: number, boxW: number, boxH: number) => {
    roundRectPath(ctx, x, y, boxW, boxH, 22);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const innerPad = isLandscape ? 24 : 30;
    const cols = 6;
    const rows = Math.max(1, Math.min(daily.maxAttempts, daily.gridRows.length));
    const colGap = isLandscape ? 10 : 14;
    const rowGap = isLandscape ? 10 : 12;
    const headerH = isLandscape ? 24 : 28;
    const usableW = boxW - innerPad * 2;
    const tileW = (usableW - colGap * (cols - 1)) / cols;
    const maxTileH =
      (boxH - innerPad * 2 - headerH - rowGap * (daily.maxAttempts - 1)) / daily.maxAttempts;
    const tileH = Math.min(tileW * 0.82, maxTileH);

    // Column labels
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = `800 ${isLandscape ? 11 : 13}px ${FONT_STACK}`;
    for (let c = 0; c < cols; c += 1) {
      const cx = x + innerPad + c * (tileW + colGap) + tileW / 2;
      ctx.fillText(colLabels[c], cx, y + innerPad + 8);
    }

    const totalGridH = rows * tileH + (rows - 1) * rowGap;
    const availGridH = boxH - innerPad * 2 - headerH;
    const startY = y + innerPad + headerH + Math.max(0, (availGridH - totalGridH) / 2);

    for (let r = 0; r < rows; r += 1) {
      const rowStatuses = daily.gridRows[r] || [];
      for (let c = 0; c < cols; c += 1) {
        const st: DailyTileStatus = rowStatuses[c] || 'miss';
        const tx = x + innerPad + c * (tileW + colGap);
        const ty = startY + r * (tileH + rowGap);
        roundRectPath(ctx, tx, ty, tileW, tileH, isLandscape ? 10 : 12);
        ctx.fillStyle = tileFill(st);
        ctx.fill();
        ctx.strokeStyle = tileBorder(st);
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
  };

  const statItems: Array<{ label: string; value: string; highlight?: boolean }> = [
    {
      label: lang === 'bn' ? 'দৈনিক ধারা' : 'DAILY STREAK',
      value: `${formatNumber(daily.currentStreak, lang)}${lang === 'bn' ? ' দিন' : 'd'}`,
      highlight: true,
    },
    {
      label: lang === 'bn' ? 'সেরা ধারা' : 'BEST STREAK',
      value: `${formatNumber(daily.bestStreak, lang)}${lang === 'bn' ? ' দিন' : 'd'}`,
    },
    {
      label: lang === 'bn' ? 'মোট সমাধান' : 'TOTAL SOLVED',
      value: formatNumber(daily.totalSolved, lang),
    },
  ];

  if (
    typeof daily.communitySolveRatePct === 'number' &&
    typeof daily.communityTotalPlays === 'number' &&
    daily.communityTotalPlays > 0
  ) {
    statItems.push({
      label: lang === 'bn' ? 'আজকের ফ্যান জয়' : 'FANS SOLVED',
      value: `${formatNumber(daily.communitySolveRatePct, lang)}%`,
    });
  }

  if (isLandscape) {
    const topY = pad + 52;
    const bodyH = height - topY - 70;
    const leftW = 540;
    const rightX = pad + leftW + 36;
    const rightW = innerW - leftW - 36;

    drawClueGrid(pad, topY, leftW, bodyH);

    let curY = topY + 4;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    ctx.fillStyle = '#FACC15';
    ctx.font = `800 13px ${FONT_STACK}`;
    ctx.fillText(
      lang === 'bn'
        ? `স্পয়লার-মুক্ত ফলাফল · পাজল #${formatNumber(daily.puzzleNumber, 'bn')}`
        : `SPOILER-FREE RESULT · PUZZLE #${daily.puzzleNumber}`,
      rightX,
      curY
    );
    curY += 26;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 72px ${FONT_STACK}`;
    ctx.fillText(scoreLabel, rightX, curY);
    curY += 84;

    ctx.fillStyle = daily.won ? '#6EE7B7' : '#FCA5A5';
    ctx.font = `800 24px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, headlineText, rightW), rightX, curY);
    curY += 48;

    const cols = statItems.length >= 4 ? 2 : statItems.length;
    const rows = Math.ceil(statItems.length / cols);
    const kpiGap = 14;
    const kpiW = (rightW - kpiGap * (cols - 1)) / cols;
    const kpiH = rows === 2 ? 96 : 112;

    statItems.forEach((st, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const kx = rightX + c * (kpiW + kpiGap);
      const ky = curY + r * (kpiH + kpiGap);

      roundRectPath(ctx, kx, ky, kpiW, kpiH, 16);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.strokeStyle = st.highlight
        ? 'rgba(250, 204, 21, 0.45)'
        : 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = st.highlight ? '#FACC15' : 'rgba(255,255,255,0.68)';
      ctx.font = `800 11.5px ${FONT_STACK}`;
      ctx.fillText(fitTextToWidth(ctx, st.label, kpiW - 28), kx + 16, ky + 16);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 32px ${FONT_STACK}`;
      ctx.fillText(fitTextToWidth(ctx, st.value, kpiW - 28), kx + 16, ky + 42);
    });
  } else {
    let curY = pad + 56;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    ctx.fillStyle = '#FACC15';
    ctx.font = `800 16px ${FONT_STACK}`;
    ctx.fillText(
      lang === 'bn'
        ? `স্পয়লার-মুক্ত ফলাফল · পাজল #${formatNumber(daily.puzzleNumber, 'bn')}`
        : `SPOILER-FREE RESULT · PUZZLE #${daily.puzzleNumber}`,
      width / 2,
      curY
    );
    curY += 32;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 94px ${FONT_STACK}`;
    ctx.fillText(scoreLabel, width / 2, curY);
    curY += 108;

    ctx.fillStyle = daily.won ? '#6EE7B7' : '#FCA5A5';
    ctx.font = `800 30px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, headlineText, innerW), width / 2, curY);
    curY += 56;

    const gridH = 440;
    drawClueGrid(pad, curY, innerW, gridH);
    curY += gridH + 30;

    const cols = statItems.length;
    const kpiGap = 16;
    const kpiW = (innerW - kpiGap * (cols - 1)) / cols;
    const kpiH = 128;

    statItems.forEach((st, idx) => {
      const kx = pad + idx * (kpiW + kpiGap);
      roundRectPath(ctx, kx, curY, kpiW, kpiH, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.strokeStyle = st.highlight
        ? 'rgba(250, 204, 21, 0.48)'
        : 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = st.highlight ? '#FACC15' : 'rgba(255,255,255,0.7)';
      ctx.font = `800 13px ${FONT_STACK}`;
      ctx.fillText(fitTextToWidth(ctx, st.label, kpiW - 20), kx + kpiW / 2, curY + 24);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 40px ${FONT_STACK}`;
      ctx.fillText(fitTextToWidth(ctx, st.value, kpiW - 20), kx + kpiW / 2, curY + 56);
    });
  }

  // Footer
  const footerY = height - (isLandscape ? 24 : 32);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, footerY - 18);
  ctx.lineTo(width - pad, footerY - 18);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.font = `700 ${isLandscape ? 13 : 15}px ${FONT_STACK}`;
  ctx.fillText('cricketer.bd/daily', pad, footerY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FACC15';
  ctx.fillText(
    lang === 'bn'
      ? 'আজকের টাইগারকে চিনতে পারবেন?'
      : 'Can you guess today’s Mystery Tiger?',
    width - pad,
    footerY
  );

  return canvasToGeneratedCard(canvas);
}

export interface CapCertificatePayload {
  id: string;
  formatKey: 'men-test' | 'men-odi' | 'men-t20i' | 'women-odi' | 'women-t20i';
  division: 'men' | 'women';
  capNumber: number;
  formatLabelEn: string;
  formatLabelBn: string;
  shortFormatEn: string;
  shortFormatBn: string;
  playerNameEn: string;
  playerNameBn: string;
  debutDateFormattedEn: string;
  debutDateFormattedBn: string;
  opponentEn: string;
  opponentBn: string;
  venueEn: string;
  venueBn: string;
  inaugural?: boolean;
  highlightEn?: string;
  highlightBn?: string;
  imageUrl?: string;
  roleEn?: string;
  roleBn?: string;
}

function wrapCapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ');
        lines.push(fitTextToWidth(ctx, rest, maxWidth));
        return lines;
      }
    }
  }
  lines.push(fitTextToWidth(ctx, current, maxWidth));
  return lines.slice(0, maxLines);
}

export async function generateCapCertificatePng(params: {
  cap: CapCertificatePayload;
  lang: Language;
  aspect: 'landscape' | 'square';
}): Promise<GeneratedStatCard> {
  const { cap, lang, aspect } = params;
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available fonts
    }
  }

  const width = aspect === 'landscape' ? 1200 : 1080;
  const height = aspect === 'landscape' ? 630 : 1080;
  const isLandscape = aspect === 'landscape';
  const isWomen = cap.division === 'women';

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const avatarImg = await loadCorsSafeImage(cap.imageUrl);

  // Archival heritage backdrop (Emerald/Gold for Men, Crimson-Emerald/Gold for Women)
  const bg = ctx.createLinearGradient(0, 0, width, height);
  if (isWomen) {
    bg.addColorStop(0, '#360B18');
    bg.addColorStop(0.55, '#1F0C17');
    bg.addColorStop(1, '#081F19');
  } else {
    bg.addColorStop(0, '#02261C');
    bg.addColorStop(0.55, '#033A2B');
    bg.addColorStop(1, '#061B15');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Soft gold archival spotlight behind emblem
  const glow = ctx.createRadialGradient(
    width * (isLandscape ? 0.24 : 0.5),
    height * (isLandscape ? 0.48 : 0.34),
    24,
    width * (isLandscape ? 0.24 : 0.5),
    height * (isLandscape ? 0.48 : 0.34),
    width * 0.44
  );
  glow.addColorStop(0, isWomen ? 'rgba(244, 42, 65, 0.20)' : 'rgba(250, 204, 21, 0.16)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Top tricolor bar
  ctx.fillStyle = '#F42A41';
  ctx.fillRect(0, 0, width * 0.34, 6);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(width * 0.34, 0, width * 0.66, 6);

  // Double-line archival certificate border
  const frameInset = isLandscape ? 22 : 28;
  roundRectPath(
    ctx,
    frameInset,
    frameInset + 4,
    width - frameInset * 2,
    height - frameInset * 2 - 4,
    20
  );
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.36)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  roundRectPath(
    ctx,
    frameInset + 8,
    frameInset + 12,
    width - (frameInset + 8) * 2,
    height - (frameInset + 8) * 2 - 4,
    14
  );
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const pad = isLandscape ? 54 : 64;
  const innerW = width - pad * 2;
  const t = translations[lang].statCard;

  const capNumStr = `#${formatNumber(cap.capNumber, lang)}`;
  const playerName = lang === 'bn' ? cap.playerNameBn : cap.playerNameEn;
  const formatTitle = lang === 'bn' ? cap.formatLabelBn : cap.formatLabelEn;
  const debutDate = lang === 'bn' ? cap.debutDateFormattedBn : cap.debutDateFormattedEn;
  const opponent = lang === 'bn' ? cap.opponentBn : cap.opponentEn;
  const venue = lang === 'bn' ? cap.venueBn : cap.venueEn;
  const highlight = lang === 'bn' ? cap.highlightBn : cap.highlightEn;
  const roleLabel = lang === 'bn' ? cap.roleBn : cap.roleEn;

  // Header brand + seal
  const topY = isLandscape ? 52 : 62;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FACC15';
  ctx.font = `800 ${isLandscape ? 13 : 15}px ${FONT_STACK}`;
  ctx.fillText(t.capCardBadge, pad, topY);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `800 ${isLandscape ? 14 : 16}px ${FONT_STACK}`;
  ctx.fillText('CRICKETER.BD', width - pad, topY);

  // Subtle divider
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, topY + 28);
  ctx.lineTo(width - pad, topY + 28);
  ctx.stroke();

  if (isLandscape) {
    // Left Heritage Plaque Column
    const leftW = 360;
    const leftX = pad;
    const contentTop = topY + 48;
    const contentH = height - contentTop - 78;

    roundRectPath(ctx, leftX, contentTop, leftW, contentH, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.30)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Giant Cap Number crest
    const centerLeftX = leftX + leftW / 2;
    drawAvatarCircle(
      ctx,
      avatarImg,
      cap.playerNameEn,
      cap.division,
      centerLeftX,
      contentTop + 108,
      74,
      isWomen ? '#FB7185' : '#FACC15'
    );

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = `800 13px ${FONT_STACK}`;
    ctx.fillText(
      (lang === 'bn' ? cap.shortFormatBn : cap.shortFormatEn).toUpperCase(),
      centerLeftX,
      contentTop + 204
    );

    ctx.fillStyle = '#FACC15';
    ctx.font = `900 84px ${FONT_STACK}`;
    ctx.fillText(capNumStr, centerLeftX, contentTop + 226);

    if (cap.inaugural) {
      ctx.fillStyle = isWomen ? '#FDA4AF' : '#6EE7B7';
      ctx.font = `800 13px ${FONT_STACK}`;
      ctx.fillText(
        lang === 'bn' ? 'অভিষেক একাদশ · ঐতিহাসিক ক্যাপ' : 'INAUGURAL XI · FOUNDATION CAP',
        centerLeftX,
        contentTop + 332
      );
    } else if (roleLabel) {
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.font = `700 14px ${FONT_STACK}`;
      ctx.fillText(fitTextToWidth(ctx, roleLabel, leftW - 36), centerLeftX, contentTop + 332);
    }

    // Right Certificate Details Column
    const rightX = leftX + leftW + 42;
    const rightW = width - pad - rightX;
    let curY = contentTop + 8;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = isWomen ? '#FDA4AF' : '#6EE7B7';
    ctx.font = `800 15px ${FONT_STACK}`;
    ctx.fillText(formatTitle.toUpperCase(), rightX, curY);
    curY += 30;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 44px ${FONT_STACK}`;
    const nameLines = wrapCapTextLines(ctx, playerName, rightW, 2);
    nameLines.forEach((line) => {
      ctx.fillText(line, rightX, curY);
      curY += 50;
    });
    curY += 10;

    // 3 Archival Metadata Cells (Debut Date, Opponent, Venue)
    const metaRows: Array<{ label: string; value: string }> = [
      {
        label: lang === 'bn' ? 'অভিষেকের তারিখ' : 'DEBUT DATE',
        value: debutDate,
      },
      {
        label: lang === 'bn' ? 'প্রতিপক্ষ' : 'OPPONENT',
        value: lang === 'bn' ? `বনাম ${opponent}` : `vs ${opponent}`,
      },
      {
        label: lang === 'bn' ? 'ভেন্যু' : 'VENUE',
        value: venue,
      },
    ];

    const halfW = (rightW - 14) / 2;
    metaRows.slice(0, 2).forEach((item, idx) => {
      const mx = rightX + idx * (halfW + 14);
      roundRectPath(ctx, mx, curY, halfW, 74, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#FACC15';
      ctx.font = `800 11px ${FONT_STACK}`;
      ctx.fillText(item.label, mx + 16, curY + 14);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 20px ${FONT_STACK}`;
      ctx.fillText(fitTextToWidth(ctx, item.value, halfW - 32), mx + 16, curY + 36);
    });
    curY += 86;

    // Venue full-width row
    roundRectPath(ctx, rightX, curY, rightW, 68, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.font = `800 11px ${FONT_STACK}`;
    ctx.fillText(metaRows[2].label, rightX + 16, curY + 12);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 18px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, metaRows[2].value, rightW - 32), rightX + 16, curY + 34);
    curY += 84;

    if (highlight) {
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = `600 16px ${FONT_STACK}`;
      const hlLines = wrapCapTextLines(ctx, `“${highlight}”`, rightW, 2);
      hlLines.forEach((line) => {
        ctx.fillText(line, rightX, curY);
        curY += 24;
      });
    }
  } else {
    // Square 1080×1080 Presentation Certificate
    let curY = topY + 58;
    const centerX = width / 2;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = isWomen ? '#FDA4AF' : '#6EE7B7';
    ctx.font = `800 18px ${FONT_STACK}`;
    ctx.fillText(formatTitle.toUpperCase(), centerX, curY);
    curY += 42;

    drawAvatarCircle(
      ctx,
      avatarImg,
      cap.playerNameEn,
      cap.division,
      centerX,
      curY + 96,
      92,
      isWomen ? '#FB7185' : '#FACC15'
    );
    curY += 216;

    // Giant Cap Number
    ctx.fillStyle = '#FACC15';
    ctx.font = `900 112px ${FONT_STACK}`;
    ctx.fillText(capNumStr, centerX, curY);
    curY += 120;

    // Player Name
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 50px ${FONT_STACK}`;
    const nameLines = wrapCapTextLines(ctx, playerName, innerW - 20, 2);
    nameLines.forEach((line) => {
      ctx.fillText(line, centerX, curY);
      curY += 58;
    });

    if (cap.inaugural) {
      curY += 6;
      ctx.fillStyle = isWomen ? '#FDA4AF' : '#6EE7B7';
      ctx.font = `800 16px ${FONT_STACK}`;
      ctx.fillText(
        lang === 'bn' ? 'অভিষেক একাদশ · ঐতিহাসিক ক্যাপ' : 'INAUGURAL XI · FOUNDATION CAP',
        centerX,
        curY
      );
      curY += 34;
    } else {
      curY += 18;
    }

    // Metadata cards
    const halfW = (innerW - 18) / 2;
    const boxY = curY;

    const topPairs = [
      {
        label: lang === 'bn' ? 'অভিষেকের তারিখ' : 'DEBUT DATE',
        value: debutDate,
      },
      {
        label: lang === 'bn' ? 'প্রতিপক্ষ' : 'OPPONENT',
        value: lang === 'bn' ? `বনাম ${opponent}` : `vs ${opponent}`,
      },
    ];

    topPairs.forEach((item, idx) => {
      const bx = pad + idx * (halfW + 18);
      roundRectPath(ctx, bx, boxY, halfW, 92, 16);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#FACC15';
      ctx.font = `800 13px ${FONT_STACK}`;
      ctx.fillText(item.label, bx + halfW / 2, boxY + 18);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 24px ${FONT_STACK}`;
      ctx.fillText(fitTextToWidth(ctx, item.value, halfW - 32), bx + halfW / 2, boxY + 46);
    });
    curY = boxY + 108;

    roundRectPath(ctx, pad, curY, innerW, 84, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 13px ${FONT_STACK}`;
    ctx.fillText(lang === 'bn' ? 'ভেন্যু' : 'VENUE', centerX, curY + 16);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 22px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, venue, innerW - 44), centerX, curY + 44);
    curY += 104;

    if (highlight) {
      ctx.fillStyle = 'rgba(255,255,255,0.84)';
      ctx.font = `600 19px ${FONT_STACK}`;
      const hlLines = wrapCapTextLines(ctx, `“${highlight}”`, innerW - 32, 2);
      hlLines.forEach((line) => {
        ctx.fillText(line, centerX, curY);
        curY += 28;
      });
    }
  }

  // Archival Footer
  const footerY = height - (isLandscape ? 46 : 56);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.20)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, footerY - 18);
  ctx.lineTo(width - pad, footerY - 18);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = `700 ${isLandscape ? 13 : 15}px ${FONT_STACK}`;
  ctx.fillText('cricketer.bd/caps', pad, footerY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FACC15';
  ctx.fillText(
    lang === 'bn'
      ? 'বাংলাদেশ ক্রিকেট অফিশিয়াল ক্যাপ আর্কাইভ'
      : 'Official Bangladesh International Cap Roll',
    width - pad,
    footerY
  );

  return canvasToGeneratedCard(canvas);
}

export interface MatchdayCardPayload {
  fixtureId: string;
  team: 'men' | 'women';
  formatLabelEn: string;
  formatLabelBn: string;
  seriesEn: string;
  seriesBn: string;
  matchLabelEn: string;
  matchLabelBn: string;
  opponentEn: string;
  opponentBn: string;
  venueEn: string;
  venueBn: string;
  kickoffEn: string;
  kickoffBn: string;
  winnerPickLabelEn: string;
  winnerPickLabelBn: string;
  banPct: number;
  oppPct: number;
  drawPct: number;
  totalWinnerVotes: number;
  starNameEn?: string;
  starNameBn?: string;
  starImageUrl?: string;
  starSharePct?: number;
  totalStarVotes: number;
}

export async function generateMatchdayCardPng(params: {
  matchday: MatchdayCardPayload;
  lang: Language;
  aspect: 'landscape' | 'square';
}): Promise<GeneratedStatCard> {
  const { matchday, lang, aspect } = params;
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available fonts
    }
  }

  const width = aspect === 'landscape' ? 1200 : 1080;
  const height = aspect === 'landscape' ? 630 : 1080;
  const isLandscape = aspect === 'landscape';
  const isWomen = matchday.team === 'women';

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const starImg = await loadCorsSafeImage(matchday.starImageUrl);

  // Stadium Matchday Atmosphere Backdrop
  const bg = ctx.createLinearGradient(0, 0, width, height);
  if (isWomen) {
    bg.addColorStop(0, '#340A18');
    bg.addColorStop(0.55, '#1A0E19');
    bg.addColorStop(1, '#07221B');
  } else {
    bg.addColorStop(0, '#02261C');
    bg.addColorStop(0.55, '#043A2B');
    bg.addColorStop(1, '#071B15');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(
    width * 0.78,
    height * 0.2,
    20,
    width * 0.78,
    height * 0.2,
    width * 0.55
  );
  glow.addColorStop(0, isWomen ? 'rgba(244, 42, 65, 0.22)' : 'rgba(250, 204, 21, 0.16)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Top tricolor bar
  ctx.fillStyle = '#F42A41';
  ctx.fillRect(0, 0, width * 0.34, 6);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(width * 0.34, 0, width * 0.66, 6);

  const pad = isLandscape ? 52 : 60;
  const innerW = width - pad * 2;
  const t = translations[lang].statCard;

  const seriesTitle = lang === 'bn' ? matchday.seriesBn : matchday.seriesEn;
  const formatLabel = lang === 'bn' ? matchday.formatLabelBn : matchday.formatLabelEn;
  const oppLabel = lang === 'bn' ? matchday.opponentBn : matchday.opponentEn;
  const banLabel =
    lang === 'bn'
      ? isWomen
        ? 'বাংলাদেশ নারী দল'
        : 'বাংলাদেশ'
      : isWomen
        ? 'Bangladesh Women'
        : 'Bangladesh';
  const venue = lang === 'bn' ? matchday.venueBn : matchday.venueEn;
  const kickoff = lang === 'bn' ? matchday.kickoffBn : matchday.kickoffEn;
  const winnerPick = lang === 'bn' ? matchday.winnerPickLabelBn : matchday.winnerPickLabelEn;
  const starName = lang === 'bn' ? matchday.starNameBn : matchday.starNameEn;

  // Header
  const topY = isLandscape ? 36 : 44;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FACC15';
  ctx.font = `800 ${isLandscape ? 13 : 15}px ${FONT_STACK}`;
  ctx.fillText(`${t.matchdayCardBadge} · ${formatLabel.toUpperCase()}`, pad, topY);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `800 ${isLandscape ? 14 : 16}px ${FONT_STACK}`;
  ctx.fillText('CRICKETER.BD', width - pad, topY);

  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, topY + 28);
  ctx.lineTo(width - pad, topY + 28);
  ctx.stroke();

  const drawPollBar = (x: number, y: number, w: number, h: number) => {
    const total = matchday.totalWinnerVotes;
    const bPct = total > 0 ? matchday.banPct : 50;
    const dPct = total > 0 ? matchday.drawPct : 0;

    ctx.save();
    roundRectPath(ctx, x, y, w, h, h / 2);
    ctx.clip();

    const banW = (w * bPct) / 100;
    const drawW = (w * dPct) / 100;
    const oppW = Math.max(0, w - banW - drawW);

    ctx.fillStyle = isWomen ? '#F43F5E' : '#10B981';
    ctx.fillRect(x, y, banW, h);
    if (drawW > 0) {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(x + banW, y, drawW, h);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(x + banW + drawW, y, oppW, h);
    ctx.restore();
  };

  if (isLandscape) {
    let curY = topY + 46;
    const leftW = 670;
    const rightX = pad + leftW + 34;
    const rightW = width - pad - rightX;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = isWomen ? '#FDA4AF' : '#6EE7B7';
    ctx.font = `700 16px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, seriesTitle, leftW), pad, curY);
    curY += 28;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 40px ${FONT_STACK}`;
    const matchupLine = lang === 'bn' ? `${banLabel} বনাম ${oppLabel}` : `${banLabel} vs ${oppLabel}`;
    const mLines = wrapCapTextLines(ctx, matchupLine, leftW, 2);
    mLines.forEach((line) => {
      ctx.fillText(line, pad, curY);
      curY += 46;
    });
    curY += 8;

    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = `600 16px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, `${kickoff} · ${venue}`, leftW), pad, curY);
    curY += 42;

    // Fan Match Winner Pick Card
    roundRectPath(ctx, pad, curY, leftW, 224, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.font = `800 12px ${FONT_STACK}`;
    ctx.fillText(
      lang === 'bn' ? 'আমার ম্যাচডে প্রেডিকশন' : 'MY MATCHDAY WINNER PICK',
      pad + 24,
      curY + 20
    );

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 34px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, winnerPick, leftW - 48), pad + 24, curY + 46);

    drawPollBar(pad + 24, curY + 112, leftW - 48, 22);

    ctx.font = `800 15px ${FONT_STACK}`;
    ctx.fillStyle = isWomen ? '#FDA4AF' : '#6EE7B7';
    ctx.textAlign = 'left';
    ctx.fillText(
      `${lang === 'bn' ? 'বাংলাদেশ' : 'BAN'} ${formatNumber(matchday.banPct, lang)}%`,
      pad + 24,
      curY + 148
    );

    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.textAlign = 'right';
    ctx.fillText(
      `${fitTextToWidth(ctx, oppLabel, 240)} ${formatNumber(matchday.oppPct, lang)}%`,
      pad + leftW - 24,
      curY + 148
    );

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.font = `700 13px ${FONT_STACK}`;
    ctx.fillText(
      lang === 'bn'
        ? `মোট ফ্যান ভোট: ${formatNumber(matchday.totalWinnerVotes, 'bn')}`
        : `Community Fan Votes: ${formatNumber(matchday.totalWinnerVotes, 'en')}`,
      pad + 24,
      curY + 184
    );

    // Right Column: Player to Watch Panel
    const cardTop = topY + 46;
    const cardH = height - cardTop - 78;
    roundRectPath(ctx, rightX, cardTop, rightW, cardH, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const rCenterX = rightX + rightW / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 12px ${FONT_STACK}`;
    ctx.fillText(
      lang === 'bn' ? 'নজরে থাকবেন যে তারকা' : 'PLAYER TO WATCH PICK',
      rCenterX,
      cardTop + 26
    );

    drawAvatarCircle(
      ctx,
      starImg,
      matchday.starNameEn || 'Bangladesh',
      matchday.team,
      rCenterX,
      cardTop + 150,
      82,
      isWomen ? '#FB7185' : '#FACC15'
    );

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 28px ${FONT_STACK}`;
    const sLines = wrapCapTextLines(
      ctx,
      starName || (lang === 'bn' ? 'বাংলাদেশ স্কোয়াড' : 'Bangladesh XI'),
      rightW - 44,
      2
    );
    let sy = cardTop + 258;
    sLines.forEach((l) => {
      ctx.fillText(l, rCenterX, sy);
      sy += 34;
    });

    if (typeof matchday.starSharePct === 'number' && matchday.totalStarVotes > 0) {
      ctx.fillStyle = isWomen ? '#FDA4AF' : '#6EE7B7';
      ctx.font = `800 16px ${FONT_STACK}`;
      ctx.fillText(
        lang === 'bn'
          ? `${formatNumber(matchday.starSharePct, 'bn')}% ফ্যানের পছন্দ`
          : `${formatNumber(matchday.starSharePct, 'en')}% fan backing`,
        rCenterX,
        sy + 14
      );
    }
  } else {
    // Square 1080×1080 Matchday Card
    let curY = topY + 52;
    const cx = width / 2;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = isWomen ? '#FDA4AF' : '#6EE7B7';
    ctx.font = `700 20px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, seriesTitle, innerW), cx, curY);
    curY += 34;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 50px ${FONT_STACK}`;
    const matchupLine = lang === 'bn' ? `${banLabel} বনাম ${oppLabel}` : `${banLabel} vs ${oppLabel}`;
    const mLines = wrapCapTextLines(ctx, matchupLine, innerW, 2);
    mLines.forEach((line) => {
      ctx.fillText(line, cx, curY);
      curY += 58;
    });
    curY += 8;

    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = `600 18px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, `${kickoff} · ${venue}`, innerW), cx, curY);
    curY += 48;

    // Winner Pick Panel
    roundRectPath(ctx, pad, curY, innerW, 240, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 14px ${FONT_STACK}`;
    ctx.fillText(
      lang === 'bn' ? 'আমার ম্যাচডে প্রেডিকশন' : 'MY MATCHDAY WINNER PICK',
      cx,
      curY + 24
    );

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 42px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, winnerPick, innerW - 60), cx, curY + 56);

    drawPollBar(pad + 36, curY + 132, innerW - 72, 26);

    ctx.font = `800 18px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = isWomen ? '#FDA4AF' : '#6EE7B7';
    ctx.fillText(
      `${lang === 'bn' ? 'বাংলাদেশ' : 'BAN'} ${formatNumber(matchday.banPct, lang)}%`,
      pad + 36,
      curY + 176
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(
      `${fitTextToWidth(ctx, oppLabel, 340)} ${formatNumber(matchday.oppPct, lang)}%`,
      pad + innerW - 36,
      curY + 176
    );
    curY += 268;

    // Player to Watch Horizontal Showcase
    roundRectPath(ctx, pad, curY, innerW, 250, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    drawAvatarCircle(
      ctx,
      starImg,
      matchday.starNameEn || 'Bangladesh',
      matchday.team,
      pad + 136,
      curY + 125,
      84,
      isWomen ? '#FB7185' : '#FACC15'
    );

    const textX = pad + 260;
    const textW = innerW - 296;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 14px ${FONT_STACK}`;
    ctx.fillText(
      lang === 'bn' ? 'নজরে থাকবেন যে তারকা' : 'PLAYER TO WATCH PICK',
      textX,
      curY + 52
    );

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 38px ${FONT_STACK}`;
    const sLines = wrapCapTextLines(
      ctx,
      starName || (lang === 'bn' ? 'বাংলাদেশ স্কোয়াড' : 'Bangladesh XI'),
      textW,
      2
    );
    let sy = curY + 86;
    sLines.forEach((l) => {
      ctx.fillText(l, textX, sy);
      sy += 44;
    });

    if (typeof matchday.starSharePct === 'number' && matchday.totalStarVotes > 0) {
      ctx.fillStyle = isWomen ? '#FDA4AF' : '#6EE7B7';
      ctx.font = `800 18px ${FONT_STACK}`;
      ctx.fillText(
        lang === 'bn'
          ? `${formatNumber(matchday.starSharePct, 'bn')}% ফ্যানের পছন্দ (${formatNumber(matchday.totalStarVotes, 'bn')} ভোট)`
          : `${formatNumber(matchday.starSharePct, 'en')}% fan backing (${formatNumber(matchday.totalStarVotes, 'en')} votes)`,
        textX,
        sy + 10
      );
    }
  }

  // Footer
  const footerY = height - (isLandscape ? 32 : 42);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, footerY - 18);
  ctx.lineTo(width - pad, footerY - 18);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = `700 ${isLandscape ? 13 : 15}px ${FONT_STACK}`;
  ctx.fillText('cricketer.bd/fixtures', pad, footerY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FACC15';
  ctx.fillText(
    lang === 'bn' ? 'আপনার ম্যাচডে প্রেডিকশন দিন!' : 'Cast your Matchday Prediction!',
    width - pad,
    footerY
  );

  return canvasToGeneratedCard(canvas);
}

export interface DebateVerdictCardPayload {
  debateId: string;
  categoryEn: string;
  categoryBn: string;
  titleEn: string;
  titleBn: string;
  questionEn: string;
  questionBn: string;
  sideANameEn: string;
  sideANameBn: string;
  sideAMetricEn: string;
  sideAMetricBn: string;
  sideAImageUrl?: string;
  sideADivision: 'men' | 'women';
  sideBNameEn: string;
  sideBNameBn: string;
  sideBMetricEn: string;
  sideBMetricBn: string;
  sideBImageUrl?: string;
  sideBDivision: 'men' | 'women';
  sideAPct: number;
  sideBPct: number;
  totalVotes: number;
  userVote?: 'sideA' | 'sideB' | null;
}

export async function generateDebateCardPng(params: {
  debate: DebateVerdictCardPayload;
  lang: Language;
  aspect: 'landscape' | 'square';
}): Promise<GeneratedStatCard> {
  const { debate, lang, aspect } = params;
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available fonts
    }
  }

  const width = aspect === 'landscape' ? 1200 : 1080;
  const height = aspect === 'landscape' ? 630 : 1080;
  const isLandscape = aspect === 'landscape';
  const isWomen = debate.sideADivision === 'women' && debate.sideBDivision === 'women';

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const [imgA, imgB] = await Promise.all([
    loadCorsSafeImage(debate.sideAImageUrl),
    loadCorsSafeImage(debate.sideBImageUrl),
  ]);

  // Archival Arena Backdrop
  const bg = ctx.createLinearGradient(0, 0, width, height);
  if (isWomen) {
    bg.addColorStop(0, '#36091B');
    bg.addColorStop(0.52, '#1A0D19');
    bg.addColorStop(1, '#06221B');
  } else {
    bg.addColorStop(0, '#02271D');
    bg.addColorStop(0.5, '#04382A');
    bg.addColorStop(1, '#081813');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const glowLeft = ctx.createRadialGradient(
    width * 0.2,
    height * 0.45,
    20,
    width * 0.2,
    height * 0.45,
    width * 0.45
  );
  glowLeft.addColorStop(0, isWomen ? 'rgba(244, 63, 94, 0.18)' : 'rgba(16, 185, 129, 0.18)');
  glowLeft.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowLeft;
  ctx.fillRect(0, 0, width, height);

  const glowRight = ctx.createRadialGradient(
    width * 0.82,
    height * 0.42,
    20,
    width * 0.82,
    height * 0.42,
    width * 0.45
  );
  glowRight.addColorStop(0, 'rgba(250, 204, 21, 0.15)');
  glowRight.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowRight;
  ctx.fillRect(0, 0, width, height);

  // Top tricolor bar
  ctx.fillStyle = '#F42A41';
  ctx.fillRect(0, 0, width * 0.34, 6);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(width * 0.34, 0, width * 0.66, 6);

  const pad = isLandscape ? 48 : 56;
  const innerW = width - pad * 2;
  const t = translations[lang].statCard;

  const categoryLabel = lang === 'bn' ? debate.categoryBn : debate.categoryEn;
  const titleText = lang === 'bn' ? debate.titleBn : debate.titleEn;
  const questionText = lang === 'bn' ? debate.questionBn : debate.questionEn;
  const sideAName = lang === 'bn' ? debate.sideANameBn : debate.sideANameEn;
  const sideBName = lang === 'bn' ? debate.sideBNameBn : debate.sideBNameEn;
  const sideAMetric = lang === 'bn' ? debate.sideAMetricBn : debate.sideAMetricEn;
  const sideBMetric = lang === 'bn' ? debate.sideBMetricBn : debate.sideBMetricEn;

  const myPickLabel =
    debate.userVote === 'sideA'
      ? sideAName
      : debate.userVote === 'sideB'
        ? sideBName
        : debate.sideAPct >= debate.sideBPct
          ? sideAName
          : sideBName;

  const verdictHeading =
    debate.userVote
      ? lang === 'bn'
        ? 'আমার চূড়ান্ত রায়'
        : 'MY DEBATE VERDICT'
      : lang === 'bn'
        ? 'দর্শকদের জরিপে এগিয়ে'
        : 'COMMUNITY FRONT-RUNNER';

  // Header
  const topY = isLandscape ? 32 : 42;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FACC15';
  ctx.font = `800 ${isLandscape ? 13 : 15}px ${FONT_STACK}`;
  ctx.fillText(`${t.debateCardBadge} · ${categoryLabel.toUpperCase()}`, pad, topY);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.86)';
  ctx.font = `800 ${isLandscape ? 14 : 16}px ${FONT_STACK}`;
  ctx.fillText('CRICKETER.BD', width - pad, topY);

  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, topY + 28);
  ctx.lineTo(width - pad, topY + 28);
  ctx.stroke();

  const drawTugBar = (x: number, y: number, w: number, h: number) => {
    const aPct = debate.totalVotes > 0 ? debate.sideAPct : 50;
    const aWidth = Math.max(0, Math.min(w, (w * aPct) / 100));

    ctx.save();
    roundRectPath(ctx, x, y, w, h, h / 2);
    ctx.clip();

    ctx.fillStyle = isWomen ? '#FB7185' : '#10B981';
    ctx.fillRect(x, y, aWidth, h);

    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(x + aWidth, y, w - aWidth, h);

    // Center divider glint
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(x + aWidth - 1.5, y, 3, h);
    ctx.restore();
  };

  const drawVsCrest = (cx: number, cy: number, radius: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FACC15';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FACC15';
    ctx.font = `900 ${Math.round(radius * 0.72)}px ${FONT_STACK}`;
    ctx.fillText('VS', cx, cy + 1);
    ctx.restore();
  };

  if (isLandscape) {
    // Title
    let curY = topY + 44;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 30px ${FONT_STACK}`;
    const titleLines = wrapCapTextLines(ctx, titleText, innerW - 20, 2);
    titleLines.forEach((line) => {
      ctx.fillText(line, width / 2, curY);
      curY += 36;
    });

    // Side-by-Side Showdown Panels
    const panelTop = curY + 14;
    const panelH = 248;
    const gap = 36;
    const panelW = (innerW - gap) / 2;
    const leftX = pad;
    const rightX = pad + panelW + gap;

    const drawSidePanel = (
      x: number,
      sideKey: 'sideA' | 'sideB',
      img: HTMLImageElement | null,
      nameEn: string,
      displayName: string,
      metric: string,
      division: 'men' | 'women',
      pct: number
    ) => {
      const isPicked = debate.userVote === sideKey;
      const accent =
        sideKey === 'sideA' ? (isWomen ? '#FB7185' : '#10B981') : '#FACC15';

      roundRectPath(ctx, x, panelTop, panelW, panelH, 20);
      ctx.fillStyle = isPicked ? 'rgba(250, 204, 21, 0.11)' : 'rgba(255,255,255,0.06)';
      ctx.fill();
      ctx.strokeStyle = isPicked ? 'rgba(250, 204, 21, 0.72)' : 'rgba(255,255,255,0.14)';
      ctx.lineWidth = isPicked ? 2 : 1.2;
      ctx.stroke();

      const avatarCx = x + 92;
      const avatarCy = panelTop + panelH / 2;
      drawAvatarCircle(ctx, img, nameEn, division, avatarCx, avatarCy, 64, accent);

      const textX = x + 174;
      const textW = panelW - 196;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      ctx.fillStyle = isPicked ? '#FACC15' : accent;
      ctx.font = `800 12px ${FONT_STACK}`;
      ctx.fillText(
        isPicked
          ? lang === 'bn'
            ? '★ আমার পছন্দ'
            : '★ MY PICK'
          : sideKey === 'sideA'
            ? lang === 'bn'
              ? 'পক্ষ ক'
              : 'SIDE A'
            : lang === 'bn'
              ? 'পক্ষ খ'
              : 'SIDE B',
        textX,
        panelTop + 26
      );

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 24px ${FONT_STACK}`;
      const nameLines = wrapCapTextLines(ctx, displayName, textW, 2);
      let ny = panelTop + 50;
      nameLines.forEach((line) => {
        ctx.fillText(line, textX, ny);
        ny += 30;
      });

      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = `700 15px ${FONT_STACK}`;
      ctx.fillText(fitTextToWidth(ctx, metric, textW), textX, ny + 8);

      ctx.fillStyle = accent;
      ctx.font = `900 32px ${FONT_STACK}`;
      ctx.fillText(`${formatNumber(pct, lang)}%`, textX, panelTop + panelH - 58);
    };

    drawSidePanel(
      leftX,
      'sideA',
      imgA,
      debate.sideANameEn,
      sideAName,
      sideAMetric,
      debate.sideADivision,
      debate.sideAPct
    );
    drawSidePanel(
      rightX,
      'sideB',
      imgB,
      debate.sideBNameEn,
      sideBName,
      sideBMetric,
      debate.sideBDivision,
      debate.sideBPct
    );
    drawVsCrest(width / 2, panelTop + panelH / 2, 28);

    // Bottom Tug-of-War & Verdict Strip
    const barTop = panelTop + panelH + 22;
    drawTugBar(pad, barTop, innerW, 20);

    const metaY = barTop + 32;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 13px ${FONT_STACK}`;
    ctx.fillText(`${verdictHeading}: `, pad, metaY);
    const headingW = ctx.measureText(`${verdictHeading}: `).width;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 15px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, myPickLabel, 540), pad + headingW, metaY - 1);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = `700 14px ${FONT_STACK}`;
    ctx.fillText(
      lang === 'bn'
        ? `মোট ভোট: ${formatNumber(debate.totalVotes, 'bn')}`
        : `Community Ballots: ${formatNumber(debate.totalVotes, 'en')}`,
      width - pad,
      metaY
    );
  } else {
    // Square 1080×1080 Debate Verdict Card
    let curY = topY + 52;
    const cx = width / 2;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 40px ${FONT_STACK}`;
    const titleLines = wrapCapTextLines(ctx, titleText, innerW, 2);
    titleLines.forEach((line) => {
      ctx.fillText(line, cx, curY);
      curY += 48;
    });

    curY += 8;
    ctx.fillStyle = 'rgba(255,255,255,0.76)';
    ctx.font = `600 19px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, questionText, innerW), cx, curY);
    curY += 48;

    // Two tall portrait showdown panels
    const panelH = 420;
    const gap = 30;
    const panelW = (innerW - gap) / 2;
    const leftX = pad;
    const rightX = pad + panelW + gap;

    const drawSquareSide = (
      x: number,
      sideKey: 'sideA' | 'sideB',
      img: HTMLImageElement | null,
      nameEn: string,
      displayName: string,
      metric: string,
      division: 'men' | 'women',
      pct: number
    ) => {
      const isPicked = debate.userVote === sideKey;
      const accent =
        sideKey === 'sideA' ? (isWomen ? '#FB7185' : '#10B981') : '#FACC15';
      const panelCx = x + panelW / 2;

      roundRectPath(ctx, x, curY, panelW, panelH, 24);
      ctx.fillStyle = isPicked ? 'rgba(250, 204, 21, 0.12)' : 'rgba(255,255,255,0.06)';
      ctx.fill();
      ctx.strokeStyle = isPicked ? 'rgba(250, 204, 21, 0.78)' : 'rgba(255,255,255,0.14)';
      ctx.lineWidth = isPicked ? 2.2 : 1.2;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = isPicked ? '#FACC15' : accent;
      ctx.font = `800 14px ${FONT_STACK}`;
      ctx.fillText(
        isPicked
          ? lang === 'bn'
            ? '★ আমার পছন্দ'
            : '★ MY PICK'
          : sideKey === 'sideA'
            ? lang === 'bn'
              ? 'পক্ষ ক'
              : 'SIDE A'
            : lang === 'bn'
              ? 'পক্ষ খ'
              : 'SIDE B',
        panelCx,
        curY + 24
      );

      drawAvatarCircle(ctx, img, nameEn, division, panelCx, curY + 148, 82, accent);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 28px ${FONT_STACK}`;
      const nLines = wrapCapTextLines(ctx, displayName, panelW - 36, 2);
      let ny = curY + 250;
      nLines.forEach((line) => {
        ctx.fillText(line, panelCx, ny);
        ny += 34;
      });

      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = `700 17px ${FONT_STACK}`;
      ctx.fillText(fitTextToWidth(ctx, metric, panelW - 36), panelCx, ny + 6);

      ctx.fillStyle = accent;
      ctx.font = `900 38px ${FONT_STACK}`;
      ctx.fillText(`${formatNumber(pct, lang)}%`, panelCx, curY + panelH - 58);
    };

    drawSquareSide(
      leftX,
      'sideA',
      imgA,
      debate.sideANameEn,
      sideAName,
      sideAMetric,
      debate.sideADivision,
      debate.sideAPct
    );
    drawSquareSide(
      rightX,
      'sideB',
      imgB,
      debate.sideBNameEn,
      sideBName,
      sideBMetric,
      debate.sideBDivision,
      debate.sideBPct
    );
    drawVsCrest(cx, curY + 148, 34);

    curY += panelH + 34;

    // Verdict Summary & Tug Bar Box
    roundRectPath(ctx, pad, curY, innerW, 206, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 14px ${FONT_STACK}`;
    ctx.fillText(verdictHeading, cx, curY + 22);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 34px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, myPickLabel, innerW - 56), cx, curY + 50);

    drawTugBar(pad + 36, curY + 114, innerW - 72, 26);

    ctx.font = `700 16px ${FONT_STACK}`;
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.fillText(
      lang === 'bn'
        ? `মোট ফ্যান ব্যালট: ${formatNumber(debate.totalVotes, 'bn')}`
        : `Total Community Ballots: ${formatNumber(debate.totalVotes, 'en')}`,
      cx,
      curY + 158
    );
  }

  // Footer
  const footerY = height - (isLandscape ? 30 : 40);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, footerY - 18);
  ctx.lineTo(width - pad, footerY - 18);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = `700 ${isLandscape ? 13 : 15}px ${FONT_STACK}`;
  ctx.fillText('cricketer.bd/debates', pad, footerY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FACC15';
  ctx.fillText(
    lang === 'bn' ? 'আপনার রায় দিন বিতর্ক মঞ্চে!' : 'Settle the debate on Cricketer.bd!',
    width - pad,
    footerY
  );

  return canvasToGeneratedCard(canvas);
}

export interface FanPassportCardPayload {
  passportCode: string;
  fanName: string;
  homeDistrictEn: string;
  homeDistrictBn: string;
  favoriteFormatLabelEn: string;
  favoriteFormatLabelBn: string;
  favoriteLegendNameEn: string;
  favoriteLegendNameBn: string;
  favoriteLegendImageUrl?: string;
  favoriteLegendDivision?: 'men' | 'women';
  rankLevel: number;
  rankTitleEn: string;
  rankTitleBn: string;
  rankAccentHex: string;
  totalXp: number;
  maxXp: number;
  unlockedBadges: number;
  totalBadges: number;
  topBadgeTitlesEn: string[];
  topBadgeTitlesBn: string[];
  stats: {
    favorites: number;
    dailyStreak: number;
    quizBestPct: number;
    debatesVoted: number;
  };
}

/**
 * Generates an Official Bilingual Tigers Fan Passport PNG Card
 * in landscape (1200×630) or square (1080×1080) format.
 */
export async function generateFanPassportCardPng(params: {
  passport: FanPassportCardPayload;
  lang: Language;
  aspect: 'landscape' | 'square';
}): Promise<GeneratedStatCard> {
  const { passport, lang, aspect } = params;
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available fonts
    }
  }

  const width = aspect === 'landscape' ? 1200 : 1080;
  const height = aspect === 'landscape' ? 630 : 1080;
  const isLandscape = aspect === 'landscape';

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const legendImg = await loadCorsSafeImage(passport.favoriteLegendImageUrl);
  const rankAccent = passport.rankAccentHex || '#FACC15';

  // Deep Bangladesh Passport Bottle-Green Archival Backdrop
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#02261C');
  bg.addColorStop(0.48, '#043B2D');
  bg.addColorStop(1, '#061A14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient archival watermark circles (passport guilloche feel)
  ctx.save();
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.06)';
  ctx.lineWidth = 1.5;
  const wmCx = isLandscape ? width * 0.78 : width * 0.5;
  const wmCy = isLandscape ? height * 0.48 : height * 0.34;
  [120, 170, 220, 270].forEach((r) => {
    ctx.beginPath();
    ctx.arc(wmCx, wmCy, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.restore();

  // Warm gold & crimson glows
  const glowGold = ctx.createRadialGradient(
    width * 0.85,
    height * 0.2,
    20,
    width * 0.85,
    height * 0.2,
    width * 0.45
  );
  glowGold.addColorStop(0, 'rgba(250, 204, 21, 0.14)');
  glowGold.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowGold;
  ctx.fillRect(0, 0, width, height);

  const glowRed = ctx.createRadialGradient(
    width * 0.15,
    height * 0.82,
    10,
    width * 0.15,
    height * 0.82,
    width * 0.38
  );
  glowRed.addColorStop(0, 'rgba(244, 42, 65, 0.14)');
  glowRed.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowRed;
  ctx.fillRect(0, 0, width, height);

  // Outer gilded passport border frame
  const frameInset = isLandscape ? 16 : 20;
  roundRectPath(ctx, frameInset, frameInset, width - frameInset * 2, height - frameInset * 2, 18);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.34)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Top tricolor bar
  ctx.fillStyle = '#F42A41';
  ctx.fillRect(0, 0, width * 0.32, 6);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(width * 0.32, 0, width * 0.68, 6);

  const pad = isLandscape ? 48 : 56;
  const innerW = width - pad * 2;
  const t = translations[lang].statCard;

  const districtText = lang === 'bn' ? passport.homeDistrictBn : passport.homeDistrictEn;
  const formatText = lang === 'bn' ? passport.favoriteFormatLabelBn : passport.favoriteFormatLabelEn;
  const legendText = lang === 'bn' ? passport.favoriteLegendNameBn : passport.favoriteLegendNameEn;
  const rankTitle = lang === 'bn' ? passport.rankTitleBn : passport.rankTitleEn;
  const topBadges = (lang === 'bn' ? passport.topBadgeTitlesBn : passport.topBadgeTitlesEn).slice(
    0,
    4
  );
  const xpPct = Math.min(100, Math.round((passport.totalXp / Math.max(1, passport.maxXp)) * 100));

  // Header
  const topY = isLandscape ? 36 : 46;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FACC15';
  ctx.font = `800 ${isLandscape ? 13 : 15}px ${FONT_STACK}`;
  ctx.fillText(t.passportCardBadge.toUpperCase(), pad, topY);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = `800 ${isLandscape ? 14 : 16}px ${FONT_STACK}`;
  ctx.fillText(`NO. ${passport.passportCode}`, width - pad, topY);

  ctx.strokeStyle = 'rgba(250, 204, 21, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, topY + 28);
  ctx.lineTo(width - pad, topY + 28);
  ctx.stroke();

  const drawStatTile = (x: number, y: number, w: number, h: number, label: string, value: string) => {
    roundRectPath(ctx, x, y, w, h, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = `700 ${isLandscape ? 11 : 13}px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, label.toUpperCase(), w - 24), x + 14, y + 12);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${isLandscape ? 24 : 28}px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, value, w - 24), x + 14, y + (isLandscape ? 32 : 38));
  };

  if (isLandscape) {
    // Left column: Official Passport Holder Identity & Rank
    const leftW = 670;
    const rightX = pad + leftW + 28;
    const rightW = innerW - leftW - 28;
    const contentTop = topY + 48;

    // Fan Name & Rank line
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = rankAccent;
    ctx.font = `800 13px ${FONT_STACK}`;
    const rankLine =
      lang === 'bn'
        ? `স্তর ${formatNumber(passport.rankLevel, 'bn')} · ${rankTitle}`
        : `TIER ${passport.rankLevel} · ${rankTitle.toUpperCase()}`;
    ctx.fillText(rankLine, pad, contentTop);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 44px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, passport.fanName, leftW), pad, contentTop + 24);

    // 3 Identity Fields strip
    const idY = contentTop + 92;
    const idColW = (leftW - 24) / 3;
    const drawIdField = (x: number, label: string, val: string) => {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.font = `800 11px ${FONT_STACK}`;
      ctx.fillText(label.toUpperCase(), x, idY);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 18px ${FONT_STACK}`;
      ctx.fillText(fitTextToWidth(ctx, val, idColW - 8), x, idY + 18);
    };

    drawIdField(pad, lang === 'bn' ? 'নিজ জেলা' : 'Home District', districtText);
    drawIdField(pad + idColW + 12, lang === 'bn' ? 'প্রিয় ফরম্যাট' : 'Favorite Format', formatText);
    drawIdField(
      pad + (idColW + 12) * 2,
      lang === 'bn' ? 'অর্জিত ব্যাজ' : 'Badges Unlocked',
      `${formatNumber(passport.unlockedBadges, lang)} / ${formatNumber(passport.totalBadges, lang)}`
    );

    // XP Progress Panel
    const xpY = idY + 62;
    roundRectPath(ctx, pad, xpY, leftW, 74, 14);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = `800 13px ${FONT_STACK}`;
    ctx.fillText(
      lang === 'bn' ? 'টাইগার পাসপোর্ট এক্সপি অগ্রগতি' : 'TIGER PASSPORT XP PROGRESS',
      pad + 18,
      xpY + 14
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = '#FACC15';
    ctx.font = `900 15px ${FONT_STACK}`;
    ctx.fillText(
      `${formatNumber(passport.totalXp, lang)} / ${formatNumber(passport.maxXp, lang)} XP (${formatNumber(xpPct, lang)}%)`,
      pad + leftW - 18,
      xpY + 13
    );

    const barX = pad + 18;
    const barY = xpY + 42;
    const barW = leftW - 36;
    const barH = 14;
    roundRectPath(ctx, barX, barY, barW, barH, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();

    const fillW = Math.max(10, (barW * xpPct) / 100);
    roundRectPath(ctx, barX, barY, Math.min(barW, fillW), barH, 7);
    ctx.fillStyle = rankAccent;
    ctx.fill();

    // 4 Activity Ledger tiles
    const statsY = xpY + 94;
    const tileGap = 12;
    const tileW = (leftW - tileGap * 3) / 4;
    const tileH = 74;
    drawStatTile(
      pad,
      statsY,
      tileW,
      tileH,
      lang === 'bn' ? 'প্রিয় খেলোয়াড়' : 'Favorites',
      formatNumber(passport.stats.favorites, lang)
    );
    drawStatTile(
      pad + (tileW + tileGap),
      statsY,
      tileW,
      tileH,
      lang === 'bn' ? 'দৈনিক ধারা' : 'Daily Streak',
      `${formatNumber(passport.stats.dailyStreak, lang)}d`
    );
    drawStatTile(
      pad + (tileW + tileGap) * 2,
      statsY,
      tileW,
      tileH,
      lang === 'bn' ? 'কুইজ সেরা' : 'Quiz Best',
      `${formatNumber(passport.stats.quizBestPct, lang)}%`
    );
    drawStatTile(
      pad + (tileW + tileGap) * 3,
      statsY,
      tileW,
      tileH,
      lang === 'bn' ? 'বিতর্ক ভোট' : 'Debates',
      formatNumber(passport.stats.debatesVoted, lang)
    );

    // Right Column: Favorite Legend Portrait Card + Top Badges Stamp
    roundRectPath(ctx, rightX, contentTop, rightW, 384, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.32)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 12px ${FONT_STACK}`;
    ctx.fillText(
      lang === 'bn' ? 'প্রিয় কিংবদন্তি' : 'FAVORITE TIGER LEGEND',
      rightX + rightW / 2,
      contentTop + 20
    );

    drawAvatarCircle(
      ctx,
      legendImg,
      passport.favoriteLegendNameEn,
      passport.favoriteLegendDivision || 'men',
      rightX + rightW / 2,
      contentTop + 112,
      64,
      '#FACC15'
    );

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 22px ${FONT_STACK}`;
    ctx.fillText(
      fitTextToWidth(ctx, legendText, rightW - 32),
      rightX + rightW / 2,
      contentTop + 190
    );

    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rightX + 24, contentTop + 230);
    ctx.lineTo(rightX + rightW - 24, contentTop + 230);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(250, 204, 21, 0.9)';
    ctx.font = `800 11px ${FONT_STACK}`;
    ctx.fillText(
      lang === 'bn' ? 'অর্জিত ব্যাজ স্ট্যাম্প' : 'EARNED BADGE STAMPS',
      rightX + 24,
      contentTop + 244
    );

    if (topBadges.length === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.font = `600 14px ${FONT_STACK}`;
      ctx.fillText(
        lang === 'bn' ? 'পাসপোর্ট সাজিয়ে প্রথম ব্যাজ জিতুন!' : 'Customize & explore to unlock badges',
        rightX + 24,
        contentTop + 274
      );
    } else {
      topBadges.forEach((badgeLabel, idx) => {
        const by = contentTop + 268 + idx * 26;
        ctx.fillStyle = '#10B981';
        ctx.font = `900 14px ${FONT_STACK}`;
        ctx.fillText('✓', rightX + 24, by);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 14px ${FONT_STACK}`;
        ctx.fillText(fitTextToWidth(ctx, badgeLabel, rightW - 68), rightX + 44, by);
      });
    }
  } else {
    // Square 1080×1080 Official Passport Card
    let curY = topY + 54;
    const cx = width / 2;

    // Legend Portrait & Official Stamp Centerpiece
    drawAvatarCircle(
      ctx,
      legendImg,
      passport.favoriteLegendNameEn,
      passport.favoriteLegendDivision || 'men',
      cx,
      curY + 76,
      74,
      '#FACC15'
    );

    curY += 172;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = rankAccent;
    ctx.font = `800 16px ${FONT_STACK}`;
    const rankLine =
      lang === 'bn'
        ? `স্তর ${formatNumber(passport.rankLevel, 'bn')} · ${rankTitle}`
        : `TIER ${passport.rankLevel} · ${rankTitle.toUpperCase()}`;
    ctx.fillText(rankLine, cx, curY);

    curY += 30;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 50px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, passport.fanName, innerW), cx, curY);

    curY += 68;
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = `700 20px ${FONT_STACK}`;
    const subtitleLine =
      lang === 'bn'
        ? `${districtText} · প্রিয় ফরম্যাট: ${formatText} · প্রিয় কিংবদন্তি: ${legendText}`
        : `${districtText} · ${formatText} · Legend: ${legendText}`;
    ctx.fillText(fitTextToWidth(ctx, subtitleLine, innerW), cx, curY);

    // XP & Badges Panel
    curY += 52;
    roundRectPath(ctx, pad, curY, innerW, 114, 18);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.3)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.84)';
    ctx.font = `800 16px ${FONT_STACK}`;
    ctx.fillText(
      lang === 'bn'
        ? `অর্জিত ব্যাজ: ${formatNumber(passport.unlockedBadges, 'bn')} / ${formatNumber(passport.totalBadges, 'bn')}`
        : `BADGES UNLOCKED: ${passport.unlockedBadges} / ${passport.totalBadges}`,
      pad + 26,
      curY + 22
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = '#FACC15';
    ctx.font = `900 20px ${FONT_STACK}`;
    ctx.fillText(
      `${formatNumber(passport.totalXp, lang)} / ${formatNumber(passport.maxXp, lang)} XP`,
      pad + innerW - 26,
      curY + 20
    );

    const barX = pad + 26;
    const barY = curY + 64;
    const barW = innerW - 52;
    const barH = 22;
    roundRectPath(ctx, barX, barY, barW, barH, 11);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();

    const fillW = Math.max(14, (barW * xpPct) / 100);
    roundRectPath(ctx, barX, barY, Math.min(barW, fillW), barH, 11);
    ctx.fillStyle = rankAccent;
    ctx.fill();

    // 4 Activity Ledger Tiles (2x2 grid)
    curY += 138;
    const gap = 16;
    const halfW = (innerW - gap) / 2;
    const tileH = 92;
    drawStatTile(
      pad,
      curY,
      halfW,
      tileH,
      lang === 'bn' ? 'প্রিয় খেলোয়াড়' : 'Saved Favorites',
      formatNumber(passport.stats.favorites, lang)
    );
    drawStatTile(
      pad + halfW + gap,
      curY,
      halfW,
      tileH,
      lang === 'bn' ? 'দৈনিক চ্যালেঞ্জ ধারা' : 'Daily Best Streak',
      `${formatNumber(passport.stats.dailyStreak, lang)}d`
    );
    drawStatTile(
      pad,
      curY + tileH + gap,
      halfW,
      tileH,
      lang === 'bn' ? 'ক্রিকেট কুইজ সেরা' : 'Trivia Quiz Best',
      `${formatNumber(passport.stats.quizBestPct, lang)}%`
    );
    drawStatTile(
      pad + halfW + gap,
      curY + tileH + gap,
      halfW,
      tileH,
      lang === 'bn' ? 'বিতর্ক মঞ্চের ভোট' : 'Debate Verdicts',
      formatNumber(passport.stats.debatesVoted, lang)
    );

    // Top Unlocked Badges Strip
    curY += tileH * 2 + gap + 24;
    roundRectPath(ctx, pad, curY, innerW, 134, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 13px ${FONT_STACK}`;
    ctx.fillText(
      lang === 'bn' ? 'অর্জিত টাইগার ব্যাজ স্ট্যাম্প' : 'UNLOCKED TIGER BADGE STAMPS',
      pad + 24,
      curY + 20
    );

    if (topBadges.length === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.font = `700 18px ${FONT_STACK}`;
      ctx.fillText(
        lang === 'bn'
          ? 'কুইজ, বিতর্ক ও ম্যাচডে প্রেডিকশন করে ব্যাজ জিতুন!'
          : 'Play trivia, debates & matchday polls to unlock badges!',
        pad + 24,
        curY + 62
      );
    } else {
      topBadges.forEach((badgeLabel, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = pad + 24 + col * (innerW / 2 - 12);
        const by = curY + 54 + row * 34;
        ctx.fillStyle = '#10B981';
        ctx.font = `900 18px ${FONT_STACK}`;
        ctx.fillText('✓', bx, by);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 18px ${FONT_STACK}`;
        ctx.fillText(fitTextToWidth(ctx, badgeLabel, innerW / 2 - 64), bx + 26, by);
      });
    }
  }

  // Footer
  const footerY = height - (isLandscape ? 32 : 44);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, footerY - 18);
  ctx.lineTo(width - pad, footerY - 18);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.86)';
  ctx.font = `700 ${isLandscape ? 13 : 15}px ${FONT_STACK}`;
  ctx.fillText('cricketer.bd/passport', pad, footerY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FACC15';
  ctx.fillText(
    lang === 'bn' ? 'আপনার টাইগার্স ফ্যান পাসপোর্ট তৈরি করুন!' : 'Claim your Tigers Fan Passport on Cricketer.bd!',
    width - pad,
    footerY
  );

  return canvasToGeneratedCard(canvas);
}

export interface RivalryCardFormatRow {
  labelEn: string;
  labelBn: string;
  played: number;
  won: number;
  lost: number;
  drawnNr: number;
}

export interface RivalryCardPayload {
  rivalryId: string;
  division: 'men' | 'women';
  code: string;
  opponentEn: string;
  opponentBn: string;
  rivalryTitleEn: string;
  rivalryTitleBn: string;
  accentHex: string;
  firstMeetingYear: number;
  totalPlayed: number;
  totalWon: number;
  totalLost: number;
  homeWins: number;
  awayNeutralWins: number;
  formatRows: RivalryCardFormatRow[];
  starNameEn: string;
  starNameBn: string;
  starHighlightEn: string;
  starHighlightBn: string;
  starImageUrl?: string;
  famousWinHeadlineEn: string;
  famousWinHeadlineBn: string;
  famousWinYear: number;
  confidencePct: number | null;
  confidenceVotes: number;
}

/**
 * Generates a Bilingual Bangladesh Rivalry & Opponent Dossier PNG Card
 * in landscape (1200×630) or square (1080×1080) format.
 */
export async function generateRivalryCardPng(params: {
  rivalry: RivalryCardPayload;
  lang: Language;
  aspect: 'landscape' | 'square';
}): Promise<GeneratedStatCard> {
  const { rivalry, lang, aspect } = params;
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available fonts
    }
  }

  const width = aspect === 'landscape' ? 1200 : 1080;
  const height = aspect === 'landscape' ? 630 : 1080;
  const isLandscape = aspect === 'landscape';
  const isWomen = rivalry.division === 'women';

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const starImg = await loadCorsSafeImage(rivalry.starImageUrl);

  // Archival Stadium Backdrop
  const bg = ctx.createLinearGradient(0, 0, width, height);
  if (isWomen) {
    bg.addColorStop(0, '#36091B');
    bg.addColorStop(0.5, '#13161E');
    bg.addColorStop(1, '#04271D');
  } else {
    bg.addColorStop(0, '#02271D');
    bg.addColorStop(0.52, '#04382A');
    bg.addColorStop(1, '#0B131E');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Accent radial glow
  const oppGlow = ctx.createRadialGradient(
    width * 0.84,
    height * 0.28,
    18,
    width * 0.84,
    height * 0.28,
    width * 0.44
  );
  oppGlow.addColorStop(0, 'rgba(250, 204, 21, 0.14)');
  oppGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = oppGlow;
  ctx.fillRect(0, 0, width, height);

  // Top tricolor bar
  ctx.fillStyle = '#F42A41';
  ctx.fillRect(0, 0, width * 0.34, 6);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(width * 0.34, 0, width * 0.66, 6);

  const pad = isLandscape ? 48 : 56;
  const innerW = width - pad * 2;
  const t = translations[lang].statCard;

  const opponentLabel = lang === 'bn' ? rivalry.opponentBn : rivalry.opponentEn;
  const rivalryTitle = lang === 'bn' ? rivalry.rivalryTitleBn : rivalry.rivalryTitleEn;
  const starName = lang === 'bn' ? rivalry.starNameBn : rivalry.starNameEn;
  const starHighlight = lang === 'bn' ? rivalry.starHighlightBn : rivalry.starHighlightEn;
  const winHeadline = lang === 'bn' ? rivalry.famousWinHeadlineBn : rivalry.famousWinHeadlineEn;

  const headingMatchup =
    lang === 'bn'
      ? `${isWomen ? 'বাংলাদেশ নারী দল' : 'বাংলাদেশ'} বনাম ${opponentLabel}`
      : `${isWomen ? 'BANGLADESH WOMEN' : 'BANGLADESH'} vs ${opponentLabel.toUpperCase()}`;

  // Header
  const topY = isLandscape ? 32 : 42;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FACC15';
  ctx.font = `800 ${isLandscape ? 13 : 15}px ${FONT_STACK}`;
  const sinceLabel =
    lang === 'bn'
      ? `শুরু ${formatNumber(rivalry.firstMeetingYear, 'bn')}`
      : `SINCE ${rivalry.firstMeetingYear}`;
  ctx.fillText(`${t.rivalryCardBadge} · ${sinceLabel}`, pad, topY);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.86)';
  ctx.font = `800 ${isLandscape ? 14 : 16}px ${FONT_STACK}`;
  ctx.fillText('CRICKETER.BD', width - pad, topY);

  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, topY + 28);
  ctx.lineTo(width - pad, topY + 28);
  ctx.stroke();

  const drawFormatRow = (x: number, y: number, w: number, h: number, row: RivalryCardFormatRow) => {
    roundRectPath(ctx, x, y, w, h, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const rowLabel = lang === 'bn' ? row.labelBn : row.labelEn;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 ${isLandscape ? 14 : 16}px ${FONT_STACK}`;
    ctx.fillText(rowLabel, x + 16, y + h / 2);

    const statsText =
      lang === 'bn'
        ? `ম্যাচ ${formatNumber(row.played, 'bn')}  ·  জয় ${formatNumber(row.won, 'bn')}  ·  হার ${formatNumber(row.lost, 'bn')}`
        : `P ${row.played}  ·  W ${row.won}  ·  L ${row.lost}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${isLandscape ? 15 : 17}px ${FONT_STACK}`;
    ctx.fillText(statsText, x + w - 16, y + h / 2);
  };

  if (isLandscape) {
    const contentTop = topY + 46;
    const leftW = 665;
    const rightX = pad + leftW + 28;
    const rightW = innerW - leftW - 28;

    // Matchup Title & Rivalry Subtitle
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 38px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, headingMatchup, leftW), pad, contentTop);

    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = `700 16px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, rivalryTitle, leftW), pad, contentTop + 48);

    // Overall Record Summary Tiles (3-up)
    const kpiY = contentTop + 86;
    const kpiGap = 12;
    const kpiW = (leftW - kpiGap * 2) / 3;
    const kpiH = 74;
    const drawKpi = (x: number, label: string, val: string, accent: string) => {
      roundRectPath(ctx, x, kpiY, kpiW, kpiH, 14);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.font = `700 11px ${FONT_STACK}`;
      ctx.fillText(label.toUpperCase(), x + 14, kpiY + 12);

      ctx.fillStyle = accent;
      ctx.font = `900 26px ${FONT_STACK}`;
      ctx.fillText(val, x + 14, kpiY + 32);
    };

    drawKpi(
      pad,
      lang === 'bn' ? 'মোট বাংলাদেশ জয়' : 'Bangladesh Wins',
      `${formatNumber(rivalry.totalWon, lang)} / ${formatNumber(rivalry.totalPlayed, lang)}`,
      '#10B981'
    );
    drawKpi(
      pad + kpiW + kpiGap,
      lang === 'bn' ? 'ঘর বনাম বিদেশ জয়' : 'Home / Away Wins',
      `${formatNumber(rivalry.homeWins, lang)} H · ${formatNumber(rivalry.awayNeutralWins, lang)} A`,
      '#FFFFFF'
    );
    drawKpi(
      pad + (kpiW + kpiGap) * 2,
      lang === 'bn' ? 'ফ্যান আত্মবিশ্বাস' : 'Fan Confidence',
      rivalry.confidencePct !== null
        ? `${formatNumber(rivalry.confidencePct, lang)}%`
        : lang === 'bn'
          ? 'ভোট দিন'
          : 'Vote Live',
      '#FACC15'
    );

    // Format Rows
    let rowY = kpiY + kpiH + 18;
    rivalry.formatRows.slice(0, 3).forEach((row) => {
      drawFormatRow(pad, rowY, leftW, 46, row);
      rowY += 56;
    });

    // Famous Win Strip
    const winY = Math.max(rowY + 6, contentTop + 332);
    roundRectPath(ctx, pad, winY, leftW, 64, 14);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.1)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.36)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 11px ${FONT_STACK}`;
    ctx.fillText(
      lang === 'bn'
        ? `স্মরণীয় জয় (${formatNumber(rivalry.famousWinYear, 'bn')})`
        : `SIGNATURE BANGLADESH WIN (${rivalry.famousWinYear})`,
      pad + 16,
      winY + 12
    );
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 16px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, winHeadline, leftW - 32), pad + 16, winY + 32);

    // Right Column: Star Performer vs Rival Spotlight
    roundRectPath(ctx, rightX, contentTop, rightW, 396, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 12px ${FONT_STACK}`;
    ctx.fillText(
      lang === 'bn' ? 'শীর্ষ বাংলাদেশি তারকা' : 'TOP TIGER VS RIVAL',
      rightX + rightW / 2,
      contentTop + 22
    );

    drawAvatarCircle(
      ctx,
      starImg,
      rivalry.starNameEn,
      rivalry.division,
      rightX + rightW / 2,
      contentTop + 124,
      72,
      '#FACC15'
    );

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 24px ${FONT_STACK}`;
    ctx.fillText(
      fitTextToWidth(ctx, starName, rightW - 36),
      rightX + rightW / 2,
      contentTop + 214
    );

    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = `600 15px ${FONT_STACK}`;
    const highlightLines = wrapCapTextLines(ctx, starHighlight, rightW - 44, 4);
    let hy = contentTop + 256;
    highlightLines.forEach((line) => {
      ctx.fillText(line, rightX + rightW / 2, hy);
      hy += 24;
    });
  } else {
    // Square 1080×1080 Rivalry Dossier Card
    let curY = topY + 54;
    const cx = width / 2;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 44px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, headingMatchup, innerW), cx, curY);

    curY += 56;
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = `700 20px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, rivalryTitle, innerW), cx, curY);

    // 3 Overall KPI Tiles
    curY += 46;
    const gap = 16;
    const tileW = (innerW - gap * 2) / 3;
    const tileH = 96;
    const drawSqKpi = (x: number, label: string, val: string, color: string) => {
      roundRectPath(ctx, x, curY, tileW, tileH, 16);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.font = `700 12px ${FONT_STACK}`;
      ctx.fillText(label.toUpperCase(), x + tileW / 2, curY + 18);

      ctx.fillStyle = color;
      ctx.font = `900 30px ${FONT_STACK}`;
      ctx.fillText(val, x + tileW / 2, curY + 44);
    };

    drawSqKpi(
      pad,
      lang === 'bn' ? 'মোট জয়' : 'Total Wins',
      `${formatNumber(rivalry.totalWon, lang)} / ${formatNumber(rivalry.totalPlayed, lang)}`,
      '#10B981'
    );
    drawSqKpi(
      pad + tileW + gap,
      lang === 'bn' ? 'ঘর / বিদেশ' : 'Home / Away',
      `${formatNumber(rivalry.homeWins, lang)} · ${formatNumber(rivalry.awayNeutralWins, lang)}`,
      '#FFFFFF'
    );
    drawSqKpi(
      pad + (tileW + gap) * 2,
      lang === 'bn' ? 'ফ্যান আত্মবিশ্বাস' : 'Confidence',
      rivalry.confidencePct !== null ? `${formatNumber(rivalry.confidencePct, lang)}%` : '—',
      '#FACC15'
    );

    // Format Rows
    curY += tileH + 24;
    rivalry.formatRows.slice(0, 3).forEach((row) => {
      drawFormatRow(pad, curY, innerW, 56, row);
      curY += 68;
    });

    // Top Performer Card
    curY += 12;
    roundRectPath(ctx, pad, curY, innerW, 184, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    drawAvatarCircle(
      ctx,
      starImg,
      rivalry.starNameEn,
      rivalry.division,
      pad + 96,
      curY + 92,
      64,
      '#FACC15'
    );

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 13px ${FONT_STACK}`;
    ctx.fillText(
      lang === 'bn' ? 'শীর্ষ বাংলাদেশি তারকা' : 'TOP TIGER PERFORMER VS RIVAL',
      pad + 184,
      curY + 28
    );

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 30px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, starName, innerW - 210), pad + 184, curY + 54);

    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = `600 18px ${FONT_STACK}`;
    const sLines = wrapCapTextLines(ctx, starHighlight, innerW - 210, 2);
    let sy = curY + 100;
    sLines.forEach((line) => {
      ctx.fillText(line, pad + 184, sy);
      sy += 26;
    });

    // Famous Win Card
    curY += 206;
    roundRectPath(ctx, pad, curY, innerW, 108, 16);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.1)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.36)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 13px ${FONT_STACK}`;
    ctx.fillText(
      lang === 'bn'
        ? `স্মরণীয় বাংলাদেশ জয় (${formatNumber(rivalry.famousWinYear, 'bn')})`
        : `SIGNATURE BANGLADESH WIN (${rivalry.famousWinYear})`,
      pad + 24,
      curY + 20
    );
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 22px ${FONT_STACK}`;
    ctx.fillText(fitTextToWidth(ctx, winHeadline, innerW - 48), pad + 24, curY + 50);
  }

  // Footer
  const footerY = height - (isLandscape ? 32 : 44);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, footerY - 18);
  ctx.lineTo(width - pad, footerY - 18);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.86)';
  ctx.font = `700 ${isLandscape ? 13 : 15}px ${FONT_STACK}`;
  ctx.fillText(`cricketer.bd/rivalries/${rivalry.rivalryId}`, pad, footerY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FACC15';
  ctx.fillText(
    lang === 'bn'
      ? 'সব প্রতিদ্বন্দ্বিতার পরিসংখ্যান দেখুন Cricketer.bd-তে!'
      : 'Explore every Bangladesh rivalry on Cricketer.bd!',
    width - pad,
    footerY
  );

  return canvasToGeneratedCard(canvas);
}








