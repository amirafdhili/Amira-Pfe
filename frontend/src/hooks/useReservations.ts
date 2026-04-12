import { useCallback, useEffect, useState } from "react";
import { reservationsService } from "@/services/reservations.service";
import { useNotifications } from "@/hooks/useNotifications";
import { useAuth } from "@/hooks/useAuth";
import type { NewReservation, Reservation } from "@/types";

export function useReservations() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const { addNotification } = useNotifications();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    reservationsService
      .getAll()
      .then((rows) => setReservations(rows.map((r) => ({ ...r, createdAt: new Date(r.createdAt) }))))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  const addReservation = useCallback((data: NewReservation) => {
    const optimistic: Reservation = { ...data, id: "tmp-" + Date.now(), createdAt: new Date() };
    setReservations((prev) => [...prev, optimistic]);
    reservationsService
      .create(data)
      .then((created) =>
        setReservations((prev) => prev.map((r) => (r.id === optimistic.id ? { ...created, createdAt: new Date(created.createdAt) } : r)))
      )
      .catch(console.error);
    addNotification({
      title: "Nouvelle réservation",
      message: `${data.teacherName} a réservé la ${data.room} le ${data.date} de ${data.startTime} à ${data.endTime} (${data.subject}).`,
      type: "info",
      targetRoles: ["admin"],
    });
  }, [addNotification]);

  const cancelReservation = useCallback((id: string) => {
    setReservations((prev) => prev.filter((r) => r.id !== id));
    reservationsService.cancel(id).catch(console.error);
  }, []);

  const isSlotTaken = useCallback(
    (date: string, startTime: string, room?: string) =>
      reservations.some((r) => r.date === date && r.startTime === startTime && (room === undefined || r.room === room)),
    [reservations]
  );

  const getReservationsForDate = useCallback((date: string) => reservations.filter((r) => r.date === date), [reservations]);

  return { reservations, loading, addReservation, cancelReservation, isSlotTaken, getReservationsForDate };
}
