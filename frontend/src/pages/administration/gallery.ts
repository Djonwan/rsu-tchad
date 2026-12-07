/* Galerie : liste des albums (gallery-list.html) et éditeur d'album (album-editor.html). */
import { $, formValues, on } from "@/core/dom";
import { auth, get } from "@/core/data";
import { I, icon } from "@/core/icons";
import { navigate, render as reload, type Page } from "@/core/router";
import { render } from "@/core/template";
import { api, errorMessage, toFormData } from "@/services/api";
import type { Activity, Album, Paginated } from "@/types";
import { busy, confirmAction, imageInput, openModal, toast } from "./kit";
import listTpl from "./gallery-list.html?raw";
import editorTpl from "./album-editor.html?raw";

const BASE = "/administration/galerie";
const thumb = (src: string, w = 600) => (src ? src.replace(/w=\d+/, `w=${w}`) : "");

export const list: Page = async () => {
  const data = await get<Paginated<Album>>("/admin/albums/?page_size=100", false);
  return {
    html: render(listTpl, {
      header: { title: "Galerie multimédia", subtitle: "Albums photos, vidéos institutionnelles et reportages de terrain" },
      actions: `<a href="${BASE}/nouveau" class="btn-primary">${icon(I.Plus)} Nouvel album</a>`,
      albums: data.results.map((a) => ({ ...a, thumb: thumb(a.cover_src), date: a.date ?? "" })),
      emptyTitle: "Aucun album", emptyText: "",
    }),
  };
};

export const editor: Page = async ({ params }) => {
  const [album, acts] = await Promise.all([
    params.id === "nouveau" ? Promise.resolve(null) : get<Album>(`/admin/albums/${params.id}/`, false),
    get<Paginated<Activity>>("/admin/activities/?page_size=100&ordering=-date", false),
  ]);
  const cover = imageInput("cover", album?.cover_src, "Image de couverture", album?.cover_external ?? "");
  const items = album?.items ?? [];
  return {
    html: render(editorTpl, {
      header: { title: album ? album.title : "Nouvel album" },
      actions: album ? `<button type="button" id="toggle-pub" class="btn-outline">${album.is_published ? `${icon(I.EyeOff)} Masquer l'album` : `${icon(I.Eye)} Publier l'album`}</button>` : "",
      album: album ? { ...album, date: album.date ?? "" } : {},
      items: items.map((m) => ({ ...m, isVideo: m.kind === "video", thumb: thumb(m.src, 500) })),
      activities: acts.results.map((a) => ({ id: a.id, title: a.title, selected: a.id === album?.activity })),
      cover: cover.view, hasAlbum: !!album, isEditor: auth.isEditor,
    }),
    mount: (root) => {
      cover.mount(root);
      const form = $<HTMLFormElement>("#ed", root)!;
      const save = async (extra: Record<string, unknown> = {}) => {
        const v = formValues(form);
        if (!String(v.title).trim()) { toast("err", "Le titre est obligatoire."); return; }
        try {
          const fd = toFormData({ ...v, ...extra, date: v.date || null, activity: v.activity || null, cover_external: cover.state.external, cover: cover.state.file ?? undefined });
          const r = album ? await api.patch(`/admin/albums/${album.id}/`, fd) : await api.post("/admin/albums/", fd);
          toast("ok", "Album enregistré.");
          if (!album) navigate(`${BASE}/${r.data.id}`, { replace: true }); else reload();
        } catch (e) { toast("err", errorMessage(e)); }
      };
      form.addEventListener("submit", (e) => { e.preventDefault(); busy($<HTMLButtonElement>("#save", form), "Enregistrement…", () => save()); });
      $("#toggle-pub", root)?.addEventListener("click", () => save({ is_published: !album!.is_published }));
      $("#del-album", root)?.addEventListener("click", async () => {
        if (!confirmAction("Supprimer l'album et tous ses médias ? Action irréversible.")) return;
        try { await api.delete(`/admin/albums/${album!.id}/`); navigate(BASE); } catch (e) { toast("err", errorMessage(e)); }
      });
      $<HTMLInputElement>("#add-photos", root)?.addEventListener("change", async (e) => {
        const files = (e.target as HTMLInputElement).files;
        if (!files || !album) return;
        toast("ok", "Envoi des photos…");
        try {
          let order = items.length;
          for (const f of Array.from(files)) await api.post("/admin/media/", toFormData({ album: album.id, kind: "photo", image: f, order: order++, alt: album.title }));
          toast("ok", `${files.length} photo(s) ajoutée(s).`);
          reload();
        } catch (err) { toast("err", errorMessage(err)); }
      });
      $("#add-video", root)?.addEventListener("click", () => openModal("Ajouter une vidéo", $<HTMLTemplateElement>("#video-form", root)!.innerHTML, {
        onMount: (box, close) => box.querySelector("form")!.addEventListener("submit", async (e) => {
          e.preventDefault();
          try {
            await api.post("/admin/media/", { album: album!.id, kind: "video", ...formValues(e.target as HTMLFormElement), order: items.length });
            close(); reload();
          } catch (err) { toast("err", errorMessage(err)); }
        }),
      }));
      root.querySelectorAll<HTMLInputElement>("[data-item]").forEach((inp) => inp.addEventListener("change", () =>
        api.patch(`/admin/media/${inp.dataset.item}/`, { [inp.dataset.f!]: inp.value }).then(() => toast("ok", "Enregistré."), (e) => toast("err", errorMessage(e)))));
      return on(root, "click", "[data-del]", async (_e, b) => {
        if (!confirmAction("Supprimer ce média ?")) return;
        try { await api.delete(`/admin/media/${b.dataset.del}/`); reload(); } catch (e) { toast("err", errorMessage(e)); }
      });
    },
  };
};
