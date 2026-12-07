/**
 * Routeur côté client (History API) sans framework.
 * Chaque page est un module qui exporte `default: (ctx) => View | Promise<View>`.
 */
import type { Raw } from "./dom";
import type { Role } from "@/types";

export interface Ctx {
  path: string;
  params: Record<string, string>;
  query: URLSearchParams;
}
export interface View {
  html: Raw | string;
  /** Appelé après insertion dans le DOM ; peut renvoyer une fonction de nettoyage. */
  mount?: (root: HTMLElement) => void | (() => void);
}
export type Page = (ctx: Ctx) => View | Promise<View>;
export type LayoutName = "public" | "admin" | "bare";

export interface Route {
  path: string;
  layout: LayoutName;
  page: () => Promise<{ default: Page }>;
  roles?: Role[];
}

interface Compiled extends Route { re: RegExp; keys: string[] }
let routes: Compiled[] = [];
let renderFn: (r: Compiled, ctx: Ctx) => Promise<void> = async () => undefined;

export function defineRoutes(list: Route[], render: (r: Route, ctx: Ctx) => Promise<void>) {
  routes = list.map((r) => {
    const keys: string[] = [];
    const pattern = r.path === "*" ? ".*" : r.path.replace(/:(\w+)/g, (_, k) => (keys.push(k), "([^/]+)"));
    return { ...r, keys, re: new RegExp(`^${pattern}/?$`) };
  });
  renderFn = render;
}

export function resolve(pathname: string) {
  for (const r of routes) {
    const m = pathname.match(r.re);
    if (m) {
      const params: Record<string, string> = {};
      r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
      return { route: r, params };
    }
  }
  return null;
}

export async function render() {
  const found = resolve(location.pathname);
  if (!found) return;
  await renderFn(found.route, { path: location.pathname, params: found.params, query: new URLSearchParams(location.search) });
}

export async function navigate(url: string, opts: { replace?: boolean; keepScroll?: boolean } = {}) {
  const target = new URL(url, location.href);
  const next = target.pathname + target.search + target.hash;
  if (opts.replace) history.replaceState({}, "", next);
  else history.pushState({}, "", next);
  await render();
  if (!opts.keepScroll) window.scrollTo({ top: 0 });
}

/** Met à jour un paramètre de l'URL (filtres, pagination, recherche) et réaffiche la page. */
export function setQuery(changes: Record<string, string | number | null | undefined>, resetPage = true) {
  const q = new URLSearchParams(location.search);
  Object.entries(changes).forEach(([k, v]) => (v === null || v === undefined || v === "" ? q.delete(k) : q.set(k, String(v))));
  if (resetPage && !("page" in changes)) q.delete("page");
  const s = q.toString();
  return navigate(location.pathname + (s ? `?${s}` : ""), { keepScroll: !("page" in changes) });
}

export function queryUrl(changes: Record<string, string | number | null>) {
  const q = new URLSearchParams(location.search);
  Object.entries(changes).forEach(([k, v]) => (v === null || v === "" ? q.delete(k) : q.set(k, String(v))));
  const s = q.toString();
  return location.pathname + (s ? `?${s}` : "");
}

const EXTERNAL = /^\/(api|media|static|sitemap\.xml|robots\.txt|partage|django-admin)/;

export function startRouter() {
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest("a");
    if (!a || a.target === "_blank" || a.hasAttribute("download") || a.dataset.native !== undefined) return;
    const href = a.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || EXTERNAL.test(url.pathname)) return;
    e.preventDefault();
    navigate(url.pathname + url.search + url.hash, { keepScroll: a.dataset.keepScroll !== undefined });
  });
  window.addEventListener("popstate", () => render());
  return render();
}
