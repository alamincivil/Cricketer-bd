import { Language, formatDecimal, formatNumber, localizeStatFigure, translateCaptainName, translateDistrict, translateDivision, translateFormat, translateRole, translations } from '../i18n/translations';
import { compareBestBowling, compareHighScores, computeCareerDeeperStats, getPlayerDivision } from '../services/players';
import { Player, PlayerDivision } from '../types/player';

export type StatCardAspect = 'landscape' | 'square';
export type PlayerCardScope = 'Career' | 'Test' | 'ODI' | 'T20I';
export type ComparisonCardFormat = 'All' | 'Test' | 'ODI' | 'T20I';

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
