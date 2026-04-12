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

  updateAvatar: (id: string, avatar: string) =>
    api.patch<{ ok: boolean }>(`/profile/${id}/avatar`, { avatar }),

  changePassword: (id: string, currentPassword: string, newPassword: string) =>
    api.patch<{ ok: boolean }>(`/profile/${id}/password`, { currentPassword, newPassword }),
};

