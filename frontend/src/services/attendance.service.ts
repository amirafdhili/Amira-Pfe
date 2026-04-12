import { api } from "@/services/api";

export const attendanceService = {
  getGroupsForTeacher: <T>(teacherId: string) => api.get<T>(`/groups?teacherId=${teacherId}`),
  saveRecords: (records: unknown[]) => api.post<{ ok: boolean }>("/attendance", { records }),
};
