/*
 * Petits référentiels : FAQ, indicateurs clés, catégories, partenaires, utilisateurs.
 * Chacun a deux gabarits dans referentiels/ : le tableau (xxx.html) et le formulaire de la fenêtre (xxx-form.html).
 */
import { $, formValues, on } from "@/core/dom";
import { auth, get } from "@/core/data";
import { I, icon } from "@/core/icons";
import { render as reload, type Page } from "@/core/router";
import { render } from "@/core/template";
import { short } from "@/components/ui";
import { api, errorMessage, toFormData } from "@/services/api";
import type { Category, FAQ, KeyFigure, Partner, User } from "@/types";
import { confirmAction, imageInput, openModal, rtSlot, toast } from "./kit";
import { mountRichText } from "./richtext";
import faqTpl from "./referentiels/faq.html?raw";
import faqForm from "./referentiels/faq-form.html?raw";
import figTpl from "./referentiels/indicateurs.html?raw";
import figForm from "./referentiels/indicateur-form.html?raw";
import catTpl from "./referentiels/categories.html?raw";
import catForm from "./referentiels/categorie-form.html?raw";
import partTpl from "./referentiels/partenaires.html?raw";
import partForm from "./referentiels/partenaire-form.html?raw";
import userTpl from "./referentiels/utilisateurs.html?raw";
import userForm from "./referentiels/utilisateur-form.html?raw";

interface Cfg<T extends { id: number }> {
  endpoint: string; title: string; subtitle?: string; newLabel: string; delLabel: string;
  listTpl: string; formTpl: string; wide?: boolean; multipart?: boolean;
  rows?: (rows: T[]) => object[];
  blank: () => Partial<T>;
  /** Données supplémentaires du formulaire et fonction qui renvoie les valeurs non lisibles directement (éditeur, fichier). */
  form?: (r: Partial<T>) => { view?: object; mount?: (box: HTMLElement) => () => Record<string, unknown> };
  bind?: (root: HTMLElement, rows: T[]) => () => void;
}

function crud<T extends { id: number }>(o: Cfg<T>): Page {
  return async () => {
    const rows = await get<T[]>(o.endpoint, false);
    const edit = (r: Partial<T>) => {
      const extra = o.form?.(r);
      openModal(r.id ? "Modifier" : o.newLabel, render(o.formTpl, { r, ...(extra?.view ?? {}) }), {
        wide: o.wide,
        onMount: (box, close) => {
          const more = extra?.mount?.(box);
          const form = box.querySelector("form")!;
          form.addEventListener("submit", async (e) => {
            e.preventDefault();
            if (!form.reportValidity()) return;
            const v = { ...formValues(form), ...(more?.() ?? {}) };
            try {
              const body = o.multipart ? toFormData(v) : v;
              if (r.id) await api.patch(`${o.endpoint}${r.id}/`, body); else await api.post(o.endpoint, body);
              toast("ok", "Enregistré.");
              close();
              reload();
            } catch (err) { toast("err", errorMessage(err)); }
          });
        },
      });
    };
    return {
      html: render(o.listTpl, {
        header: { title: o.title, subtitle: o.subtitle ?? "" },
        actions: `<button id="new" class="btn-primary">${icon(I.Plus)} ${o.newLabel}</button>`,
        rows: o.rows ? o.rows(rows) : rows,
        emptyTitle: "", emptyText: "",
      }),
      mount: (root) => {
        $("#new", root)!.addEventListener("click", () => edit(o.blank()));
        const offs = [
          on(root, "click", "[data-edit]", (_e, b) => edit(rows.find((r) => r.id === Number(b.dataset.edit))!)),
          on(root, "click", "[data-del]", async (_e, b) => {
            if (!confirmAction(`Supprimer ${o.delLabel} ? Cette action est irréversible.`)) return;
            try { await api.delete(`${o.endpoint}${b.dataset.del}/`); toast("ok", "Supprimé."); reload(); } catch (err) { toast("err", errorMessage(err)); }
          }),
        ];
        const more = o.bind?.(root, rows);
        return () => { offs.forEach((f) => f()); more?.(); };
      },
    };
  };
}

/* ------------------------------------------------------------------ FAQ */
export const faq = crud<FAQ>({
  endpoint: "/admin/faqs/", title: "Questions fréquentes", subtitle: "Les réponses doivent être validées par les responsables compétents avant publication.",
  newLabel: "Nouvelle question", delLabel: "cette question", listTpl: faqTpl, formTpl: faqForm, wide: true,
  blank: () => ({ question: "", answer: "", category: "Général", order: 0, is_published: false }),
  form: (r) => ({
    view: { answer: rtSlot("answer", true) },
    mount: (box) => { const rt = mountRichText(box, "answer", r.answer ?? ""); return () => ({ answer: rt.getHTML() }); },
  }),
});

