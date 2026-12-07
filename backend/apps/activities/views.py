from rest_framework import viewsets

from apps.core.permissions import ContentPermission, IsStaffMember
from apps.core.views import AuditedModelViewSet, PublishableAdminViewSet

from .models import Activity, ActivityPhoto
from .serializers import (
    ActivityAdminSerializer, ActivityDetailSerializer, ActivityListSerializer, ActivityPhotoSerializer,
)


class ActivityPublicViewSet(viewsets.ReadOnlyModelViewSet):
    lookup_field = "slug"
    search_fields = ("title", "summary", "location", "province")
    filterset_fields = ("kind", "province")
    ordering_fields = ("date",)

    def get_queryset(self):
        return Activity.objects.public().prefetch_related("photos")

    def get_serializer_class(self):
        return ActivityDetailSerializer if self.action == "retrieve" else ActivityListSerializer


class ActivityAdminViewSet(PublishableAdminViewSet):
    queryset = Activity.objects.prefetch_related("photos").select_related("created_by", "updated_by")
    serializer_class = ActivityAdminSerializer
    search_fields = ("title", "location", "province")
    filterset_fields = ("status", "kind")


class ActivityPhotoAdminViewSet(AuditedModelViewSet):
    permission_classes = [IsStaffMember, ContentPermission]
    queryset = ActivityPhoto.objects.all()
    serializer_class = ActivityPhotoSerializer
    filterset_fields = ("activity",)
    pagination_class = None
