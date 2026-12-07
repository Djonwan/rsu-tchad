from django.contrib import admin

from .models import Album, MediaItem


class ItemInline(admin.TabularInline):
    model = MediaItem
    extra = 0


@admin.register(Album)
class AlbumAdmin(admin.ModelAdmin):
    list_display = ("title", "date", "is_published")
    inlines = [ItemInline]
