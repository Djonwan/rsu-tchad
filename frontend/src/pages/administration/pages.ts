/* Pages institutionnelles : liste (pages-list.html) et éditeur avec blocs et historique (page-editor.html). */
import { $, $$, on } from "@/core/dom";
import { clearCache, get } from "@/core/data";
import { I, icon } from "@/core/icons";
import { render as reload, type Page } from "@/core/router";
import { render } from "@/core/template";
import { api, errorMessage, toFormData } from "@/services/api";
import type { PageData } from "@/types";
import { busy, confirmAction, imageInput, openModal, rtSlot, toast } from "./kit";
import { mountRichText, type RichTextHandle } from "./richtext";
import listTpl from "./pages-list.html?raw";
import editorTpl from "./page-editor.html?raw";
import historyTpl from "./page-history.html?raw";

const PUBLIC: Record<string, string> = {
  accueil: "/", "a-propos": "/a-propos", objectifs: "/objectifs", activites: "/activites", actualites: "/actualites",
  publications: "/publications", partenaires: "/partenaires", galerie: "/galerie", faq: "/faq", contact: "/contact",
};
/** Libellés en français des blocs de contenu. */
const LABELS: Record<string, string> = {
  hero_kicker: "Surtitre de la bannière", intro_title: "Titre de la présentation", pillars: "Piliers", process: "Étapes du processus",
  notice: "Message d'information", context: "Contexte", why: "Raisons de la création", mission: "Mission", vision: "Vision",
  role: "Rôle dans la protection sociale", timeline: "Grandes étapes", anchoring: "Ancrage institutionnel", specific: "Objectifs spécifiques",
  principles: "Principes", pmt_steps: "Étapes de la méthode PMT", deployment: "Stratégie de déploiement", title: "Titre", text: "Texte", year: "Année",
};
const lab = (k: string) => LABELS[k] ?? k.replace(/_/g, " ");
const isRich = (v: string) => v.includes("<") || v.length > 280;

