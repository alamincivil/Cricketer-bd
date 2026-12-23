import React, { useMemo, useState } from 'react';
import {
  Check,
  Lock,
  RotateCcw,
  Save,
  Undo2,
} from 'lucide-react';
import {
  AdminUserRecord,
  EditableAdminRole,
  RbacPolicyTemplates,
} from '../../services/firestoreData';
import {
  ADMIN_ROLES,
  ALL_ADMIN_PERMISSIONS,
  AdminPermission,
  PERMISSION_GROUPS,
  PERMISSION_LIST,
  ROLE_DEFAULT_PERMISSIONS,
  ROLE_META,
  diffPermissions,
  normalizePermissions,
} from '../../utils/rbac';

interface AdminRbacMatrixProps {
  savedTemplates: RbacPolicyTemplates;
  members: AdminUserRecord[];
  roleCounts: Record<'super_admin' | EditableAdminRole, number>;
  currentUserId?: string | null;
  currentUserIsOwner: boolean;
  loading?: boolean;
  saving?: boolean;
  lastUpdatedBy?: string;
  onSaveMatrix: (
    nextTemplates: RbacPolicyTemplates,
    membersToSync: AdminUserRecord[]
  ) => Promise<void>;
}

const EDITABLE_ROLES: EditableAdminRole[] = ['captain', 'editor', 'moderator'];

function samePermSet(a: AdminPermission[], b: AdminPermission[]): boolean {
  if (a.length !== b.length) return false;
  const setB = new Set(b);
  return a.every((p) => setB.has(p));
}

