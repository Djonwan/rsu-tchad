from datetime import timedelta

from django.db.models import F, Sum
from django.utils import timezone
from rest_framework import mixins, viewsets
from rest_framework.decorators import action, api_view, permission_classes, throttle_classes
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.activities.models import Activity
from apps.activities.serializers import ActivityListSerializer
from apps.articles.models import Article
from apps.articles.serializers import ArticleListSerializer
from apps.audit.models import AuditLog
from apps.audit.service import diff, log, snapshot
from apps.contacts.models import ContactMessage
from apps.core.models import Status
from apps.core.permissions import IsEditor, IsStaffMember
from apps.core.utils import validate_image
from apps.core.views import AuditedModelViewSet
from apps.media.models import Album, MediaItem
from apps.partners.models import Partner
from apps.partners.views import PartnerSerializer
from apps.publications.models import Publication

from .models import FAQ, KeyFigure, Page, PageRevision, SiteSettings, VisitStat
from .serializers import (
    FAQSerializer, KeyFigureSerializer, PageRevisionSerializer, PageSerializer, SiteSettingsSerializer,
)


# ---------------------------------------------------------------- Public
class PagePublicViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Page.objects.all()
    serializer_class = PageSerializer
    lookup_field = "slug"
    pagination_class = None


class FAQPublicViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    queryset = FAQ.objects.filter(is_published=True)
    serializer_class = FAQSerializer
    pagination_class = None
    search_fields = ("question", "answer")


@api_view(["GET"])
@permission_classes([AllowAny])
def site_settings(request):
    s = SiteSettings.load()
    data = SiteSettingsSerializer(s).data
    data["key_figures"] = KeyFigureSerializer(KeyFigure.objects.filter(is_published=True), many=True).data
    return Response(data)


@api_view(["GET"])
@permission_classes([AllowAny])
def home(request):
    """Agrège en un seul appel les contenus de la page d'accueil."""
    page = Page.objects.filter(slug="accueil").first()
    articles = Article.objects.public().select_related("category")
    return Response({
        "page": PageSerializer(page).data if page else None,
        "news": ArticleListSerializer(articles[:4], many=True).data,
        "activities": ActivityListSerializer(Activity.objects.public()[:3], many=True).data,
        "partners": PartnerSerializer(Partner.objects.filter(is_active=True), many=True).data,
        "key_figures": KeyFigureSerializer(KeyFigure.objects.filter(is_published=True), many=True).data,
    })


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([ScopedRateThrottle])
def track(request):
    """Mesure d'audience anonyme : aucune adresse IP ni cookie n'est enregistré."""
    path = str(request.data.get("path", "/"))[:200]
    if path.startswith("/administration"):
        return Response(status=204)
    stat, _ = VisitStat.objects.get_or_create(date=timezone.localdate(), path=path)
    VisitStat.objects.filter(pk=stat.pk).update(
        views=F("views") + 1, sessions=F("sessions") + (1 if request.data.get("new_session") else 0)
    )
    return Response(status=204)


track.cls.throttle_scope = "track"


# ---------------------------------------------------------------- Administration
class PageAdminViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin,
                       viewsets.GenericViewSet):
    permission_classes = [IsStaffMember, IsEditor]
    queryset = Page.objects.select_related("updated_by")
    serializer_class = PageSerializer
    lookup_field = "slug"
    pagination_class = None

    def perform_update(self, serializer):
        before = snapshot(serializer.instance)
        PageRevision.objects.create(page=serializer.instance, data=before, edited_by=self.request.user)
        obj = serializer.save(updated_by=self.request.user)
        log(self.request, AuditLog.Action.UPDATE, obj, diff(before, snapshot(obj)))

    @action(detail=True, methods=["get"])
    def revisions(self, request, slug=None):
        page = self.get_object()
        return Response(PageRevisionSerializer(page.revisions.all()[:30], many=True).data)

    @action(detail=True, methods=["post"], url_path=r"revisions/(?P<rev_id>\d+)/restore")
    def restore(self, request, slug=None, rev_id=None):
        page = self.get_object()
        rev = page.revisions.filter(pk=rev_id).first()
        if not rev:
            raise ValidationError("Révision introuvable.")
        PageRevision.objects.create(page=page, data=snapshot(page), edited_by=request.user)
        for f in ("title", "subtitle", "content", "sections", "hero_external", "seo_title", "seo_description"):
            if f in rev.data:
                setattr(page, f, rev.data[f])
        page.updated_by = request.user
        page.save()
        log(request, AuditLog.Action.UPDATE, page, {"restauration_revision": rev.pk})
        return Response(PageSerializer(page).data)


