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

export const groupsService = {
  getAll:   ()                                => api.get<Group[]>("/groups"),
  create:   (payload: CreateGroupPayload)      => api.post<Group>("/groups", payload),
  update:   (id: string, payload: UpdateGroupPayload) => api.put<Group>("/groups/" + id, payload),
  submit:   (id: string)                       => api.patch<void>("/groups/" + id + "/submit"),
  remove:   (id: string)                       => api.del<void>("/groups/" + id),
};

