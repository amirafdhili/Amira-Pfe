import { api } from "./api";

export interface EvaluationRecord {
  id: string; titre: string; matiere: string;
  type: string; date: string; participants: number;
  moyenneClasse: number | null; teacherId?: string; groupe?: string;
}

export const evaluationsService = {
  getAll:  (teacherId?: string) =>
    api.get<EvaluationRecord[]>("/evaluations" + (teacherId ? "?teacherId=" + teacherId : "")),
  create:  (e: Omit<EvaluationRecord, "id">) => api.post<EvaluationRecord>("/evaluations", e),
  remove:  (id: string)                      => api.del<void>("/evaluations/" + id),
};

