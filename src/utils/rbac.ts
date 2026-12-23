export type AdminRole = 'super_admin' | 'captain' | 'editor' | 'moderator';

export type AdminPermission =
  | 'view_analytics'
  | 'manage_players'
  | 'manage_history'
  | 'manage_fixtures'
  | 'manage_vault'
  | 'manage_quiz'
  | 'moderate_community'
  | 'review_corrections'
  | 'manage_data_tools'
  | 'view_audit_logs'
  | 'manage_rbac';

export type PermissionGroupId = 'content' | 'community' | 'system';

export interface PermissionMeta {
  key: AdminPermission;
  label: string;
  description: string;
  group: PermissionGroupId;
  sensitive?: boolean;
}

export interface RoleMeta {
  key: AdminRole;
  label: string;
  shortLabel: string;
  description: string;
  badgeClassName: string;
  dotClassName: string;
}

export const BOOTSTRAPPED_ADMIN_EMAIL = 'alamin.civil01966@gmail.com';

export const ADMIN_ROLES: AdminRole[] = ['super_admin', 'captain', 'editor', 'moderator'];

export const PERMISSION_GROUPS: Array<{ id: PermissionGroupId; label: string; description: string }> = [
  {
    id: 'content',
    label: 'Encyclopedia & Content',
    description: 'Publishing and editing cricket profiles, history, fixtures, vault entries, and trivia.',
  },
  {
    id: 'community',
    label: 'Community & Moderation',
    description: 'Reviewing fan corrections, debate submissions, live polls, and arcade leaderboards.',
  },
  {
    id: 'system',
    label: 'Operations & Security',
    description: 'Database sync tools, audit trails, and administrator role management.',
  },
];

export const PERMISSION_LIST: PermissionMeta[] = [
  {
    key: 'view_analytics',
    label: 'Analytics & Overview',
    description: 'View traffic metrics, search trends, and dashboard engagement summaries.',
    group: 'content',
  },
  {
    key: 'manage_players',
    label: 'Players & Portraits',
    description: 'Create, edit, or delete player profiles, career stats, and portrait links.',
    group: 'content',
  },
  {
    key: 'manage_history',
    label: 'History & Campaigns',
    description: 'Manage captains, milestones, eras, and ICC tournament campaigns.',
    group: 'content',
  },
  {
    key: 'manage_fixtures',
    label: 'Fixtures Schedule',
    description: 'Publish and update upcoming Bangladesh international match fixtures.',
    group: 'content',
  },
  {
    key: 'manage_vault',
    label: 'Vault Publisher',
    description: 'Publish trophies, Banglawash sweeps, historic scorecards, and debate prompts.',
    group: 'content',
  },
  {
    key: 'manage_quiz',
    label: 'Quiz Bank',
    description: 'Create, update, and remove trivia questions and bilingual explanations.',
    group: 'content',
  },
  {
    key: 'moderate_community',
    label: 'Community & Polls',
    description: 'Moderate fan leaderboards, reset or delete poll tallies, and feature debates.',
    group: 'community',
  },
  {
    key: 'review_corrections',
    label: 'Feedback & Corrections',
    description: 'Read, triage, resolve, or dismiss submitted correction and contributor notes.',
    group: 'community',
  },
  {
    key: 'manage_data_tools',
    label: 'Data Sync & Media Ops',
    description: 'Run Firestore JSON syncs, overwrite resets, and bulk portrait cleanup.',
    group: 'system',
    sensitive: true,
  },
  {
    key: 'view_audit_logs',
    label: 'Audit Log Viewer',
    description: 'Inspect, search, filter, and export the immutable admin activity trail.',
    group: 'system',
  },
  {
    key: 'manage_rbac',
    label: 'Roles & Permissions',
    description: 'Invite admins, assign roles, customize permissions, and revoke access.',
    group: 'system',
    sensitive: true,
  },
];

export const ALL_ADMIN_PERMISSIONS: AdminPermission[] = PERMISSION_LIST.map((p) => p.key);

export const PERMISSION_META_MAP: Record<AdminPermission, PermissionMeta> = PERMISSION_LIST.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<AdminPermission, PermissionMeta>
);

export const ROLE_META: Record<AdminRole, RoleMeta> = {
  super_admin: {
    key: 'super_admin',
    label: 'Super Admin',
    shortLabel: 'Super Admin',
    description: 'Full control across all content, moderation, data sync, audit logs, and access control.',
    badgeClassName: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClassName: 'bg-emerald-600',
  },
  captain: {
    key: 'captain',
    label: 'Captain',
    shortLabel: 'Captain',
    description: 'Leads editorial publishing, fixtures, vault updates, community moderation, and audit review.',
    badgeClassName: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    dotClassName: 'bg-indigo-600',
  },
  editor: {
    key: 'editor',
    label: 'Editor',
    shortLabel: 'Editor',
    description: 'Manages encyclopedia records, player stats, portraits, history, fixtures, vault, and quiz.',
    badgeClassName: 'bg-sky-50 text-sky-800 border-sky-200',
    dotClassName: 'bg-sky-600',
  },
  moderator: {
    key: 'moderator',
    label: 'Moderator',
    shortLabel: 'Moderator',
    description: 'Handles fan correction reviews, community poll moderation, leaderboards, and audit logs.',
    badgeClassName: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClassName: 'bg-amber-600',
  },
};

