import { api } from "./api";

export interface AlertRecord {
  studentId: string;
  studentName: string;
  studentEmail: string;
  niveau: string;
  score: number;
  evaluationTitle: string;
  groupe: string;
  tabSwitches: number;
  submittedAt: string;
}

export const alertsService = {
  getForTeacher: (teacherId: string) =>
    api.get<AlertRecord[]>("/alerts?teacherId=" + teacherId),
};


