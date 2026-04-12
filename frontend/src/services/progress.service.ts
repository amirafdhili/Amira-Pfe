import { api } from "@/services/api";

export const progressService = {
  getForStudent: <T>(studentId: string) => api.get<T>(`/student-progress?studentId=${studentId}`),
};
