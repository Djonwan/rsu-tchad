/* Actualités : liste (gabarit générique) et éditeur (article-editor.html). */
import { $, formValues } from "@/core/dom";
import { get } from "@/core/data";
import type { Page } from "@/core/router";
import { render } from "@/core/template";
import { errorMessage } from "@/services/api";
import { fmtShort } from "@/services/format";
import type { Category } from "@/types";
import { bindPublish, contentList, loadItem, publishView, saveContent, type PublishableRow } from "./content";
import { bindCounters, imageInput, rtSlot, toast } from "./kit";
import { mountRichText } from "./richtext";
import tpl from "./article-editor.html?raw";

const EP = "/admin/articles/";
const BASE = "/administration/actualites";
interface Row extends PublishableRow {
  excerpt: string; content: string; category_id: number | null; category_name: string; cover_src: string; cover_external: string;
  cover_alt: string; cover_credit: string; featured: boolean; views: number;
}

export const list: Page = (ctx) => contentList<Row>(ctx, {
  title: "Actualités", subtitle: "Articles, communiqués et informations publiés sur le site", endpoint: EP, base: BASE,
  newLabel: "Nouvelle actualité", publicPath: (r) => `/actualites/${r.slug}`,
  columns: [
    { label: "Catégorie", value: (r) => r.category_name || "—", cls: "hidden md:table-cell" },
    { label: "Publication", value: (r) => fmtShort(r.publish_at), cls: "hidden lg:table-cell whitespace-nowrap" },
    { label: "Vues", value: (r) => r.views, cls: "hidden lg:table-cell" },
  ],
});

export const editor: Page = async ({ params }) => {
  const [it, cats] = await Promise.all([loadItem<Row>(EP, params.id), get<Category[]>("/admin/categories/", false)]);
  const cover = imageInput("cover", it?.cover_src, "", it?.cover_external ?? "");
  return {
    html: render(tpl, {
      heading: it ? "Modifier l'actualité" : "Nouvelle actualité",
      it: it ?? {}, content: rtSlot("content"), cover: cover.view, ...publishView(it),
      categories: cats.map((c) => ({ ...c, selected: c.id === it?.category_id })),
    }),
    mount: (root) => {
      const rt = mountRichText(root, "content", it?.content ?? "");
      cover.mount(root);
      bindCounters(root);
      const form = $<HTMLFormElement>("#ed", root)!;
      form.addEventListener("submit", (e) => e.preventDefault());
      const off = bindPublish(root, {
        endpoint: EP, base: BASE, item: it,
        save: async (publishAt) => {
          const v = formValues(form);
          if (!String(v.title).trim()) { toast("err", "Le titre est obligatoire."); return null; }
          try {
            return await saveContent<Row>(EP, it?.id ?? null, {
              ...v, content: rt.getHTML(), category_id: v.category_id || null, cover_external: cover.state.external,
              cover: cover.state.file ?? (cover.state.cleared ? null : undefined), publish_at: publishAt,
            });
          } catch (e) { toast("err", errorMessage(e)); return null; }
        },
      });
      return () => { off(); rt.destroy(); };
    },
  };
};
