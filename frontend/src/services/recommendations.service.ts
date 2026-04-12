import { api } from "./api";

export interface RecommendationRecord {
  id: string; studentId: string; matiere: string; type: string;
  titre: string; description?: string; priority: string;
  done: boolean; chapitres: string[];
}

export const recommendationsService = {
  getForStudent: (studentId: string) =>
    api.get<RecommendationRecord[]>("/recommendations?studentId=" + studentId),
  generateForStudent: (studentId: string) =>
    api.post<{ ok: boolean }>(`/ai/recommendations/${studentId}`, {}),
  setDone: (id: string, done: boolean) =>
    api.patch<void>("/recommendations/" + id + "/done", { done }),
};

