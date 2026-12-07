/* Liste des activités avec filtre par type et pagination (activites.html). */
import { get } from "@/core/data";
import type { Page } from "@/core/router";
import { setSeo } from "@/core/seo";
import { render, withDelay } from "@/core/template";
import { chipsVM, crumbs, pagerVM, place } from "@/components/ui";
import type { Activity, PageData, Paginated } from "@/types";
import tpl from "./activites.html?raw";

export const ACTIVITY_KINDS: [string, string][] = [
  ["", "Toutes"], ["mission", "Missions de terrain"], ["enrolement", "Enrôlement"], ["formation", "Formations"],
  ["atelier", "Ateliers techniques"], ["reunion", "Réunions institutionnelles"], ["sensibilisation", "Sensibilisation"],
  ["coordination", "Coordination"],
];

const page: Page = async ({ query }) => {
  const kind = query.get("type") || "";
  const n = Number(query.get("page") || 1);
  const [p, data] = await Promise.all([
    get<PageData>("/pages/activites/"),
    get<Paginated<Activity>>(`/activities/?page=${n}${kind ? `&kind=${kind}` : ""}`),
  ]);
  setSeo({ title: "Activités", description: p.subtitle, image: p.hero_src });
  return {
    html: render(tpl, {
      page: p, crumbs: crumbs({ label: "Activités" }),
      chips: chipsVM("type", kind, ACTIVITY_KINDS),
      items: withDelay(data.results.map((a) => ({ ...a, place: place(a) }))),
      pager: pagerVM(n, data.count, 9),
      emptyTitle: "Aucune activité publiée dans cette catégorie", emptyText: "",
    }),
  };
};
export default page;
