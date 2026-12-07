from django.db.models import Count, Prefetch
from rest_framework import serializers, viewsets
from rest_framework.permissions import AllowAny

from apps.core.permissions import ContentPermission, IsStaffMember
from apps.core.serializers import ImageField, media_src
from apps.core.views import AuditedModelViewSet

from .models import Album, MediaItem


class MediaItemSerializer(serializers.ModelSerializer):
    image = ImageField()
    src = serializers.SerializerMethodField()
    embed_url = serializers.CharField(read_only=True)

    class Meta:
        model = MediaItem
        fields = ("id", "album", "kind", "image", "image_external", "src", "video_url", "embed_url",
                  "caption", "alt", "credit", "order")
        extra_kwargs = {"image_external": {"write_only": False}}

    def get_src(self, obj):
        return media_src(obj, "image", "image_external")

    def validate(self, attrs):
        kind = attrs.get("kind", getattr(self.instance, "kind", "photo"))
        if kind == "video" and not attrs.get("video_url", getattr(self.instance, "video_url", "")):
            raise serializers.ValidationError("Indiquez le lien de la vidéo.")
        if kind == "photo" and not (attrs.get("image") or attrs.get("image_external")
                                    or getattr(self.instance, "image", None)
                                    or getattr(self.instance, "image_external", "")):
            raise serializers.ValidationError("Ajoutez une image.")
        return attrs


class AlbumSerializer(serializers.ModelSerializer):
    cover = ImageField()
    cover_src = serializers.SerializerMethodField()
    count = serializers.IntegerField(read_only=True, required=False)
    activity_title = serializers.CharField(source="activity.title", read_only=True, default="")

    class Meta:
        model = Album
        fields = ("id", "title", "slug", "description", "date", "activity", "activity_title", "cover",
                  "cover_external", "cover_src", "is_published", "order", "count")
        read_only_fields = ("slug",)

    def get_cover_src(self, obj):
        src = media_src(obj)
        if not src:
            first = next((i for i in obj.items.all() if i.kind == "photo"), None)
            src = media_src(first, "image", "image_external") if first else ""
        return src


class AlbumDetailSerializer(AlbumSerializer):
    items = MediaItemSerializer(many=True, read_only=True)

    class Meta(AlbumSerializer.Meta):
        fields = AlbumSerializer.Meta.fields + ("items",)


class GalleryPublicViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [AllowAny]
    lookup_field = "slug"
    search_fields = ("title", "description")
    filterset_fields = ("activity",)

    def get_queryset(self):
        return (Album.objects.filter(is_published=True).select_related("activity")
                .prefetch_related("items").annotate(count=Count("items")))

    def get_serializer_class(self):
        return AlbumDetailSerializer if self.action == "retrieve" else AlbumSerializer


class AlbumAdminViewSet(AuditedModelViewSet):
    permission_classes = [IsStaffMember, ContentPermission]

    def perform_create(self, serializer):
        from apps.accounts.models import Role
        from apps.core.permissions import role_of
        if role_of(self.request.user) == Role.CONTRIBUTOR:
            serializer.validated_data["is_published"] = False  # publication réservée au chargé de communication
        super().perform_create(serializer)
    search_fields = ("title",)
    filterset_fields = ("is_published", "activity")

    def get_queryset(self):
        return Album.objects.select_related("activity").prefetch_related("items").annotate(count=Count("items"))

    def get_serializer_class(self):
        return AlbumDetailSerializer if self.action == "retrieve" else AlbumSerializer


class MediaItemAdminViewSet(AuditedModelViewSet):
    permission_classes = [IsStaffMember, ContentPermission]
    queryset = MediaItem.objects.all()
    serializer_class = MediaItemSerializer
    filterset_fields = ("album", "kind")
    pagination_class = None
