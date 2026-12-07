/* Page 404 (notfound.html). */
import type { Page } from "@/core/router";
import { setSeo } from "@/core/seo";
import { render } from "@/core/template";
import tpl from "./notfound.html?raw";

const page: Page = () => {
  setSeo({ title: "Page introuvable", noindex: true });
  return { html: render(tpl) };
};
export default page;
