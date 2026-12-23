import { AdminRole, isBootstrappedOwnerEmail } from './rbac';

export type IpRestrictedRole = 'captain' | 'editor' | 'moderator';
export type IpEntryRoleScope = IpRestrictedRole | 'all';

export interface IpWhitelistEntry {
  id: string;
  cidr: string;
  label: string;
  roles: IpEntryRoleScope[];
  active: boolean;
  addedBy?: string;
  createdAtIso: string;
}

export interface IpWhitelistPolicy {
  enabled: boolean;
  allowLocalhost: boolean;
  enforceForRoles: IpRestrictedRole[];
  entries: IpWhitelistEntry[];
  updatedBy?: string;
}

export const RESTRICTED_IP_ROLES: IpRestrictedRole[] = ['captain', 'moderator', 'editor'];

export const DEFAULT_IP_WHITELIST_POLICY: IpWhitelistPolicy = {
  enabled: false,
  allowLocalhost: true,
  enforceForRoles: ['captain', 'moderator'],
  entries: [],
};

export interface IpAccessEvaluation {
  allowed: boolean;
  reason:
    | 'disabled'
    | 'owner_bypass'
    | 'super_admin_bypass'
    | 'role_exempt'
    | 'localhost_allowed'
    | 'matched_rule'
    | 'no_matching_rule';
  matchedEntry?: IpWhitelistEntry;
}

function parseIpv4(raw: string): number | null {
  const parts = raw.trim().split('.');
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const num = Number(part);
    if (num < 0 || num > 255) return null;
    value = ((value << 8) | num) >>> 0;
  }
  return value >>> 0;
}

function expandIpv6(raw: string): bigint | null {
  let clean = raw.trim().toLowerCase();
  if (clean.startsWith('::ffff:') && clean.includes('.')) {
    const v4 = parseIpv4(clean.slice(7));
    if (v4 === null) return null;
    return BigInt(0xffff) * (BigInt(1) << BigInt(32)) + BigInt(v4);
  }
  if (!clean.includes(':')) return null;

  const doubleColonParts = clean.split('::');
  if (doubleColonParts.length > 2) return null;

  const left = doubleColonParts[0] ? doubleColonParts[0].split(':') : [];
  const right = doubleColonParts[1] ? doubleColonParts[1].split(':') : [];

  const missing = 8 - (left.length + right.length);
  if (doubleColonParts.length === 1 && left.length !== 8) return null;
  if (doubleColonParts.length === 2 && missing < 1) return null;

  const groups =
    doubleColonParts.length === 2
      ? [...left, ...Array<string>(missing).fill('0'), ...right]
      : left;

  if (groups.length !== 8) return null;
  let result = BigInt(0);
  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(group)) return null;
    result = (result << BigInt(16)) | BigInt(parseInt(group, 16));
  }
  return result;
}

export function normalizeIpString(raw?: string | null): string {
  if (!raw) return '';
  let clean = raw.trim();
  if (clean.startsWith('::ffff:')) {
    const maybeV4 = clean.slice(7);
    if (parseIpv4(maybeV4) !== null) clean = maybeV4;
  }
  return clean;
}

export function isValidIpAddress(raw: string): boolean {
  const clean = normalizeIpString(raw);
  if (!clean) return false;
  if (clean.toLowerCase() === 'local') return true;
  return parseIpv4(clean) !== null || expandIpv6(clean) !== null;
}

