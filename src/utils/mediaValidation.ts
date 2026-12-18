import { Player } from '../types/player';

export type ImageValidationReason =
  | 'empty'
  | 'ok'
  | 'insecure_http'
  | 'unsafe_scheme'
  | 'invalid_url'
  | 'too_long'
  | 'placeholder'
  | 'private_host';

export interface ImageUrlValidation {
  valid: boolean;
  reason: ImageValidationReason;
  normalized: string;
  hostname?: string;
  message?: string;
}

export const LOW_RES_MIN_DIMENSION = 200;

const PLACEHOLDER_HOSTS = ['picsum.photos', 'via.placeholder.com', 'placehold.co', 'placekitten.com'];

function isPrivateOrLocalHost(rawHostname: string): boolean {
  const host = rawHostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  // IPv4 private / loopback / link-local ranges
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 127 || a === 10 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
  }

  // IPv6 loopback / unique local / link-local
  if (host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:')) {
    return true;
  }

  return false;
}

export function validateSafeImageUrl(rawUrl?: string | null): ImageUrlValidation {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return { valid: true, reason: 'empty', normalized: '' };
  }
  if (trimmed.length > 500) {
    return {
      valid: false,
      reason: 'too_long',
      normalized: trimmed,
      message: 'Image URL must be 500 characters or fewer.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      reason: 'invalid_url',
      normalized: trimmed,
      message: 'Enter a complete valid URL starting with https://.',
    };
  }

  const protocol = parsed.protocol.toLowerCase();
  if (protocol === 'http:') {
    return {
      valid: false,
      reason: 'insecure_http',
      normalized: trimmed,
      hostname: parsed.hostname,
      message: 'Insecure http:// URLs are blocked. Please upgrade to https://.',
    };
  }
  if (protocol !== 'https:') {
    return {
      valid: false,
      reason: 'unsafe_scheme',
      normalized: trimmed,
      message: `Unsafe "${protocol}" URL scheme is blocked. Only https:// is allowed.`,
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (isPrivateOrLocalHost(host)) {
    return {
      valid: false,
      reason: 'private_host',
      normalized: trimmed,
      hostname: parsed.hostname,
      message: `Local or private network host (${parsed.hostname}) is not allowed.`,
    };
  }

  if (PLACEHOLDER_HOSTS.some((ph) => host === ph || host.endsWith(`.${ph}`))) {
    return {
      valid: false,
      reason: 'placeholder',
      normalized: trimmed,
      hostname: parsed.hostname,
      message: `Placeholder host (${parsed.hostname}) is not allowed for verified player portraits.`,
    };
  }

  return {
    valid: true,
    reason: 'ok',
    normalized: parsed.toString(),
    hostname: parsed.hostname,
  };
}

export function sanitizeSafeHttpUrlList(urls?: string[]): string[] {
  if (!Array.isArray(urls)) return [];
  const cleaned: string[] = [];
  for (const item of urls) {
    const trimmed = String(item || '').trim();
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        cleaned.push(parsed.toString().slice(0, 500));
      }
    } catch {
      // skip invalid URLs
    }
    if (cleaned.length >= 10) break;
  }
  return cleaned;
}

export type PortraitHostCategory =
  | 'wikimedia_commons'
  | 'wikimedia_thumb_legacy'
  | 'cricbuzz'
  | 'bdcrictime'
  | 'other_external'
  | 'none'
  | 'invalid';

export interface PortraitHostProfile {
  hostname: string;
  category: PortraitHostCategory;
  label: string;
  corsExpected: 'supported' | 'often_blocked' | 'broken_host' | 'unknown';
  note: string;
}

