/**
 * Mini-moteur de gabarits sans framework.
 * `html\`...\`` échappe automatiquement toutes les valeurs (protection XSS),
 * sauf celles marquées explicitement avec `raw()` (HTML déjà nettoyé par l'API).
 */
export class Raw {
  constructor(public readonly value: string) {}
  toString() {
    return this.value;
  }
}

export const raw = (s: string | null | undefined) => new Raw(s ?? "");

const MAP: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => MAP[c]);

function part(v: unknown): string {
  if (v === null || v === undefined || v === false || v === true) return "";
  if (v instanceof Raw) return v.value;
  if (Array.isArray(v)) return v.map(part).join("");
  return esc(v);
}

export function html(strings: TemplateStringsArray, ...values: unknown[]): Raw {
  let out = strings[0];
  values.forEach((v, i) => {
    out += part(v) + strings[i + 1];
  });
  return new Raw(out);
}

export const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
export const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel));

/** Délégation d'événements : un seul écouteur pour tous les éléments correspondant au sélecteur. */
export function on<K extends keyof HTMLElementEventMap>(
  root: HTMLElement | Document, type: K, selector: string,
  handler: (ev: HTMLElementEventMap[K], el: HTMLElement) => void,
) {
  const fn = (ev: Event) => {
    const el = (ev.target as Element | null)?.closest<HTMLElement>(selector);
    if (el && (root === document || (root as HTMLElement).contains(el))) handler(ev as HTMLElementEventMap[K], el);
  };
  root.addEventListener(type, fn);
  return () => root.removeEventListener(type, fn);
}

/** Crée un élément à partir d'un fragment HTML. */
export function el<T extends HTMLElement = HTMLElement>(markup: Raw | string): T {
  const t = document.createElement("template");
  t.innerHTML = String(markup).trim();
  return t.content.firstElementChild as T;
}

/** Lit les valeurs d'un formulaire sous forme d'objet (cases à cocher → booléens). */
export function formValues(form: HTMLFormElement): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {};
  $$<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("[name]", form).forEach((f) => {
    if (f instanceof HTMLInputElement && f.type === "checkbox") out[f.name] = f.checked;
    else if (f instanceof HTMLInputElement && f.type === "radio") { if (f.checked) out[f.name] = f.value; }
    else if (f instanceof HTMLInputElement && f.type === "file") return;
    else out[f.name] = f.value;
  });
  return out;
}

export const attr = (cond: unknown, name: string, value = "") => (cond ? raw(value ? ` ${name}="${esc(value)}"` : ` ${name}`) : "");
export const cls = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