/* ------------------------------------------------------------------ Indicateurs */
export const figures = crud<KeyFigure>({
  endpoint: "/admin/key-figures/", title: "Indicateurs clés", subtitle: "Chiffres validés affichés sur la page d'accueil. Indiquez toujours la source.",
  newLabel: "Nouvel indicateur", delLabel: "cet indicateur", listTpl: figTpl, formTpl: figForm,
  blank: () => ({ value: "", label: "", description: "", source: "", order: 0, is_published: false }),
});

/* ------------------------------------------------------------------ Catégories */
export const categories = crud<Category>({
  endpoint: "/admin/categories/", title: "Catégories d'actualités", newLabel: "Nouvelle catégorie", delLabel: "cette catégorie",
  listTpl: catTpl, formTpl: catForm, blank: () => ({ name: "", description: "", order: 0 }),
});

/* ------------------------------------------------------------------ Partenaires */
const PARTNER_KINDS: [string, string][] = [["etat", "Institution nationale"], ["ptf", "Partenaire technique et financier"], ["onu", "Agence des Nations Unies"], ["programme", "Programme / projet"], ["ong", "ONG / société civile"]];
export const partners = crud<Partner>({
  endpoint: "/admin/partners/", title: "Partenaires", subtitle: "Institutions et partenaires officiellement associés au dispositif. Utilisez uniquement des logos autorisés.",
  newLabel: "Nouveau partenaire", delLabel: "ce partenaire", listTpl: partTpl, formTpl: partForm, wide: true, multipart: true,
  rows: (rows) => rows.map((x, i) => ({ ...x, index: i, first: i === 0, last: i === rows.length - 1, short: short(x.acronym || x.name), monoClass: "h-10 w-14 text-[10px]" })),
  blank: () => ({ name: "", acronym: "", kind: "ptf", description: "", role: "", website: "", is_active: true, order: 99 }),
  form: (r) => {
    const logo = imageInput("logo", r.logo, "Logo autorisé");
    return {
      view: { logo: logo.view, kinds: PARTNER_KINDS.map(([value, label]) => ({ value, label, selected: value === r.kind })) },
      mount: (box) => { logo.mount(box); return () => ({ logo: logo.state.file ?? undefined }); },
    };
  },
  bind: (root, rows) => on(root, "click", "[data-move]", async (_e, b) => {
    const i = Number(b.dataset.move), j = i + Number(b.dataset.dir);
    const ids = rows.map((r) => r.id);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    try { await api.post("/admin/partners/reorder/", { ids }); reload(); } catch (e) { toast("err", errorMessage(e)); }
  }),
});

/* ------------------------------------------------------------------ Utilisateurs */
const ROLES: [string, string, string][] = [
  ["superadmin", "Super administrateur", "Accès complet : utilisateurs, journal d'audit, tous les contenus."],
  ["communication", "Chargé de communication", "Gestion des contenus, validation et publication, messages, paramètres."],
  ["contributor", "Contributeur", "Rédige et soumet des contenus à validation, sans pouvoir publier."],
];
export const users = crud<User>({
  endpoint: "/admin/users/", title: "Utilisateurs", subtitle: "Comptes autorisés à accéder au back-office", newLabel: "Nouvel utilisateur",
  delLabel: "ce compte", listTpl: userTpl, formTpl: userForm, wide: true,
  rows: (rows) => rows.map((u) => ({ ...u, last_login: u.last_login ?? "", isMe: u.id === auth.user?.id, locked: !!u.locked_until && new Date(u.locked_until) > new Date() })),
  blank: () => ({ username: "", email: "", first_name: "", last_name: "", job_title: "", role: "contributor", is_active: true }),
  form: (r) => ({
    view: {
      isNew: !r.id, isMe: r.id === auth.user?.id,
      roles: ROLES.map(([value, label, desc]) => ({ value, label, desc, checked: value === r.role })),
    },
  }),
  bind: (root) => on(root, "click", "[data-unlock]", async (_e, b) => {
    try { await api.post(`/admin/users/${b.dataset.unlock}/unlock/`); reload(); } catch (e) { toast("err", errorMessage(e)); }
  }),
});
