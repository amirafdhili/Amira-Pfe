import { api } from "./api";
import type { Registration } from "@/types";

export const registrationsService = {
  getAll:  ()              => api.get<Registration[]>("/registrations"),
  create:  async (data: Record<string, string>): Promise<Registration> => {
    const res = await fetch("/api/registrations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({})) as { error?: string };
      throw new Error(body.error ?? "HTTP " + res.status);
    }
    return res.json();
  },
  accept:  (id: string)    => api.patch<void>("/registrations/" + id + "/accept"),
  reject:  (id: string)    => api.patch<void>("/registrations/" + id + "/reject"),
};

