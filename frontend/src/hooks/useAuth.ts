import { useCallback } from "react";
import { useAuthStore } from "@/store/authStore";
import { authService } from "@/services/auth.service";
import { clearToken } from "@/services/api";
import type { User, UserRole, AccountStatus } from "@/types";

export type { UserRole, AccountStatus };

export type LoginError = "invalid_credentials" | "account_pending" | "account_archived" | "server_error";
export type LoginResult = { ok: true; user: User } | { ok: false; error: LoginError };

export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const updateUser = useAuthStore((s) => s.updateUser);
  const storeLogout = useAuthStore((s) => s.logout);

  const login = useCallback(async (email: string, password: string): Promise<LoginResult> => {
    try {
      const { user: loggedUser } = await authService.login({ email, password });
      setUser(loggedUser);
      return { ok: true, user: loggedUser };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      if (msg === "account_pending") return { ok: false, error: "account_pending" };
      if (msg === "account_archived") return { ok: false, error: "account_archived" };
      if (msg.startsWith("HTTP 5") || msg === "Failed to fetch") {
        return { ok: false, error: "server_error" };
      }
      return { ok: false, error: "invalid_credentials" };
    }
  }, [setUser]);

  const logout = useCallback(() => {
    clearToken();
    storeLogout();
  }, [storeLogout]);

  const updateProfile = useCallback((data: Partial<User>) => {
    updateUser(data);
  }, [updateUser]);

  return {
    user,
    isAuthenticated: !!user,
    login,
    logout,
    updateProfile,
  };
}
