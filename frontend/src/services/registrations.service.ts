import { api } from "./api";
import type { Registration } from "@/types";

export const registrationsService = {
  getAll:  ()              => api.get<Registration[]>("/registrations"),
  create:  async (data: FormData): Promise<Registration> => {
    const res = await fetch("/api/registrations", {
      method: "POST",
      body: data,
      // No Content-Type header — browser sets multipart/form-data boundary automatically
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

