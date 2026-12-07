from rest_framework import serializers

from apps.core.serializers import ImageField, SanitizedHTMLField, media_src
from apps.core.utils import sanitize_html

from .models import FAQ, KeyFigure, Page, PageRevision, SiteSettings


def _clean_sections(value):
    """Nettoie récursivement les chaînes HTML contenues dans les blocs structurés."""
    if isinstance(value, dict):
        return {k: _clean_sections(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_clean_sections(v) for v in value]
    if isinstance(value, str) and "<" in value:
        return sanitize_html(value)
    return value


class PageSerializer(serializers.ModelSerializer):
    content = SanitizedHTMLField(allow_blank=True, required=False)
    hero_image = ImageField()
    hero_src = serializers.SerializerMethodField()
    updated_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Page
        fields = ("id", "slug", "title", "subtitle", "content", "sections", "hero_image", "hero_external",
                  "hero_src", "seo_title", "seo_description", "updated_at", "updated_by_name")
        read_only_fields = ("slug", "updated_at")

    def validate_sections(self, v):
        return _clean_sections(v or {})

    def get_hero_src(self, obj):
        return media_src(obj, "hero_image", "hero_external")

    def get_updated_by_name(self, obj):
        return obj.updated_by.get_full_name() if obj.updated_by else ""


class PageRevisionSerializer(serializers.ModelSerializer):
    edited_by_name = serializers.SerializerMethodField()

    class Meta:
        model = PageRevision
        fields = ("id", "data", "edited_by_name", "created_at")

    def get_edited_by_name(self, obj):
        return obj.edited_by.get_full_name() if obj.edited_by else ""


class FAQSerializer(serializers.ModelSerializer):
    answer = SanitizedHTMLField()

    class Meta:
        model = FAQ
        fields = ("id", "question", "answer", "category", "order", "is_published")


class KeyFigureSerializer(serializers.ModelSerializer):
    class Meta:
        model = KeyFigure
        fields = ("id", "value", "label", "description", "source", "order", "is_published")


class SiteSettingsSerializer(serializers.ModelSerializer):
    message_photo = ImageField()
    message_text = SanitizedHTMLField(allow_blank=True, required=False)

    class Meta:
        model = SiteSettings
        exclude = ("id",)
