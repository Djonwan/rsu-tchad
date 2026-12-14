import type { Route } from "@/core/router";
import type { Role } from "@/types";

const ED: Role[] = ["superadmin", "communication"];
const SA: Role[] = ["superadmin"];

/* Chaque page est chargée à la demande (code splitting par Vite). */
export const routes: Route[] = [
  { path: "/", layout: "public", page: () => import("@/pages/accueil/accueil") },
  { path: "/a-propos", layout: "public", page: () => import("@/pages/apropos/apropos") },
  { path: "/objectifs", layout: "public", page: () => import("@/pages/objectifs/objectifs") },
  { path: "/activites", layout: "public", page: () => import("@/pages/activites/activites") },
  { path: "/activites/:slug", layout: "public", page: () => import("@/pages/activites/activite-detail") },
  { path: "/actualites", layout: "public", page: () => import("@/pages/actualites/actualites") },
  { path: "/actualites/:slug", layout: "public", page: () => import("@/pages/actualites/article") },
  { path: "/publications", layout: "public", page: () => import("@/pages/publications/publications") },
  { path: "/partenaires", layout: "public", page: () => import("@/pages/partenaires/partenaires") },
  { path: "/mot-du-directeur", layout: "public", page: () => import("@/pages/directeur/directeur") },
  { path: "/galerie", layout: "public", page: () => import("@/pages/galerie/galerie") },
  { path: "/galerie/:slug", layout: "public", page: () => import("@/pages/galerie/album") },
  { path: "/faq", layout: "public", page: () => import("@/pages/faq/faq") },
  { path: "/contact", layout: "public", page: () => import("@/pages/contact/contact") },
  { path: "/mentions-legales", layout: "public", page: () => import("@/pages/mentions/mentions") },

  { path: "/administration/connexion", layout: "bare", page: () => import("@/pages/administration/login") },
  { path: "/administration", layout: "admin", page: () => import("@/pages/administration/dashboard") },
  { path: "/administration/actualites", layout: "admin", page: () => import("@/pages/administration/articles").then((m) => ({ default: m.list })) },
  { path: "/administration/actualites/:id", layout: "admin", page: () => import("@/pages/administration/articles").then((m) => ({ default: m.editor })) },
  { path: "/administration/activites", layout: "admin", page: () => import("@/pages/administration/activities").then((m) => ({ default: m.list })) },
  { path: "/administration/activites/:id", layout: "admin", page: () => import("@/pages/administration/activities").then((m) => ({ default: m.editor })) },
  { path: "/administration/publications", layout: "admin", page: () => import("@/pages/administration/publications").then((m) => ({ default: m.list })) },
  { path: "/administration/publications/:id", layout: "admin", page: () => import("@/pages/administration/publications").then((m) => ({ default: m.editor })) },
  { path: "/administration/galerie", layout: "admin", page: () => import("@/pages/administration/gallery").then((m) => ({ default: m.list })) },
  { path: "/administration/galerie/:id", layout: "admin", page: () => import("@/pages/administration/gallery").then((m) => ({ default: m.editor })) },
  { path: "/administration/pages", layout: "admin", roles: ED, page: () => import("@/pages/administration/pages").then((m) => ({ default: m.list })) },
  { path: "/administration/pages/:slug", layout: "admin", roles: ED, page: () => import("@/pages/administration/pages").then((m) => ({ default: m.editor })) },
  { path: "/administration/faq", layout: "admin", roles: ED, page: () => import("@/pages/administration/referentiels").then((m) => ({ default: m.faq })) },
  { path: "/administration/partenaires", layout: "admin", roles: ED, page: () => import("@/pages/administration/referentiels").then((m) => ({ default: m.partners })) },
  { path: "/administration/indicateurs", layout: "admin", roles: ED, page: () => import("@/pages/administration/referentiels").then((m) => ({ default: m.figures })) },
  { path: "/administration/categories", layout: "admin", roles: ED, page: () => import("@/pages/administration/referentiels").then((m) => ({ default: m.categories })) },
  { path: "/administration/utilisateurs", layout: "admin", roles: SA, page: () => import("@/pages/administration/referentiels").then((m) => ({ default: m.users })) },
  { path: "/administration/messages", layout: "admin", roles: ED, page: () => import("@/pages/administration/messages") },
  { path: "/administration/parametres", layout: "admin", roles: ED, page: () => import("@/pages/administration/system").then((m) => ({ default: m.settings })) },
  { path: "/administration/journal", layout: "admin", roles: SA, page: () => import("@/pages/administration/system").then((m) => ({ default: m.audit })) },
  { path: "/administration/profil", layout: "admin", page: () => import("@/pages/administration/system").then((m) => ({ default: m.profile })) },
  { path: "/administration/guide", layout: "admin", page: () => import("@/pages/administration/guide") },

  { path: "*", layout: "public", page: () => import("@/pages/notfound/notfound") },
];
