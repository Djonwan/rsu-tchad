from rest_framework import mixins, serializers, viewsets

from apps.core.permissions import IsStaffMember, IsSuperAdmin

from .models import AuditLog


class AuditLogSerializer(serializers.ModelSerializer):
    action_label = serializers.CharField(source="get_action_display", read_only=True)

    class Meta:
        model = AuditLog
        fields = ("id", "username", "action", "action_label", "model", "object_id", "object_repr", "changes",
                  "created_at")


class AuditLogViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    permission_classes = [IsStaffMember, IsSuperAdmin]
    queryset = AuditLog.objects.all()
    serializer_class = AuditLogSerializer
    filterset_fields = ("action", "model", "username")
    search_fields = ("object_repr", "username", "model")
