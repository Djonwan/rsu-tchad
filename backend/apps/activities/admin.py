from django.contrib import admin

from .models import Activity, ActivityPhoto


class PhotoInline(admin.TabularInline):
    model = ActivityPhoto
    extra = 0


@admin.register(Activity)
class ActivityAdmin(admin.ModelAdmin):
    list_display = ("title", "kind", "date", "province", "status")
    list_filter = ("kind", "status")
    inlines = [PhotoInline]
