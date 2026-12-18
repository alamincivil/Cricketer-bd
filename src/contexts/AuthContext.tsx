import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'alamin.civil01966@gmail.com';

export interface AdminRecord {
  uid: string;
  email: string;
  displayName?: string;
  role: 'super_admin' | 'editor';
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminRecord: AdminRecord | null;
  adminCheckLoading: boolean;
  authError: string | null;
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
      setAdminCheckLoading(false);
      return;
    }

    if (!firebaseUser.emailVerified) {
      setIsAdmin(false);
      setAdminRecord(null);
      setAuthError('Your Google account email is not verified. Verify your email before signing in.');
      setAdminCheckLoading(false);
      return;
    }

    setAdminCheckLoading(true);
    try {
      if (firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
        setIsAdmin(true);
        setAdminRecord({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName || 'Owner Admin',
          role: 'super_admin',
        });
        return;
      }

      const path = `admins/${firebaseUser.uid}`;
      try {
        const snap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        if (snap.exists()) {
          const data = snap.data() as AdminRecord;
          setIsAdmin(true);
          setAdminRecord(data);
        } else {
          setIsAdmin(false);
          setAdminRecord(null);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, path);
      }
    } catch (err) {
      console.error('Admin verification failed:', err);
      setIsAdmin(false);
      setAdminRecord(null);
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
