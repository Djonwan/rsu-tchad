/* Contenus éditoriaux : liste générique (admin-content-list.html) et circuit de publication (admin-publish.html). */
import { $ } from "@/core/dom";
import { auth, get } from "@/core/data";
import { icon, I } from "@/core/icons";
import { navigate, queryUrl, setQuery, type Ctx, type View } from "@/core/router";
import { render } from "@/core/template";
import { pagerVM } from "@/components/ui";
import { api, errorMessage, toFormData } from "@/services/api";
import { toLocalInput } from "@/services/format";
import type { Paginated } from "@/types";
import { busy, confirmAction, statusView, toast } from "./kit";

export interface PublishableRow {
  id: number; title: string; slug: string; status: string; status_label: string; publish_at: string;
  updated_at: string; is_public: boolean; seo_title: string; seo_description: string;
  created_by?: { id: number; full_name: string } | null;
}

const STATUSES: [string, string][] = [["", "Tous"], ["draft", "Brouillons"], ["pending", "En attente"], ["published", "Publiés"], ["unpublished", "Dépubliés"]];

export async function contentList<T extends PublishableRow>(ctx: Ctx, o: {
  title: string; subtitle: string; endpoint: string; base: string; newLabel: string;
  columns: { label: string; value: (r: T) => string | number; cls?: string; warn?: (r: T) => boolean }[]; publicPath?: (r: T) => string;
}): Promise<View> {
  const status = ctx.query.get("status") || "";
  const q = ctx.query.get("q") || "";
  const page = Number(ctx.query.get("page") || 1);
  const data = await get<Paginated<T>>(`${o.endpoint}?page=${page}&page_size=20&ordering=-updated_at${status ? `&status=${status}` : ""}${q ? `&search=${encodeURIComponent(q)}` : ""}`, false);
  const view = {
    header: { title: o.title, subtitle: o.subtitle },
    actions: `<a href="${o.base}/nouveau" class="btn-primary">${icon(I.Plus)} ${o.newLabel}</a>`,
    tabs: STATUSES.map(([v, label]) => ({ label, current: v === status, href: queryUrl({ status: v || null, page: null }) })),
    q,
    columns: o.columns.map((c) => ({ label: c.label, cls: c.cls ?? "" })),
    rows: data.results.map((r) => ({
      title: r.title, href: `${o.base}/${r.id}`, author: r.created_by?.full_name ?? "", updated_at: r.updated_at,
      publicUrl: r.is_public && o.publicPath ? o.publicPath(r) : "",
      cells: o.columns.map((c) => ({ value: c.value(r), cls: c.cls ?? "", warn: c.warn?.(r) ?? false })),
      ...statusView(r.status, r.status_label, r.publish_at),
    })),
    pager: pagerVM(page, data.count, 20),
    emptyTitle: "Aucun élément", emptyText: "",
  };
  return {
    html: render("{{> admin-content-list}}", view),
    mount: (root) => {
      const f = $<HTMLFormElement>("#list-search", root)!;
      f.addEventListener("submit", (e) => { e.preventDefault(); setQuery({ q: (f.elements.namedItem("q") as HTMLInputElement).value }); });
    },
  };
}

/** Données du panneau de publication pour un élément (ou null en création). */
export function publishView(item: PublishableRow | null) {
  const isPublished = item?.status === "published";
  return {
    isNew: !item, isEditor: auth.isEditor, isPublished,
    canSubmit: !item || !["published", "pending"].includes(item.status),
    publishAt: item && (isPublished || new Date(item.publish_at) > new Date()) ? toLocalInput(item.publish_at) : "",
    status: item ? statusView(item.status, item.status_label, item.publish_at) : null,
  };
}

/**
 * Branche les boutons du panneau de publication.
 * `save` enregistre le formulaire et renvoie l'élément à jour (ou null si invalide).
 */
export function bindPublish(root: HTMLElement, o: {
  endpoint: string; base: string; item: PublishableRow | null;
  save: (publishAt: string | undefined) => Promise<PublishableRow | null>;
}) {
  const pubInput = $<HTMLInputElement>("#publish-at", root);
  const pubAt = () => (pubInput?.value ? new Date(pubInput.value).toISOString() : undefined);
  const scheduled = () => !!pubInput?.value && new Date(pubInput.value) > new Date();
  pubInput?.addEventListener("input", () => {
    const s = $("[data-act=publish] span", root);
    if (s) s.textContent = scheduled() ? "Programmer la publication" : o.item?.status === "published" ? "Mettre à jour la publication" : "Publier";
  });

  const handler = async (e: MouseEvent) => {
    const b = (e.target as Element).closest<HTMLButtonElement>("[data-act]");
    if (!b || !root.contains(b)) return;
    const act = b.dataset.act!;
    try {
      if (act === "delete") {
        if (!o.item || !confirmAction("Supprimer définitivement ce contenu ? Cette action est irréversible.")) return;
        await api.delete(`${o.endpoint}${o.item.id}/`);
        toast("ok", "Contenu supprimé.");
        return navigate(o.base);
      }
      await busy(b, "Patientez…", async () => {
        const saved = act === "unpublish" ? o.item : await o.save(pubAt());
        if (!saved) return;
        if (act === "save") toast("ok", "Enregistré.");
        else {
          await api.post(`${o.endpoint}${saved.id}/${act}/`, act === "publish" && pubAt() ? { publish_at: pubAt() } : {});
          toast("ok", act === "submit" ? "Contenu soumis à validation." : act === "unpublish" ? "Contenu dépublié." : scheduled() ? "Publication programmée." : "Contenu publié.");
        }
        await navigate(`${o.base}/${saved.id}`, { replace: true, keepScroll: true });
      });
    } catch (err) {
      toast("err", errorMessage(err));
    }
  };
  root.addEventListener("click", handler);
  return () => root.removeEventListener("click", handler);
}

/** Enregistre un contenu (création ou mise à jour) en multipart pour accepter les fichiers. */
export async function saveContent<T>(endpoint: string, id: number | null, values: Record<string, unknown>): Promise<T> {
  const fd = toFormData(values);
  const r = id ? await api.patch(`${endpoint}${id}/`, fd) : await api.post(endpoint, fd);
  return r.data;
}

/** Charge l'élément édité (ou null pour une création). */
export const loadItem = <T>(endpoint: string, id: string): Promise<T | null> =>
  id === "nouveau" ? Promise.resolve(null) : get<T>(`${endpoint}${id}/`, false);