class FAQAdminViewSet(AuditedModelViewSet):
    queryset = FAQ.objects.all()
    serializer_class = FAQSerializer
    pagination_class = None


class KeyFigureAdminViewSet(AuditedModelViewSet):
    queryset = KeyFigure.objects.all()
    serializer_class = KeyFigureSerializer
    pagination_class = None


class SiteSettingsAdminView(APIView):
    permission_classes = [IsStaffMember, IsEditor]

    def get(self, request):
        return Response(SiteSettingsSerializer(SiteSettings.load()).data)

    def patch(self, request):
        obj = SiteSettings.load()
        before = snapshot(obj)
        s = SiteSettingsSerializer(obj, data=request.data, partial=True)
        s.is_valid(raise_exception=True)
        s.save()
        log(request, AuditLog.Action.UPDATE, obj, diff(before, snapshot(obj)))
        return Response(s.data)


class EditorUploadView(APIView):
    """Téléversement d'images insérées dans l'éditeur de texte riche."""

    permission_classes = [IsStaffMember]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        from django.core.files.storage import default_storage
        from django.utils.text import get_valid_filename

        f = request.FILES.get("file")
        if not f:
            raise ValidationError("Aucun fichier reçu.")
        try:
            validate_image(f)
        except Exception as e:  # noqa: BLE001
            raise ValidationError(getattr(e, "messages", [str(e)]))
        path = default_storage.save(
            f"editeur/{timezone.now():%Y/%m}/{get_valid_filename(f.name)}", f
        )
        return Response({"url": default_storage.url(path)}, status=201)


class DashboardView(APIView):
    permission_classes = [IsStaffMember]

    def get(self, request):
        today = timezone.localdate()
        start = today - timedelta(days=29)
        stats = VisitStat.objects.filter(date__gte=start)
        daily = {d: {"views": 0, "sessions": 0} for d in (start + timedelta(days=i) for i in range(30))}
        for row in stats.values("date").annotate(v=Sum("views"), s=Sum("sessions")):
            daily[row["date"]] = {"views": row["v"], "sessions": row["s"]}
        top = (stats.values("path").annotate(v=Sum("views")).order_by("-v")[:6])
        totals = VisitStat.objects.aggregate(v=Sum("views"), s=Sum("sessions"))
        recent_pending = Article.objects.filter(status=Status.PENDING).order_by("-updated_at")[:5]
        return Response({
            "counts": {
                "articles_published": Article.objects.filter(status=Status.PUBLISHED).count(),
                "articles_draft": Article.objects.filter(status=Status.DRAFT).count(),
                "articles_pending": Article.objects.filter(status=Status.PENDING).count(),
                "articles_scheduled": Article.objects.filter(status=Status.PUBLISHED, publish_at__gt=timezone.now()).count(),
                "documents": Publication.objects.filter(status=Status.PUBLISHED).count(),
                "documents_total": Publication.objects.count(),
                "activities": Activity.objects.filter(status=Status.PUBLISHED).count(),
                "photos": MediaItem.objects.filter(kind="photo").count(),
                "albums": Album.objects.count(),
                "messages_new": ContactMessage.objects.filter(status=ContactMessage.Status.NEW).count(),
                "messages_total": ContactMessage.objects.count(),
                "partners": Partner.objects.filter(is_active=True).count(),
            },
            "visits": {
                "total_views": totals["v"] or 0,
                "total_sessions": totals["s"] or 0,
                "last30_views": sum(d["views"] for d in daily.values()),
                "daily": [{"date": d.isoformat(), **v} for d, v in daily.items()],
                "top_pages": list(top),
            },
            "pending": [{"id": a.id, "title": a.title, "updated_at": a.updated_at} for a in recent_pending],
            "recent_activity": [
                {"user": l.username, "action": l.get_action_display(), "model": l.model,
                 "object": l.object_repr, "at": l.created_at}
                for l in AuditLog.objects.exclude(action__in=["login", "login_failed", "logout"])[:8]
            ],
        })
