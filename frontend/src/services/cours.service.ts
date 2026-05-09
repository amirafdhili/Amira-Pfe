import { api } from "./api";
import type { Cours } from "@/types";

function getToken(): string | null {
  return localStorage.getItem("token");
}

export const coursService = {
  /** List all cours for a group */
  getByGroupe: (groupeId: string) =>
    api.get<Cours[]>(`/cours/groupe/${groupeId}`),

  /** Upload a new cours (with optional file).
   *  Uses XMLHttpRequest so we can track upload progress. */
  upload(
    groupeId: string,
    formData: FormData,
    onProgress?: (percent: number) => void
  ): Promise<Cours> {
    return new Promise((resolve, reject) => {
      const token = getToken();
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `/api/cours/groupe/${groupeId}/upload`);
      if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);

      xhr.upload.addEventListener("progress", (e) => {
        if (e.lengthComputable && onProgress) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      });

      xhr.onload = () => {
        try {
          const data = JSON.parse(xhr.responseText);
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(data as Cours);
          } else {
            reject(new Error(data?.error ?? "Upload échoué"));
          }
        } catch {
          reject(new Error("Réponse invalide du serveur"));
        }
      };

      xhr.onerror = () => reject(new Error("Erreur réseau lors de l'upload"));
      xhr.send(formData);
    });
  },

  /** Edit a cours (titre / description / chapitre only) */
  update: (id: string, data: { titre: string; description?: string; chapitre?: string }) =>
    api.patch<Cours>(`/cours/${id}`, data),

  /** Delete a cours (also removes the file on disk) */
  remove: (id: string) => api.del<{ ok: boolean }>(`/cours/${id}`),
};
