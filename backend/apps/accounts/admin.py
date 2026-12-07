from django.contrib import admin

from django.contrib.auth.admin import UserAdmin
from .models import User


@admin.register(User)
class RSUUserAdmin(UserAdmin):
    list_display = ("username", "email", "first_name", "last_name", "role", "is_active")
    list_filter = ("role", "is_active")
    fieldsets = UserAdmin.fieldsets + (("RSU", {"fields": ("role", "job_title", "must_change_password", "locked_until")}),)
