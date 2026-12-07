/* Tableau de bord (dashboard.html). */
import { auth, get } from "@/core/data";
import { I, icon } from "@/core/icons";
import type { Page } from "@/core/router";
import { render } from "@/core/template";
import tpl from "./dashboard.html?raw";

interface Dash {
  counts: Record<string, number>;
  visits: { total_views: number; last30_views: number; daily: { date: string; views: number }[]; top_pages: { path: string; v: number }[] };
  pending: { id: number; title: string; updated_at: string }[];
  recent_activity: { user: string; action: string; model: string; object: string; at: string }[];
}
const TONES = { royal: "bg-royal-50 text-royal", sun: "bg-soleil-100 text-nuit", red: "bg-red-50 text-brique" };
const day = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
const n = (v: number) => v.toLocaleString("fr-FR");

const page: Page = async () => {
  const d = await get<Dash>("/admin/dashboard/", false);
  const c = d.counts;
  const max = Math.max(1, ...d.visits.daily.map((x) => x.views));
  const u = auth.user!;
  const stat = (label: string, value: number | string, ic: string, href = "", tone: keyof typeof TONES = "royal", sub = "") => ({ label, value, icon: ic, href, tone: TONES[tone], sub });
  return {
    html: render(tpl, {
      header: { title: `Bonjour ${u.first_name || u.username}`, subtitle: "Vue d'ensemble du portail institutionnel" },
      actions: `<a href="/administration/actualites/nouveau" class="btn-primary">${icon(I.Plus)} Nouvelle actualité</a>
                <a href="/administration/activites/nouveau" class="btn-outline">${icon(I.Plus)} Nouvelle activité</a>`,
      stats: [
        stat("Articles publiés", c.articles_published, "Newspaper", "/administration/actualites?status=published", "royal", c.articles_scheduled ? `dont ${c.articles_scheduled} programmé(s)` : ""),
        stat("Articles en brouillon", c.articles_draft, "PenLine", "/administration/actualites?status=draft", "sun"),
        stat("En attente de validation", c.articles_pending, "Clock", "/administration/actualites?status=pending", "sun"),
        stat("Documents publiés", c.documents, "FileText", "/administration/publications", "royal", `${c.documents_total} au total`),
        stat("Activités publiées", c.activities, "Activity", "/administration/activites"),
        stat("Photographies", c.photos, "Images", "/administration/galerie", "royal", `${c.albums} album(s)`),
        stat("Messages non traités", c.messages_new, "Mail", auth.isEditor ? "/administration/messages" : "", c.messages_new ? "red" : "royal", `${c.messages_total} reçus au total`),
        stat("Pages vues (30 jours)", n(d.visits.last30_views), "Eye", "", "royal", `${n(d.visits.total_views)} depuis la mise en ligne`),
      ],
      chart: d.visits.daily.map((x) => ({ day: day(x.date), views: x.views, height: Math.max(2, Math.round((x.views / max) * 168)) })),
      firstDay: d.visits.daily[0] ? day(d.visits.daily[0].date) : "",
      topPages: d.visits.top_pages,
      pending: d.pending,
      recent: d.recent_activity.map((r) => ({ ...r, user: r.user || "Système", action: r.action.toLowerCase() })),
    }),
  };
};
export default page;
