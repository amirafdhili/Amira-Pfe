import { BrowserRouter, Route, Routes } from "react-router-dom";
import DashboardLayout from "@/components/layout/DashboardLayout";
import ProtectedRoute from "@/router/ProtectedRoute";
import StudentOnboardingGuard from "@/router/StudentOnboardingGuard";

import Home from "@/pages/auth/Home";
import Login from "@/pages/auth/Login";
import Register from "@/pages/auth/Register";
import NotFound from "@/pages/auth/NotFound";
import ResetPassword from "@/pages/auth/ResetPassword";

import AdminDashboard from "@/pages/admin/Dashboard";
import AdminUsersPage from "@/pages/admin/AdminUsersPage";
import ArchivedUsersPage from "@/pages/admin/ArchivedUsersPage";
import StudentsPage from "@/pages/admin/Students";
import TeachersPage from "@/pages/admin/Teachers";
import GroupsPage from "@/pages/admin/GroupsPage";
import StatsPage from "@/pages/admin/StatsPage";
import AdminAttendancePage from "@/pages/admin/AdminAttendancePage";

import TeacherDashboard from "@/pages/teacher/Dashboard";
import TeacherGroups from "@/pages/teacher/Groups";
import TeacherProgressTracking from "@/pages/teacher/ProgressTracking";
import TeacherAlerts from "@/pages/teacher/TeacherAlerts";
import TeacherAttendance from "@/pages/teacher/TeacherAttendance";
import QuizManager from "@/pages/teacher/QuizManager";

import StudentDashboard from "@/pages/student/Dashboard";
import StudentGroups from "@/pages/student/StudentGroups";
import StudentEvaluations from "@/pages/student/StudentEvaluations";
import StudentProgress from "@/pages/student/StudentProgress";
import StudentRecommendations from "@/pages/student/Recommendations";
import StudentAttendance from "@/pages/student/StudentAttendance";
import StudentQuizzes from "@/pages/student/Quizzes";
import QuizTaker from "@/pages/student/QuizTaker";
import QuizResults from "@/pages/student/QuizResults";

import RoomCalendar from "@/pages/shared/RoomCalendar";
import ProfileSettings from "@/pages/shared/ProfileSettings";
import GroupClassroomPage from "@/pages/shared/GroupClassroomPage";
import StudentWelcome from "@/pages/student/StudentWelcome";


