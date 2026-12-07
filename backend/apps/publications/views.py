from django.db.models import F
from django.http import FileResponse, Http404
from rest_framework import viewsets
from rest_framework.decorators import action

from apps.core.views import PublishableAdminViewSet

from .models import Publication
from .serializers import PublicationAdminSerializer, PublicationSerializer


class PublicationPublicViewSet(viewsets.ReadOnlyModelViewSet):
    lookup_field = "slug"
    serializer_class = PublicationSerializer
    search_fields = ("title", "description")
    filterset_fields = ("category",)
    ordering_fields = ("date", "downloads")

    def get_queryset(self):
        return Publication.objects.public().exclude(file="")

    @action(detail=True, methods=["get"])
    def download(self, request, slug=None):
        obj = self.get_object()
        if not obj.file:
            raise Http404
        Publication.objects.filter(pk=obj.pk).update(downloads=F("downloads") + 1)
        return FileResponse(obj.file.open("rb"), as_attachment=True, filename=f"{obj.slug}.pdf",
                            content_type="application/pdf")


class PublicationAdminViewSet(PublishableAdminViewSet):
    queryset = Publication.objects.select_related("created_by", "updated_by")
    serializer_class = PublicationAdminSerializer
    search_fields = ("title", "description")
    filterset_fields = ("status", "category")
