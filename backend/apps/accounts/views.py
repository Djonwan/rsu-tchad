from django.contrib.auth import authenticate, password_validation
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import AuthenticationFailed, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from apps.audit.models import AuditLog
from apps.audit.service import log
from apps.core.permissions import IsStaffMember, IsSuperAdmin
from apps.core.views import AuditedModelViewSet

from .models import User


class MeSerializer(serializers.ModelSerializer):
    role_label = serializers.CharField(source="get_role_display", read_only=True)
    full_name = serializers.CharField(source="get_full_name", read_only=True)

    class Meta:
        model = User
        fields = ("id", "username", "email", "first_name", "last_name", "full_name", "role", "role_label",
                  "job_title", "must_change_password", "last_login")


class UserAdminSerializer(MeSerializer):
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta(MeSerializer.Meta):
        fields = MeSerializer.Meta.fields + ("is_active", "password", "date_joined", "locked_until")
        read_only_fields = ("last_login", "date_joined", "locked_until")

    def validate(self, attrs):
        pwd = attrs.get("password")
        if not self.instance and not pwd:
            raise ValidationError({"password": "Un mot de passe initial est requis."})
        if pwd:
            try:
                password_validation.validate_password(pwd, self.instance)
            except DjangoValidationError as e:
                raise ValidationError({"password": list(e.messages)})
        return attrs

    def create(self, data):
        pwd = data.pop("password")
        user = User(**data, must_change_password=True)
        user.set_password(pwd)
        user.save()
        return user

    def update(self, instance, data):
        pwd = data.pop("password", None)
        for k, v in data.items():
            setattr(instance, k, v)
        if pwd:
            instance.set_password(pwd)
            instance.must_change_password = True
        instance.save()
        return instance


class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request):
        ident = (request.data.get("username") or "").strip()
        password = request.data.get("password") or ""
        user = User.objects.filter(email__iexact=ident).first() if "@" in ident else User.objects.filter(
            username__iexact=ident).first()
        if user and user.is_locked:
            raise AuthenticationFailed(
                "Compte temporairement verrouillé après plusieurs échecs. Réessayez dans quelques minutes."
            )
        auth = authenticate(request, username=user.username if user else ident, password=password)
        if not auth:
            if user:
                user.register_failure()
            log(request, AuditLog.Action.LOGIN_FAILED, None, username=ident[:150])
            raise AuthenticationFailed("Identifiant ou mot de passe incorrect.")
        auth.reset_failures()
        refresh = RefreshToken.for_user(auth)
        refresh["role"] = auth.role
        request.user = auth
        log(request, AuditLog.Action.LOGIN, auth)
        from django.contrib.auth.models import update_last_login
        update_last_login(None, auth)
        return Response({"access": str(refresh.access_token), "refresh": str(refresh),
                         "user": MeSerializer(auth).data})


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            RefreshToken(request.data.get("refresh")).blacklist()
        except (TokenError, TypeError):
            pass
        log(request, AuditLog.Action.LOGOUT, request.user)
        return Response(status=status.HTTP_205_RESET_CONTENT)


class MeView(APIView):
    permission_classes = [IsStaffMember]

    def get(self, request):
        return Response(MeSerializer(request.user).data)


class ChangePasswordView(APIView):
    permission_classes = [IsStaffMember]

    def post(self, request):
        user = request.user
        if not user.check_password(request.data.get("current_password", "")):
            raise ValidationError({"current_password": "Mot de passe actuel incorrect."})
        new = request.data.get("new_password", "")
        try:
            password_validation.validate_password(new, user)
        except DjangoValidationError as e:
            raise ValidationError({"new_password": list(e.messages)})
        user.set_password(new)
        user.must_change_password = False
        user.save()
        log(request, AuditLog.Action.PASSWORD, user)
        return Response({"detail": "Mot de passe modifié."})


class UserAdminViewSet(AuditedModelViewSet):
    permission_classes = [IsStaffMember, IsSuperAdmin]
    queryset = User.objects.all()
    serializer_class = UserAdminSerializer
    search_fields = ("username", "email", "first_name", "last_name")
    filterset_fields = ("role", "is_active")
    pagination_class = None

    def perform_destroy(self, instance):
        if instance == self.request.user:
            raise ValidationError("Vous ne pouvez pas supprimer votre propre compte.")
        super().perform_destroy(instance)

    @action(detail=True, methods=["post"])
    def unlock(self, request, pk=None):
        u = self.get_object()
        u.reset_failures()
        return Response(UserAdminSerializer(u).data)
