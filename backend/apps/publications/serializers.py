from rest_framework import serializers

from apps.core.serializers import ImageField, PublishableAdminMixin
from apps.core.utils import validate_pdf

from .models import Publication


class PdfField(serializers.FileField):
    def to_internal_value(self, data):
        if data in ("", None):
            return None
        validate_pdf(data)
        return super().to_internal_value(data)


class PublicationSerializer(serializers.ModelSerializer):
    category_label = serializers.CharField(source="get_category_display", read_only=True)
    download_url = serializers.SerializerMethodField()
    cover_src = serializers.SerializerMethodField()

    class Meta:
        model = Publication
        fields = ("id", "title", "slug", "category", "category_label", "description", "date",
                  "file_size", "pages", "download_url", "cover_src", "downloads")

    def get_download_url(self, obj):
        return f"/api/publications/{obj.slug}/download/" if obj.file else ""

    def get_cover_src(self, obj):
        return obj.cover.url if obj.cover else ""


class PublicationAdminSerializer(PublishableAdminMixin):
    file = PdfField(required=False, allow_null=True)
    cover = ImageField()
    category_label = serializers.CharField(source="get_category_display", read_only=True)
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = Publication
        fields = (
            "id", "title", "slug", "category", "category_label", "description", "date", "file", "file_url",
            "file_size", "pages", "cover", "downloads", "status", "status_label", "is_public", "publish_at",
            "seo_title", "seo_description", "created_at", "updated_at", "created_by", "updated_by",
        )
        read_only_fields = PublishableAdminMixin.COMMON_READONLY + ("file_size", "downloads")

    def get_file_url(self, obj):
        return obj.file.url if obj.file else ""
