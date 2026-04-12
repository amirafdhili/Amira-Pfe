import { api, setToken } from "./api";
import type { User } from "@/types";

export interface LoginPayload  { email: string; password: string; }
export interface LoginResponse { user: User; token: string; }

export const authService = {
  login: async (payload: LoginPayload): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>("/auth/login", payload);
    if (response.token) {
      setToken(response.token);
    }
    return response;
  },

  forgotPassword: (email: string) =>
    api.post<{ ok: boolean }>("/auth/forgot-password", { email }),

  resetPassword: (token: string, password: string) =>
    api.post<{ ok: boolean }>("/auth/reset-password", { token, password }),
};

