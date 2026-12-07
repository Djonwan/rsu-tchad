from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from apps.accounts import views as accounts
from apps.activities import views as activities
from apps.articles import views as articles
from apps.audit import views as audit
from apps.contacts import views as contacts
from apps.core import seo
from apps.media import views as gallery
from apps.pages import views as pages
from apps.partners import views as partners
from apps.publications import views as publications

admin.site.site_header = "RSU Tchad — Administration technique"
admin.site.site_title = "RSU Tchad"

public = DefaultRouter(trailing_slash=True)
public.register("articles", articles.ArticlePublicViewSet, basename="articles")
public.register("categories", articles.CategoryPublicViewSet, basename="categories")
public.register("pages", pages.PagePublicViewSet, basename="pages")
public.register("activities", activities.ActivityPublicViewSet, basename="activities")
public.register("publications", publications.PublicationPublicViewSet, basename="publications")
public.register("partners", partners.PartnerPublicViewSet, basename="partners")
public.register("gallery", gallery.GalleryPublicViewSet, basename="gallery")
public.register("faqs", pages.FAQPublicViewSet, basename="faqs")
public.register("contacts", contacts.ContactCreateViewSet, basename="contacts")

adm = DefaultRouter(trailing_slash=True)
adm.register("articles", articles.ArticleAdminViewSet, basename="admin-articles")
adm.register("categories", articles.CategoryAdminViewSet, basename="admin-categories")
adm.register("pages", pages.PageAdminViewSet, basename="admin-pages")
adm.register("activities", activities.ActivityAdminViewSet, basename="admin-activities")
adm.register("activity-photos", activities.ActivityPhotoAdminViewSet, basename="admin-activity-photos")
adm.register("publications", publications.PublicationAdminViewSet, basename="admin-publications")
adm.register("partners", partners.PartnerAdminViewSet, basename="admin-partners")
adm.register("albums", gallery.AlbumAdminViewSet, basename="admin-albums")
adm.register("media", gallery.MediaItemAdminViewSet, basename="admin-media")
adm.register("contacts", contacts.ContactAdminViewSet, basename="admin-contacts")
adm.register("faqs", pages.FAQAdminViewSet, basename="admin-faqs")
adm.register("key-figures", pages.KeyFigureAdminViewSet, basename="admin-key-figures")
adm.register("users", accounts.UserAdminViewSet, basename="admin-users")
adm.register("audit-logs", audit.AuditLogViewSet, basename="admin-audit")

urlpatterns = [
    path("api/auth/login/", accounts.LoginView.as_view()),
    path("api/auth/refresh/", TokenRefreshView.as_view()),
    path("api/auth/logout/", accounts.LogoutView.as_view()),
    path("api/auth/me/", accounts.MeView.as_view()),
    path("api/auth/change-password/", accounts.ChangePasswordView.as_view()),
    path("api/home/", pages.home),
    path("api/settings/", pages.site_settings),
    path("api/track/", pages.track),
    path("api/admin/dashboard/", pages.DashboardView.as_view()),
    path("api/admin/settings/", pages.SiteSettingsAdminView.as_view()),
    path("api/admin/uploads/", pages.EditorUploadView.as_view()),
    path("api/admin/", include(adm.urls)),
    path("api/", include(public.urls)),
    path("sitemap.xml", seo.sitemap),
    path("robots.txt", seo.robots),
    path("partage/actualites/<slug:slug>/", seo.share_article, name="share-article"),
    path("django-admin/", admin.site.urls),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
