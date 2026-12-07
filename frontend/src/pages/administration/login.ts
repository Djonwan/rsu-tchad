/* Connexion (login.html). */
import { $ } from "@/core/dom";
import { auth } from "@/core/data";
import { navigate, type Page } from "@/core/router";
import { setSeo } from "@/core/seo";
import { render } from "@/core/template";
import { errorBox } from "@/components/ui";
import { errorMessage } from "@/services/api";
import logoRsu from "@/assets/logo-rsu.png";
import logoInseed from "@/assets/logo-inseed.png";
import tpl from "./login.html?raw";

const page: Page = ({ query }) => {
  setSeo({ title: "Connexion", noindex: true });
  if (auth.user) { navigate("/administration", { replace: true }); return { html: "" }; }
  return {
    html: render(tpl, { logoRsu, logoInseed }),
    mount: (root) => {
      const pwd = $<HTMLInputElement>("#p", root)!;
      $("#show", root)!.addEventListener("click", () => (pwd.type = pwd.type === "password" ? "text" : "password"));
      $<HTMLFormElement>("#login", root)!.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = $<HTMLButtonElement>("#submit", root)!;
        const err = $("#err", root)!;
        btn.disabled = true; btn.textContent = "Connexion…"; err.classList.add("hidden");
        try {
          await auth.login($<HTMLInputElement>("#u", root)!.value.trim(), pwd.value);
          const next = query.get("suite");
          navigate(next && next.startsWith("/administration") ? next : "/administration", { replace: true });
        } catch (ex) {
          err.innerHTML = errorBox(errorMessage(ex));
          err.classList.remove("hidden");
          btn.disabled = false; btn.textContent = "Se connecter";
        }
      });
    },
  };
};
export default page;
