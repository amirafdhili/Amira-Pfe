import { api } from "./api";

export interface StudentRecord {
  id: string; name: string; email: string;
  niveau: string; matieres: string[];
  moyenne: number; status: "actif" | "archive";
  avatar?: string;
}

export const studentsService = {
  getAll:  ()           => api.get<StudentRecord[]>("/students"),
  archive: (id: string) => api.patch<void>("/students/" + id + "/archive"),
};

