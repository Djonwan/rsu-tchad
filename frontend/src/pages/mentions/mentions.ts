/* Mentions légales (mentions.html). */
import { getSettings } from "@/core/data";
import type { Page } from "@/core/router";
import { setSeo } from "@/core/seo";
import { render } from "@/core/template";
import { crumbs } from "@/components/ui";
import tpl from "./mentions.html?raw";

const page: Page = async () => {
  const s = await getSettings();
  setSeo({ title: "Mentions légales et données personnelles" });
  return { html: render(tpl, { page: { title: "Mentions légales et données personnelles", subtitle: "", hero_src: "" }, crumbs: crumbs({ label: "Mentions légales" }), s: s ?? {} }) };
};
export default page;
