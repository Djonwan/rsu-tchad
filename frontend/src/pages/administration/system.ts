/* Système : paramètres du site (settings.html), journal d'audit (audit.html), mon compte (profile.html). */
import { $, formValues, on } from "@/core/dom";
import { auth, clearCache, get, reloadSettings } from "@/core/data";
import { navigate, queryUrl, type Page } from "@/core/router";
import { render } from "@/core/template";
import { errorBox, pagerVM } from "@/components/ui";
import { api, errorMessage, toFormData } from "@/services/api";
import type { Paginated, SiteSettings } from "@/types";
import { busy, imageInput, rtSlot, toast } from "./kit";
import { mountRichText } from "./richtext";
import settingsTpl from "./settings.html?raw";
import auditTpl from "./audit.html?raw";
import profileTpl from "./profile.html?raw";

/* ------------------------------------------------------------------ Paramètres du site */
export const settings: Page = async () => {
  const s = await get<SiteSettings>("/admin/settings/", false);
  const photo = imageInput("photo", s.message_photo, "Photo du Directeur");
  return {
    html: render(settingsTpl, { s, msg: rtSlot("msg", true), photo: photo.view }),
    mount: (root) => {
      photo.mount(root);
      const rt = mountRichText(root, "msg", s.message_text);
      const form = $<HTMLFormElement>("#ed", root)!;
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        busy($<HTMLButtonElement>("#save", form), "Enregistrement…", async () => {
          try {
            await api.patch("/admin/settings/", toFormData({ ...formValues(form), message_text: rt.getHTML(), message_photo: photo.state.file ?? (photo.state.cleared ? null : undefined) }));
            clearCache(); reloadSettings();
            toast("ok", "Paramètres enregistrés. Ils s'appliquent au site public au prochain chargement.");
          } catch (err) { toast("err", errorMessage(err)); }
        });
      });
      return () => rt.destroy();
    },
  };
};

/* ------------------------------------------------------------------ Journal d'audit */
interface Log { id: number; username: string; action: string; action_label: string; model: string; object_repr: string; changes: Record<string, unknown>; created_at: string }
const ACTIONS: [string, string][] = [["", "Toutes les opérations"], ["create", "Création"], ["update", "Modification"], ["delete", "Suppression"], ["publish", "Publication"],
  ["unpublish", "Dépublication"], ["submit", "Soumission"], ["login", "Connexion"], ["login_failed", "Échec de connexion"], ["password", "Mot de passe"]];

export const audit: Page = async ({ query }) => {
  const action = query.get("action") || "";
  const n = Number(query.get("page") || 1);
  const data = await get<Paginated<Log>>(`/admin/audit-logs/?page=${n}&page_size=30${action ? `&action=${action}` : ""}`, false);
  return {
    html: render(auditTpl, {
      header: { title: "Journal d'audit", subtitle: "Historique des opérations sensibles (lecture seule)" },
      actionsList: ACTIONS.map(([value, label]) => ({ value, label, selected: value === action })),
      logs: data.results.map((l) => ({
        ...l, danger: ["login_failed", "delete"].includes(l.action),
        details: Object.keys(l.changes).length ? JSON.stringify(l.changes, null, 2) : "",
      })),
      pager: pagerVM(n, data.count, 30),
    }),
    mount: (root) => {
      $<HTMLSelectElement>("#filter", root)!.addEventListener("change", (e) => navigate(queryUrl({ action: (e.target as HTMLSelectElement).value || null, page: null })));
      return on(root, "click", "[data-log]", (_e, tr) => { const d = $(`#log-${tr.dataset.log}`, root); if (d) d.hidden = !d.hidden; });
    },
  };
};

/* ------------------------------------------------------------------ Mon compte */
export const profile: Page = () => {
  const u = auth.user!;
  return {
    html: render(profileTpl, { user: u, forced: u.must_change_password }),
    mount: (root) => {
      const form = $<HTMLFormElement>("#pwd", root)!;
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const v = formValues(form);
        const err = $("#err", root)!;
        err.innerHTML = "";
        if (v.new_password !== v.confirm) { err.innerHTML = errorBox("Les deux mots de passe ne correspondent pas."); return; }
        try {
          await api.post("/auth/change-password/", v);
          toast("ok", "Mot de passe modifié.");
          const wasForced = u.must_change_password;
          auth.set({ ...u, must_change_password: false });
          if (wasForced) navigate("/administration"); else form.reset();
        } catch (ex) { err.innerHTML = errorBox(errorMessage(ex)); }
      });
    },
  };
};
