import { api } from "./api";
import type { Notification } from "@/types";

type NewNotif = Omit<Notification, "id" | "read" | "createdAt">;

export const notificationsService = {
  getAll:     ()               => api.get<Notification[]>("/notifications"),
  create:     (n: NewNotif)    => api.post<Notification>("/notifications", n),
  markRead:   (id: string)     => api.patch<void>("/notifications/" + id + "/read"),
  markAllRead:()               => api.patch<void>("/notifications/read-all"),
};

