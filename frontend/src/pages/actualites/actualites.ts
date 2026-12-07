/* Liste des actualités : recherche, catégories et pagination (actualites.html). */
import { $ } from "@/core/dom";
import { get } from "@/core/data";
import { setQuery, type Page } from "@/core/router";
import { setSeo } from "@/core/seo";
import { render, withDelay } from "@/core/template";
import { chipsVM, crumbs, pagerVM } from "@/components/ui";
import type { ArticleSummary, Category, PageData, Paginated } from "@/types";
import tpl from "./actualites.html?raw";

const page: Page = async ({ query }) => {
  const cat = query.get("categorie") || "";
  const q = query.get("q") || "";
  const n = Number(query.get("page") || 1);
  const [p, cats, data] = await Promise.all([
    get<PageData>("/pages/actualites/"),
    get<Category[]>("/categories/"),
    get<Paginated<ArticleSummary>>(`/articles/?page=${n}${cat ? `&category__slug=${cat}` : ""}${q ? `&search=${encodeURIComponent(q)}` : ""}`),
  ]);
  setSeo({ title: "Actualités", description: p.subtitle, image: p.hero_src });
  const items: [string, string, number?][] = [["", "Toutes"], ...cats.filter((c) => (c.count ?? 0) > 0).map((c): [string, string, number?] => [c.slug, c.name, c.count])];
  return {
    html: render(tpl, {
      page: p, crumbs: crumbs({ label: "Actualités" }), q,
      chips: chipsVM("categorie", cat, items),
      count: data.count, plural: data.count > 1,
      items: withDelay(data.results.map((a) => ({ ...a, large: false }))),
      pager: pagerVM(n, data.count, 9),
      emptyTitle: "Aucun article trouvé", emptyText: "Essayez une autre recherche ou une autre catégorie.",
    }),
    mount: (root) => {
      const form = $<HTMLFormElement>("#search", root)!;
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        setQuery({ q: (form.elements.namedItem("q") as HTMLInputElement).value.trim(), focus: null });
      });
      $("#clear", root)?.addEventListener("click", () => setQuery({ q: null }));
      if (query.get("focus") === "search") $<HTMLInputElement>("#recherche", root)?.focus();
    },
  };
};
export default page;
