'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { adminAuthApi } from '../api/auth.api';
import {
  hasAdminPermission,
  STAFF_ROLES,
  type AdminPermission,
  type AdminUser,
} from '../types/auth.types';

const ALLOWED_ADMIN_ROLES = new Set<string>(STAFF_ROLES);
const TOKEN_KEY = 'mtm_admin_token';

interface AdminAuthContextValue {
  user: AdminUser | null;
  isLoading: boolean;
  can: (permission: AdminPermission) => boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const res = await adminAuthApi.me(controller.signal);
        if (ALLOWED_ADMIN_ROLES.has(res.user.role)) {
          setUser(res.user);
        } else {
          setUser(null);
        }
      } catch {
        if (!controller.signal.aborted) {
          setUser(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await adminAuthApi.login(email, password);
    if (!ALLOWED_ADMIN_ROLES.has(res.user.role)) {
      await adminAuthApi.logout().catch(() => undefined);
      throw new Error('This account does not have Admin or Staff console access.');
    }
    try {
      window.localStorage.setItem(TOKEN_KEY, res.token);
    } catch {
      // ignore storage restrictions
    }
    setUser(res.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await adminAuthApi.logout();
    } finally {
      try {
        window.localStorage.removeItem(TOKEN_KEY);
      } catch {
        // ignore
      }
      setUser(null);
    }
  }, []);

  const can = useCallback(
    (permission: AdminPermission) => hasAdminPermission(user?.role, permission),
    [user?.role],
  );

  const value = useMemo(
    () => ({ user, isLoading, can, login, logout }),
    [user, isLoading, can, login, logout],
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider');
  }
  return ctx;
}
