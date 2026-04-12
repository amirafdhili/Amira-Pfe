import { api } from "./api";
import type { ManagedUser } from "@/types";

export const usersService = {
  getAll:  ()              => api.get<ManagedUser[]>("/users"),
  archive: (id: string)    => api.patch<void>("/users/" + id + "/archive"),
  restore: (id: string)    => api.patch<void>("/users/" + id + "/restore"),
};

