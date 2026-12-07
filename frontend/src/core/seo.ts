/** Métadonnées SEO et Open Graph mises à jour à chaque changement de page. */
const SITE = "RSU Tchad";
const DEFAULT_DESC =
  "Portail officiel du Registre Social Unifié du Tchad (INSEED) : missions, activités, actualités, publications et partenaires.";

function meta(attr: "name" | "property", key: string, content: string) {
  let m = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!m) {
    m = document.createElement("meta");
    m.setAttribute(attr, key);
    document.head.appendChild(m);
  }
  m.content = content;
}

export function setSeo(o: { title?: string; description?: string; image?: string; type?: string; noindex?: boolean; jsonLd?: object } = {}) {
  const origin = location.origin;
  const full = o.title ? `${o.title} | ${SITE}` : `Registre Social Unifié du Tchad | ${SITE}`;
  const desc = (o.description || DEFAULT_DESC).slice(0, 170);
  const img = o.image ? (o.image.startsWith("http") ? o.image : origin + o.image) : `${origin}/og-default.png`;
  document.title = full;
  meta("name", "description", desc);
  meta("property", "og:title", full);
  meta("property", "og:description", desc);
  meta("property", "og:type", o.type || "website");
  meta("property", "og:url", origin + location.pathname);
  meta("property", "og:image", img);
  meta("property", "og:locale", "fr_FR");
  meta("name", "twitter:card", "summary_large_image");
  meta("name", "robots", o.noindex ? "noindex,nofollow" : "index,follow");
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "canonical";
    document.head.appendChild(link);
  }
  link.href = origin + location.pathname;
  document.getElementById("jsonld")?.remove();
  if (o.jsonLd) {
    const s = document.createElement("script");
    s.type = "application/ld+json";
    s.id = "jsonld";
    s.textContent = JSON.stringify(o.jsonLd);
    document.head.appendChild(s);
  }
}
