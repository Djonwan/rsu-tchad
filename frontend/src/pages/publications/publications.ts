/* Bibliothèque documentaire (publications.html) : catégories, recherche, pagination. */
import { $ } from "@/core/dom";
import { get } from "@/core/data";
import { queryUrl, setQuery, type Page } from "@/core/router";
import { setSeo } from "@/core/seo";
import { render, withDelay } from "@/core/template";
import { crumbs, pagerVM } from "@/components/ui";
import type { PageData, Paginated, Publication } from "@/types";
import tpl from "./publications.html?raw";

export const PUB_KINDS: [string, string][] = [
  ["", "Tous les documents"], ["rapport", "Rapports institutionnels"], ["bulletin", "Bulletins d'information"],
  ["presentation", "Documents de présentation"], ["note-technique", "Notes techniques"], ["communique", "Communiqués"],
  ["brochure", "Brochures"], ["sensibilisation", "Sensibilisation"], ["reference", "Textes de référence"],
];

const page: Page = async ({ query }) => {
  const cat = query.get("type") || "";
  const q = query.get("q") || "";
  const n = Number(query.get("page") || 1);
  const [p, data] = await Promise.all([
    get<PageData>("/pages/publications/"),
    get<Paginated<Publication>>(`/publications/?page=${n}${cat ? `&category=${cat}` : ""}${q ? `&search=${encodeURIComponent(q)}` : ""}`),
  ]);
  setSeo({ title: "Publications et documentation", description: p.subtitle, image: p.hero_src });
  return {
    html: render(tpl, {
      page: p, crumbs: crumbs({ label: "Publications" }), q,
      kinds: PUB_KINDS.map(([v, label]) => ({ label, current: v === cat, href: queryUrl({ type: v || null, page: null }) })),
      items: withDelay(data.results.map((d) => ({ ...d, pages: d.pages ?? "" })), 40, 100),
      pager: pagerVM(n, data.count, 9),
      emptyTitle: "Aucun document disponible", emptyText: "Les documents validés seront publiés ici au fur et à mesure.",
    }),
    mount: (root) => {
      const f = $<HTMLFormElement>("#doc-search", root)!;
      f.addEventListener("submit", (e) => { e.preventDefault(); setQuery({ q: (f.elements.namedItem("q") as HTMLInputElement).value.trim() }); });
    },
  };
};
export default page;
