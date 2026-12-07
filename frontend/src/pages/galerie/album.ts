/* Album : mosaïque de photos et vidéos avec visionneuse (album.html). */
import { on } from "@/core/dom";
import { get } from "@/core/data";
import type { Page } from "@/core/router";
import { setSeo } from "@/core/seo";
import { render, withDelay } from "@/core/template";
import { openLightbox } from "@/components/lightbox";
import { crumbs } from "@/components/ui";
import type { Album } from "@/types";
import tpl from "./album.html?raw";

const page: Page = async ({ params }) => {
  const a = await get<Album>(`/gallery/${params.slug}/`);
  const items = a.items ?? [];
  setSeo({ title: a.title, description: a.description, image: a.cover_src });
  return {
    html: render(tpl, {
      a: { ...a, date: a.date ?? "" }, crumbs: crumbs({ label: "Médiathèque", to: "/galerie" }, { label: a.title }),
      items: withDelay(items.map((m) => ({ ...m, isVideo: m.kind === "video" }))),
    }),
    mount: (root) => on(root, "click", "[data-i]", (_e, b) => openLightbox(
      items.map((m) => ({ src: m.src, alt: m.alt || m.caption, caption: m.caption, credit: m.credit, embed: m.kind === "video" ? m.embed_url : undefined })),
      Number(b.dataset.i))),
  };
};
export default page;
