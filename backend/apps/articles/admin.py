from django.contrib import admin

from .models import Article, Category

admin.site.register(Category)


@admin.register(Article)
class ArticleAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "status", "publish_at", "featured")
    list_filter = ("status", "category")
    search_fields = ("title",)
