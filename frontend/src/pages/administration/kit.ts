/* Outils communs du back-office : notifications, fenêtre modale, sélecteur d'image, compteurs. */
import { $, el } from "@/core/dom";
import { render } from "@/core/template";

const T = {
  toast: "{{> admin-toast}}",
  modal: "{{> admin-modal}}",
  image: "{{> admin-image}}",
};

/* ---------------------------------------------------------- Notifications */
export function toast(kind: "ok" | "err", text: string) {
  const box = document.getElementById("toasts") ?? document.body;
  const t = el(render(T.toast, { ok: kind === "ok", text }));
  box.appendChild(t);
  setTimeout(() => t.remove(), kind === "err" ? 7000 : 3500);
}

/* ---------------------------------------------------------- Statut éditorial */
export function statusView(status: string, label: string, publishAt?: string) {
  const scheduled = status === "published" && !!publishAt && new Date(publishAt) > new Date();
  return { statusKey: scheduled ? "scheduled" : status, statusText: scheduled ? "Programmé" : label };
}

/** Compteurs de caractères des champs annotés `data-counter`. */
export function bindCounters(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>("[data-counter]").forEach((c) => {
    const f = root.querySelector<HTMLInputElement>(`[name="${c.dataset.counter}"]`);
    if (!f) return;
    const up = () => {
      c.textContent = `${f.value.length}/${c.dataset.max}`;
      c.classList.toggle("text-brique", f.value.length > Number(c.dataset.max));
    };
    f.addEventListener("input", up);
    up();
  });
}

/* ---------------------------------------------------------- Sélecteur d'image */
export interface ImagePick { file: File | null; cleared: boolean; external: string }

/**
 * Sélecteur d'image (gabarit admin-image.html).
 * `view` est à placer dans le gabarit de la page avec {{#xxx}}{{> admin-image}}{{/xxx}}.
 */
export function imageInput(id: string, current: string | null | undefined, label = "", external?: string) {
  const state: ImagePick = { file: null, cleared: false, external: external ?? "" };
  const view = { pick: { id, label, withExternal: external !== undefined, external: external ?? "" } };
  const mount = (root: HTMLElement) => {
    const box = $(`#${id}`, root)!;
    const pv = $(".preview", box)!;
    const draw = (src: string) => {
      pv.replaceChildren();
      if (src) {
        const img = document.createElement("img");
        img.src = src; img.alt = "Aperçu"; img.className = "aspect-video w-full object-cover";
        const del = el(`<button type="button" class="clear absolute right-2 top-2 rounded-full bg-white/90 px-2 py-1 text-xs font-semibold text-brique shadow" aria-label="Retirer l'image">Retirer</button>`);
        pv.append(img, del);
      } else {
        pv.append(el(`<div class="flex aspect-video items-center justify-center text-xs text-slate-400">Aucune image</div>`));
      }
      $(".lbl", box)!.textContent = src ? "Remplacer" : "Téléverser";
    };
    draw(current || state.external);
    $<HTMLInputElement>("input[type=file]", box)!.addEventListener("change", (e) => {
      const f = (e.target as HTMLInputElement).files?.[0] ?? null;
      state.file = f;
      if (f) { state.cleared = false; draw(URL.createObjectURL(f)); }
    });
    $<HTMLInputElement>(".ext", box)?.addEventListener("input", (e) => {
      state.external = (e.target as HTMLInputElement).value;
      if (!state.file) draw(state.external || (state.cleared ? "" : current || ""));
    });
    pv.addEventListener("click", (e) => {
      if (!(e.target as Element).closest(".clear")) return;
      state.file = null; state.cleared = true; state.external = "";
      const ext = $<HTMLInputElement>(".ext", box);
      if (ext) ext.value = "";
      draw("");
    });
  };
  return { view, mount, state };
}

/* ---------------------------------------------------------- Fenêtre modale */
export function openModal(title: string, body: string, opts: { wide?: boolean; onMount?: (box: HTMLElement, close: () => void) => void } = {}) {
  const wrap = el(render(T.modal, { title, body, wide: !!opts.wide }));
  const key = (e: KeyboardEvent) => e.key === "Escape" && close();
  const close = () => { wrap.remove(); document.removeEventListener("keydown", key); };
  wrap.addEventListener("click", (e) => { if ((e.target as Element).closest("[data-close]") || e.target === wrap) close(); });
  document.addEventListener("keydown", key);
  document.body.appendChild(wrap);
  opts.onMount?.($(".body", wrap)!, close);
  return close;
}

export const confirmAction = (text: string) => window.confirm(text);

/** Désactive un bouton pendant une action asynchrone. */
export async function busy<T>(btn: HTMLButtonElement | null, label: string, fn: () => Promise<T>): Promise<T | undefined> {
  const old = btn?.innerHTML;
  if (btn) { btn.disabled = true; btn.textContent = label; }
  try { return await fn(); } finally { if (btn) { btn.disabled = false; btn.innerHTML = old ?? ""; } }
}

/** Données d'un éditeur de texte riche pour {{#xxx}}{{> admin-richtext}}{{/xxx}}. */
export const rtSlot = (id: string, minimal = false) => ({ rt: { id, minimal } });
