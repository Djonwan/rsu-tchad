import { api } from "@/services/api";
import type { SiteSettings, User, Role } from "@/types";
import { refreshAccess, tokens } from "@/services/api";

/* ---------------------------------------------------------------- Lecture d'API avec cache */
const cache = new Map<string, unknown>();

export async function get<T>(url: string, useCache = true): Promise<T> {
  if (useCache && cache.has(url)) return cache.get(url) as T;
  const r = await api.get<T>(url);
  if (useCache) cache.set(url, r.data);
  return r.data;
}
export const clearCache = () => cache.clear();

/* ---------------------------------------------------------------- Paramètres du site */
let settingsPromise: Promise<SiteSettings | null> | null = null;
export const getSettings = () =>
  (settingsPromise ??= get<SiteSettings>("/settings/").catch(() => null));
export const reloadSettings = () => {
  settingsPromise = null;
  cache.delete("/settings/");
};

/* ---------------------------------------------------------------- Session utilisateur */
let currentUser: User | null = null;
let initPromise: Promise<void> | null = null;
const listeners = new Set<(u: User | null) => void>();

export const auth = {
  get user() {
    return currentUser;
  },
  set(u: User | null) {
    currentUser = u;
    listeners.forEach((l) => l(u));
  },
  subscribe(fn: (u: User | null) => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  /** Restaure la session à partir du jeton de rafraîchissement (une seule fois). */
  init() {
    return (initPromise ??= (async () => {
      tokens.onLogout(() => auth.set(null));
      if (tokens.refresh && (await refreshAccess())) {
        try {
          auth.set((await api.get<User>("/auth/me/")).data);
        } catch {
          tokens.clear();
        }
      }
    })());
  },
  async login(username: string, password: string) {
    const r = await api.post("/auth/login/", { username, password });
    tokens.set(r.data.access, r.data.refresh);
    auth.set(r.data.user);
    return r.data.user as User;
  },
  async logout() {
    try {
      await api.post("/auth/logout/", { refresh: tokens.refresh });
    } catch {
      /* déconnexion locale dans tous les cas */
    }
    tokens.clear();
    auth.set(null);
  },
  can: (...roles: Role[]) => !!currentUser && roles.includes(currentUser.role),
  get isEditor() {
    return auth.can("superadmin", "communication");
  },
};
