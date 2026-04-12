import { useCallback, useEffect, useMemo, useState } from "react";
import { registrationsService } from "@/services/registrations.service";
import { useAuth } from "@/hooks/useAuth";
import type { Registration, RegistrationStatus } from "@/types";

export type { Registration, RegistrationStatus };

export function useRegistrations() {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    registrationsService
      .getAll()
      .then((rows) => setRegistrations(rows.map((r) => ({ ...r, createdAt: new Date(r.createdAt) })))
      )
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  const acceptRegistration = useCallback((id: string) => {
    setRegistrations((prev) => prev.map((r) => (r.id === id ? { ...r, status: "accepted" as RegistrationStatus } : r)));
    registrationsService.accept(id).catch(console.error);
  }, []);

  const rejectRegistration = useCallback((id: string) => {
    setRegistrations((prev) => prev.map((r) => (r.id === id ? { ...r, status: "rejected" as RegistrationStatus } : r)));
    registrationsService.reject(id).catch(console.error);
  }, []);

  const pendingCount = useMemo(() => registrations.filter((r) => r.status === "pending").length, [registrations]);

  return { registrations, loading, acceptRegistration, rejectRegistration, pendingCount };
}