export function validateIpOrCidr(raw: string): {
  valid: boolean;
  normalized?: string;
  version?: 4 | 6;
  error?: string;
} {
  const clean = raw.trim();
  if (!clean) {
    return { valid: false, error: 'Enter an IPv4/IPv6 address or CIDR range.' };
  }
  if (clean.length > 64) {
    return { valid: false, error: 'Address or CIDR range is too long.' };
  }

  const parts = clean.split('/');
  if (parts.length > 2) {
    return { valid: false, error: 'Use at most one "/" for CIDR prefix length.' };
  }

  const ipPart = normalizeIpString(parts[0]);
  const v4 = parseIpv4(ipPart);
  if (v4 !== null) {
    if (parts.length === 2) {
      if (!/^\d{1,2}$/.test(parts[1])) {
        return { valid: false, error: 'IPv4 CIDR prefix must be a number between 0 and 32.' };
      }
      const prefix = Number(parts[1]);
      if (prefix < 0 || prefix > 32) {
        return { valid: false, error: 'IPv4 CIDR prefix must be between 0 and 32.' };
      }
      return { valid: true, normalized: `${ipPart}/${prefix}`, version: 4 };
    }
    return { valid: true, normalized: ipPart, version: 4 };
  }

  const v6 = expandIpv6(ipPart);
  if (v6 !== null) {
    const lowerIp = ipPart.toLowerCase();
    if (parts.length === 2) {
      if (!/^\d{1,3}$/.test(parts[1])) {
        return { valid: false, error: 'IPv6 CIDR prefix must be a number between 0 and 128.' };
      }
      const prefix = Number(parts[1]);
      if (prefix < 0 || prefix > 128) {
        return { valid: false, error: 'IPv6 CIDR prefix must be between 0 and 128.' };
      }
      return { valid: true, normalized: `${lowerIp}/${prefix}`, version: 6 };
    }
    return { valid: true, normalized: lowerIp, version: 6 };
  }

  return {
    valid: false,
    error: 'Invalid IP or CIDR format (examples: 103.145.72.14, 103.145.72.0/24, 2400:c600::/32).',
  };
}

export function isLocalOrPrivateIp(raw?: string | null): boolean {
  const ip = normalizeIpString(raw).toLowerCase();
  if (!ip) return false;
  if (ip === 'local' || ip === 'localhost' || ip === '::1' || ip === '::') return true;
  if (
    ip.startsWith('127.') ||
    ip.startsWith('10.') ||
    ip.startsWith('192.168.') ||
    ip.startsWith('169.254.')
  ) {
    return true;
  }
  const m172 = /^172\.(\d{1,3})\./.exec(ip);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  if (ip.startsWith('100.')) {
    const second = Number(ip.split('.')[1]);
    if (second >= 64 && second <= 127) return true;
  }
  if (ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80:')) {
    return true;
  }
  return false;
}

export function ipMatchesRule(ipRaw: string, ruleRaw: string): boolean {
  const ip = normalizeIpString(ipRaw);
  const rule = ruleRaw.trim();
  if (!ip || !rule) return false;

  const [ruleIpRaw, prefixRaw] = rule.split('/');
  const ruleIp = normalizeIpString(ruleIpRaw);

  const ipV4 = parseIpv4(ip);
  const ruleV4 = parseIpv4(ruleIp);
  if (ipV4 !== null && ruleV4 !== null) {
    if (prefixRaw === undefined) return ipV4 === ruleV4;
    const prefix = Number(prefixRaw);
    if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) return false;
    if (prefix === 0) return true;
    const mask = (0xffffffff << (32 - prefix)) >>> 0;
    return (ipV4 & mask) >>> 0 === (ruleV4 & mask) >>> 0;
  }

  const ipV6 = expandIpv6(ip);
  const ruleV6 = expandIpv6(ruleIp);
  if (ipV6 !== null && ruleV6 !== null) {
    if (prefixRaw === undefined) return ipV6 === ruleV6;
    const prefix = Number(prefixRaw);
    if (!Number.isInteger(prefix) || prefix < 0 || prefix > 128) return false;
    if (prefix === 0) return true;
    const shift = BigInt(128 - prefix);
    return (ipV6 >> shift) === (ruleV6 >> shift);
  }

  return false;
}

export function entryAppliesToRole(entry: IpWhitelistEntry, role: AdminRole): boolean {
  if (!entry.active) return false;
  if (role === 'super_admin') return false;
  return entry.roles.includes('all') || entry.roles.includes(role);
}

