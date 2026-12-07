import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

/**
 * Client HTTP unique. Le jeton d'accès (courte durée) est gardé en mémoire ;
 * le jeton de rafraîchissement est conservé pour la session de l'onglet.
 */
export const api = axios.create({ baseURL: "/api", timeout: 30000 });

const REFRESH_KEY = "rsu.refresh";
let accessToken: string | null = null;
let refreshing: Promise<string | null> | null = null;
let onLogout: (() => void) | null = null;

export const tokens = {
  set(access: string, refresh?: string) {
    accessToken = access;
    if (refresh) sessionStorage.setItem(REFRESH_KEY, refresh);
  },
  clear() {
    accessToken = null;
    sessionStorage.removeItem(REFRESH_KEY);
  },
  get refresh() {
    return sessionStorage.getItem(REFRESH_KEY);
  },
  get access() {
    return accessToken;
  },
  onLogout(cb: () => void) {
    onLogout = cb;
  },
};

export async function refreshAccess(): Promise<string | null> {
  const refresh = tokens.refresh;
  if (!refresh) return null;
  if (!refreshing) {
    refreshing = axios
      .post("/api/auth/refresh/", { refresh })
      .then((r) => {
        tokens.set(r.data.access, r.data.refresh);
        return r.data.access as string;
      })
      .catch(() => {
        tokens.clear();
        onLogout?.();
        return null;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    if (error.response?.status === 401 && original && !original._retry && tokens.refresh &&
        !original.url?.includes("/auth/")) {
      original._retry = true;
      const fresh = await refreshAccess();
      if (fresh) {
        original.headers.Authorization = `Bearer ${fresh}`;
        return api(original);
      }
    }
    return Promise.reject(error);
  },
);

/** Transforme une erreur d'API en message lisible en français. */
export function errorMessage(err: unknown): string {
  const e = err as AxiosError<Record<string, unknown>>;
  const data = e?.response?.data;
  if (!e?.response) return "Impossible de joindre le serveur. Vérifiez votre connexion.";
  if (e.response.status === 429) return "Trop de tentatives. Merci de patienter quelques minutes.";
  if (data && typeof data === "object") {
    if (typeof data.detail === "string") return data.detail;
    const parts = Object.entries(data).map(([k, v]) => {
      const msg = Array.isArray(v) ? v.join(" ") : typeof v === "string" ? v : JSON.stringify(v);
      return k === "non_field_errors" ? msg : `${k} : ${msg}`;
    });
    if (parts.length) return parts.join(" — ");
  }
  return "Une erreur est survenue.";
}

/** Construit un FormData en ignorant les champs non définis (envoi de fichiers). */
export function toFormData(values: Record<string, unknown>): FormData {
  const fd = new FormData();
  Object.entries(values).forEach(([k, v]) => {
    if (v === undefined) return;
    if (v === null) fd.append(k, "");
    else if (v instanceof File) fd.append(k, v);
    else if (typeof v === "object") fd.append(k, JSON.stringify(v));
    else fd.append(k, String(v));
  });
  return fd;
}
