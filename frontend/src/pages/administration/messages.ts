/* Messages reçus : liste (messages.html) et détail (message-detail.html). */
import { $, on } from "@/core/dom";
import { get } from "@/core/data";
import { I, icon } from "@/core/icons";
import { queryUrl, render as reload, type Page } from "@/core/router";
import { render } from "@/core/template";
import { pagerVM } from "@/components/ui";
import { api, errorMessage } from "@/services/api";
import type { Paginated } from "@/types";
import { confirmAction, toast } from "./kit";
import listTpl from "./messages.html?raw";
import detailTpl from "./message-detail.html?raw";

interface Msg {
  id: number; name: string; email: string; phone: string; organisation: string; subject: string; subject_label: string; message: string;
  status: string; status_label: string; internal_note: string; processed_by_name: string; processed_at: string | null; created_at: string;
}
const TABS: [string, string][] = [["new", "Nouveaux"], ["processed", "Traités"], ["archived", "Archivés"], ["all", "Tous"]];

const page: Page = async ({ query }) => {
  const status = query.get("statut") || "new";
  const n = Number(query.get("page") || 1);
  const data = await get<Paginated<Msg>>(`/admin/contacts/?page=${n}&page_size=20${status !== "all" ? `&status=${status}` : ""}`, false);
  let sel: Msg | null = null;
  return {
    html: render(listTpl, {
      header: { title: "Messages reçus", subtitle: "Demandes transmises via le formulaire de contact. Données personnelles : accès réservé." },
      actions: `<button id="purge" class="btn-outline">${icon(I.Trash2)} Appliquer la durée de conservation</button>`,
      tabs: TABS.map(([v, label]) => ({ label, current: v === status, href: queryUrl({ statut: v, page: null }) })),
      messages: data.results.map((m) => ({ ...m, isNew: m.status === "new" })),
      pager: pagerVM(n, data.count, 20), emptyTitle: "Aucun message", emptyText: "",
    }),
    mount: (root) => {
      const box = $("#detail", root)!;
      const offs = [
        on(root, "click", "[data-msg]", (_e, b) => {
          sel = data.results.find((m) => m.id === Number(b.dataset.msg))!;
          root.querySelectorAll("[data-msg]").forEach((x) => x.classList.toggle("bg-royal-50", x === b));
          box.innerHTML = render(detailTpl, {
            m: { ...sel, processed_at: sel.processed_at ?? "" }, isProcessed: sel.status === "processed", isArchived: sel.status === "archived",
            mailSubject: encodeURIComponent(`RSU Tchad — ${sel.subject_label}`),
          });
          $("#note", box)!.addEventListener("change", (e) => api.patch(`/admin/contacts/${sel!.id}/`, { internal_note: (e.target as HTMLTextAreaElement).value })
            .then(() => toast("ok", "Note enregistrée."), (err) => toast("err", errorMessage(err))));
          box.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }),
        on(box, "click", "[data-set]", async (_e, b) => {
          try { await api.patch(`/admin/contacts/${sel!.id}/`, { status: b.dataset.set }); toast("ok", "Message mis à jour."); reload(); } catch (e) { toast("err", errorMessage(e)); }
        }),
        on(box, "click", "[data-delete]", async () => {
          if (!confirmAction("Supprimer définitivement ce message et les données personnelles qu'il contient ?")) return;
          try { await api.delete(`/admin/contacts/${sel!.id}/`); toast("ok", "Message supprimé."); reload(); } catch (e) { toast("err", errorMessage(e)); }
        }),
      ];
      $("#purge", root)!.addEventListener("click", async () => {
        if (!confirmAction("Supprimer les messages archivés de plus de 24 mois (règle de conservation) ?")) return;
        try { const r = await api.post("/admin/contacts/purge/", { months: 24 }); toast("ok", `${r.data.deleted} message(s) supprimé(s).`); reload(); } catch (e) { toast("err", errorMessage(e)); }
      });
      return () => offs.forEach((f) => f());
    },
  };
};
export default page;
