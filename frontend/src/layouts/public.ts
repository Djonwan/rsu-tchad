/* Gabarit public (public.html) : construit une seule fois, puis seul le contenu de <main> change. */
import { $ } from "@/core/dom";
import { getSettings } from "@/core/data";
import { render } from "@/core/template";
import { mountHeader, renderFooter, renderHeader, updateActiveNav } from "@/components/header";
import { api } from "@/services/api";
import tpl from "./public.html?raw";

export async function publicOutlet(app: HTMLElement): Promise<HTMLElement> {
  let shell = $<HTMLElement>("#public-shell", app);
  if (!shell) {
    const s = await getSettings();
    app.innerHTML = render(tpl, { s: s ?? {}, header: renderHeader(s), footer: renderFooter(s) });
    shell = $<HTMLElement>("#public-shell", app)!;
    mountHeader(shell);
  }
  updateActiveNav(shell);
  return $<HTMLElement>("#contenu", shell)!;
}

/** Mesure d'audience anonyme et sans cookie (compteur agrégé côté serveur). */
export function trackVisit() {
  let newSession = false;
  try {
    if (!sessionStorage.getItem("rsu.s")) { sessionStorage.setItem("rsu.s", "1"); newSession = true; }
  } catch { /* navigation privée */ }
  api.post("/track/", { path: location.pathname, new_session: newSession }).catch(() => undefined);
}
