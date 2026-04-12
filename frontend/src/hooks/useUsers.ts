import { useCallback, useEffect, useState } from "react";
import { usersService } from "@/services/users.service";
import { useAuth } from "@/hooks/useAuth";
import type { ManagedUser } from "@/types";

export type { ManagedUser };

export function useUsers() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    usersService.getAll().then(setUsers).catch(console.error).finally(() => setLoading(false));
  }, [isAuthenticated]);

  const archiveUser = useCallback((id: string) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status: "archive" } : u)));
    usersService.archive(id).catch(console.error);
  }, []);

  const restoreUser = useCallback((id: string) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status: "actif" } : u)));
    usersService.restore(id).catch(console.error);
  }, []);

  return { users, loading, archiveUser, restoreUser };
}