export const list: Page = async () => {
  const data = await get<PageData[]>("/admin/pages/", false);
  return {
    html: render(listTpl, {
      header: { title: "Pages institutionnelles", subtitle: "Textes et images des pages du site. Chaque modification est historisée et peut être annulée." },
      pages: data.map((p) => ({ ...p, thumb: p.hero_src ? p.hero_src.replace(/w=\d+/, "w=600") : "" })),
    }),
  };
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Val = any;

/** Transforme les blocs JSON de la page en données pour le gabarit. */
function sectionsView(sections: Record<string, Val>) {
  return Object.entries(sections).map(([name, v]) => {
    const base = { name, label: lab(name), isShort: false, isRich: false, isList: false, isObjList: false };
    if (typeof v === "string") {
      if (isRich(v)) return { ...base, isRich: true, ...rtSlot(`sec-${name}`, true) };
      return { ...base, isShort: true, value: v, rows: v.length > 90 ? 3 : 1 };
    }
    if (Array.isArray(v) && v.length && typeof v[0] === "object") {
      const keys = Object.keys(v[0]);
      const field = (key: string, value: string) => ({ key, label: lab(key), value, isText: key === "text" });
      return { ...base, isObjList: true, items: v.map((it: Val) => ({ fields: keys.map((k) => field(k, it[k])) })), blank: keys.map((k) => field(k, "")) };
    }
    if (Array.isArray(v)) return { ...base, isList: true, items: v.map((value: string) => ({ value })) };
    return null;
  }).filter(Boolean);
}

export const editor: Page = async ({ params }) => {
  const p = await get<PageData>(`/admin/pages/${params.slug}/`, false);
  const hero = imageInput("hero", p.hero_src, "", p.hero_external ?? "");
  const showContent = !!p.content || ["accueil", "a-propos", "objectifs"].includes(p.slug);
  const secs = Object.entries(p.sections || {});
  return {
    html: render(editorTpl, {
      header: { title: `Page « ${p.title} »`, subtitle: `Dernière modification : ${new Date(p.updated_at).toLocaleString("fr-FR")}${p.updated_by_name ? ` par ${p.updated_by_name}` : ""}` },
      actions: `<button type="button" id="history" class="btn-outline">${icon(I.History)} Historique</button>
                <a href="${PUBLIC[p.slug] ?? "/"}" target="_blank" rel="noopener" class="btn-outline">${icon(I.ExternalLink)} Voir</a>
                <button type="button" id="save" class="btn-primary">Enregistrer</button>`,
      p, showContent, content: rtSlot("content"), hero: hero.view, sections: sectionsView(p.sections || {}),
    }),
    mount: (root) => {
      hero.mount(root);
      const editors: Record<string, RichTextHandle> = {};
      if (showContent) editors.content = mountRichText(root, "content", p.content);
      secs.forEach(([k, v]) => { if (typeof v === "string" && isRich(v)) editors[k] = mountRichText(root, `sec-${k}`, v); });

      const offs = [
        on(root, "click", "[data-add]", (_e, b) => {
          const fs = b.closest<HTMLElement>("[data-section]")!;
          $(".rows", fs)!.append($<HTMLTemplateElement>("template.blank", fs)!.content.cloneNode(true));
        }),
        on(root, "click", "[data-rm]", (_e, b) => b.closest(".row")?.remove()),
      ];

      /** Relit le formulaire et reconstruit les blocs JSON. */
      const collect = () => {
        const val = (id: string) => $<HTMLInputElement>(`#${id}`, root)?.value ?? "";
        const sections: Record<string, Val> = { ...p.sections };
        $$("[data-section]", root).forEach((el) => {
          const name = el.dataset.section!;
          const type = el.dataset.type;
          if (type === "short") sections[name] = $<HTMLTextAreaElement>("textarea", el)!.value;
          else if (type === "rich") sections[name] = editors[name].getHTML();
          else if (type === "list") sections[name] = $$<HTMLTextAreaElement>(".rows [data-k]", el).map((t) => t.value).filter((t) => t.trim());
          else sections[name] = $$(".rows .row", el)
            .map((row) => Object.fromEntries($$<HTMLInputElement>("[data-k]", row).map((f) => [f.dataset.k!, f.value])))
            .filter((o) => Object.values(o).some((x) => String(x).trim()));
        });
        return {
          title: val("title"), subtitle: val("subtitle"), content: editors.content ? editors.content.getHTML() : p.content, sections,
          seo_title: val("seo_title"), seo_description: val("seo_description"), hero_external: hero.state.external,
          hero_image: hero.state.file ?? (hero.state.cleared ? null : undefined),
        };
      };

      $<HTMLButtonElement>("#save", root)!.addEventListener("click", (e) => busy(e.currentTarget as HTMLButtonElement, "Enregistrement…", async () => {
        try {
          await api.patch(`/admin/pages/${p.slug}/`, toFormData(collect()));
          clearCache();
          toast("ok", "Page enregistrée. La version précédente est conservée dans l'historique.");
          reload();
        } catch (err) { toast("err", errorMessage(err)); }
      }));

      $("#history", root)!.addEventListener("click", async () => {
        try {
          const revisions = (await api.get(`/admin/pages/${p.slug}/revisions/`)).data;
          openModal("Historique des versions", render(historyTpl, { revisions }), {
            onMount: (box, close) => on(box, "click", "[data-restore]", async (_e, b) => {
              if (!confirmAction("Restaurer cette version ? La version actuelle sera elle-même conservée dans l'historique.")) return;
              try { await api.post(`/admin/pages/${p.slug}/revisions/${b.dataset.restore}/restore/`); clearCache(); close(); toast("ok", "Version restaurée."); reload(); }
              catch (err) { toast("err", errorMessage(err)); }
            }),
          });
        } catch (err) { toast("err", errorMessage(err)); }
      });
      return () => { offs.forEach((f) => f()); Object.values(editors).forEach((e) => e.destroy()); };
    },
  };
};