export function classifyPortraitHost(rawUrl?: string | null): PortraitHostProfile {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return {
      hostname: '',
      category: 'none',
      label: 'No Photo (Monogram)',
      corsExpected: 'unknown',
      note: 'Renders crisp heritage monogram fallback everywhere.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      hostname: 'invalid',
      category: 'invalid',
      label: 'Invalid URL',
      corsExpected: 'broken_host',
      note: 'Malformed URL cannot be loaded.',
    };
  }

  const host = parsed.hostname.toLowerCase();

  if (host === 'upload.wikimedia.org') {
    return {
      hostname: host,
      category: 'wikimedia_commons',
      label: 'Wikimedia Commons',
      corsExpected: 'supported',
      note: 'Reliable HTTPS host with CORS headers for PNG stat card export.',
    };
  }

  if (host === 'thumb.wikimedia.org') {
    return {
      hostname: host,
      category: 'wikimedia_thumb_legacy',
      label: 'thumb.wikimedia.org (Legacy)',
      corsExpected: 'broken_host',
      note: 'Legacy Wikimedia thumb subdomain often fails DNS/TLS; rewrite to upload.wikimedia.org.',
    };
  }

  if (host === 'static.cricbuzz.com' || host.endsWith('.cricbuzz.com')) {
    return {
      hostname: host,
      category: 'cricbuzz',
      label: 'Cricbuzz CDN',
      corsExpected: 'often_blocked',
      note: 'External CDN; usually displays on pages but often blocks canvas CORS on stat cards.',
    };
  }

  if (host === 'api.bdcrictime.com' || host.endsWith('.bdcrictime.com')) {
    return {
      hostname: host,
      category: 'bdcrictime',
      label: 'BDCricTime API',
      corsExpected: 'often_blocked',
      note: 'Third-party API host; may rate-limit, hotlink-restrict, or block canvas CORS.',
    };
  }

  return {
    hostname: host,
    category: 'other_external',
    label: host,
    corsExpected: 'unknown',
    note: 'External HTTPS host. Run live probe to verify display and canvas CORS readiness.',
  };
}

export interface PortraitUrlFixSuggestion {
  suggestedUrl: string;
  reason: string;
  kind: 'wikimedia_host' | 'https_upgrade';
}

export function suggestPortraitUrlFix(rawUrl?: string | null): PortraitUrlFixSuggestion | null {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase();

  // Fix legacy thumb.wikimedia.org -> upload.wikimedia.org
  if (host === 'thumb.wikimedia.org' && parsed.pathname.startsWith('/wikipedia/')) {
    const fixed = new URL(parsed.toString());
    fixed.protocol = 'https:';
    fixed.hostname = 'upload.wikimedia.org';
    const candidate = fixed.toString();
    if (validateSafeImageUrl(candidate).reason === 'ok') {
      return {
        suggestedUrl: candidate,
        reason: 'Rewrite legacy thumb.wikimedia.org to upload.wikimedia.org',
        kind: 'wikimedia_host',
      };
    }
  }

  // Upgrade http:// -> https://
  if (parsed.protocol.toLowerCase() === 'http:') {
    const fixed = new URL(parsed.toString());
    fixed.protocol = 'https:';
    const candidate = fixed.toString();
    if (validateSafeImageUrl(candidate).reason === 'ok') {
      return {
        suggestedUrl: candidate,
        reason: 'Upgrade insecure http:// link to https://',
        kind: 'https_upgrade',
      };
    }
  }

  return null;
}

export interface FlaggedMediaPlayer {
  player: Player;
  validation: ImageUrlValidation;
}

export interface MediaAuditReport {
  total: number;
  withValidHttps: Player[];
  missing: Player[];
  flagged: FlaggedMediaPlayer[];
}

export function auditPlayersMedia(players: Player[]): MediaAuditReport {
  const withValidHttps: Player[] = [];
  const missing: Player[] = [];
  const flagged: FlaggedMediaPlayer[] = [];

  for (const player of players) {
    const validation = validateSafeImageUrl(player.imageUrl);
    if (validation.reason === 'empty') {
      missing.push(player);
    } else if (validation.reason === 'ok') {
      withValidHttps.push(player);
    } else {
      flagged.push({ player, validation });
    }
  }

  return {
    total: players.length,
    withValidHttps,
    missing,
    flagged,
  };
}

export interface HostBreakdownItem {
  hostname: string;
  label: string;
  category: PortraitHostCategory;
  corsExpected: PortraitHostProfile['corsExpected'];
  note: string;
  count: number;
  fixableCount: number;
  players: Player[];
}

