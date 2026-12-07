/* Gabarit de l'administration (admin.html) : menu selon le rôle, déconnexion, rubrique active. */
import { $, $$, on } from "@/core/dom";
import { auth } from "@/core/data";
import { navigate } from "@/core/router";
import { setSeo } from "@/core/seo";
import { render } from "@/core/template";
import type { Role } from "@/types";
import logoRsu from "@/assets/logo-rsu.png";
import tpl from "./admin.html?raw";

type Item = { to: string; label: string; icon: string; roles?: Role[] };
const ED: Role[] = ["superadmin", "communication"];
const MENU: { title: string; items: Item[] }[] = [
  { title: "", items: [{ to: "/administration", label: "Tableau de bord", icon: "LayoutDashboard" }] },
  { title: "Contenus", items: [
    { to: "/administration/actualites", label: "Actualités", icon: "Newspaper" },
    { to: "/administration/activites", label: "Activités", icon: "Activity" },
    { to: "/administration/publications", label: "Publications", icon: "FileText" },
    { to: "/administration/galerie", label: "Galerie", icon: "Images" },
    { to: "/administration/pages", label: "Pages institutionnelles", icon: "SquarePen", roles: ED },
    { to: "/administration/faq", label: "FAQ", icon: "HelpCircle", roles: ED },
    { to: "/administration/partenaires", label: "Partenaires", icon: "Handshake", roles: ED },
    { to: "/administration/indicateurs", label: "Indicateurs clés", icon: "BarChart3", roles: ED },
    { to: "/administration/categories", label: "Catégories", icon: "Tags", roles: ED },
  ] },
  { title: "Relations", items: [{ to: "/administration/messages", label: "Messages reçus", icon: "Mail", roles: ED }] },
  { title: "Système", items: [
    { to: "/administration/parametres", label: "Paramètres du site", icon: "Settings", roles: ED },
    { to: "/administration/utilisateurs", label: "Utilisateurs", icon: "Users", roles: ["superadmin"] },
    { to: "/administration/journal", label: "Journal d'audit", icon: "ScrollText", roles: ["superadmin"] },
    { to: "/administration/guide", label: "Guide d'utilisation", icon: "BookOpen" },
  ] },
];

let shellUser: number | null = null;

export function adminOutlet(app: HTMLElement): HTMLElement {
  setSeo({ title: "Administration", noindex: true });
  const u = auth.user!;
  if (!$("#admin-shell", app) || shellUser !== u.id) {
    app.innerHTML = render(tpl, {
      logoRsu,
      groups: MENU.map((g) => ({ ...g, items: g.items.filter((i) => !i.roles || auth.can(...i.roles)) })).filter((g) => g.items.length),
      user: { name: u.full_name || u.username, role_label: u.role_label, initials: ((u.first_name?.[0] || u.username[0]) + (u.last_name?.[0] || "")).toUpperCase() },
    });
    shellUser = u.id;
    const side = $("#sidebar", app)!;
    const toggle = (open: boolean) => {
      side.classList.toggle("-translate-x-full", !open);
      $("#side-overlay", app)!.classList.toggle("hidden", !open);
    };
    on(app, "click", "[data-side-open]", () => toggle(true));
    on(app, "click", "[data-side-close], #sidebar a", () => toggle(false));
    $("#logout", app)!.addEventListener("click", async () => {
      await auth.logout();
      shellUser = null;
      navigate("/administration/connexion");
    });
  }
  const p = location.pathname;
  $$("[data-side]", app).forEach((a) => {
    const to = a.dataset.side!;
    const active = to === "/administration" ? p === to : p.startsWith(to);
    a.classList.toggle("bg-white/10", active);
    a.classList.toggle("font-semibold", active);
    a.classList.toggle("text-white", active);
    a.classList.toggle("text-white/70", !active);
  });
  return $<HTMLElement>("#admin-main", app)!;
}
