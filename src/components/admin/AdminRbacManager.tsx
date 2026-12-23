import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  AdminUserRecord,
  EditableAdminRole,
  RbacPolicyTemplates,
  fetchAdmins,
  fetchRbacPolicy,
  removeAdminUser,
  saveAdminUser,
  saveRbacPolicy,
} from '../../services/firestoreData';
import { useAuth } from '../../contexts/AuthContext';
import {
  ADMIN_ROLES,
  ALL_ADMIN_PERMISSIONS,
  AdminPermission,
  AdminRole,
  BOOTSTRAPPED_ADMIN_EMAIL,
  PERMISSION_GROUPS,
  PERMISSION_LIST,
  PERMISSION_META_MAP,
  ROLE_DEFAULT_PERMISSIONS,
  ROLE_META,
  diffPermissions,
  getEffectivePermissions,
  isBootstrappedOwnerEmail,
} from '../../utils/rbac';
import AdminRbacMatrix from './AdminRbacMatrix';

function formatRbacError(err: unknown, fallback: string): string {
  let msg = err instanceof Error ? err.message : fallback;
  try {
    const parsed = JSON.parse(msg) as { error?: string; operationType?: string; path?: string };
    if (parsed?.error) {
      msg = `${parsed.error}${parsed.path ? ` (${parsed.operationType || 'write'} ${parsed.path})` : ''}`;
    }
  } catch {
    // keep raw message
  }
  return msg;
}

