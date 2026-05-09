import { api } from "./api";
import type { Group, GroupStudent } from "@/types";

interface CreateGroupPayload {
  name: string; niveau: string; matiere: string;
  teacherId: string; teacherName: string;
  students: GroupStudent[];
}

interface UpdateGroupPayload {
  name: string; niveau: string; matiere: string;
  students: GroupStudent[];
}

export interface AdminCreateGroupPayload {
  name: string;
  matiere: string;
  teacherId: string;
  niveau?: string;
}

export const groupsService = {
  getAll:        ()                                          => api.get<Group[]>("/groups"),
  create:        (payload: CreateGroupPayload)               => api.post<Group>("/groups", payload),
  createByAdmin: (payload: AdminCreateGroupPayload)          => api.post<Group>("/groups/admin", payload),
  joinByCode:    (code: string)                              => api.post<Group>("/groups/join", { code }),
  getMyGroups:   ()                                                => api.get<Group[]>("/groups/my"),
  update:        (id: string, payload: UpdateGroupPayload)   => api.put<Group>("/groups/" + id, payload),
  submit:        (id: string)                                => api.patch<void>("/groups/" + id + "/submit"),
  remove:        (id: string)                                => api.del<void>("/groups/" + id),
  removeStudent: (groupId: string, studentId: string)        => api.del<void>("/groups/" + groupId + "/students/" + studentId),
};

