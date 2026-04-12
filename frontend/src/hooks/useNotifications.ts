import { useEffect, useMemo, useState } from "react";
import { notificationsService } from "@/services/notifications.service";
import { useAuth } from "@/hooks/useAuth";
import type { Notification } from "@/types";

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) return;
    notificationsService.getAll()
      .then((rows) => setNotifications(rows.map((n) => ({ ...n, createdAt: new Date(n.createdAt) })))
      )
      .catch(console.error);
  }, [isAuthenticated]);

  const addNotification = (n: Omit<Notification, "id" | "read" | "createdAt">) => {
    const optimistic: Notification = {
      ...n,
      id: Date.now().toString(),
      read: false,
      createdAt: new Date(),
    };
    setNotifications((prev) => [optimistic, ...prev]);
    notificationsService.create(n).catch(console.error);
  };

  const markAsRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    notificationsService.markRead(id).catch(console.error);
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    notificationsService.markAllRead().catch(console.error);
  };

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  return { notifications, addNotification, markAsRead, markAllAsRead, unreadCount };
}
