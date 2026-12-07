/* Activités : liste et éditeur (activity-editor.html) avec gestion des photos. */
import { $, formValues, on } from "@/core/dom";
import { render as reload, type Page } from "@/core/router";
import { render } from "@/core/template";
import { ACTIVITY_KINDS } from "@/pages/activites/activites";
import { api, errorMessage } from "@/services/api";
import { fmtShort } from "@/services/format";
import { bindPublish, contentList, loadItem, publishView, saveContent, type PublishableRow } from "./content";
import { bindCounters, confirmAction, imageInput, rtSlot, toast } from "./kit";
import { mountRichText } from "./richtext";
import tpl from "./activity-editor.html?raw";

const EP = "/admin/activities/";
const BASE = "/administration/activites";
interface Photo { id: number; image: string; caption: string; order: number }
interface Row extends PublishableRow {
  kind: string; kind_label: string; summary: string; description: string; date: string; end_date: string | null; location: string;
  province: string; cover_src: string; cover_external: string; cover_alt: string; photos: Photo[];
}
export const PROVINCES = ["Barh El Gazal", "Batha", "Borkou", "Chari-Baguirmi", "Ennedi-Est", "Ennedi-Ouest", "Guéra", "Hadjer-Lamis", "Kanem",
  "Lac", "Logone Occidental", "Logone Oriental", "Mandoul", "Mayo-Kebbi Est", "Mayo-Kebbi Ouest", "Moyen-Chari", "N'Djamena", "Ouaddaï",
  "Salamat", "Sila", "Tandjilé", "Tibesti", "Wadi Fira"];

export const list: Page = (ctx) => contentList<Row>(ctx, {
  title: "Activités", subtitle: "Missions de terrain, enrôlements, formations, ateliers, réunions et sensibilisation", endpoint: EP, base: BASE,
  newLabel: "Nouvelle activité", publicPath: (r) => `/activites/${r.slug}`,
  columns: [
    { label: "Type", value: (r) => r.kind_label, cls: "hidden md:table-cell" },
    { label: "Date", value: (r) => fmtShort(r.date), cls: "hidden md:table-cell whitespace-nowrap" },
    { label: "Lieu", value: (r) => [r.location, r.province].filter(Boolean).join(", ") || "—", cls: "hidden lg:table-cell" },
  ],
});

export const editor: Page = async ({ params }) => {
  const it = await loadItem<Row>(EP, params.id);
  const cover = imageInput("cover", it?.cover_src, "", it?.cover_external ?? "");
  const kind = it?.kind ?? "mission";
  return {
    html: render(tpl, {
      heading: it ? "Modifier l'activité" : "Nouvelle activité",
      it: { date: new Date().toISOString().slice(0, 10), ...it, end_date: it?.end_date ?? "" },
      kinds: ACTIVITY_KINDS.filter(([v]) => v).map(([value, label]) => ({ value, label, selected: value === kind })),
      provinces: PROVINCES, description: rtSlot("description"), cover: cover.view,
      hasItem: !!it, photos: it?.photos ?? [], ...publishView(it),
    }),
    mount: (root) => {
      const rt = mountRichText(root, "description", it?.description ?? "");
      cover.mount(root);
      bindCounters(root);
      const form = $<HTMLFormElement>("#ed", root)!;
      form.addEventListener("submit", (e) => e.preventDefault());
      const offs = [
        bindPublish(root, {
          endpoint: EP, base: BASE, item: it,
          save: async (publishAt) => {
            const v = formValues(form);
            if (!String(v.title).trim() || !v.date) { toast("err", "Le titre et la date sont obligatoires."); return null; }
            try {
              return await saveContent<Row>(EP, it?.id ?? null, {
                ...v, end_date: v.end_date || null, description: rt.getHTML(), cover_external: cover.state.external,
                cover: cover.state.file ?? (cover.state.cleared ? null : undefined), publish_at: publishAt,
              });
            } catch (e) { toast("err", errorMessage(e)); return null; }
          },
        }),
        on(root, "click", "[data-del-photo]", async (_e, b) => {
          if (!confirmAction("Supprimer cette photo ?")) return;
          try { await api.delete(`/admin/activity-photos/${b.dataset.delPhoto}/`); reload(); } catch (e) { toast("err", errorMessage(e)); }
        }),
      ];
      root.querySelectorAll<HTMLInputElement>("[data-caption]").forEach((inp) => inp.addEventListener("change", () =>
        api.patch(`/admin/activity-photos/${inp.dataset.caption}/`, { caption: inp.value }).then(() => toast("ok", "Légende enregistrée."), (e) => toast("err", errorMessage(e)))));
      $<HTMLInputElement>("#add-photos", root)?.addEventListener("change", async (e) => {
        const files = (e.target as HTMLInputElement).files;
        if (!files || !it) return;
        toast("ok", "Envoi des photos…");
        try {
          let order = it.photos.length;
          for (const f of Array.from(files)) {
            const fd = new FormData();
            fd.append("activity", String(it.id)); fd.append("image", f); fd.append("order", String(order++));
            await api.post("/admin/activity-photos/", fd);
          }
          toast("ok", "Photos ajoutées.");
          reload();
        } catch (err) { toast("err", errorMessage(err)); }
      });
      return () => { offs.forEach((f) => f()); rt.destroy(); };
    },
  };
};
