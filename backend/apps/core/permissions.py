from rest_framework.permissions import SAFE_METHODS, BasePermission

from apps.accounts.models import Role


def role_of(user):
    if not user or not user.is_authenticated or not user.is_active:
        return None
    if user.is_superuser:
        return Role.SUPERADMIN
    return user.role


class IsStaffMember(BasePermission):
    """Tout compte du back-office (super admin, chargé de communication, contributeur)."""

    message = "Accès réservé aux utilisateurs autorisés."

    def has_permission(self, request, view):
        return role_of(request.user) in (Role.SUPERADMIN, Role.COMMUNICATION, Role.CONTRIBUTOR)


class IsEditor(BasePermission):
    """Super admin et chargé de communication : publication, suppression, gestion complète."""

    message = "Seuls le chargé de communication et le super administrateur peuvent effectuer cette action."

    def has_permission(self, request, view):
        return role_of(request.user) in (Role.SUPERADMIN, Role.COMMUNICATION)


class IsSuperAdmin(BasePermission):
    message = "Action réservée au super administrateur."

    def has_permission(self, request, view):
        return role_of(request.user) == Role.SUPERADMIN


class ContentPermission(BasePermission):
    """
    Contributeur : lecture, création, modification de ses propres brouillons.
    Éditeurs : tout. La suppression est réservée aux éditeurs.
    """

    def has_permission(self, request, view):
        role = role_of(request.user)
        if role is None:
            return False
        if request.method == "DELETE":
            return role in (Role.SUPERADMIN, Role.COMMUNICATION)
        return True

    def has_object_permission(self, request, view, obj):
        role = role_of(request.user)
        if role in (Role.SUPERADMIN, Role.COMMUNICATION):
            return True
        if request.method in SAFE_METHODS:
            return True
        owner = getattr(obj, "created_by_id", None)
        status = getattr(obj, "status", "draft")
        return owner == request.user.id and status in ("draft", "pending")
