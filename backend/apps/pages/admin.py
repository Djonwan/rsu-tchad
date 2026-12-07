from django.contrib import admin

from .models import FAQ, KeyFigure, Page, PageRevision, SiteSettings

for m in (Page, PageRevision, FAQ, KeyFigure, SiteSettings):
    admin.site.register(m)
