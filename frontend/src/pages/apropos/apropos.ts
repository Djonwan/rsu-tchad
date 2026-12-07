/* Page « À propos » : données de la page institutionnelle pour apropos.html. */
import { get } from "@/core/data";
import type { Page } from "@/core/router";
import { setSeo } from "@/core/seo";
import { render, withDelay } from "@/core/template";
import { crumbs } from "@/components/ui";
import type { PageData } from "@/types";
import tpl from "./apropos.html?raw";

const ROLE_ICONS = ["ShieldCheck", "Layers", "Zap"];

const page: Page = async () => {
  const p = await get<PageData>("/pages/a-propos/");
  const sec = p.sections ?? {};
  setSeo({ title: p.seo_title || "À propos du RSU", description: p.seo_description || p.subtitle, image: p.hero_src });
  return {
    html: render(tpl, {
      page: p, sec, crumbs: crumbs({ label: "À propos" }),
      why: withDelay((sec.why ?? []).map((text: string) => ({ text }))),
      roles: withDelay((sec.role ?? []).map((r: object, i: number) => ({ ...r, icon: ROLE_ICONS[i % 3] })), 80),
    }),
  };
};
export default page;
