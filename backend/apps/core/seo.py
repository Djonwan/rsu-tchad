"""Référencement : sitemap XML, robots.txt et pages de partage Open Graph."""
from django.conf import settings
from django.http import Http404, HttpResponse
from django.shortcuts import render
from django.utils.html import strip_tags

from apps.activities.models import Activity
from apps.articles.models import Article
from apps.core.serializers import media_src
from apps.publications.models import Publication

STATIC_PATHS = [
    ("/", "daily", "1.0"), ("/a-propos", "monthly", "0.8"), ("/objectifs", "monthly", "0.8"),
    ("/activites", "weekly", "0.8"), ("/actualites", "daily", "0.9"), ("/publications", "weekly", "0.8"),
    ("/partenaires", "monthly", "0.6"), ("/mot-du-directeur", "yearly", "0.6"), ("/galerie", "weekly", "0.6"), ("/faq", "monthly", "0.6"),
    ("/contact", "yearly", "0.5"),
]


def sitemap(request):
    base = settings.SITE_URL
    urls = [(f"{base}{p}", None, f, pr) for p, f, pr in STATIC_PATHS]
    urls += [(f"{base}/actualites/{a.slug}", a.updated_at, "monthly", "0.7") for a in Article.objects.public()]
    urls += [(f"{base}/activites/{a.slug}", a.updated_at, "monthly", "0.6") for a in Activity.objects.public()]
    urls += [(f"{base}/publications#{p.slug}", p.updated_at, "yearly", "0.5") for p in Publication.objects.public()]
    body = ['<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, mod, freq, prio in urls:
        body.append("<url>")
        body.append(f"<loc>{loc}</loc>")
        if mod:
            body.append(f"<lastmod>{mod:%Y-%m-%d}</lastmod>")
        body.append(f"<changefreq>{freq}</changefreq><priority>{prio}</priority></url>")
    body.append("</urlset>")
    return HttpResponse("\n".join(body), content_type="application/xml")


def robots(request):
    txt = "\n".join([
        "User-agent: *",
        "Allow: /",
        "Disallow: /administration",
        "Disallow: /api/admin/",
        "Disallow: /django-admin/",
        f"Sitemap: {settings.SITE_URL}/sitemap.xml",
        "",
    ])
    return HttpResponse(txt, content_type="text/plain")


def share_article(request, slug):
    """
    Page légère lue par Facebook, WhatsApp, LinkedIn, X… pour afficher un aperçu riche,
    puis redirection immédiate du visiteur vers l'article.
    """
    article = Article.objects.public().filter(slug=slug).first()
    if not article:
        raise Http404
    img = media_src(article)
    if img and img.startswith("/"):
        img = settings.SITE_URL + img
    ctx = {
        "title": article.seo_title or article.title,
        "description": article.seo_description or strip_tags(article.excerpt)[:200],
        "image": img,
        "url": f"{settings.SITE_URL}/actualites/{article.slug}",
        "published": article.publish_at,
    }
    return render(request, "share.html", ctx)
