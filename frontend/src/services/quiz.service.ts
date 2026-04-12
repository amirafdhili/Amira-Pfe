import { api } from "@/services/api";

export const quizService = {
  listForStudent: <T>(studentId: string) => api.get<T>(`/quizzes/student/${studentId}`),
  generate: <T>(payload: { student_id: string; subject_id: string; num_questions: number }) =>
    api.post<T>("/quizzes/generate", payload),
  getQuiz: <T>(quizId: string) => api.get<T>(`/quizzes/${quizId}`),
  submitQuiz: <T>(quizId: string, payload: { student_id?: string; answers: Record<string, string>; time_taken: number }) =>
    api.post<T>(`/quizzes/${quizId}/submit`, payload),
  getProgress: <T>(studentId: string) => api.get<T>(`/quizzes/student/${studentId}/progress`),
};