export function getPortraitHostBreakdown(players: Player[]): HostBreakdownItem[] {
  const map = new Map<string, HostBreakdownItem>();

  for (const player of players) {
    const trimmed = (player.imageUrl || '').trim();
    if (!trimmed) continue;
    const profile = classifyPortraitHost(trimmed);
    const key = profile.hostname || 'invalid';
    const hasFix = Boolean(suggestPortraitUrlFix(trimmed));
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
      if (hasFix) existing.fixableCount += 1;
      existing.players.push(player);
    } else {
      map.set(key, {
        hostname: key,
        label: profile.label,
        category: profile.category,
        corsExpected: profile.corsExpected,
        note: profile.note,
        count: 1,
        fixableCount: hasFix ? 1 : 0,
        players: [player],
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

export interface DivisionCoverageStat {
  division: 'men' | 'women' | 'domestic';
  total: number;
  withValidHttps: number;
  missing: number;
  flagged: number;
  percent: number;
}

export function getDivisionPortraitCoverage(players: Player[]): DivisionCoverageStat[] {
  const divisions: Array<'men' | 'women' | 'domestic'> = ['men', 'women', 'domestic'];
  return divisions.map((division) => {
    const group = players.filter((p) => (p.division || 'men') === division);
    const report = auditPlayersMedia(group);
    const total = group.length;
    const percent = total > 0 ? Math.round((report.withValidHttps.length / total) * 100) : 0;
    return {
      division,
      total,
      withValidHttps: report.withValidHttps.length,
      missing: report.missing.length,
      flagged: report.flagged.length,
      percent,
    };
  });
}

export interface ImageProbeOutput {
  ok: boolean;
  width?: number;
  height?: number;
  corsOk?: boolean;
  lowRes?: boolean;
  latencyMs?: number;
  hostname?: string;
  error?: string;
}

export interface ImageProbeResult extends ImageProbeOutput {
  player: Player;
  url: string;
}

function loadSingleImageProbe(
  url: string,
  timeoutMs: number,
  useCors: boolean
): Promise<{ ok: boolean; width?: number; height?: number; latencyMs: number; timedOut?: boolean }> {
  return new Promise((resolve) => {
    const started = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const img = new window.Image();
    let settled = false;

    const elapsed = () =>
      Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - started));

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      img.src = '';
      resolve({ ok: false, latencyMs: elapsed(), timedOut: true });
    }, timeoutMs);

    if (useCors) {
      img.crossOrigin = 'anonymous';
    }
    img.referrerPolicy = 'no-referrer';

    img.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      const width = img.naturalWidth;
      const height = img.naturalHeight;
      resolve({
        ok: width > 0 && height > 0,
        width,
        height,
        latencyMs: elapsed(),
      });
    };

    img.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve({ ok: false, latencyMs: elapsed() });
    };

    img.src = url;
  });
}

export async function probeImageReachability(
  url: string,
  timeoutMs = 8000,
  options: { checkCors?: boolean } = {}
): Promise<ImageProbeOutput> {
  const validation = validateSafeImageUrl(url);
  if (validation.reason !== 'ok') {
    return {
      ok: false,
      corsOk: false,
      hostname: validation.hostname,
      error: validation.message || 'Invalid HTTPS URL',
    };
  }

  if (typeof window === 'undefined' || typeof window.Image === 'undefined') {
    return {
      ok: false,
      corsOk: false,
      hostname: validation.hostname,
      error: 'Image probing unavailable in non-browser context',
    };
  }

  if (options.checkCors) {
    // Probe with crossOrigin="anonymous" first to avoid browser non-CORS cache poisoning.
    // If it succeeds, both display reachability and canvas CORS export are confirmed in one request.
    const corsAttempt = await loadSingleImageProbe(validation.normalized, Math.min(timeoutMs, 6500), true);
    if (corsAttempt.ok) {
      const width = corsAttempt.width;
      const height = corsAttempt.height;
      const lowRes =
        typeof width === 'number' &&
        typeof height === 'number' &&
        (width < LOW_RES_MIN_DIMENSION || height < LOW_RES_MIN_DIMENSION);
      return {
        ok: true,
        width,
        height,
        corsOk: true,
        lowRes,
        latencyMs: corsAttempt.latencyMs,
        hostname: validation.hostname,
      };
    }

    // Fallback to standard display probe (no crossOrigin) to distinguish CORS-only blocks from 404/broken hosts.
    const displayAttempt = await loadSingleImageProbe(validation.normalized, timeoutMs, false);
    if (displayAttempt.ok) {
      const width = displayAttempt.width;
      const height = displayAttempt.height;
      const lowRes =
        typeof width === 'number' &&
        typeof height === 'number' &&
        (width < LOW_RES_MIN_DIMENSION || height < LOW_RES_MIN_DIMENSION);
      return {
        ok: true,
        width,
        height,
        corsOk: false,
        lowRes,
        latencyMs: displayAttempt.latencyMs,
        hostname: validation.hostname,
      };
    }

    return {
      ok: false,
      corsOk: false,
      latencyMs: displayAttempt.latencyMs,
      hostname: validation.hostname,
      error: displayAttempt.timedOut
        ? 'Timed out loading portrait'
        : 'Failed to load image (404, DNS/TLS error, or hotlink block)',
    };
  }

  const displayAttempt = await loadSingleImageProbe(validation.normalized, timeoutMs, false);
  if (displayAttempt.ok) {
    const width = displayAttempt.width;
    const height = displayAttempt.height;
    const lowRes =
      typeof width === 'number' &&
      typeof height === 'number' &&
      (width < LOW_RES_MIN_DIMENSION || height < LOW_RES_MIN_DIMENSION);
    return {
      ok: true,
      width,
      height,
      lowRes,
      latencyMs: displayAttempt.latencyMs,
      hostname: validation.hostname,
    };
  }

  return {
    ok: false,
    latencyMs: displayAttempt.latencyMs,
    hostname: validation.hostname,
    error: displayAttempt.timedOut
      ? 'Timed out loading portrait'
      : 'Failed to load image (404, hotlink block, or network error)',
  };
}

