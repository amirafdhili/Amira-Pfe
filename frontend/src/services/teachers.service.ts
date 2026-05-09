import { api } from "./api";

export interface TeacherRecord {
  id: string; name: string; email: string;
  matieres: string[]; groupes: number;
  seances: number; status: "actif" | "archive";
  avatar?: string;
}

export const teachersService = {
  getAll:  ()           => api.get<TeacherRecord[]>("/teachers"),
  archive: (id: string) => api.patch<void>("/teachers/" + id + "/archive"),
  restore: (id: string) => api.patch<void>("/teachers/" + id + "/restore"),
  create:  (data: { nom: string; prenom: string; email: string; telephone: string }) =>
    api.post<TeacherRecord>("/teachers", data),
};

