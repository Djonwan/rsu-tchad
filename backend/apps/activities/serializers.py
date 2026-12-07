from rest_framework import serializers

from apps.core.serializers import ImageField, PublishableAdminMixin, SanitizedHTMLField, media_src

from .models import Activity, ActivityPhoto


class ActivityPhotoSerializer(serializers.ModelSerializer):
    image = ImageField(required=True, allow_null=False)

    class Meta:
        model = ActivityPhoto
        fields = ("id", "activity", "image", "caption", "order")


class ActivityListSerializer(serializers.ModelSerializer):
    kind_label = serializers.CharField(source="get_kind_display", read_only=True)
    cover_src = serializers.SerializerMethodField()

    class Meta:
        model = Activity
        fields = ("id", "title", "slug", "kind", "kind_label", "summary", "date", "end_date",
                  "location", "province", "cover_src", "cover_alt")

    def get_cover_src(self, obj):
        return media_src(obj)


class ActivityDetailSerializer(ActivityListSerializer):
    photos = ActivityPhotoSerializer(many=True, read_only=True)

    class Meta(ActivityListSerializer.Meta):
        fields = ActivityListSerializer.Meta.fields + ("description", "photos", "seo_title", "seo_description")


class ActivityAdminSerializer(PublishableAdminMixin):
    description = SanitizedHTMLField(allow_blank=True, required=False)
    cover = ImageField()
    cover_src = serializers.SerializerMethodField()
    kind_label = serializers.CharField(source="get_kind_display", read_only=True)
    photos = ActivityPhotoSerializer(many=True, read_only=True)

    class Meta:
        model = Activity
        fields = (
            "id", "title", "slug", "kind", "kind_label", "summary", "description", "date", "end_date", "location",
            "province", "cover", "cover_external", "cover_src", "cover_alt", "photos", "status", "status_label",
            "is_public", "publish_at", "seo_title", "seo_description", "created_at", "updated_at",
            "created_by", "updated_by",
        )
        read_only_fields = PublishableAdminMixin.COMMON_READONLY

    def get_cover_src(self, obj):
        return media_src(obj)
