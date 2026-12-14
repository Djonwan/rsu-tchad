/* Page « Mot du Directeur » (directeur.html).
   Le contenu (texte, nom, fonction, photo) se modifie dans Administration › Paramètres › Mot du Directeur. */
import { getSettings } from "@/core/data";
import type { Page } from "@/core/router";
import { setSeo } from "@/core/seo";
import { render } from "@/core/template";
import { crumbs } from "@/components/ui";
import { stripHtml } from "@/services/format";
import tpl from "./directeur.html?raw";

/** Initiales affichées quand aucune photo n'est disponible (ex. « Mahamat Ali » → « MA »). */
const initials = (name: string) =>
  name.split(/\s+/).filter((w) => /^[A-Za-zÀ-ÿ]/.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

const page: Page = async () => {
  const s = await getSettings();
  const text = s?.message_text ?? "";
  const author = s?.message_author ?? "";
  const role = s?.message_role ?? "";
  const plain = stripHtml(text);
  setSeo({
    title: "Mot du Directeur",
    description: plain ? plain.slice(0, 160) : "Le mot du Directeur du Registre Social Unifié du Tchad.",
    image: s?.message_photo ?? undefined,
  });
  return {
    html: render(tpl, {
      page: { title: "Mot du Directeur", subtitle: "La vision et l'engagement de la direction du Registre Social Unifié du Tchad." },
      crumbs: crumbs({ label: "Le RSU", to: "/a-propos" }, { label: "Mot du Directeur" }),
      hasText: !!plain, text, author, role,
      photo: s?.message_photo ?? "",
      initials: initials(author) || "RSU",
      emptyTitle: "Le mot du Directeur sera bientôt disponible",
      emptyText: "Ce message est en cours de préparation. Revenez prochainement.",
    }),
  };
};
export default page;
