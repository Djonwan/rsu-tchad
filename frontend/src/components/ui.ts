/* Préparation des données communes aux gabarits (pagination, filtres…) et petits comportements globaux. */
import { $$, esc } from "@/core/dom";
import { I, icon } from "@/core/icons";
import { queryUrl } from "@/core/router";

/** Données du fragment pagination.html. */
export function pagerVM(page: number, count: number, pageSize: number) {
  const total = Math.max(1, Math.ceil(count / pageSize));
  if (total <= 1) return null;
  const nums = Array.from({ length: total }, (_, i) => i + 1).filter((n) => n === 1 || n === total || Math.abs(n - page) <= 1);
  return {
    prev: page > 1 ? queryUrl({ page: page - 1 }) : "",
    next: page < total ? queryUrl({ page: page + 1 }) : "",
    pages: nums.map((n, i) => ({ n, href: queryUrl({ page: n }), current: n === page, gap: i > 0 && nums[i - 1] !== n - 1 })),
  };
}

/** Données du fragment chips.html (filtres par paramètre d'URL). */
export function chipsVM(key: string, current: string, items: [string, string, number?][]) {
  return items.map(([value, label, count]) => ({
    label, count: count ?? "", current: current === value, href: queryUrl({ [key]: value || null, page: null }),
  }));
}

/** Fil d'Ariane : chaque élément a toujours une clé `to` (vide = page courante). */
export const crumbs = (...items: { label: string; to?: string }[]) => items.map((i) => ({ label: i.label, to: i.to ?? "" }));

/** Monogramme d'un partenaire sans logo. */
export const short = (s: string) => s.slice(0, 7);

/** Lieu affiché d'une activité (sans doublon ville/province). */
export const place = (a: { location: string; province: string }) =>
  [a.location, a.province].filter(Boolean).filter((v, i, arr) => arr.indexOf(v) === i).join(", ");

export const loader = (label = "Chargement…") =>
  `<div class="flex items-center justify-center gap-3 py-20 text-slate-500" role="status">${icon(I.Loader2, "h-5 w-5 animate-spin text-royal")} ${esc(label)}</div>`;

export const errorBox = (message: string) =>
  `<div class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">${esc(message)}</div>`;

/** Remplace les images en erreur par leur repli (attribut data-fallback). */
export function installImageFallback() {
  document.addEventListener("error", (e) => {
    const t = e.target as HTMLImageElement;
    if (t.tagName !== "IMG" || !("fallback" in t.dataset)) return;
    if (t.dataset.fallback) t.outerHTML = t.dataset.fallback;
    else t.remove();
  }, true);
}

/** Apparition discrète des blocs `.reveal` au défilement. */
export function reveal(root: ParentNode = document) {
  const els = $$(".reveal:not(.is-visible)", root);
  if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("is-visible")); return; }
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px" });
  els.forEach((e) => io.observe(e));
}