export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Register />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route path="/admin" element={<ProtectedRoute allowedRoles={["admin"]}><DashboardLayout requiredRole="admin"><AdminDashboard /></DashboardLayout></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute allowedRoles={["admin"]}><DashboardLayout requiredRole="admin"><AdminUsersPage /></DashboardLayout></ProtectedRoute>} />
        <Route path="/admin/archived" element={<ProtectedRoute allowedRoles={["admin"]}><DashboardLayout requiredRole="admin"><ArchivedUsersPage /></DashboardLayout></ProtectedRoute>} />
        <Route path="/admin/students" element={<ProtectedRoute allowedRoles={["admin"]}><DashboardLayout requiredRole="admin"><StudentsPage /></DashboardLayout></ProtectedRoute>} />
        <Route path="/admin/teachers" element={<ProtectedRoute allowedRoles={["admin"]}><DashboardLayout requiredRole="admin"><TeachersPage /></DashboardLayout></ProtectedRoute>} />
        <Route path="/admin/groups" element={<ProtectedRoute allowedRoles={["admin"]}><DashboardLayout requiredRole="admin"><GroupsPage /></DashboardLayout></ProtectedRoute>} />
        <Route path="/admin/calendar" element={<ProtectedRoute allowedRoles={["admin"]}><DashboardLayout requiredRole="admin"><RoomCalendar /></DashboardLayout></ProtectedRoute>} />
        <Route path="/admin/stats" element={<ProtectedRoute allowedRoles={["admin"]}><DashboardLayout requiredRole="admin"><StatsPage /></DashboardLayout></ProtectedRoute>} />
        <Route path="/admin/attendance" element={<ProtectedRoute allowedRoles={["admin"]}><DashboardLayout requiredRole="admin"><AdminAttendancePage /></DashboardLayout></ProtectedRoute>} />

        <Route path="/teacher" element={<ProtectedRoute allowedRoles={["teacher"]}><DashboardLayout requiredRole="teacher"><TeacherDashboard /></DashboardLayout></ProtectedRoute>} />
        <Route path="/teacher/groups" element={<ProtectedRoute allowedRoles={["teacher"]}><DashboardLayout requiredRole="teacher"><TeacherGroups /></DashboardLayout></ProtectedRoute>} />
        <Route path="/teacher/calendar" element={<ProtectedRoute allowedRoles={["teacher"]}><DashboardLayout requiredRole="teacher"><RoomCalendar /></DashboardLayout></ProtectedRoute>} />
        <Route path="/teacher/evaluations" element={<ProtectedRoute allowedRoles={["teacher"]}><DashboardLayout requiredRole="teacher"><TeacherProgressTracking /></DashboardLayout></ProtectedRoute>} />
        <Route path="/teacher/alerts" element={<ProtectedRoute allowedRoles={["teacher"]}><DashboardLayout requiredRole="teacher"><TeacherAlerts /></DashboardLayout></ProtectedRoute>} />
        <Route path="/teacher/quizzes" element={<ProtectedRoute allowedRoles={["teacher"]}><DashboardLayout requiredRole="teacher"><QuizManager /></DashboardLayout></ProtectedRoute>} />
        <Route path="/teacher/attendance" element={<ProtectedRoute allowedRoles={["teacher"]}><DashboardLayout requiredRole="teacher"><TeacherAttendance /></DashboardLayout></ProtectedRoute>} />
        <Route path="/teacher/profile" element={<ProtectedRoute allowedRoles={["teacher"]}><DashboardLayout requiredRole="teacher"><ProfileSettings /></DashboardLayout></ProtectedRoute>} />
        <Route path="/teacher/cours/:groupeId" element={<ProtectedRoute allowedRoles={["teacher"]}><DashboardLayout requiredRole="teacher"><GroupClassroomPage /></DashboardLayout></ProtectedRoute>} />

        <Route path="/student" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout requiredRole="student"><StudentOnboardingGuard><StudentDashboard /></StudentOnboardingGuard></DashboardLayout></ProtectedRoute>} />
        <Route path="/student/welcome" element={<ProtectedRoute allowedRoles={["student"]}><StudentWelcome /></ProtectedRoute>} />
        <Route path="/student/groups" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout requiredRole="student"><StudentGroups /></DashboardLayout></ProtectedRoute>} />
        <Route path="/student/evaluations" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout requiredRole="student"><StudentOnboardingGuard><StudentEvaluations /></StudentOnboardingGuard></DashboardLayout></ProtectedRoute>} />
        <Route path="/student/progress" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout requiredRole="student"><StudentOnboardingGuard><StudentProgress /></StudentOnboardingGuard></DashboardLayout></ProtectedRoute>} />
        <Route path="/student/recommendations" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout requiredRole="student"><StudentOnboardingGuard><StudentRecommendations /></StudentOnboardingGuard></DashboardLayout></ProtectedRoute>} />
        <Route path="/student/quizzes" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout requiredRole="student"><StudentOnboardingGuard><StudentQuizzes /></StudentOnboardingGuard></DashboardLayout></ProtectedRoute>} />
        <Route path="/student/quiz/:quizId" element={<ProtectedRoute allowedRoles={["student"]}><QuizTaker /></ProtectedRoute>} />
        <Route path="/student/quiz/:quizId/results" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout requiredRole="student"><QuizResults /></DashboardLayout></ProtectedRoute>} />
        <Route path="/student/profile" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout requiredRole="student"><ProfileSettings /></DashboardLayout></ProtectedRoute>} />
        <Route path="/student/attendance" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout requiredRole="student"><StudentAttendance /></DashboardLayout></ProtectedRoute>} />
        <Route path="/student/cours/:groupeId" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout requiredRole="student"><GroupClassroomPage /></DashboardLayout></ProtectedRoute>} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
