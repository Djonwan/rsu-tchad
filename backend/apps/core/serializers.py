from rest_framework import serializers

from .utils import sanitize_html, validate_image


class SanitizedHTMLField(serializers.CharField):
    def to_internal_value(self, data):
        return sanitize_html(super().to_internal_value(data))


class ImageField(serializers.ImageField):
    def __init__(self, **kwargs):
        kwargs.setdefault("required", False)
        kwargs.setdefault("allow_null", True)
        super().__init__(**kwargs)

    def to_internal_value(self, data):
        if data in ("", None):
            return None
        validate_image(data)
        return super().to_internal_value(data)


class UserMiniSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    full_name = serializers.SerializerMethodField()

    def get_full_name(self, obj):
        return obj.get_full_name() or obj.get_username()


class PublishableAdminMixin(serializers.ModelSerializer):
    created_by = UserMiniSerializer(read_only=True)
    updated_by = UserMiniSerializer(read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    is_public = serializers.BooleanField(read_only=True)

    COMMON_READONLY = ("slug", "created_at", "updated_at", "created_by", "updated_by")


def media_src(obj, field="cover", external="cover_external"):
    f = getattr(obj, field, None)
    if f:
        try:
            return f.url
        except ValueError:
            pass
    return getattr(obj, external, "") or ""
