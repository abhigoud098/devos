"use client";

import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { api } from "@/pages/api/api-client";
import {
  getSession,
  refreshSession,
  runAuthOperation,
  setSession,
  subscribeToSession,
  type AuthUser,
} from "@/services/auth-session";

type Result = { success: boolean; error?: string };
type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string, rememberMe: boolean) => Promise<Result>;
  signup: (name: string, email: string, password: string) => Promise<Result>;
  logout: () => Promise<boolean>;
  updateProfile: (name: string, email: string) => Promise<Result>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<Result>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const normalizeEmail = (email: string) => email.trim().toLowerCase();
const serverSession = () => null;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const session = useSyncExternalStore(subscribeToSession, getSession, serverSession);
  const user = session?.user ?? null;
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    void refreshSession()
      .catch(() => {})
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      signup(name, email, password) {
        return runAuthOperation(async () => {
          const res = await api.auth.signup(name.trim(), normalizeEmail(email), password);
          if (res.data?.user) {
            setSession(res.data);
            return { success: true };
          }
          return { success: false, error: res.error || "Failed to create account." };
        });
      },
      login(email, password, rememberMe) {
        return runAuthOperation(async () => {
          const res = await api.auth.login(normalizeEmail(email), password, rememberMe);
          if (res.data?.user) {
            setSession(res.data);
            return { success: true };
          }
          return { success: false, error: res.error || "Incorrect email or password." };
        });
      },
      logout() {
        return runAuthOperation(async () => {
          const res = await api.auth.logout();
          if (!res.data?.success) {
            return false;
          }
          setSession(null);
          return true;
        });
      },
      async updateProfile(name, email) {
        if (!user) return { success: false, error: "You need to sign in again." };

        const res = await api.auth.updateProfile(name.trim(), normalizeEmail(email));
        const active = getSession();
        if (res.data?.user && active?.user.id === user.id) {
          setSession({ ...active, user: res.data.user });
          return { success: true };
        }
        return { success: false, error: res.error || "Failed to update profile." };
      },
      async changePassword(currentPassword, newPassword) {
        if (!user) return { success: false, error: "You need to sign in again." };

        const res = await api.auth.changePassword(currentPassword, newPassword);
        if (res.data?.success) return { success: true };
        return { success: false, error: res.error || "Your current password is incorrect." };
      },
    }),
    [loading, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
