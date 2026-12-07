/* Page Contact (contact.html) : coordonnées, carte et envoi du formulaire. */
import { $, formValues } from "@/core/dom";
import { get, getSettings } from "@/core/data";
import type { Page } from "@/core/router";
import { setSeo } from "@/core/seo";
import { render } from "@/core/template";
import { crumbs, errorBox } from "@/components/ui";
import { api, errorMessage } from "@/services/api";
import type { PageData } from "@/types";
import tpl from "./contact.html?raw";

const SUBJECTS = [
  { value: "information", label: "Demande d'information" }, { value: "partenariat", label: "Partenariat / coopération" },
  { value: "presse", label: "Presse et médias" }, { value: "recherche", label: "Recherche / données" }, { value: "autre", label: "Autre" },
];

const page: Page = async () => {
  const [p, s] = await Promise.all([get<PageData>("/pages/contact/"), getSettings()]);
  setSeo({ title: "Contact", description: p.subtitle, image: p.hero_src });
  const lat = Number(s?.latitude || 12.1067), lng = Number(s?.longitude || 15.0444);
  const socials = [
    { key: "facebook", label: "Facebook", href: s?.facebook }, { key: "x", label: "X", href: s?.x_twitter },
    { key: "linkedin", label: "LinkedIn", href: s?.linkedin }, { key: "youtube", label: "YouTube", href: s?.youtube },
  ].filter((x) => x.href);
  return {
    html: render(tpl, {
      page: p, crumbs: crumbs({ label: "Contact" }), s: s ?? {}, tel: (s?.toll_free ?? "").replace(/\s/g, ""), socials, subjects: SUBJECTS,
      map: { lat, lng, bbox: `${lng - 0.012},${lat - 0.008},${lng + 0.012},${lat + 0.008}` },
    }),
    mount: (root) => {
      const form = $<HTMLFormElement>("#contact-form", root)!;
      const msg = $<HTMLTextAreaElement>("#c-msg", root)!;
      msg.addEventListener("input", () => ($("#count", root)!.textContent = String(msg.value.length)));
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = $<HTMLButtonElement>("button", form)!;
        const err = $("#contact-error", root)!;
        err.classList.add("hidden");
        btn.disabled = true;
        $("span", btn)!.textContent = "Envoi en cours…";
        try {
          await api.post("/contacts/", formValues(form));
          const ok = $<HTMLTemplateElement>("#contact-success", root)!;
          $("#contact-box", root)!.replaceChildren(ok.content.cloneNode(true));
        } catch (ex) {
          err.innerHTML = errorBox(errorMessage(ex));
          err.classList.remove("hidden");
          btn.disabled = false;
          $("span", btn)!.textContent = "Envoyer le message";
        }
      });
    },
  };
};
export default page;
