/* FAQ (faq.html) : questions par thème, ouverture/fermeture et recherche instantanée. */
import { $, $$, on } from "@/core/dom";
import { get } from "@/core/data";
import type { Page } from "@/core/router";
import { setSeo } from "@/core/seo";
import { render } from "@/core/template";
import { crumbs } from "@/components/ui";
import { stripHtml } from "@/services/format";
import type { FAQ, PageData } from "@/types";
import tpl from "./faq.html?raw";

const page: Page = async () => {
  const [p, data] = await Promise.all([get<PageData>("/pages/faq/"), get<FAQ[]>("/faqs/")]);
  setSeo({
    title: "Questions fréquentes", description: p.subtitle, image: p.hero_src,
    jsonLd: { "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: data.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: stripHtml(f.answer) } })) },
  });
  const names = Array.from(new Set(data.map((f) => f.category || "Général")));
  const groups = names.map((name) => ({
    name,
    items: data.filter((f) => (f.category || "Général") === name).map((f) => ({ ...f, text: `${f.question} ${stripHtml(f.answer)}`.toLowerCase() })),
  }));
  return {
    html: render(tpl, { page: p, crumbs: crumbs({ label: "FAQ" }), groups }),
    mount: (root) => {
      const off = on(root, "click", "[data-toggle]", (_e, b) => {
        const panel = $(`#faq-${b.dataset.toggle}`, root)!;
        const open = panel.hidden;
        panel.hidden = !open;
        b.setAttribute("aria-expanded", String(open));
        $(".chev", b)?.classList.toggle("rotate-180", open);
      });
      $<HTMLInputElement>("#faq-q", root)!.addEventListener("input", (e) => {
        const t = (e.target as HTMLInputElement).value.toLowerCase().trim();
        let shown = 0;
        $$(".faq-group", root).forEach((g) => {
          let n = 0;
          $$(".faq-item", g).forEach((it) => { const ok = !t || it.dataset.text!.includes(t); it.hidden = !ok; if (ok) n++; });
          g.hidden = n === 0;
          shown += n;
        });
        $("#faq-none", root)!.classList.toggle("hidden", shown > 0);
      });
      return off;
    },
  };
};
export default page;
