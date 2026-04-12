import { api } from "./api";
import type { Reservation, NewReservation } from "@/types";

export const reservationsService = {
  getAll:  ()                     => api.get<Reservation[]>("/reservations"),
  create:  (data: NewReservation) => api.post<Reservation>("/reservations", data),
  cancel:  (id: string)           => api.del<void>("/reservations/" + id),
};

