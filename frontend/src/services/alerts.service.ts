import { api } from "./api";

export interface AlertRecord {
  id: string; name: string; niveau: string;
  moyenne: number; lacunes: string[]; suggestion: string | null;
}

export const alertsService = {
  getForTeacher: (teacherId: string) =>
    api.get<AlertRecord[]>("/alerts?teacherId=" + teacherId),
};

