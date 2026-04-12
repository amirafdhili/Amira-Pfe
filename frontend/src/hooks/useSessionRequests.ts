import { useEffect, useState } from "react";
import { sessionRequestsService } from "@/services/session-requests.service";
import { useNotifications } from "@/hooks/useNotifications";
import { useAuth } from "@/hooks/useAuth";
import type { SessionRequest } from "@/types";

export function useSessionRequests() {
  const [requests, setRequests] = useState<SessionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { addNotification } = useNotifications();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    sessionRequestsService
      .getAll()
      .then((rows) => setRequests(rows.map((r) => ({ ...r, createdAt: new Date(r.createdAt) }))))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  const addRequest = (r: Omit<SessionRequest, "id" | "status" | "createdAt">) => {
    const optimistic: SessionRequest = { ...r, id: "tmp-" + Date.now(), status: "en_attente", createdAt: new Date() };
    setRequests((prev) => [optimistic, ...prev]);
    sessionRequestsService
      .create(r)
      .then((created) =>
        setRequests((prev) => prev.map((req) => (req.id === optimistic.id ? { ...created, createdAt: new Date(created.createdAt) } : req)))
      )
      .catch(console.error);
    addNotification({
      title: "Nouvelle demande de réservation",
      message: `${r.teacherName} demande la salle ${r.salle} le ${r.date} de ${r.heure} pour ${r.groupe}.`,
      type: "warning",
      targetRoles: ["admin"],
    });
  };

  const updateStatus = (id: string, status: "acceptée" | "refusée") => {
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    sessionRequestsService.updateStatus(id, status).catch(console.error);
  };

  return { requests, loading, addRequest, updateStatus };
}
