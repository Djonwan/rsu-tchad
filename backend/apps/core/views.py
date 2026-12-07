from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from apps.accounts.models import Role
from apps.audit.models import AuditLog
from apps.audit.service import diff, log, snapshot

from .models import Status
from .permissions import ContentPermission, IsEditor, IsStaffMember, role_of


class AuditedModelViewSet(viewsets.ModelViewSet):
    """ViewSet d'administration : journalise créations, modifications et suppressions."""

    permission_classes = [IsStaffMember, IsEditor]

    def _stamp(self, serializer, creating):
        model = serializer.Meta.model
        names = {f.name for f in model._meta.fields}
        kwargs = {}
        if "updated_by" in names:
            kwargs["updated_by"] = self.request.user
        if creating and "created_by" in names:
            kwargs["created_by"] = self.request.user
        return kwargs

    def perform_create(self, serializer):
        obj = serializer.save(**self._stamp(serializer, True))
        log(self.request, AuditLog.Action.CREATE, obj)

    def perform_update(self, serializer):
        before = snapshot(serializer.instance)
        obj = serializer.save(**self._stamp(serializer, False))
        log(self.request, AuditLog.Action.UPDATE, obj, diff(before, snapshot(obj)))

    def perform_destroy(self, instance):
        log(self.request, AuditLog.Action.DELETE, instance)
        instance.delete()


class PublishableAdminViewSet(AuditedModelViewSet):
    """Circuit éditorial : brouillon → soumission → publication (immédiate ou programmée) → dépublication."""

    permission_classes = [IsStaffMember, ContentPermission]
    search_fields = ("title",)
    ordering_fields = ("publish_at", "created_at", "title", "updated_at")
    filterset_fields = ("status",)

    def get_queryset(self):
        qs = super().get_queryset()
        if role_of(self.request.user) == Role.CONTRIBUTOR and self.request.query_params.get("mine"):
            qs = qs.filter(created_by=self.request.user)
        return qs

    def _guard_status(self, serializer):
        """Un contributeur ne peut pas publier : son statut est limité à brouillon / en attente."""
        if role_of(self.request.user) == Role.CONTRIBUTOR:
            st = serializer.validated_data.get("status")
            if st and st not in (Status.DRAFT, Status.PENDING):
                raise PermissionDenied("Vous pouvez enregistrer un brouillon ou soumettre à validation, pas publier.")

    def perform_create(self, serializer):
        self._guard_status(serializer)
        super().perform_create(serializer)

    def perform_update(self, serializer):
        self._guard_status(serializer)
        super().perform_update(serializer)

    def _transition(self, request, new_status, action_name, editor_only=True):
        obj = self.get_object()
        if editor_only and role_of(request.user) not in (Role.SUPERADMIN, Role.COMMUNICATION):
            raise PermissionDenied("Action réservée au chargé de communication.")
        if new_status == Status.PUBLISHED:
            errors = obj.publication_errors() if hasattr(obj, "publication_errors") else []
            if errors:
                raise ValidationError({"detail": " ".join(errors)})
            if request.data.get("publish_at"):
                when = parse_datetime(str(request.data["publish_at"]))
                if not when:
                    raise ValidationError({"publish_at": "Date de publication invalide."})
                obj.publish_at = when if timezone.is_aware(when) else timezone.make_aware(when)
            elif obj.status != Status.PUBLISHED and obj.publish_at < timezone.now():
                obj.publish_at = timezone.now()
        old = obj.status
        obj.status = new_status
        obj.updated_by = request.user
        obj.save()
        log(request, action_name, obj, {"statut": {"avant": old, "après": new_status}})
        return Response(self.get_serializer(obj).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"])
    def submit(self, request, pk=None):
        return self._transition(request, Status.PENDING, AuditLog.Action.SUBMIT, editor_only=False)

    @action(detail=True, methods=["post"])
    def publish(self, request, pk=None):
        return self._transition(request, Status.PUBLISHED, AuditLog.Action.PUBLISH)

    @action(detail=True, methods=["post"])
    def unpublish(self, request, pk=None):
        return self._transition(request, Status.UNPUBLISHED, AuditLog.Action.UNPUBLISH)
