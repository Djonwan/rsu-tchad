/* Page « Objectifs et méthode » : données pour objectifs.html. */
import { get } from "@/core/data";
import type { Page } from "@/core/router";
import { setSeo } from "@/core/seo";
import { render, withDelay } from "@/core/template";
import { crumbs } from "@/components/ui";
import type { PageData } from "@/types";
import tpl from "./objectifs.html?raw";

const page: Page = async () => {
  const p = await get<PageData>("/pages/objectifs/");
  const sec = p.sections ?? {};
  setSeo({ title: p.seo_title || "Objectifs et méthode", description: p.seo_description || p.subtitle, image: p.hero_src });
  return {
    html: render(tpl, {
      page: p, sec: { deployment: "", ...sec }, crumbs: crumbs({ label: "Le RSU", to: "/a-propos" }, { label: "Objectifs" }),
      specific: (sec.specific ?? []).map((text: string) => ({ text })),
      principles: withDelay(sec.principles ?? [], 60, 4),
      steps: withDelay(sec.pmt_steps ?? [], 80, 4),
    }),
  };
};
export default page;
