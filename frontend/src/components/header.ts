/* En-tête : données du menu (gabarit header.html) et comportements (menu mobile, ombre, rubrique active). */
import { $, $$, on } from "@/core/dom";
import { render } from "@/core/template";
import type { SiteSettings } from "@/types";
import logoRsu from "@/assets/logo-rsu.png";
import logoInseed from "@/assets/logo-inseed.png";
import headerTpl from "./header.html?raw";
import footerTpl from "./footer.html?raw";



type Link = { to: string; label: string; desc?: string };
type NavItem = Link & { children: Link[] };

export const NAV: NavItem[] = [
  { to: "/", label: "Accueil", children: [] },
  {
    to: "/a-propos", label: "Le RSU", children: [
      { to: "/a-propos", label: "À propos du RSU", desc: "Définition, contexte, mission et ancrage institutionnel" },
      { to: "/objectifs", label: "Objectifs et méthode", desc: "Objectifs, principes et approche PMT" },
      { to: "/partenaires", label: "Partenaires", desc: "Institutions et partenaires associés" },
      { to: "/mot-du-directeur", label: "Mot du Directeur", desc: "Le message et la vision de la direction du RSU" },
    ],
  },
  { to: "/activites", label: "Activités", children: [] },
  { to: "/actualites", label: "Actualités", children: [] },
  { to: "/publications", label: "Publications", children: [] },
  { to: "/galerie", label: "Médiathèque", children: [] },
  { to: "/faq", label: "FAQ", children: [] },
];

export function renderHeader(s: SiteSettings | null) {
  return render(headerTpl, {
    s: s ?? {}, logoRsu, logoInseed,
    nav: NAV.map((n) => ({ ...n, paths: n.children.map((c) => c.to).join(" ") })),
    mobileNav: NAV.flatMap((n) => (n.children.length ? n.children : [n])),
  });
}

export function renderFooter(s: SiteSettings | null) {
  const socials = [
    { key: "facebook", label: "Facebook", href: s?.facebook }, { key: "x", label: "X", href: s?.x_twitter },
    { key: "linkedin", label: "LinkedIn", href: s?.linkedin }, { key: "youtube", label: "YouTube", href: s?.youtube },
  ].filter((x) => x.href);
  return render(footerTpl, { s: s ?? {}, socials, logoRsu, logoInseed, year: new Date().getFullYear() });
}







/** Menu mobile et ombre de l'en-tête au défilement. */
export function mountHeader(root: HTMLElement) {
  const menu = $("#mobile-menu", root)!;
  const toggle = (open: boolean) => {
    menu.classList.toggle("pointer-events-none", !open);
    menu.setAttribute("aria-hidden", String(!open));
    $("[data-close]", menu)!.classList.toggle("opacity-0", !open);
    $(".panel-mobile", menu)!.classList.toggle("translate-x-full", !open);
    $("#menu-open", root)!.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  };
  $("#menu-open", root)!.addEventListener("click", () => toggle(true));
  on(menu, "click", "[data-close], a", () => toggle(false));
  document.addEventListener("keydown", (e) => e.key === "Escape" && toggle(false));
  const header = $("#site-header", root)!;
  const onScroll = () => {
    const sc = window.scrollY > 40;
    header.classList.toggle("shadow-sm", sc);
    header.classList.toggle("border-slate-200", sc);
    header.classList.toggle("border-transparent", !sc);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

/** Met en évidence la rubrique active après chaque navigation. */
export function updateActiveNav(root: ParentNode) {
  const p = location.pathname;
  const match = (to: string) => (to === "/" ? p === "/" : p.startsWith(to));
  $$("[data-nav]", root).forEach((el) => {
    const active = el.dataset.nav!.split(" ").some(match);
    const target = el.classList.contains("mobile-link") || el.classList.contains("nav-top") ? el : $(".nav-top", el)!;
    if (el.classList.contains("mobile-link")) {
      el.classList.toggle("bg-royal-50", active);
      el.classList.toggle("text-royal", active);
      el.classList.toggle("text-nuit", !active);
      return;
    }
    target.classList.toggle("text-royal", active);
    target.classList.toggle("text-nuit", !active);
    target.classList.toggle("after:scale-x-100", active);
    target.classList.toggle("after:scale-x-0", !active);
    if (active) target.setAttribute("aria-current", "page"); else target.removeAttribute("aria-current");
  });
}
