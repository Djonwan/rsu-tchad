from django.utils import timezone
from rest_framework import mixins, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from apps.audit.models import AuditLog
from apps.audit.service import log
from apps.core.permissions import IsEditor, IsStaffMember
from apps.core.utils import client_ip, hash_ip

from .models import ContactMessage


class ContactCreateSerializer(serializers.ModelSerializer):
    website = serializers.CharField(required=False, allow_blank=True, write_only=True)  # pot de miel anti-robot

    class Meta:
        model = ContactMessage
        fields = ("name", "email", "phone", "organisation", "subject", "message", "consent", "website")

    def validate_consent(self, v):
        if not v:
            raise serializers.ValidationError("Votre accord est nécessaire pour traiter votre demande.")
        return v

    def validate_message(self, v):
        if len(v.strip()) < 20:
            raise serializers.ValidationError("Merci de détailler votre message (20 caractères minimum).")
        return v.strip()


class ContactAdminSerializer(serializers.ModelSerializer):
    subject_label = serializers.CharField(source="get_subject_display", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    processed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = ContactMessage
        fields = ("id", "name", "email", "phone", "organisation", "subject", "subject_label", "message",
                  "status", "status_label", "internal_note", "processed_by_name", "processed_at", "created_at")
        read_only_fields = ("name", "email", "phone", "organisation", "subject", "message", "processed_at",
                            "created_at")

    def get_processed_by_name(self, obj):
        return obj.processed_by.get_full_name() if obj.processed_by else ""


class ContactCreateViewSet(mixins.CreateModelMixin, viewsets.GenericViewSet):
    serializer_class = ContactCreateSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "contact"

    def create(self, request, *args, **kwargs):
        s = self.get_serializer(data=request.data)
        s.is_valid(raise_exception=True)
        if s.validated_data.pop("website", ""):
            # Soumission robotisée : on répond normalement sans rien enregistrer.
            return Response({"detail": "Message envoyé."}, status=status.HTTP_201_CREATED)
        s.save(ip_hash=hash_ip(client_ip(request)))
        return Response(
            {"detail": "Votre message a bien été transmis. L'équipe du RSU vous répondra dans les meilleurs délais."},
            status=status.HTTP_201_CREATED,
        )


class ContactAdminViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin,
                          mixins.DestroyModelMixin, viewsets.GenericViewSet):
    permission_classes = [IsStaffMember, IsEditor]
    queryset = ContactMessage.objects.select_related("processed_by")
    serializer_class = ContactAdminSerializer
    filterset_fields = ("status", "subject")
    search_fields = ("name", "email", "organisation", "message")

    def perform_update(self, serializer):
        new = serializer.validated_data.get("status")
        kw = {}
        if new == ContactMessage.Status.PROCESSED and serializer.instance.status != new:
            kw = {"processed_by": self.request.user, "processed_at": timezone.now()}
        obj = serializer.save(**kw)
        log(self.request, AuditLog.Action.UPDATE, obj, {"statut": obj.status})

    def perform_destroy(self, instance):
        log(self.request, AuditLog.Action.DELETE, instance)
        instance.delete()

    @action(detail=False, methods=["post"])
    def purge(self, request):
        """Supprime les messages archivés plus anciens que la durée de conservation (par défaut 24 mois)."""
        months = int(request.data.get("months", 24))
        limit = timezone.now() - timezone.timedelta(days=30 * months)
        qs = ContactMessage.objects.filter(status=ContactMessage.Status.ARCHIVED, created_at__lt=limit)
        n = qs.count()
        qs.delete()
        log(request, AuditLog.Action.DELETE, None, {"purge_messages_archives": n, "mois": months})
        return Response({"deleted": n})