export async function runBatchImageProbe(
  playersWithHttps: Player[],
  options: {
    concurrency?: number;
    timeoutMs?: number;
    checkCors?: boolean;
    signal?: AbortSignal;
    onProgress?: (checked: number, total: number, latest: ImageProbeResult) => void;
  } = {}
): Promise<ImageProbeResult[]> {
  const { concurrency = 4, timeoutMs = 8000, checkCors = false, signal, onProgress } = options;
  const total = playersWithHttps.length;
  if (total === 0) return [];

  const results: ImageProbeResult[] = [];
  let cursor = 0;
  let checked = 0;

  const worker = async () => {
    while (cursor < total) {
      if (signal?.aborted) return;
      const idx = cursor;
      cursor += 1;
      const player = playersWithHttps[idx];
      const url = (player.imageUrl || '').trim();
      const probe = await probeImageReachability(url, timeoutMs, { checkCors });
      if (signal?.aborted) return;
      const entry: ImageProbeResult = {
        player,
        url,
        ...probe,
      };
      results.push(entry);
      checked += 1;
      onProgress?.(checked, total, entry);
    }
  };

  const workers = Array.from({ length: Math.min(concurrency, total) }, () => worker());
  await Promise.all(workers);
  return results;
}

function escapeCsvCell(raw: string | number | boolean | undefined | null): string {
  const str = String(raw ?? '');
  // Neutralize CSV formula injection prefixes
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportPortraitAuditCsv(
  players: Player[],
  probeMap: Record<string, ImageProbeResult>
): string {
  const headers = [
    'Player ID',
    'Name',
    'Division',
    'Role',
    'URL Status',
    'Host',
    'Live Reachable',
    'Canvas CORS Ready',
    'Dimensions',
    'Low Resolution',
    'Latency (ms)',
    'Suggested Fix',
    'Current Image URL',
    'Error / Note',
  ];

  const rows = players.map((player) => {
    const url = (player.imageUrl || '').trim();
    const validation = validateSafeImageUrl(url);
    const hostProfile = classifyPortraitHost(url);
    const probe = probeMap[player.id];
    const fix = suggestPortraitUrlFix(url);

    let urlStatus = 'Valid HTTPS';
    if (validation.reason === 'empty') urlStatus = 'Missing (Monogram)';
    else if (!validation.valid) urlStatus = `Flagged (${validation.reason})`;
    else if (probe && !probe.ok) urlStatus = 'Unreachable / Broken';
    else if (probe && probe.ok && probe.corsOk === false) urlStatus = 'CORS Blocked';
    else if (probe && probe.ok && probe.lowRes) urlStatus = 'Low Resolution';
    else if (probe && probe.ok) urlStatus = 'Healthy';

    const dims = probe?.width && probe?.height ? `${probe.width}x${probe.height}` : '';

    return [
      player.id,
      player.knownAs || player.fullName,
      player.division || 'men',
      player.role || '',
      urlStatus,
      hostProfile.hostname || 'none',
      probe ? (probe.ok ? 'Yes' : 'No') : 'Not scanned',
      probe && probe.corsOk !== undefined ? (probe.corsOk ? 'Yes' : 'No') : 'Not scanned',
      dims,
      probe?.lowRes ? 'Yes' : probe?.ok ? 'No' : '',
      probe?.latencyMs ?? '',
      fix?.suggestedUrl || '',
      url,
      probe?.error || validation.message || '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}
