/* Page d'accueil : récupère les données de l'API et les prépare pour accueil.html. */
import { get, getSettings } from "@/core/data";
import type { Page } from "@/core/router";
import { setSeo } from "@/core/seo";
import { render, withDelay } from "@/core/template";
import { place, short } from "@/components/ui";
import type { HomeData } from "@/types";
import tpl from "./accueil.html?raw";

const PILLAR_ICONS = ["Users", "Target", "Network"];

const page: Page = async () => {
  const [data, s] = await Promise.all([get<HomeData>("/home/"), getSettings()]);
  const p = data.page;
  const sec = p?.sections ?? {};
  const [featured, ...others] = data.news;
  setSeo({ description: p?.seo_description, image: p?.hero_src });

  const view = {
    page: { title: "Registre Social Unifié du Tchad", subtitle: "", content: "", hero_src: "", ...p },
    sec: {
      hero_kicker: "INSEED · Protection sociale",
      intro_title: "Un outil commun pour toutes les interventions sociales ciblées",
      notice: "", process: [], ...sec,
      pillars: (sec.pillars ?? []).map((x: object, i: number) => ({ ...x, icon: PILLAR_ICONS[i % 3] })),
    },
    processSteps: withDelay(sec.process ?? [], 90, 4),
    figures: withDelay(data.key_figures, 80, 4).map((f) => ({ ...f, first: f.index === 0 })),
    featured: featured ? { ...featured, large: true } : null,
    others: others.map((a) => ({ ...a, large: false })),
    activities: withDelay(data.activities.map((a) => ({ ...a, place: place(a) })), 80),
    photo1: data.activities[0] ?? null,
    photo2: data.activities[1] ?? null,
    partners: data.partners.slice(0, 10).map((x) => ({ ...x, short: short(x.acronym || x.name), monoClass: "h-12 min-w-[3rem] px-3", caption: x.acronym ? x.name : x.kind_label })),
    s: s ?? {},
  };
  return { html: render(tpl, view) };
};
export default page;
