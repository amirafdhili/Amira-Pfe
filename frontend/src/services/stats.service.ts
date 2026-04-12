import { api } from "@/services/api";

export const statsService = {
  getOverview: <T>() => api.get<T>("/stats/overview"),
  getStudentStats: <T>(studentId: string) => api.get<T>(`/stats/student/${studentId}`),
  getTeacherStats: <T>(teacherId: string) => api.get<T>(`/stats/teacher/${teacherId}`),
};
