from rest_framework import serializers

from apps.core.serializers import ImageField, PublishableAdminMixin, SanitizedHTMLField, media_src

from .models import Article, Category


class CategorySerializer(serializers.ModelSerializer):
    count = serializers.IntegerField(read_only=True, required=False)

    class Meta:
        model = Category
        fields = ("id", "name", "slug", "description", "order", "count")
        read_only_fields = ("slug",)


class ArticleListSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    cover_src = serializers.SerializerMethodField()

    class Meta:
        model = Article
        fields = ("id", "title", "slug", "excerpt", "category", "cover_src", "cover_alt", "publish_at", "featured")

    def get_cover_src(self, obj):
        return media_src(obj)


class ArticleDetailSerializer(ArticleListSerializer):
    author = serializers.SerializerMethodField()

    class Meta(ArticleListSerializer.Meta):
        fields = ArticleListSerializer.Meta.fields + (
            "content", "cover_credit", "seo_title", "seo_description", "updated_at", "author", "views",
        )

    def get_author(self, obj):
        return "Unité de gestion du RSU"


class ArticleAdminSerializer(PublishableAdminMixin):
    content = SanitizedHTMLField(allow_blank=True, required=False)
    cover = ImageField()
    category_id = serializers.PrimaryKeyRelatedField(
        source="category", queryset=Category.objects.all(), allow_null=True, required=False
    )
    category_name = serializers.CharField(source="category.name", read_only=True, default="")
    cover_src = serializers.SerializerMethodField()

    class Meta:
        model = Article
        fields = (
            "id", "title", "slug", "excerpt", "content", "category_id", "category_name", "cover", "cover_external",
            "cover_src", "cover_alt", "cover_credit", "featured", "status", "status_label", "is_public",
            "publish_at", "seo_title", "seo_description", "views", "created_at", "updated_at",
            "created_by", "updated_by",
        )
        read_only_fields = PublishableAdminMixin.COMMON_READONLY + ("views",)

    def get_cover_src(self, obj):
        return media_src(obj)
