import { api } from "./api";
import type { SessionRequest } from "@/types";

type NewRequest = Omit<SessionRequest, "id" | "status" | "createdAt">;

export const sessionRequestsService = {
  getAll:       ()                                         => api.get<SessionRequest[]>("/session-requests"),
  create:       (r: NewRequest)                            => api.post<SessionRequest>("/session-requests", r),
  updateStatus: (id: string, status: SessionRequest["status"]) =>
                  api.patch<void>("/session-requests/" + id + "/status", { status }),
};