export function evaluateIpAccess(params: {
  policy: IpWhitelistPolicy;
  ip?: string | null;
  role?: AdminRole | null;
  email?: string | null;
}): IpAccessEvaluation {
  const { policy, ip, role, email } = params;

  if (isBootstrappedOwnerEmail(email)) {
    return { allowed: true, reason: 'owner_bypass' };
  }
  if (role === 'super_admin') {
    return { allowed: true, reason: 'super_admin_bypass' };
  }
  if (!policy.enabled) {
    return { allowed: true, reason: 'disabled' };
  }
  if (!role || !policy.enforceForRoles.includes(role)) {
    return { allowed: true, reason: 'role_exempt' };
  }
  if (policy.allowLocalhost && isLocalOrPrivateIp(ip)) {
    return { allowed: true, reason: 'localhost_allowed' };
  }
  if (ip) {
    for (const entry of policy.entries) {
      if (entryAppliesToRole(entry, role) && ipMatchesRule(ip, entry.cidr)) {
        return { allowed: true, reason: 'matched_rule', matchedEntry: entry };
      }
    }
  }
  return { allowed: false, reason: 'no_matching_rule' };
}

export function sanitizeIpWhitelistPolicy(raw: unknown): IpWhitelistPolicy {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_IP_WHITELIST_POLICY,
      enforceForRoles: [...DEFAULT_IP_WHITELIST_POLICY.enforceForRoles],
      entries: [],
    };
  }
  const obj = raw as Record<string, unknown>;
  const enabled = Boolean(obj.enabled);
  const allowLocalhost = obj.allowLocalhost !== false;

  const validRolesSet = new Set<string>(RESTRICTED_IP_ROLES);
  const rawRoles = Array.isArray(obj.enforceForRoles) ? obj.enforceForRoles : ['captain', 'moderator'];
  const enforceForRoles = Array.from(
    new Set(
      rawRoles.filter((r): r is IpRestrictedRole => typeof r === 'string' && validRolesSet.has(r))
    )
  ).slice(0, 3);

  const validScopeSet = new Set<string>(['all', 'captain', 'editor', 'moderator']);
  const rawEntries = Array.isArray(obj.entries) ? obj.entries : [];
  const entries: IpWhitelistEntry[] = [];
  for (const item of rawEntries) {
    if (!item || typeof item !== 'object') continue;
    const e = item as Record<string, unknown>;
    const cidrCheck = typeof e.cidr === 'string' ? validateIpOrCidr(e.cidr) : { valid: false };
    if (!cidrCheck.valid || !cidrCheck.normalized) continue;
    const rolesRaw = Array.isArray(e.roles) ? e.roles : ['all'];
    const roles = Array.from(
      new Set(
        rolesRaw.filter((r): r is IpEntryRoleScope => typeof r === 'string' && validScopeSet.has(r))
      )
    );
    const id =
      typeof e.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(e.id)
        ? e.id
        : `ip-${Math.random().toString(36).slice(2, 10)}`;
    const label = typeof e.label === 'string' ? e.label.trim().slice(0, 80) : 'Authorized Network';
    entries.push({
      id,
      cidr: cidrCheck.normalized,
      label: label || 'Authorized Network',
      roles: roles.length > 0 ? roles : ['all'],
      active: e.active !== false,
      ...(typeof e.addedBy === 'string' && e.addedBy.trim()
        ? { addedBy: e.addedBy.trim().slice(0, 200) }
        : {}),
      createdAtIso:
        typeof e.createdAtIso === 'string' && e.createdAtIso.trim()
          ? e.createdAtIso.trim().slice(0, 40)
          : new Date().toISOString(),
    });
    if (entries.length >= 50) break;
  }

  return {
    enabled,
    allowLocalhost,
    enforceForRoles,
    entries,
    ...(typeof obj.updatedBy === 'string' && obj.updatedBy.trim()
      ? { updatedBy: obj.updatedBy.trim().slice(0, 200) }
      : {}),
  };
}
