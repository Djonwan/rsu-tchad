/* Détail d'une activité (activite-detail.html) + visionneuse de photos. */
import { on } from "@/core/dom";
import { get } from "@/core/data";
import type { Page } from "@/core/router";
import { setSeo } from "@/core/seo";
import { render, withDelay } from "@/core/template";
import { openLightbox } from "@/components/lightbox";
import { crumbs, place } from "@/components/ui";
import { stripHtml } from "@/services/format";
import type { Activity } from "@/types";
import tpl from "./activite-detail.html?raw";

const page: Page = async ({ params }) => {
  const a = await get<Activity>(`/activities/${params.slug}/`);
  const photos = a.photos ?? [];
  setSeo({ title: a.title, description: a.summary || stripHtml(a.description || ""), image: a.cover_src, type: "article" });
  return {
    html: render(tpl, {
      a: { ...a, end_date: a.end_date ?? "" }, place: place(a), photos: withDelay(photos),
      crumbs: crumbs({ label: "Activités", to: "/activites" }, { label: a.kind_label }),
    }),
    mount: (root) => on(root, "click", "[data-photo]", (_e, b) =>
      openLightbox(photos.map((x) => ({ src: x.image, caption: x.caption, alt: x.caption || a.title })), Number(b.dataset.photo))),
  };
};
export default page;
