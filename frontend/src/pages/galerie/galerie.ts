/* Médiathèque : liste des albums publiés (galerie.html). */
import { get } from "@/core/data";
import type { Page } from "@/core/router";
import { setSeo } from "@/core/seo";
import { render, withDelay } from "@/core/template";
import { crumbs } from "@/components/ui";
import type { Album, PageData, Paginated } from "@/types";
import tpl from "./galerie.html?raw";

const page: Page = async () => {
  const [p, data] = await Promise.all([get<PageData>("/pages/galerie/"), get<Paginated<Album>>("/gallery/?page_size=48")]);
  setSeo({ title: "Médiathèque", description: p.subtitle, image: p.hero_src });
  return {
    html: render(tpl, {
      page: p, crumbs: crumbs({ label: "Médiathèque" }),
      albums: withDelay(data.results.map((a) => ({ ...a, date: a.date ?? "", plural: (a.count ?? 0) > 1 }))),
      emptyTitle: "La médiathèque sera bientôt alimentée", emptyText: "",
    }),
  };
};
export default page;
