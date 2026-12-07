/**
 * Moteur de gabarits : les fichiers .html utilisent la syntaxe Mustache.
 *
 *   {{titre}}               texte (échappé automatiquement : protection XSS)
 *   {{{contenu}}}           HTML déjà nettoyé par l'API (non échappé)
 *   {{#liste}}…{{/liste}}   boucle sur une liste, ou bloc affiché si la valeur est vraie
 *   {{^liste}}…{{/liste}}   bloc affiché si la liste est vide / la valeur fausse
 *   {{> article-card}}      inclusion d'un fragment de src/components/partials/
 *
 * Aides disponibles partout dans les gabarits :
 *   {{#ic}}ArrowRight h-4 w-4{{/ic}}                     icône
 *   {{#social}}facebook h-4 w-4{{/social}}               logo de réseau social
 *   {{#img}}{{src}}|{{alt}}|classes|largeur{{/img}}      image optimisée avec repli
 *   {{#fmt_date}}{{publish_at}}{{/fmt_date}}             12 mars 2025
 *   {{#fmt_short}}…{{/fmt_short}}  {{#fmt_datetime}}…{{/fmt_datetime}}  {{#fmt_size}}…{{/fmt_size}}
 */
import Mustache from "mustache";
import * as Icons from "./iconset";
import { icon, Social } from "./icons";
import { fmtDate, fmtDateTime, fmtShort, fmtSize } from "@/services/format";

const files = import.meta.glob("/src/components/partials/*.html", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const partials: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, src]) => [path.split("/").pop()!.replace(".html", ""), src]),
);

type Render = (text: string) => string;
const lambda = (fn: (value: string) => string) => () => (text: string, r: Render) => fn(r(text).trim());

/** Image : "src|alt|classes|largeur|eager|deco" (valeurs déjà échappées par Mustache). */
function imgTag(spec: string) {
  const [src = "", alt = "", cls = "", width = "1200", eager = "", deco = ""] = spec.split("|").map((s) => s.trim());
  const fallback = `<div class="flex items-center justify-center bg-gradient-to-br from-nuit-50 to-royal-100 text-royal/50 ${cls}" role="img" aria-label="${alt}">${icon(Icons.ImageOff, "h-8 w-8")}</div>`;
  if (!src) return deco ? "" : fallback;
  const sized = src.includes("images.unsplash.com") ? src.replace(/w=\d+/, `w=${width}`) : src;
  const fb = deco ? "" : fallback.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  return `<img src="${sized}" alt="${deco ? "" : alt}" loading="${eager ? "eager" : "lazy"}" decoding="async" class="object-cover ${cls}" data-fallback="${fb}">`;
}

const helpers = {
  ic: lambda((v) => {
    const [name, ...cls] = v.split(/\s+/);
    const node = (Icons as Record<string, unknown>)[name];
    return node ? icon(node as Parameters<typeof icon>[0], cls.join(" ") || "h-4 w-4").value : "";
  }),
  social: lambda((v) => {
    const [name, ...cls] = v.split(/\s+/);
    const fn = Social[name as keyof typeof Social];
    return fn ? fn(cls.join(" ") || "h-4 w-4").value : "";
  }),
  img: lambda(imgTag),
  fmt_date: lambda((v) => fmtDate(v)),
  fmt_short: lambda((v) => fmtShort(v)),
  fmt_datetime: lambda((v) => fmtDateTime(v)),
  fmt_size: lambda((v) => fmtSize(Number(v))),
};

/** Produit le HTML d'un gabarit à partir de ses données. */
export function render(template: string, view: object = {}): string {
  return Mustache.render(template, { ...helpers, ...view }, partials);
}

/** Délai d'apparition progressive pour les éléments d'une liste. */
export const withDelay = <T extends object>(items: T[], step = 70, modulo = 3) =>
  items.map((it, i) => ({ ...it, delay: (i % modulo) * step, index: i, number: i + 1 }));
