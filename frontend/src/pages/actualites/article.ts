/* Détail d'un article (article.html) : partage et copie du lien. */
import { $, on } from "@/core/dom";
import { get } from "@/core/data";
import type { Page } from "@/core/router";
import { setSeo } from "@/core/seo";
import { render } from "@/core/template";
import { crumbs } from "@/components/ui";
import { stripHtml } from "@/services/format";
import type { Article } from "@/types";
import tpl from "./article.html?raw";

const page: Page = async ({ params }) => {
  const a = await get<Article>(`/articles/${params.slug}/`, false);
  setSeo({ title: a.seo_title || a.title, description: a.seo_description || a.excerpt, image: a.cover_src, type: "article" });
  // L'adresse /partage/… fournit aux réseaux sociaux l'aperçu (titre, image, résumé) de l'article.
  const shareUrl = encodeURIComponent(`${location.origin}/partage/actualites/${a.slug}/`);
  const t = encodeURIComponent(a.title);
  return {
    html: render(tpl, {
      a: { ...a, cover_credit: a.cover_credit ?? "" },
      minutes: Math.max(1, Math.round(stripHtml(a.content).split(/\s+/).length / 200)),
      crumbs: crumbs({ label: "Actualités", to: "/actualites" }, ...(a.category ? [{ label: a.category.name, to: `/actualites?categorie=${a.category.slug}` }] : [])),
      crumbsDark: true,
      share: [
        { label: "Facebook", brand: "facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}` },
        { label: "WhatsApp", brand: "", href: `https://wa.me/?text=${t}%20${shareUrl}` },
        { label: "X", brand: "x", href: `https://twitter.com/intent/tweet?url=${shareUrl}&text=${t}` },
        { label: "LinkedIn", brand: "linkedin", href: `https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}` },
      ],
      related: (a.related ?? []).map((r) => ({ ...r, large: false })),
    }),
    mount: (root) => on(root, "click", "#copy-link", (_e, b) => {
      navigator.clipboard?.writeText(`${location.origin}/actualites/${a.slug}`).then(() => {
        $("span", b)!.textContent = "Lien copié";
        setTimeout(() => ($("span", b)!.textContent = "Copier"), 2000);
      });
    }),
  };
};
export default page;