export default function AdminRbacMatrix({
  savedTemplates,
  members,
  roleCounts,
  currentUserId,
  currentUserIsOwner,
  loading = false,
  saving = false,
  lastUpdatedBy,
  onSaveMatrix,
}: AdminRbacMatrixProps) {
  const [draft, setDraft] = useState<RbacPolicyTemplates>({
    captain: [...savedTemplates.captain],
    editor: [...savedTemplates.editor],
    moderator: [...savedTemplates.moderator],
  });
  const [syncStandardMembers, setSyncStandardMembers] = useState(true);
  const [syncCustomMembers, setSyncCustomMembers] = useState(false);

  // Sync draft when savedTemplates changes externally (after save/reload)
  const savedSignature = useMemo(
    () =>
      `${savedTemplates.captain.join(',')}|${savedTemplates.editor.join(',')}|${savedTemplates.moderator.join(',')}`,
    [savedTemplates]
  );
  const [lastSyncedSig, setLastSyncedSig] = useState(savedSignature);
  if (savedSignature !== lastSyncedSig) {
    setLastSyncedSig(savedSignature);
    setDraft({
      captain: [...savedTemplates.captain],
      editor: [...savedTemplates.editor],
      moderator: [...savedTemplates.moderator],
    });
  }

  const roleChanges = useMemo(() => {
    const map: Record<
      EditableAdminRole,
      { dirty: boolean; added: AdminPermission[]; removed: AdminPermission[] }
    > = {
      captain: { dirty: false, added: [], removed: [] },
      editor: { dirty: false, added: [], removed: [] },
      moderator: { dirty: false, added: [], removed: [] },
    };
    for (const roleKey of EDITABLE_ROLES) {
      const diff = diffPermissions(savedTemplates[roleKey], draft[roleKey]);
      map[roleKey] = {
        dirty: diff.added.length > 0 || diff.removed.length > 0,
        added: diff.added,
        removed: diff.removed,
      };
    }
    return map;
  }, [savedTemplates, draft]);

  const modifiedRoles = useMemo(
    () => EDITABLE_ROLES.filter((r) => roleChanges[r].dirty),
    [roleChanges]
  );

  const isDirty = modifiedRoles.length > 0;

  const totalDelta = useMemo(() => {
    let added = 0;
    let removed = 0;
    for (const r of EDITABLE_ROLES) {
      added += roleChanges[r].added.length;
      removed += roleChanges[r].removed.length;
    }
    return { added, removed };
  }, [roleChanges]);

  const syncCandidates = useMemo(() => {
    const standard: AdminUserRecord[] = [];
    const custom: AdminUserRecord[] = [];
    const modifiedSet = new Set<string>(modifiedRoles);

    for (const member of members) {
      if (!modifiedSet.has(member.role)) continue;
      if (member.uid === currentUserId && !currentUserIsOwner) continue;
      const roleKey = member.role as EditableAdminRole;
      const stored = Array.isArray(member.permissions)
        ? normalizePermissions(member.permissions)
        : null;
      const matchesSavedTemplate =
        stored === null || samePermSet(stored, savedTemplates[roleKey]);
      if (matchesSavedTemplate) {
        standard.push(member);
      } else {
        custom.push(member);
      }
    }
    return { standard, custom };
  }, [members, modifiedRoles, savedTemplates, currentUserId, currentUserIsOwner]);

  const isDiffFromBuiltIn = useMemo(
    () =>
      EDITABLE_ROLES.some(
        (r) => !samePermSet(draft[r], ROLE_DEFAULT_PERMISSIONS[r])
      ),
    [draft]
  );

  const handleToggleCell = (roleKey: EditableAdminRole, perm: AdminPermission) => {
    if (saving) return;
    // Prevent non-owner from accidentally removing manage_rbac from their own current role if syncing
    const isSelfRole =
      !currentUserIsOwner &&
      members.some((m) => m.uid === currentUserId && m.role === roleKey);
    if (isSelfRole && perm === 'manage_rbac' && draft[roleKey].includes(perm)) {
      return;
    }
    setDraft((prev) => {
      const has = prev[roleKey].includes(perm);
      const nextList = has
        ? prev[roleKey].filter((p) => p !== perm)
        : normalizePermissions([...prev[roleKey], perm]);
      return { ...prev, [roleKey]: nextList };
    });
  };

  const handleSetColumnAll = (roleKey: EditableAdminRole) => {
    if (saving) return;
    setDraft((prev) => ({
      ...prev,
      [roleKey]: [...ALL_ADMIN_PERMISSIONS],
    }));
  };

  const handleResetColumnBuiltIn = (roleKey: EditableAdminRole) => {
    if (saving) return;
    setDraft((prev) => ({
      ...prev,
      [roleKey]: [...ROLE_DEFAULT_PERMISSIONS[roleKey]],
    }));
  };

  const handleDiscard = () => {
    setDraft({
      captain: [...savedTemplates.captain],
      editor: [...savedTemplates.editor],
      moderator: [...savedTemplates.moderator],
    });
  };

  const handleResetAllBuiltIn = () => {
    setDraft({
      captain: [...ROLE_DEFAULT_PERMISSIONS.captain],
      editor: [...ROLE_DEFAULT_PERMISSIONS.editor],
      moderator: [...ROLE_DEFAULT_PERMISSIONS.moderator],
    });
  };

  const handleSave = async () => {
    const membersToSync: AdminUserRecord[] = [];
    if (syncStandardMembers) membersToSync.push(...syncCandidates.standard);
    if (syncCustomMembers) membersToSync.push(...syncCandidates.custom);
    await onSaveMatrix(draft, membersToSync);
  };

  const selectedSyncCount =
    (syncStandardMembers ? syncCandidates.standard.length : 0) +
    (syncCustomMembers ? syncCandidates.custom.length : 0);

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
      {/* Matrix Header */}
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xs font-bold text-slate-900">
              Interactive Role Permission Matrix
            </h3>
            {isDirty && (
              <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                Unsaved changes
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Click any cell to toggle permissions for Captain, Editor, or Moderator. Super Admin
            stays locked to full access.
            {lastUpdatedBy ? ` · Last updated by ${lastUpdatedBy}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isDiffFromBuiltIn && (
            <button
              type="button"
              disabled={saving}
              onClick={handleResetAllBuiltIn}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Built-in Defaults
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Matrix Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-slate-200 bg-white">
              <th className="py-3 px-4 text-left font-semibold text-slate-600 sticky left-0 bg-white z-10 border-r border-slate-100 w-[38%]">
                Permission
              </th>
              {ADMIN_ROLES.map((roleKey) => {
                const meta = ROLE_META[roleKey];
                const isLocked = roleKey === 'super_admin';
                const activeCount = isLocked
                  ? ALL_ADMIN_PERMISSIONS.length
                  : draft[roleKey].length;
                const roleDirty = !isLocked && roleChanges[roleKey].dirty;
                const count = roleCounts[roleKey];
                return (
                  <th
                    key={roleKey}
                    className={`py-2.5 px-3 text-center align-top w-[15.5%] ${
                      roleDirty ? 'bg-amber-50/60' : ''
                    }`}
                  >
                    <div className="flex flex-col items-center gap-1">
                      <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 whitespace-nowrap">
                        <span className={`w-2 h-2 rounded-full ${meta.dotClassName}`} />
                        {meta.label}
                      </span>
                      <span className="text-[10px] font-medium text-slate-500 tabular-nums">
                        {activeCount}/{ALL_ADMIN_PERMISSIONS.length} · {count}{' '}
                        {count === 1 ? 'user' : 'users'}
                      </span>
                      {isLocked ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 mt-0.5">
                          <Lock className="w-2.5 h-2.5" />
                          Always full
                        </span>
                      ) : (
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <button
                            type="button"
                            disabled={saving || activeCount === ALL_ADMIN_PERMISSIONS.length}
                            onClick={() => handleSetColumnAll(roleKey)}
                            className="text-[10px] font-semibold text-flag-600 hover:underline disabled:opacity-35 cursor-pointer"
                          >
                            All
                          </button>
                          <span className="text-slate-300">·</span>
                          <button
                            type="button"
                            disabled={
                              saving || samePermSet(draft[roleKey], ROLE_DEFAULT_PERMISSIONS[roleKey])
                            }
                            onClick={() => handleResetColumnBuiltIn(roleKey)}
                            className="text-[10px] font-semibold text-slate-500 hover:text-slate-800 hover:underline disabled:opacity-35 cursor-pointer"
                          >
                            Default
                          </button>
                        </div>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                  Loading role permission matrix...
                </td>
              </tr>
            ) : (
              PERMISSION_GROUPS.map((group) => (
                <React.Fragment key={group.id}>
                  <tr className="bg-slate-50/90">
                    <td
                      colSpan={5}
                      className="py-1.5 px-4 text-[10px] font-bold uppercase tracking-wider text-slate-500"
                    >
                      {group.label}
                    </td>
                  </tr>
                  {PERMISSION_LIST.filter((p) => p.group === group.id).map((perm) => (
                    <tr key={perm.key} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-2.5 px-4 sticky left-0 bg-white z-10 border-r border-slate-100">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-slate-900">{perm.label}</span>
                          {perm.sensitive && (
                            <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-amber-50 text-amber-800 border border-amber-200">
                              Sensitive
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                          {perm.description}
                        </p>
                      </td>

                      {/* Super Admin Column (Locked) */}
                      <td className="py-2.5 px-3 text-center">
                        <span
                          title="Super Admin always retains all permissions"
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 opacity-85"
                        >
                          <Check className="w-4 h-4" />
                        </span>
                      </td>

                      {/* Interactive Columns: Captain, Editor, Moderator */}
                      {EDITABLE_ROLES.map((roleKey) => {
                        const enabled = draft[roleKey].includes(perm.key);
                        const wasEnabled = savedTemplates[roleKey].includes(perm.key);
                        const changed = enabled !== wasEnabled;
                        const isSelfLocked =
                          !currentUserIsOwner &&
                          perm.key === 'manage_rbac' &&
                          enabled &&
                          members.some((m) => m.uid === currentUserId && m.role === roleKey);

                        return (
                          <td
                            key={roleKey}
                            className={`py-2.5 px-3 text-center ${
                              changed ? 'bg-amber-50/70' : ''
                            }`}
                          >
                            <button
                              type="button"
                              role="switch"
                              aria-checked={enabled}
                              aria-label={`${perm.label} for ${ROLE_META[roleKey].label}`}
                              disabled={saving || isSelfLocked}
                              onClick={() => handleToggleCell(roleKey, perm.key)}
                              title={
                                isSelfLocked
                                  ? 'Locked to prevent removing Roles & Permissions from your own role'
                                  : changed
                                    ? `${enabled ? 'Granting' : 'Revoking'} ${perm.label} for ${ROLE_META[roleKey].label} (unsaved)`
                                    : `Toggle ${perm.label} for ${ROLE_META[roleKey].label}`
                              }
                              className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-all focus:outline-none focus:ring-2 focus:ring-flag-500/40 ${
                                enabled
                                  ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700 shadow-sm'
                                  : 'bg-slate-50 text-slate-300 border-slate-200 hover:border-slate-300 hover:text-slate-500 hover:bg-white'
                              } ${changed ? 'ring-2 ring-amber-400 ring-offset-1' : ''} ${
                                isSelfLocked ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer'
                              }`}
                            >
                              {enabled ? (
                                <Check className="w-4 h-4 stroke-[2.5]" />
                              ) : (
                                <span className="w-2.5 h-0.5 rounded-full bg-current" />
                              )}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Save / Sync Action Bar (Visible whenever matrix has unsaved changes) */}
      {isDirty && (
        <div className="px-4 py-3.5 bg-amber-50 border-t border-amber-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-amber-950">
              {totalDelta.added > 0 && (
                <span className="text-emerald-800 mr-2">+{totalDelta.added} granted</span>
              )}
              {totalDelta.removed > 0 && (
                <span className="text-red-700 mr-2">−{totalDelta.removed} revoked</span>
              )}
              <span className="font-normal text-amber-900">
                across {modifiedRoles.map((r) => ROLE_META[r].label).join(', ')}
              </span>
            </p>

            {(syncCandidates.standard.length > 0 || syncCandidates.custom.length > 0) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-amber-900">
                {syncCandidates.standard.length > 0 && (
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={syncStandardMembers}
                      onChange={(e) => setSyncStandardMembers(e.target.checked)}
                      className="rounded border-amber-400 text-flag-600 focus:ring-flag-500"
                    />
                    <span>
                      Sync to <strong>{syncCandidates.standard.length}</strong> existing{' '}
                      {syncCandidates.standard.length === 1 ? 'member' : 'members'} using preset
                    </span>
                  </label>
                )}
                {syncCandidates.custom.length > 0 && (
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={syncCustomMembers}
                      onChange={(e) => setSyncCustomMembers(e.target.checked)}
                      className="rounded border-amber-400 text-flag-600 focus:ring-flag-500"
                    />
                    <span>
                      Also overwrite <strong>{syncCandidates.custom.length}</strong> custom{' '}
                      {syncCandidates.custom.length === 1 ? 'override' : 'overrides'}
                    </span>
                  </label>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={saving}
              onClick={handleDiscard}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Discard
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-flag-500 rounded-lg hover:bg-flag-600 disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving
                ? 'Saving Matrix...'
                : selectedSyncCount > 0
                  ? `Save & Sync (${selectedSyncCount})`
                  : 'Save Role Matrix'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
