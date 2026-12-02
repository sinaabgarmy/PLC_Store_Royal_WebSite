import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleAuthProvider } from '../../lib/firebase.ts';

export type AdminRole = 'owner' | 'sales' | 'engineer';

export interface AdminUserProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  role: AdminRole;
}

interface AdminAuthContextValue {
  firebaseUser: User | null;
  adminUser: AdminUserProfile | null;
  loading: boolean;
  authError: string | null;
  signInGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const verifyBackendUser = useCallback(async (user: User | null) => {
    if (!user) {
      setAdminUser(null);
      setLoading(false);
      return;
    }
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/admin/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || 'دسترسی به پنل مدیریت تایید نشد.');
      }
      const data = await res.json();
      setAdminUser(data.user);
      setAuthError(null);
    } catch (err) {
      setAdminUser(null);
      setAuthError(err instanceof Error ? err.message : 'خطای احراز هویت');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      verifyBackendUser(user);
    });
    return () => unsub();
  }, [verifyBackendUser]);

  const signInGoogle = async () => {
    setAuthError(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      setLoading(false);
      setAuthError(err instanceof Error ? err.message : 'ورود با حساب گوگل ناموفق بود.');
    }
  };

  const logout = async () => {
    await signOut(auth);
    setAdminUser(null);
  };

  const adminFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('نشست کاربری یافت نشد.');
      }
      const token = await user.getIdToken();
      const headers = new Headers(init.headers || {});
      headers.set('Authorization', `Bearer ${token}`);
      if (init.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(url, { ...init, headers });
    },
    []
  );

  return (
    <AdminAuthContext.Provider
      value={{ firebaseUser, adminUser, loading, authError, signInGoogle, logout, adminFetch }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return ctx;
}
