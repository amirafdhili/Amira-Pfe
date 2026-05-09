import { api } from "./api";
import type { User } from "@/types";

export interface ProfileUpdate {
  name?: string;
  email?: string;
  phone?: string;
  bio?: string;
  niveau?: string;
  matieres?: string[];
}

export const profileService = {
  getProfile: (id: string) =>
    api.get<User>(`/profile/${id}`),

  updateProfile: (id: string, data: ProfileUpdate) =>
    api.patch<User>(`/profile/${id}`, data),

  uploadAvatarFile: async (id: string, file: File): Promise<{ avatar: string }> => {
    const formData = new FormData();
    formData.append("avatar", file);
    const token = localStorage.getItem("token");
    const res = await fetch(`/api/profile/${id}/avatar`, {
      method: "PATCH",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({})) as { error?: string };
      throw new Error(body.error ?? "Erreur d'envoi");
    }
    return res.json() as Promise<{ avatar: string }>;
  },

  changePassword: (id: string, currentPassword: string, newPassword: string) =>
    api.patch<{ ok: boolean }>(`/profile/${id}/password`, { currentPassword, newPassword }),
};

