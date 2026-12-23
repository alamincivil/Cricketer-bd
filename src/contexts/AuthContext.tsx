import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { setAuditActorContext } from '../services/auditLog';
import { warmAuditClientContext } from '../services/clientContext';
import {
  AdminPermission,
  AdminRole,
  BOOTSTRAPPED_ADMIN_EMAIL,
  canAccessAdminPath,
  getEffectivePermissions,
  hasAdminPermission,
  isValidAdminRole,
  normalizePermissions,
} from '../utils/rbac';

export { BOOTSTRAPPED_ADMIN_EMAIL };

export interface AdminRecord {
  uid: string;
  email: string;
  displayName?: string;
  role: AdminRole;
  permissions?: AdminPermission[];
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminRecord: AdminRecord | null;
  adminCheckLoading: boolean;
  authError: string | null;
  effectivePermissions: AdminPermission[];
  hasPermission: (permission: AdminPermission) => boolean;
  canAccessRoute: (pathname: string) => boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function formatAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  switch (code) {
    case 'auth/unauthorized-domain':
      return `Google sign-in is not yet authorized for "${host}". Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains.`;
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in was closed before completion. Try again whenever you are ready.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Google sign-in. Check your connection and try again.';
    default:
      return err instanceof Error ? err.message : 'Sign-in failed. Please try again.';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminRecord, setAdminRecord] = useState<AdminRecord | null>(null);
  const [adminCheckLoading, setAdminCheckLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const verifyAdminAccess = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setIsAdmin(false);
      setAdminRecord(null);
      setAuditActorContext(null, null);
      setAdminCheckLoading(false);
      return;
    }

    if (!firebaseUser.emailVerified) {
      setIsAdmin(false);
      setAdminRecord(null);
      setAuditActorContext(null, null);
      setAuthError('Your Google account email is not verified. Verify your email before signing in.');
      setAdminCheckLoading(false);
      return;
    }

    setAdminCheckLoading(true);
    try {
      if (firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
        const displayName = firebaseUser.displayName || 'Owner Admin';
        setIsAdmin(true);
        setAdminRecord({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName,
          role: 'super_admin',
        });
        setAuditActorContext('super_admin', displayName);
        warmAuditClientContext();
        return;
      }

      const path = `admins/${firebaseUser.uid}`;
      try {
        const snap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        if (snap.exists()) {
          const raw = snap.data() as Partial<AdminRecord>;
          const safeRole: AdminRole = isValidAdminRole(raw.role) ? raw.role : 'editor';
          const normalized: AdminRecord = {
            uid: typeof raw.uid === 'string' && raw.uid ? raw.uid : firebaseUser.uid,
            email: typeof raw.email === 'string' && raw.email ? raw.email : firebaseUser.email || '',
            displayName: typeof raw.displayName === 'string' ? raw.displayName : undefined,
            role: safeRole,
            ...(Array.isArray(raw.permissions)
              ? { permissions: normalizePermissions(raw.permissions) }
              : {}),
          };
          setIsAdmin(true);
          setAdminRecord(normalized);
          setAuditActorContext(normalized.role, normalized.displayName || firebaseUser.displayName);
          warmAuditClientContext();
        } else {
          setIsAdmin(false);
          setAdminRecord(null);
          setAuditActorContext(null, null);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, path);
      }
    } catch (err) {
      console.error('Admin verification failed:', err);
      setIsAdmin(false);
      setAdminRecord(null);
      setAuditActorContext(null, null);
    } finally {
      setAdminCheckLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      void verifyAdminAccess(firebaseUser);
    });
    return unsubscribe;
  }, [verifyAdminAccess]);

  const effectivePermissions = useMemo(
    () => (isAdmin ? getEffectivePermissions(adminRecord) : []),
    [isAdmin, adminRecord]
  );

  const hasPermission = useCallback(
    (permission: AdminPermission) => (isAdmin ? hasAdminPermission(adminRecord, permission) : false),
    [isAdmin, adminRecord]
  );

  const canAccessRoute = useCallback(
    (pathname: string) => (isAdmin ? canAccessAdminPath(adminRecord, pathname) : false),
    [isAdmin, adminRecord]
  );

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthError(null);
    try {
      await firebaseSignOut(auth);
      setIsAdmin(false);
      setAdminRecord(null);
      setAuditActorContext(null, null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-out failed.';
      setAuthError(msg);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        adminRecord,
        adminCheckLoading,
        authError,
        effectivePermissions,
        hasPermission,
        canAccessRoute,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
