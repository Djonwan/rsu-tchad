/* Partenaires regroupés par type (partenaires.html). */
import { get } from "@/core/data";
import type { Page } from "@/core/router";
import { setSeo } from "@/core/seo";
import { render, withDelay } from "@/core/template";
import { crumbs, short } from "@/components/ui";
import type { PageData, Partner } from "@/types";
import tpl from "./partenaires.html?raw";

const ORDER = ["etat", "ptf", "onu", "programme", "ong"];

const page: Page = async () => {
  const [p, data] = await Promise.all([get<PageData>("/pages/partenaires/"), get<Partner[]>("/partners/")]);
  setSeo({ title: "Partenaires", description: p.subtitle, image: p.hero_src });
  const groups = ORDER.map((k) => data.filter((x) => x.kind === k)).filter((g) => g.length).map((g) => ({
    title: g[0].kind_label + (g.length > 1 ? "s" : ""),
    items: withDelay(g.map((x) => ({ ...x, showAcronym: !!x.acronym && x.acronym !== x.name, short: short(x.acronym || x.name), monoClass: "h-full w-full" })), 80, 2),
  }));
  return { html: render(tpl, { page: p, crumbs: crumbs({ label: "Le RSU", to: "/a-propos" }, { label: "Partenaires" }), groups, emptyTitle: "", emptyText: "" }) };
};
export default page;
