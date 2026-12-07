from django.db import transaction
from rest_framework import mixins, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.core.serializers import ImageField
from apps.core.views import AuditedModelViewSet

from .models import Partner


class PartnerSerializer(serializers.ModelSerializer):
    logo = ImageField()
    kind_label = serializers.CharField(source="get_kind_display", read_only=True)

    class Meta:
        model = Partner
        fields = ("id", "name", "acronym", "kind", "kind_label", "logo", "description", "role",
                  "website", "order", "is_active")


class PartnerPublicViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    serializer_class = PartnerSerializer
    pagination_class = None
    filterset_fields = ("kind",)

    def get_queryset(self):
        return Partner.objects.filter(is_active=True)


class PartnerAdminViewSet(AuditedModelViewSet):
    queryset = Partner.objects.all()
    serializer_class = PartnerSerializer
    pagination_class = None
    search_fields = ("name", "acronym")

    @action(detail=False, methods=["post"])
    def reorder(self, request):
        """Corps attendu : {"ids": [3, 1, 2]} dans l'ordre d'affichage souhaité."""
        ids = request.data.get("ids", [])
        with transaction.atomic():
            for i, pk in enumerate(ids):
                Partner.objects.filter(pk=pk).update(order=i)
        return Response(PartnerSerializer(Partner.objects.all(), many=True).data)
