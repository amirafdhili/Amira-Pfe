import { api } from "@/services/api";

export interface AttendanceRecord {
  id: string;
  studentId: string;
  groupId: string;
  date: string;
  present: boolean;
  status: "present" | "absent" | "retard";
  createdAt: string;
  group?: { id: string; name: string; matiere: string; teacherName: string } | null;
  student?: { id: string; name: string; email: string } | null;
}

export interface TeacherGroup {
  id: string;
  name: string;
  matiere: string;
  students: { studentId: string; name: string; email: string }[];
}

export interface AttendanceStat {
  studentId: string;
  studentName: string;
  studentEmail: string;
  total: number;
  present: number;
  absent: number;
  retard: number;
  tauxPresence: number;
}

export const attendanceService = {
  // Teacher
  getTeacherGroups: () =>
    api.get<TeacherGroup[]>("/attendance/teacher/groups"),

  getTeacherRecords: (groupId: string, date: string) =>
    api.get<AttendanceRecord[]>(`/attendance/teacher/records?groupId=${groupId}&date=${encodeURIComponent(date)}`),

  saveRecords: (records: {
    studentId: string;
    groupId: string;
    date: string;
    status: string;
  }[]) => api.post<{ ok: boolean; count: number }>("/attendance", { records }),

  // Admin
  getAllRecords: (filters?: { groupId?: string; date?: string; teacherId?: string }) => {
    const params = new URLSearchParams();
    if (filters?.groupId)   params.set("groupId",   filters.groupId);
    if (filters?.date)      params.set("date",      filters.date);
    if (filters?.teacherId) params.set("teacherId", filters.teacherId);
    const qs = params.toString();
    return api.get<AttendanceRecord[]>(`/attendance${qs ? "?" + qs : ""}`);
  },

  getStats: (groupId?: string) =>
    api.get<AttendanceStat[]>(`/attendance/stats${groupId ? "?groupId=" + groupId : ""}`),

  // Student
  getMyAttendance: () => api.get<AttendanceRecord[]>("/attendance/my"),
};

