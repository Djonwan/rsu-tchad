from datetime import timedelta

from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone


class Role(models.TextChoices):
    SUPERADMIN = "superadmin", "Super administrateur"
    COMMUNICATION = "communication", "Chargé de communication"
    CONTRIBUTOR = "contributor", "Contributeur (rédaction et soumission)"


class User(AbstractUser):
    email = models.EmailField("adresse électronique", unique=True)
    role = models.CharField("rôle", max_length=20, choices=Role.choices, default=Role.CONTRIBUTOR)
    job_title = models.CharField("fonction", max_length=120, blank=True)
    failed_login_count = models.PositiveSmallIntegerField(default=0)
    locked_until = models.DateTimeField(null=True, blank=True)
    must_change_password = models.BooleanField(default=False)

    class Meta:
        verbose_name = "utilisateur"
        ordering = ("last_name", "first_name")

    @property
    def is_locked(self):
        return bool(self.locked_until and self.locked_until > timezone.now())

    def register_failure(self):
        self.failed_login_count += 1
        if self.failed_login_count >= settings.LOGIN_MAX_FAILURES:
            self.locked_until = timezone.now() + timedelta(minutes=settings.LOGIN_LOCK_MINUTES)
            self.failed_login_count = 0
        self.save(update_fields=["failed_login_count", "locked_until"])

    def reset_failures(self):
        if self.failed_login_count or self.locked_until:
            self.failed_login_count = 0
            self.locked_until = None
            self.save(update_fields=["failed_login_count", "locked_until"])

    def save(self, *args, **kwargs):
        if self.is_superuser:
            self.role = Role.SUPERADMIN
        self.is_staff = self.role == Role.SUPERADMIN or self.is_superuser
        super().save(*args, **kwargs)
