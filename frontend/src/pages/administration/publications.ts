/* Publications : liste et éditeur de document PDF (publication-editor.html). */
import { $, formValues } from "@/core/dom";
import type { Page } from "@/core/router";
import { render } from "@/core/template";
import { PUB_KINDS } from "@/pages/publications/publications";
import { errorMessage } from "@/services/api";
import { fmtShort, fmtSize } from "@/services/format";
import { bindPublish, contentList, loadItem, publishView, saveContent, type PublishableRow } from "./content";
import { bindCounters, toast } from "./kit";
import tpl from "./publication-editor.html?raw";

const EP = "/admin/publications/";
const BASE = "/administration/publications";
interface Row extends PublishableRow {
  category: string; category_label: string; description: string; date: string; file_url: string; file_size: number; pages: number | null; downloads: number;
}

export const list: Page = (ctx) => contentList<Row>(ctx, {
  title: "Publications", subtitle: "Bibliothèque documentaire : rapports, notes, communiqués, brochures (PDF)", endpoint: EP, base: BASE,
  newLabel: "Nouveau document", publicPath: (r) => `/publications#${r.slug}`,
  columns: [
    { label: "Catégorie", value: (r) => r.category_label, cls: "hidden md:table-cell" },
    { label: "Date", value: (r) => fmtShort(r.date), cls: "hidden md:table-cell whitespace-nowrap" },
    { label: "Fichier", value: (r) => (r.file_url ? fmtSize(r.file_size) : "Manquant"), warn: (r) => !r.file_url, cls: "hidden lg:table-cell" },
    { label: "Téléch.", value: (r) => r.downloads, cls: "hidden lg:table-cell" },
  ],
});

export const editor: Page = async ({ params }) => {
  const it = await loadItem<Row>(EP, params.id);
  const cat = it?.category ?? "rapport";
  return {
    html: render(tpl, {
      heading: it ? "Modifier le document" : "Nouveau document",
      it: { date: new Date().toISOString().slice(0, 10), ...it, pages: it?.pages ?? "" },
      kinds: PUB_KINDS.filter(([v]) => v).map(([value, label]) => ({ value, label, selected: value === cat })),
      file: it?.file_url ? { url: it.file_url, size: it.file_size, downloads: it.downloads } : null,
      ...publishView(it),
    }),
    mount: (root) => {
      bindCounters(root);
      let file: File | null = null;
      const form = $<HTMLFormElement>("#ed", root)!;
      form.addEventListener("submit", (e) => e.preventDefault());
      $<HTMLInputElement>("#pdf", root)!.addEventListener("change", (e) => {
        file = (e.target as HTMLInputElement).files?.[0] ?? null;
        const p = $("#new-file", root)!;
        p.textContent = file ? `Nouveau fichier : ${file.name} (${fmtSize(file.size)})` : "";
        p.classList.toggle("hidden", !file);
      });
      return bindPublish(root, {
        endpoint: EP, base: BASE, item: it,
        save: async (publishAt) => {
          const v = formValues(form);
          if (!String(v.title).trim()) { toast("err", "Le titre est obligatoire."); return null; }
          if (file && file.type && file.type !== "application/pdf") { toast("err", "Seuls les fichiers PDF sont acceptés."); return null; }
          try {
            return await saveContent<Row>(EP, it?.id ?? null, { ...v, pages: v.pages || null, file: file ?? undefined, publish_at: publishAt });
          } catch (e) { toast("err", errorMessage(e)); return null; }
        },
      });
    },
  };
};
