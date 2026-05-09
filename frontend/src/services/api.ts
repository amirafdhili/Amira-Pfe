const ENV_API_URL = import.meta.env.VITE_API_URL?.trim();
const BASE_URL = ENV_API_URL ? ENV_API_URL.replace(/\/+$/, "") : "/api";

function joinApiPath(path: string): string {
  return path.startsWith("/") ? `${BASE_URL}${path}` : `${BASE_URL}/${path}`;
}

function getToken(): string | null {
  return localStorage.getItem("token");
}

export function setToken(token: string) {
  localStorage.setItem("token", token);
}

export function clearToken() {
  localStorage.removeItem("token");
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options?.headers as Record<string, string>) ?? {}),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(joinApiPath(path), { ...options, headers });

  if (res.status === 401) {
    clearToken();
    // Only redirect if not already on login/signup/home and not a login attempt
    const onPublicPage = ["/login", "/signup", "/"].includes(window.location.pathname);
    if (!path.includes("/auth/login") && !onPublicPage) {
      window.location.href = "/login";
    }
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string; error?: string };
    throw new Error(body.error ?? body.message ?? "HTTP " + res.status);
  }
  return res.json() as Promise<T>;
}

export const api = {
  get:  <T>(path: string)                 => request<T>(path),
  post: <T>(path: string, body: unknown)  => request<T>(path, { method: "POST",   body: JSON.stringify(body) }),
  put:  <T>(path: string, body: unknown)  => request<T>(path, { method: "PUT",    body: JSON.stringify(body) }),
  patch:<T>(path: string, body?: unknown) => request<T>(path, { method: "PATCH",  body: body !== undefined ? JSON.stringify(body) : undefined }),
  del:  <T>(path: string)                 => request<T>(path, { method: "DELETE" }),
  postForm: <T>(path: string, body: FormData) => {
    const token = getToken();
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return fetch(joinApiPath(path), { method: "POST", headers, body }).then(async (res) => {
      if (!res.ok) {
        const b = await res.json().catch(() => ({})) as { message?: string; error?: string };
        throw new Error(b.error ?? b.message ?? "HTTP " + res.status);
      }
      return res.json() as Promise<T>;
    });
  },
};