function getInitials(label: string): string {
  const clean = label.trim();
  if (!clean) return 'AD';
  const parts = clean.split(/[\s.@_-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export default function AdminRbacManager() {
  const { user, adminRecord } = useAuth();
  const [admins, setAdmins] = useState<AdminUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingUid, setSavingUid] = useState<string | null>(null);
  const [savingMatrix, setSavingMatrix] = useState(false);
  const [matrixOpen, setMatrixOpen] = useState(true);
  const [roleTemplates, setRoleTemplates] = useState<RbacPolicyTemplates>({
    captain: [...ROLE_DEFAULT_PERMISSIONS.captain],
    editor: [...ROLE_DEFAULT_PERMISSIONS.editor],
    moderator: [...ROLE_DEFAULT_PERMISSIONS.moderator],
  });
  const [policyUpdatedBy, setPolicyUpdatedBy] = useState<string | undefined>(undefined);

  // Filters
  const [roleFilter, setRoleFilter] = useState<'all' | AdminRole>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Feedback
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Add new admin form
  const [newUid, setNewUid] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newRole, setNewRole] = useState<AdminRole>('editor');
  const [newPermissions, setNewPermissions] = useState<AdminPermission[]>([
    ...ROLE_DEFAULT_PERMISSIONS.editor,
  ]);
  const [showNewPermPicker, setShowNewPermPicker] = useState(false);
  const [adding, setAdding] = useState(false);

  // Edit permissions modal state
  const [editingMember, setEditingMember] = useState<AdminUserRecord | null>(null);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editRole, setEditRole] = useState<AdminRole>('editor');
  const [editPermissions, setEditPermissions] = useState<AdminPermission[]>([]);

  // Delete confirmation state
  const [confirmRemove, setConfirmRemove] = useState<AdminUserRecord | null>(null);

  const currentUserIsOwner = isBootstrappedOwnerEmail(user?.email);

  const getRoleTemplate = useCallback(
    (role: AdminRole): AdminPermission[] => {
      if (role === 'super_admin') return [...ALL_ADMIN_PERMISSIONS];
      return [...roleTemplates[role as EditableAdminRole]];
    },
    [roleTemplates]
  );

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    try {
      const [list, policy] = await Promise.all([fetchAdmins(), fetchRbacPolicy()]);
      const sorted = [...list].sort((a, b) => {
        const order: Record<AdminRole, number> = {
          super_admin: 0,
          captain: 1,
          editor: 2,
          moderator: 3,
        };
        const diff = order[a.role] - order[b.role];
        if (diff !== 0) return diff;
        return (a.displayName || a.email).localeCompare(b.displayName || b.email);
      });
      setAdmins(sorted);
      setRoleTemplates({
        captain: [...policy.captain],
        editor: [...policy.editor],
        moderator: [...policy.moderator],
      });
      setPolicyUpdatedBy(policy.updatedBy);
    } catch (err) {
      setAdmins([]);
      setFeedback({
        type: 'err',
        text: formatRbacError(err, 'Unable to load administrator roster.'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdmins();
  }, [loadAdmins]);

  // Keep owner separated if stored in Firestore so we don't duplicate
  const managedAdmins = useMemo(
    () => admins.filter((a) => !isBootstrappedOwnerEmail(a.email)),
    [admins]
  );

  const roleCounts = useMemo(() => {
    const counts: Record<AdminRole, number> = {
      super_admin: 1, // permanent bootstrapped owner
      captain: 0,
      editor: 0,
      moderator: 0,
    };
    for (const member of managedAdmins) {
      counts[member.role] = (counts[member.role] || 0) + 1;
    }
    return counts;
  }, [managedAdmins]);

  const filteredAdmins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return managedAdmins.filter((member) => {
      if (roleFilter !== 'all' && member.role !== roleFilter) return false;
      if (!q) return true;
      const haystack = `${member.displayName || ''} ${member.email} ${member.uid} ${ROLE_META[member.role].label}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [managedAdmins, roleFilter, searchQuery]);

  const showOwnerRow = useMemo(() => {
    if (roleFilter !== 'all' && roleFilter !== 'super_admin') return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return `owner admin ${BOOTSTRAPPED_ADMIN_EMAIL} super admin`.includes(q);
  }, [roleFilter, searchQuery]);

  const handleNewRoleChange = (nextRole: AdminRole) => {
    setNewRole(nextRole);
    setNewPermissions(getRoleTemplate(nextRole));
  };

  const toggleNewPermission = (perm: AdminPermission) => {
    if (newRole === 'super_admin') return;
    setNewPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const uid = newUid.trim();
    const email = newEmail.trim().toLowerCase();
    if (!uid || !email) {
      setFeedback({ type: 'err', text: 'Firebase User UID and Google Email are required.' });
      return;
    }
    if (isBootstrappedOwnerEmail(email)) {
      setFeedback({
        type: 'err',
        text: `${BOOTSTRAPPED_ADMIN_EMAIL} already holds permanent Super Admin access.`,
      });
      return;
    }

    setAdding(true);
    try {
      await saveAdminUser({
        uid,
        email,
        displayName: newDisplayName.trim(),
        role: newRole,
        permissions:
          newRole === 'super_admin' ? [...ALL_ADMIN_PERMISSIONS] : [...newPermissions],
      });
      setNewUid('');
      setNewEmail('');
      setNewDisplayName('');
      setNewRole('editor');
      setNewPermissions(getRoleTemplate('editor'));
      setShowNewPermPicker(false);
      await loadAdmins();
      setFeedback({
        type: 'ok',
        text: `Assigned ${ROLE_META[newRole].label} access to ${email}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatRbacError(err, 'Failed to save administrator role.'),
      });
    } finally {
      setAdding(false);
    }
  };

  const openEditModal = (member: AdminUserRecord) => {
    setEditingMember(member);
    setEditDisplayName(member.displayName || '');
    setEditRole(member.role);
    setEditPermissions(getEffectivePermissions(member));
    setFeedback(null);
  };

  const handleEditRoleChange = (nextRole: AdminRole) => {
    setEditRole(nextRole);
    setEditPermissions(getRoleTemplate(nextRole));
  };

  const isEditingSelf = Boolean(
    editingMember && (editingMember.uid === user?.uid || editingMember.uid === adminRecord?.uid)
  );

  const toggleEditPermission = (perm: AdminPermission) => {
    if (editRole === 'super_admin') return;
    // Prevent non-owner from locking themselves out of RBAC management
    if (isEditingSelf && !currentUserIsOwner && perm === 'manage_rbac' && editPermissions.includes(perm)) {
      return;
    }
    setEditPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const editDiff = useMemo(() => {
    if (!editingMember) return { added: [] as AdminPermission[], removed: [] as AdminPermission[] };
    const before = getEffectivePermissions(editingMember);
    const after = editRole === 'super_admin' ? [...ALL_ADMIN_PERMISSIONS] : editPermissions;
    return diffPermissions(before, after);
  }, [editingMember, editRole, editPermissions]);

  const handleSaveEdit = async () => {
    if (!editingMember) return;
    setSavingUid(editingMember.uid);
    setFeedback(null);

    try {
      const finalPermissions =
        editRole === 'super_admin' ? [...ALL_ADMIN_PERMISSIONS] : [...editPermissions];

      if (
        isEditingSelf &&
        !currentUserIsOwner &&
        !finalPermissions.includes('manage_rbac') &&
        editRole !== 'super_admin'
      ) {
        setFeedback({
          type: 'err',
          text: 'You cannot revoke Roles & Permissions access from your own account.',
        });
        setSavingUid(null);
        return;
      }

      await saveAdminUser({
        uid: editingMember.uid,
        email: editingMember.email,
        displayName: editDisplayName.trim(),
        role: editRole,
        permissions: finalPermissions,
      });
      await loadAdmins();
      setFeedback({
        type: 'ok',
        text: `Updated ${editingMember.email} to ${ROLE_META[editRole].label} (${finalPermissions.length}/${ALL_ADMIN_PERMISSIONS.length} permissions).`,
      });
      setEditingMember(null);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatRbacError(err, 'Failed to update permissions.'),
      });
    } finally {
      setSavingUid(null);
    }
  };

  const handleQuickRoleSwitch = async (member: AdminUserRecord, nextRole: AdminRole) => {
    if (member.role === nextRole) return;
    const isSelf = member.uid === user?.uid || member.uid === adminRecord?.uid;
    if (isSelf && !currentUserIsOwner && nextRole !== 'super_admin') {
      setFeedback({
        type: 'err',
        text: 'You cannot downgrade your own Super Admin role here to avoid locking yourself out.',
      });
      return;
    }

    setSavingUid(member.uid);
    setFeedback(null);
    try {
      await saveAdminUser({
        uid: member.uid,
        email: member.email,
        displayName: member.displayName || '',
        role: nextRole,
        permissions: getRoleTemplate(nextRole),
      });
      await loadAdmins();
      setFeedback({
        type: 'ok',
        text: `Changed ${member.email} to ${ROLE_META[nextRole].label} with current role permissions.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatRbacError(err, 'Failed to change role.'),
      });
    } finally {
      setSavingUid(null);
    }
  };

  const handleConfirmRemove = async () => {
    if (!confirmRemove) return;
    setSavingUid(confirmRemove.uid);
    setFeedback(null);
    try {
      await removeAdminUser(confirmRemove.uid, confirmRemove.email);
      await loadAdmins();
      setFeedback({
        type: 'ok',
        text: `Revoked administrator access for ${confirmRemove.email}.`,
      });
      setConfirmRemove(null);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatRbacError(err, 'Failed to remove administrator.'),
      });
    } finally {
      setSavingUid(null);
    }
  };

  const handleSaveMatrix = async (
    nextTemplates: RbacPolicyTemplates,
    membersToSync: AdminUserRecord[]
  ) => {
    setSavingMatrix(true);
    setFeedback(null);
    try {
      const selfMember = membersToSync.find(
        (m) => m.uid === user?.uid || m.uid === adminRecord?.uid
      );
      if (
        selfMember &&
        !currentUserIsOwner &&
        selfMember.role !== 'super_admin' &&
        !nextTemplates[selfMember.role as EditableAdminRole].includes('manage_rbac')
      ) {
        setFeedback({
          type: 'err',
          text: 'Cannot save: syncing would remove Roles & Permissions access from your own account.',
        });
        return;
      }

      const { syncedCount } = await saveRbacPolicy({
        next: nextTemplates,
        previous: roleTemplates,
        syncMembers: membersToSync,
      });
      await loadAdmins();
      setFeedback({
        type: 'ok',
        text:
          syncedCount > 0
            ? `Saved role permission matrix and synced ${syncedCount} team member${syncedCount === 1 ? '' : 's'}.`
            : 'Saved role permission matrix. Future role assignments will use these permissions.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: formatRbacError(err, 'Failed to save role permission matrix.'),
      });
    } finally {
      setSavingMatrix(false);
    }
  };

  return (
    <section id="rbac" className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 scroll-mt-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-2.5">
          <Shield className="w-5 h-5 text-flag-500 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Role-Based Access Control (RBAC)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Assign preset roles (<span className="font-medium text-slate-700">Super Admin</span>,{' '}
              <span className="font-medium text-slate-700">Captain</span>,{' '}
              <span className="font-medium text-slate-700">Editor</span>,{' '}
              <span className="font-medium text-slate-700">Moderator</span>) and fine-tune exact
              permissions per administrator. Changes are enforced in Firestore security rules and
              recorded in the audit log.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMatrixOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {matrixOpen ? 'Hide Matrix' : 'Interactive Matrix'}
            {matrixOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => void loadAdmins()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-lg border flex items-center justify-between gap-2.5 text-xs ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-0.5 text-current opacity-60 hover:opacity-100"
            aria-label="Dismiss message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Role Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {ADMIN_ROLES.map((roleKey) => {
          const meta = ROLE_META[roleKey];
          const active = roleFilter === roleKey;
          const permCount = getRoleTemplate(roleKey).length;
          return (
            <button
              key={roleKey}
              type="button"
              onClick={() => setRoleFilter((prev) => (prev === roleKey ? 'all' : roleKey))}
              className={`text-left p-3.5 rounded-lg border transition-colors ${
                active
                  ? 'border-flag-500 bg-emerald-50/40 ring-1 ring-flag-500/20'
                  : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <span className={`w-2 h-2 rounded-full ${meta.dotClassName}`} />
                  {meta.label}
                </span>
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  {roleCounts[roleKey]}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-2">
                {meta.description}
              </p>
              <p className="text-[10px] font-medium text-slate-500 mt-2 tabular-nums">
                {permCount} of {ALL_ADMIN_PERMISSIONS.length} role permissions
              </p>
            </button>
          );
        })}
      </div>

      {/* Collapsible Interactive Role Permission Matrix */}
      {matrixOpen && (
        <AdminRbacMatrix
          savedTemplates={roleTemplates}
          members={managedAdmins}
          roleCounts={roleCounts}
          currentUserId={user?.uid}
          currentUserIsOwner={currentUserIsOwner}
          loading={loading}
          saving={savingMatrix}
          lastUpdatedBy={policyUpdatedBy}
          onSaveMatrix={handleSaveMatrix}
        />
      )}

      {/* Add / Assign Administrator Form */}
      <form
        onSubmit={handleAddMember}
        className="border border-slate-200 rounded-lg p-4 bg-slate-50/60 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-900">
            Grant Access to an Administrator
          </p>
          <button
            type="button"
            onClick={() => setShowNewPermPicker((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-flag-600 hover:underline"
          >
            <SlidersHorizontal className="w-3 h-3" />
            {showNewPermPicker
              ? 'Hide custom permissions'
              : `Customize permissions (${newRole === 'super_admin' ? ALL_ADMIN_PERMISSIONS.length : newPermissions.length}/${ALL_ADMIN_PERMISSIONS.length})`}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            placeholder="Firebase User UID"
            value={newUid}
            onChange={(e) => setNewUid(e.target.value)}
            className="sm:col-span-3 px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500/30 focus:border-flag-500"
          />
          <input
            type="email"
            placeholder="Verified Google Email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            className="sm:col-span-3 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500/30 focus:border-flag-500"
          />
          <input
            type="text"
            placeholder="Display Name (optional)"
            value={newDisplayName}
            onChange={(e) => setNewDisplayName(e.target.value)}
            className="sm:col-span-2 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500/30 focus:border-flag-500"
          />
          <select
            value={newRole}
            onChange={(e) => handleNewRoleChange(e.target.value as AdminRole)}
            className="sm:col-span-2 px-2.5 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500/30 focus:border-flag-500"
          >
            {ADMIN_ROLES.map((roleKey) => (
              <option key={roleKey} value={roleKey}>
                {ROLE_META[roleKey].label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={adding}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-flag-500 hover:bg-flag-600 text-white text-xs font-semibold rounded-lg disabled:opacity-50 transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" />
            {adding ? 'Saving...' : 'Assign Role'}
          </button>
        </div>

        {showNewPermPicker && (
          <div className="pt-3 border-t border-slate-200 space-y-3">
            {newRole === 'super_admin' ? (
              <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                Super Admin always grants all {ALL_ADMIN_PERMISSIONS.length} permissions. Switch to
                Captain, Editor, or Moderator to assign a custom subset.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {PERMISSION_GROUPS.map((group) => (
                  <div
                    key={group.id}
                    className="bg-white border border-slate-200 rounded-lg p-3 space-y-2"
                  >
                    <p className="text-[11px] font-bold text-slate-900">{group.label}</p>
                    <div className="space-y-1.5">
                      {PERMISSION_LIST.filter((p) => p.group === group.id).map((perm) => {
                        const checked = newPermissions.includes(perm.key);
                        return (
                          <label
                            key={perm.key}
                            className="flex items-start gap-2 text-[11px] text-slate-700 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleNewPermission(perm.key)}
                              className="mt-0.5 rounded border-slate-300 text-flag-500 focus:ring-flag-500"
                            />
                            <span className="leading-snug">
                              <span className="font-medium text-slate-900">{perm.label}</span>
                              {perm.sensitive && (
                                <span className="ml-1 text-[10px] font-semibold text-amber-700">
                                  (Sensitive)
                                </span>
                              )}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </form>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, UID, or role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-8 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500/30 focus:border-flag-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', ...ADMIN_ROLES] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setRoleFilter(key)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                roleFilter === key
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {key === 'all' ? 'All Roles' : ROLE_META[key].label}
            </button>
          ))}
        </div>
      </div>

      {/* Team Access Directory */}
      <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
        {showOwnerRow && (
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-emerald-50/30">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-flag-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
                OW
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-slate-900">Owner Admin</p>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${ROLE_META.super_admin.badgeClassName}`}
                  >
                    Super Admin
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium rounded bg-white border border-slate-200 text-slate-600">
                    <Lock className="w-2.5 h-2.5" />
                    Permanent
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-mono truncate">
                  {BOOTSTRAPPED_ADMIN_EMAIL} · All {ALL_ADMIN_PERMISSIONS.length} permissions locked
                </p>
              </div>
            </div>
            <span className="text-[11px] font-medium text-slate-500 shrink-0">
              Protected Owner
            </span>
          </div>
        )}

        {loading ? (
          <div className="p-6 text-center text-xs text-slate-500">Loading administrator roster...</div>
        ) : filteredAdmins.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            {managedAdmins.length === 0
              ? 'No additional administrators assigned yet. Use the form above to add a Captain, Editor, or Moderator.'
              : 'No administrators match the selected search or role filter.'}
          </div>
        ) : (
          filteredAdmins.map((member) => {
            const meta = ROLE_META[member.role];
            const effective = getEffectivePermissions(member);
            const templateDiff = diffPermissions(getRoleTemplate(member.role), effective);
            const isCustom =
              member.role !== 'super_admin' &&
              (templateDiff.added.length > 0 || templateDiff.removed.length > 0);
            const isSelf = member.uid === user?.uid || member.uid === adminRecord?.uid;
            const busy = savingUid === member.uid;

            return (
              <div
                key={member.uid}
                className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-slate-50/70"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold flex items-center justify-center shrink-0">
                    {getInitials(member.displayName || member.email)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {member.displayName || member.email}
                      </p>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${meta.badgeClassName}`}
                      >
                        {meta.label}
                      </span>
                      {isCustom && (
                        <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-purple-50 text-purple-700 border border-purple-200">
                          Custom
                        </span>
                      )}
                      {isSelf && (
                        <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-slate-100 text-slate-600">
                          You
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 font-mono truncate">
                      {member.email} · UID: {member.uid}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      {effective.length} / {ALL_ADMIN_PERMISSIONS.length} permissions active
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    aria-label={`Change role for ${member.email}`}
                    value={member.role}
                    disabled={busy || (isSelf && !currentUserIsOwner)}
                    onChange={(e) => void handleQuickRoleSwitch(member, e.target.value as AdminRole)}
                    className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg disabled:opacity-50"
                  >
                    {ADMIN_ROLES.map((roleKey) => (
                      <option key={roleKey} value={roleKey}>
                        {ROLE_META[roleKey].label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => openEditModal(member)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Permissions
                  </button>

                  <button
                    type="button"
                    disabled={busy || isSelf}
                    onClick={() => setConfirmRemove(member)}
                    title={isSelf ? 'You cannot remove your own account' : 'Revoke access'}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Edit Permissions Modal */}
      {editingMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900 truncate">
                  Edit Access — {editingMember.displayName || editingMember.email}
                </h3>
                <p className="text-xs text-slate-500 font-mono truncate">{editingMember.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={editDisplayName}
                    onChange={(e) => setEditDisplayName(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500/30 focus:border-flag-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Role Preset
                  </label>
                  <select
                    value={editRole}
                    disabled={isEditingSelf && !currentUserIsOwner}
                    onChange={(e) => handleEditRoleChange(e.target.value as AdminRole)}
                    className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg disabled:opacity-50"
                  >
                    {ADMIN_ROLES.map((roleKey) => (
                      <option key={roleKey} value={roleKey}>
                        {ROLE_META[roleKey].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {isEditingSelf && !currentUserIsOwner && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  You are editing your own account. Downgrading your role or removing Roles &amp;
                  Permissions access is disabled to prevent accidental lockout.
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-900 tabular-nums">
                  Permissions ({editRole === 'super_admin' ? ALL_ADMIN_PERMISSIONS.length : editPermissions.length} / {ALL_ADMIN_PERMISSIONS.length})
                </p>
                {editRole !== 'super_admin' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditPermissions(getRoleTemplate(editRole))}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset to {ROLE_META[editRole].label} Matrix
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditPermissions([...ALL_ADMIN_PERMISSIONS])}
                      className="px-2.5 py-1 text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md"
                    >
                      Select All
                    </button>
                  </div>
                )}
              </div>

              {editRole === 'super_admin' ? (
                <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                  Super Admin holds full access to all {ALL_ADMIN_PERMISSIONS.length} permissions,
                  including data sync tools and role management. Choose Captain, Editor, or
                  Moderator to customize individual permissions.
                </div>
              ) : (
                <div className="space-y-4">
                  {PERMISSION_GROUPS.map((group) => (
                    <div key={group.id} className="border border-slate-200 rounded-lg p-3.5 space-y-2.5">
                      <div>
                        <p className="text-xs font-bold text-slate-900">{group.label}</p>
                        <p className="text-[11px] text-slate-500">{group.description}</p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {PERMISSION_LIST.filter((p) => p.group === group.id).map((perm) => {
                          const checked = editPermissions.includes(perm.key);
                          const lockedSelf =
                            isEditingSelf && !currentUserIsOwner && perm.key === 'manage_rbac' && checked;
                          return (
                            <label
                              key={perm.key}
                              className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs transition-colors ${
                                checked
                                  ? 'border-flag-500/40 bg-emerald-50/40'
                                  : 'border-slate-200 bg-white hover:bg-slate-50'
                              } ${lockedSelf ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={lockedSelf}
                                onChange={() => toggleEditPermission(perm.key)}
                                className="mt-0.5 rounded border-slate-300 text-flag-500 focus:ring-flag-500"
                              />
                              <span className="min-w-0">
                                <span className="flex items-center gap-1.5 font-semibold text-slate-900">
                                  {perm.label}
                                  {perm.sensitive && (
                                    <span className="px-1 py-0.5 text-[9px] font-bold rounded bg-amber-100 text-amber-800">
                                      Sensitive
                                    </span>
                                  )}
                                </span>
                                <span className="block text-[11px] text-slate-500 leading-snug mt-0.5">
                                  {perm.description}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {(editDiff.added.length > 0 || editDiff.removed.length > 0) && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] space-y-1">
                  <p className="font-semibold text-slate-800">Pending Permission Changes</p>
                  {editDiff.added.length > 0 && (
                    <p className="text-emerald-800">
                      <span className="font-semibold">+ Granting:</span>{' '}
                      {editDiff.added.map((k) => PERMISSION_META_MAP[k].label).join(', ')}
                    </p>
                  )}
                  {editDiff.removed.length > 0 && (
                    <p className="text-red-700">
                      <span className="font-semibold">− Revoking:</span>{' '}
                      {editDiff.removed.map((k) => PERMISSION_META_MAP[k].label).join(', ')}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-2.5 bg-slate-50/50">
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingUid === editingMember.uid}
                onClick={() => void handleSaveEdit()}
                className="px-4 py-2 text-xs font-semibold text-white bg-flag-500 rounded-lg hover:bg-flag-600 disabled:opacity-50"
              >
                {savingUid === editingMember.uid ? 'Saving...' : 'Save Access Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Revoke Modal */}
      {confirmRemove && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Revoke Administrator Access</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Remove <strong>{confirmRemove.displayName || confirmRemove.email}</strong> (
              <span className="font-mono">{confirmRemove.email}</span>) from the admin team? They
              will immediately lose access to protected admin screens and Firestore writes.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmRemove(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingUid === confirmRemove.uid}
                onClick={() => void handleConfirmRemove()}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {savingUid === confirmRemove.uid ? 'Revoking...' : 'Revoke Access'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
