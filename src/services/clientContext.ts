export type AuditDeviceType = 'desktop' | 'mobile' | 'tablet' | 'unknown';

export interface AuditClientContext {
  ipAddress?: string;
  geoLocation?: string;
  geoCountryCode?: string;
  geoIsp?: string;
  deviceFingerprint?: string;
  deviceLabel?: string;
  deviceType?: AuditDeviceType;
  deviceTimezone?: string;
}

interface NetworkGeoPayload {
  ipAddress?: string;
  geoLocation?: string;
  geoCountryCode?: string;
  geoIsp?: string;
}

interface DeviceInfo {
  deviceFingerprint: string;
  deviceLabel: string;
  deviceType: AuditDeviceType;
  deviceTimezone: string;
}

const CONTEXT_TTL_MS = 10 * 60_000;

let cachedDeviceInfo: DeviceInfo | null = null;
let cachedGeo: NetworkGeoPayload | null = null;
let geoExpiresAt = 0;
let inFlightGeo: Promise<NetworkGeoPayload> | null = null;

function fnv1aHex(input: string): string {
  let hash1 = 0x811c9dc5;
  let hash2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    hash1 ^= ch;
    hash1 = Math.imul(hash1, 0x01000193);
    hash2 ^= ch + (i & 0xff);
    hash2 = Math.imul(hash2, 0x85ebca6b);
  }
  const part1 = (hash1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (hash2 >>> 0).toString(16).padStart(4, '0').slice(0, 4);
  return `${part1}${part2}`;
}

async function sha256ShortHex(input: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const encoded = new TextEncoder().encode(input);
      const buf = await crypto.subtle.digest('SHA-256', encoded);
      const bytes = Array.from(new Uint8Array(buf));
      return bytes
        .slice(0, 6)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below if Web Crypto is unavailable
  }
  return fnv1aHex(input);
}

function parseBrowser(ua: string): string {
  const edg = /Edg\/(\d+)/i.exec(ua);
  if (edg) return `Edge ${edg[1]}`;
  const opr = /(?:OPR|Opera)\/(\d+)/i.exec(ua);
  if (opr) return `Opera ${opr[1]}`;
  const ff = /Firefox\/(\d+)/i.exec(ua);
  if (ff) return `Firefox ${ff[1]}`;
  const chrome = /(?:Chrome|CriOS)\/(\d+)/i.exec(ua);
  if (chrome) return `Chrome ${chrome[1]}`;
  const safari = /Version\/(\d+).*Safari/i.exec(ua);
  if (safari) return `Safari ${safari[1]}`;
  return 'Browser';
}

function parseOs(ua: string): string {
  if (/Windows NT/i.test(ua)) return 'Windows';
  if (/CrOS/i.test(ua)) return 'ChromeOS';
  if (/Android/i.test(ua)) return 'Android';
  if (/iPad/i.test(ua)) return 'iPadOS';
  if (/iPhone|iPod/i.test(ua)) return 'iOS';
  if (/Mac OS X|Macintosh/i.test(ua)) return 'macOS';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Unknown OS';
}

function parseDeviceType(ua: string, maxTouchPoints: number): AuditDeviceType {
  if (!ua) return 'unknown';
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) {
    return 'tablet';
  }
  if (/Mobi|iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua)) {
    return 'mobile';
  }
  if (/Macintosh/i.test(ua) && maxTouchPoints > 1) {
    return 'tablet';
  }
  return 'desktop';
}

async function computeDeviceInfo(): Promise<DeviceInfo> {
  if (cachedDeviceInfo) return cachedDeviceInfo;
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      deviceFingerprint: 'fp-000000000000',
      deviceLabel: 'Unknown Device',
      deviceType: 'unknown',
      deviceTimezone: '',
    };
  }

  const ua = navigator.userAgent || '';
  const maxTouchPoints = Number(navigator.maxTouchPoints) || 0;
  const browser = parseBrowser(ua);
  const os = parseOs(ua);
  const deviceType = parseDeviceType(ua, maxTouchPoints);

  let timezone = '';
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    timezone = '';
  }

  const screenInfo =
    typeof screen !== 'undefined'
      ? `${screen.width}x${screen.height}x${screen.colorDepth}@${Math.round((window.devicePixelRatio || 1) * 100) / 100}`
      : 'no-screen';

  const navExtras = navigator as Navigator & { hardwareConcurrency?: number };
  const signalParts = [
    browser,
    os,
    deviceType,
    navigator.platform || '',
    navigator.language || '',
    String(navExtras.hardwareConcurrency || ''),
    String(maxTouchPoints),
    screenInfo,
    timezone,
  ];
  const digest = await sha256ShortHex(signalParts.join('|'));

  const info: DeviceInfo = {
    deviceFingerprint: `fp-${digest}`.slice(0, 40),
    deviceLabel: `${browser} · ${os}`.slice(0, 120),
    deviceType,
    deviceTimezone: timezone.slice(0, 64),
  };

  cachedDeviceInfo = info;
  return info;
}

async function fetchNetworkGeo(): Promise<NetworkGeoPayload> {
  if (cachedGeo && Date.now() < geoExpiresAt) {
    return cachedGeo;
  }
  if (inFlightGeo) return inFlightGeo;

  inFlightGeo = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    try {
      const res = await fetch('/api/client-context', {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return {};
      const raw = (await res.json()) as Record<string, unknown>;
      const payload: NetworkGeoPayload = {};
      if (typeof raw.ipAddress === 'string' && raw.ipAddress.trim()) {
        payload.ipAddress = raw.ipAddress.trim().slice(0, 64);
      }
      if (typeof raw.geoLocation === 'string' && raw.geoLocation.trim()) {
        payload.geoLocation = raw.geoLocation.trim().slice(0, 140);
      }
      if (typeof raw.geoCountryCode === 'string' && /^[A-Z]{2}$/.test(raw.geoCountryCode.trim().toUpperCase())) {
        payload.geoCountryCode = raw.geoCountryCode.trim().toUpperCase();
      }
      if (typeof raw.geoIsp === 'string' && raw.geoIsp.trim()) {
        payload.geoIsp = raw.geoIsp.trim().slice(0, 120);
      }
      cachedGeo = payload;
      geoExpiresAt = Date.now() + CONTEXT_TTL_MS;
      return payload;
    } catch {
      return cachedGeo || {};
    } finally {
      clearTimeout(timer);
      inFlightGeo = null;
    }
  })();

  return inFlightGeo;
}

export async function getAuditClientContext(): Promise<AuditClientContext> {
  const [device, geo] = await Promise.all([computeDeviceInfo(), fetchNetworkGeo()]);
  return {
    ...(geo.ipAddress ? { ipAddress: geo.ipAddress } : {}),
    ...(geo.geoLocation ? { geoLocation: geo.geoLocation } : {}),
    ...(geo.geoCountryCode ? { geoCountryCode: geo.geoCountryCode } : {}),
    ...(geo.geoIsp ? { geoIsp: geo.geoIsp } : {}),
    deviceFingerprint: device.deviceFingerprint,
    deviceLabel: device.deviceLabel,
    deviceType: device.deviceType,
    ...(device.deviceTimezone ? { deviceTimezone: device.deviceTimezone } : {}),
  };
}

export function warmAuditClientContext(): void {
  if (typeof window === 'undefined') return;
  void getAuditClientContext();
}
