import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "./index.css";
import { auth } from "@/core/data";
import { errorBox, installImageFallback, loader, reveal } from "@/components/ui";
import { defineRoutes, navigate, startRouter, type Route } from "@/core/router";
import { setSeo } from "@/core/seo";
import { publicOutlet, trackVisit } from "@/layouts/public";
import { routes } from "@/routes";

const app = document.getElementById("app")!;
let token = 0;
let cleanup: (() => void) | void;

installImageFallback();

async function renderRoute(route: Route, ctx: Parameters<Parameters<typeof defineRoutes>[1]>[1]) {
  const my = ++token;
  if (typeof cleanup === "function") cleanup();
  cleanup = undefined;

  let outlet: HTMLElement;
  if (route.layout === "public") {
    outlet = await publicOutlet(app);
  } else {
    await auth.init();
    if (route.layout === "admin") {
      const user = auth.user;
      if (!user) return navigate(`/administration/connexion?suite=${encodeURIComponent(location.pathname + location.search)}`, { replace: true });
      if (user.must_change_password && location.pathname !== "/administration/profil") return navigate("/administration/profil", { replace: true });
      if (route.roles && !auth.can(...route.roles)) return navigate("/administration", { replace: true });
      const { adminOutlet } = await import("@/layouts/admin");
      outlet = adminOutlet(app);
    } else {
      app.innerHTML = "";
      outlet = app;
    }
  }
  if (my !== token) return;

  outlet.setAttribute("aria-busy", "true");
  const slow = window.setTimeout(() => my === token && (outlet.innerHTML = String(loader())), 150);
  try {
    const mod = await route.page();
    const view = await mod.default(ctx);
    if (my !== token) return;
    window.clearTimeout(slow);
    outlet.innerHTML = String(view.html);
    cleanup = view.mount?.(outlet);
    reveal(outlet);
  } catch (e) {
    window.clearTimeout(slow);
    console.error(e);
    if (my !== token) return;
    setSeo({ title: "Erreur", noindex: true });
    outlet.innerHTML = `<div class="container-site py-20">${errorBox("Le contenu n'a pas pu être chargé. Vérifiez votre connexion puis réessayez.")}</div>`;
  } finally {
    outlet.removeAttribute("aria-busy");
  }
  if (route.layout === "public") trackVisit();
}

defineRoutes(routes, renderRoute);
startRouter();
