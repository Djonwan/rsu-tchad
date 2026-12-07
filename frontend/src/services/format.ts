const dateFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const shortFmt = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
const dtFmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" });

export const fmtDate = (s?: string | null) => (s ? dateFmt.format(new Date(s)) : "");
export const fmtShort = (s?: string | null) => (s ? shortFmt.format(new Date(s)) : "");
export const fmtDateTime = (s?: string | null) => (s ? dtFmt.format(new Date(s)) : "");

export function fmtSize(bytes: number) {
  if (!bytes) return "";
  const mb = bytes / 1024 / 1024;
  return mb >= 1 ? `${mb.toFixed(1).replace(".", ",")} Mo` : `${Math.max(1, Math.round(bytes / 1024))} Ko`;
}

export function stripHtml(html: string) {
  const d = document.createElement("div");
  d.innerHTML = html;
  return d.textContent || "";
}

/** Convertit une date ISO en valeur pour <input type="datetime-local">. */
export function toLocalInput(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