export const ROLE_DEFAULT_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  super_admin: [...ALL_ADMIN_PERMISSIONS],
  captain: [
    'view_analytics',
    'manage_players',
    'manage_history',
    'manage_fixtures',
    'manage_vault',
    'manage_quiz',
    'moderate_community',
    'review_corrections',
    'view_audit_logs',
  ],
  editor: [
    'view_analytics',
    'manage_players',
    'manage_history',
    'manage_fixtures',
    'manage_vault',
    'manage_quiz',
  ],
  moderator: [
    'view_analytics',
    'moderate_community',
    'review_corrections',
    'view_audit_logs',
  ],
};

export interface RbacSubject {
  email?: string | null;
  role?: AdminRole | string | null;
  permissions?: AdminPermission[] | string[] | null;
}

export function isValidAdminRole(value: unknown): value is AdminRole {
  return typeof value === 'string' && ADMIN_ROLES.includes(value as AdminRole);
}

export function normalizePermissions(raw: unknown): AdminPermission[] {
  if (!Array.isArray(raw)) return [];
  const validSet = new Set<string>(ALL_ADMIN_PERMISSIONS);
  const seen = new Set<AdminPermission>();
  for (const item of raw) {
    if (typeof item === 'string' && validSet.has(item)) {
      seen.add(item as AdminPermission);
    }
  }
  return ALL_ADMIN_PERMISSIONS.filter((perm) => seen.has(perm));
}

export function isBootstrappedOwnerEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL);
}

export function getEffectivePermissions(subject?: RbacSubject | null): AdminPermission[] {
  if (!subject) return [];
  if (isBootstrappedOwnerEmail(subject.email)) {
    return [...ALL_ADMIN_PERMISSIONS];
  }
  if (subject.role === 'super_admin') {
    return [...ALL_ADMIN_PERMISSIONS];
  }
  if (Array.isArray(subject.permissions)) {
    return normalizePermissions(subject.permissions);
  }
  if (isValidAdminRole(subject.role)) {
    return [...ROLE_DEFAULT_PERMISSIONS[subject.role]];
  }
  return [];
}

export function hasAdminPermission(
  subject: RbacSubject | null | undefined,
  permission: AdminPermission
): boolean {
  if (!subject) return false;
  if (isBootstrappedOwnerEmail(subject.email) || subject.role === 'super_admin') {
    return true;
  }
  return getEffectivePermissions(subject).includes(permission);
}

export function hasCustomPermissions(subject: RbacSubject): boolean {
  if (isBootstrappedOwnerEmail(subject.email) || subject.role === 'super_admin') {
    return false;
  }
  if (!Array.isArray(subject.permissions) || !isValidAdminRole(subject.role)) {
    return false;
  }
  const actual = normalizePermissions(subject.permissions);
  const defaults = ROLE_DEFAULT_PERMISSIONS[subject.role];
  if (actual.length !== defaults.length) return true;
  return defaults.some((perm) => !actual.includes(perm));
}

export function canAccessAdminPath(
  subject: RbacSubject | null | undefined,
  pathname: string
): boolean {
  if (!subject) return false;
  const clean = pathname.split('?')[0].split('#')[0];

  if (clean === '/admin' || clean === '/admin/') {
    return true;
  }
  if (clean.startsWith('/admin/analytics')) {
    return hasAdminPermission(subject, 'view_analytics');
  }
  if (clean.startsWith('/admin/players') || clean.startsWith('/admin/portraits')) {
    return hasAdminPermission(subject, 'manage_players');
  }
  if (
    clean.startsWith('/admin/captains') ||
    clean.startsWith('/admin/milestones') ||
    clean.startsWith('/admin/tournaments') ||
    clean.startsWith('/admin/eras')
  ) {
    return hasAdminPermission(subject, 'manage_history');
  }
  if (clean.startsWith('/admin/fixtures')) {
    return hasAdminPermission(subject, 'manage_fixtures');
  }
  if (clean.startsWith('/admin/vault')) {
    return hasAdminPermission(subject, 'manage_vault');
  }
  if (clean.startsWith('/admin/quiz')) {
    return hasAdminPermission(subject, 'manage_quiz');
  }
  if (clean.startsWith('/admin/community')) {
    return hasAdminPermission(subject, 'moderate_community');
  }
  if (clean.startsWith('/admin/corrections')) {
    return (
      hasAdminPermission(subject, 'review_corrections') ||
      hasAdminPermission(subject, 'moderate_community')
    );
  }
  if (clean.startsWith('/admin/settings')) {
    return (
      hasAdminPermission(subject, 'manage_rbac') ||
      hasAdminPermission(subject, 'manage_data_tools') ||
      hasAdminPermission(subject, 'view_audit_logs')
    );
  }
  return true;
}

export function diffPermissions(
  before: AdminPermission[],
  after: AdminPermission[]
): { added: AdminPermission[]; removed: AdminPermission[] } {
  const beforeSet = new Set(before);
  const afterSet = new Set(after);
  return {
    added: after.filter((p) => !beforeSet.has(p)),
    removed: before.filter((p) => !afterSet.has(p)),
  };
}
