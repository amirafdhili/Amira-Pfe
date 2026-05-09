// ─── Auth / Users ───────────────────────────────────────────────────────────

export type UserRole = "admin" | "teacher" | "student";

export type AccountStatus = "active" | "pending" | "archived";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  avatar?: string;
  phone?: string;
  bio?: string;
  niveau?: string;
  matieres?: string[];
  createdAt?: string;

}

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: Extract<UserRole, "teacher" | "student">;
  niveau?: string;
  matieres?: string[];
  status: "actif" | "archive";
  createdAt: string;
  avatar?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterPayload {
  nom: string;
  prenom: string;
  email: string;
  password: string;
  telephone: string;
  adresse: string;
  role: "teacher" | "student";
  cin?: string;
  cvFileName?: string;
}

// ─── Registration Requests (pending admin approval) ─────────────────────────

export type RegistrationStatus = "pending" | "accepted" | "rejected";

export interface Registration {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  password: string; // hashed on backend, stored plain here for frontend demo
  telephone: string;
  adresse: string;
  role: "teacher" | "student";
  niveauEnseigne?: string;
  cvFileName?: string;
  status: RegistrationStatus;
  createdAt: Date;
}

// ─── Students ────────────────────────────────────────────────────────────────

export interface Student {
  id: string;
  name: string;
  email: string;
  niveau: string;
  matieres: string[];
  moyenne: number;
  status: "actif" | "archive";
}

// ─── Teachers ────────────────────────────────────────────────────────────────

export interface Teacher {
  id: string;
  name: string;
  email: string;
  matieres: string[];
  groupes: number;
  seances: number;
  status: "actif" | "archive";
}

// ─── Groups ──────────────────────────────────────────────────────────────────

export type GroupStatus = "brouillon" | "confirme";

export interface GroupStudent {
  id: string;
  name: string;
  email: string;
  niveau?: string;
}

export interface Group {
  id: string;
  name: string;
  niveau: string;
  matiere: string;
  teacherId: string;
  teacherName: string;
  students: GroupStudent[];
  status: GroupStatus;
  code?: string;
  createdAt: Date;
}

// ─── Sessions ────────────────────────────────────────────────────────────────

export interface Session {
  id: string;
  jour: string;
  heure: string;
  groupe: string;
  enseignant: string;
  salle: string;
  statut: "planifiée" | "réalisée" | "annulée";
}

// ─── Evaluations ─────────────────────────────────────────────────────────────

export interface Evaluation {
  id: string;
  titre: string;
  matiere: string;
  type: string;
  date: string;
  participants: number;
  moyenne: number;
  groupeId?: string;
  groupe?: string;
  teacherId?: string;
  moyenneClasse?: number;
}

// ─── Cours ───────────────────────────────────────────────────────────────────

export interface Cours {
  id: string;
  titre: string;
  description?: string;
  chapitre?: string;
  groupeId: string;
  creePar: string;
  fichierUrl?: string;
  typeFichier?: "pdf" | "video" | "image" | "word" | "pptx" | "other";
  creeLe: string;
}

// ─── Grades ──────────────────────────────────────────────────────────────────

export interface Grade {
  id: string;
  studentId: string;
  titre: string;
  type: string;
  date: string;
  note: number;
  sur: number;
}

// ─── Notifications ────────────────────────────────────────────────────────────

export type NotificationType = "info" | "success" | "warning" | "error";

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  createdAt: Date;
  targetRoles: UserRole[];
  targetUserId?: string;
}

export interface Reservation {
  id: string;
  teacherId: string;
  teacherName: string;
  groupId?: string;
  groupName?: string;
  subject: string;
  room: string;
  date: string;
  startTime: string;
  endTime: string;
  createdAt: Date;
}

export interface NewReservation {
  teacherId: string;
  teacherName: string;
  groupId?: string;
  groupName?: string;
  subject: string;
  room: string;
  date: string;
  startTime: string;
  endTime: string;
}

export interface SessionRequest {
  id: string;
  teacherName: string;
  teacherId: string;
  groupe: string;
  date: string;
  heure: string;
  salle: string;
  status: "en_attente" | "acceptée" | "refusée";
  createdAt: Date;
}
