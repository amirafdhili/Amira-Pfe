import { useCallback, useEffect, useState } from "react";
import { groupsService } from "@/services/groups.service";
import { useAuth } from "@/hooks/useAuth";
import type { Group, GroupStatus, GroupStudent } from "@/types";

export type { GroupStatus };

export function useGroups() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const refresh = useCallback(() => {
    if (!user) return;
    groupsService
      .getAll()
      .then((rows) => setGroups(rows.map((g) => ({ ...g, createdAt: new Date(g.createdAt) }))))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  const createGroup = useCallback((
    payloadOrName: { name: string; niveau: string; matiere: string; students: GroupStudent[] } | string,
    niveau?: string,
    matiere?: string,
    students?: GroupStudent[]
  ) => {
    const payload = typeof payloadOrName === "string"
      ? { name: payloadOrName, niveau: niveau ?? "", matiere: matiere ?? "", students: students ?? [] }
      : payloadOrName;

    const optimistic: Group = {
      id: "tmp-" + Date.now(),
      ...payload,
      teacherId: user?.id ?? "",
      teacherName: user?.name ?? "",
      status: "brouillon",
      createdAt: new Date(),
    };
    setGroups((prev) => [optimistic, ...prev]);
    groupsService
      .create({ ...payload, teacherId: user?.id ?? "", teacherName: user?.name ?? "" })
      .then((created) =>
        setGroups((prev) => prev.map((g) => (g.id === optimistic.id ? { ...created, createdAt: new Date(created.createdAt) } : g)))
      )
      .catch(console.error);
  }, [user]);

  const updateGroup = useCallback((id: string, payload: { name: string; niveau: string; matiere: string; students: GroupStudent[] }) => {
    groupsService.update(id, payload)
      .then((updated) => {
        setGroups((prev) => prev.map((g) => (g.id === id ? { ...updated, createdAt: new Date(updated.createdAt) } : g)));
      })
      .catch(console.error);
  }, []);

  const submitGroup = useCallback((id: string) => {
    setGroups((prev) => prev.map((g) => (g.id === id ? { ...g, status: "confirme" as GroupStatus } : g)));
    groupsService.submit(id).catch(console.error);
  }, []);

  const deleteGroup = useCallback((id: string) => {
    setGroups((prev) => prev.filter((g) => g.id !== id));
    groupsService.remove(id).catch(console.error);
  }, []);

  return { groups, loading, createGroup, updateGroup, submitGroup, deleteGroup, refresh };
}