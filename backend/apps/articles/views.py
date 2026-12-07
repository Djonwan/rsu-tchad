from django.db.models import Count, F, Q
from django.utils import timezone
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.core.models import Status
from apps.core.views import AuditedModelViewSet, PublishableAdminViewSet

from .models import Article, Category
from .serializers import (
    ArticleAdminSerializer, ArticleDetailSerializer, ArticleListSerializer, CategorySerializer,
)


class ArticlePublicViewSet(viewsets.ReadOnlyModelViewSet):
    lookup_field = "slug"
    search_fields = ("title", "excerpt", "content")
    filterset_fields = {"category__slug": ["exact"], "featured": ["exact"]}
    ordering_fields = ("publish_at",)

    def get_queryset(self):
        return Article.objects.public().select_related("category")

    def get_serializer_class(self):
        return ArticleDetailSerializer if self.action == "retrieve" else ArticleListSerializer

    def retrieve(self, request, *args, **kwargs):
        obj = self.get_object()
        Article.objects.filter(pk=obj.pk).update(views=F("views") + 1)
        data = self.get_serializer(obj).data
        related = (
            self.get_queryset().filter(category=obj.category).exclude(pk=obj.pk)[:3]
            if obj.category_id else self.get_queryset().exclude(pk=obj.pk)[:3]
        )
        data["related"] = ArticleListSerializer(related, many=True).data
        return Response(data)


class CategoryPublicViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    serializer_class = CategorySerializer
    pagination_class = None

    def get_queryset(self):
        now = timezone.now()
        return Category.objects.annotate(
            count=Count("articles", filter=Q(articles__status=Status.PUBLISHED, articles__publish_at__lte=now))
        )


class ArticleAdminViewSet(PublishableAdminViewSet):
    queryset = Article.objects.select_related("category", "created_by", "updated_by")
    serializer_class = ArticleAdminSerializer
    search_fields = ("title", "excerpt")
    filterset_fields = ("status", "category", "featured")


class CategoryAdminViewSet(AuditedModelViewSet):
    queryset = Category.objects.annotate(count=Count("articles"))
    serializer_class = CategorySerializer
    pagination_class = None
