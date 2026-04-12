import { api } from "./api";

export interface Salle {
  id: string;
  nom: string;
  capacite: number;
  type: string;
}

export interface Creneau {
  id: string | null;
  salleId: string;
  salleNom: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  status: "disponible" | "bloque" | "reserve";
  groupId?: string | null;
  teacherId?: string | null;
  teacherName?: string | null;
  groupName?: string | null;
  subject?: string | null;
}

export interface WeekData {
  monday: string;
  days: string[];
  salles: Salle[];
  creneaux: Creneau[];
}

export const sallesService = {
  getAll: () => api.get<Salle[]>("/salles"),
};

export const creneauxService = {
  getWeek: (week?: string) =>
    api.get<WeekData>(`/creneaux${week ? `?week=${week}` : ""}`),

  toggle: (data: {
    salleId: string;
    date: string;
    heureDebut: string;
    heureFin: string;
    status: "disponible" | "bloque";
  }) => api.patch<Creneau>("/creneaux/toggle", data),

  bulk: (data: { salleIds: string[]; dates: string[]; status: "disponible" | "bloque" }) =>
    api.post<{ ok: boolean; updated: number }>("/creneaux/bulk", data),

  reserve: (data: {
    salleId: string;
    date: string;
    heureDebut: string;
    heureFin: string;
    groupId: string;
  }) => api.post<Creneau>("/creneaux/reserve", data),

  cancel: (id: string) => api.del<Creneau>(`/creneaux/${id}`),
};
