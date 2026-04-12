import { api } from "./api";

export interface GradeRecord {
  id: string; titre: string; type: string;
  date: string; note: number; sur: number;
}

export const studentGradesService = {
  getForStudent: (studentId: string) =>
    api.get<GradeRecord[]>("/student-grades?studentId=" + studentId),
};

