from django.conf import settings
from django.db import models
from django.utils import timezone
from django.utils.text import slugify


class TimeStampedModel(models.Model):
    created_at = models.DateTimeField("créé le", auto_now_add=True)
    updated_at = models.DateTimeField("modifié le", auto_now=True)

    class Meta:
        abstract = True


def unique_slug(instance, value, field="slug", max_length=200):
    base = slugify(value)[:max_length] or "element"
    slug, n = base, 2
    Model = instance.__class__
    while Model.objects.filter(**{field: slug}).exclude(pk=instance.pk).exists():
        suffix = f"-{n}"
        slug = f"{base[: max_length - len(suffix)]}{suffix}"
        n += 1
    return slug


class Status(models.TextChoices):
    DRAFT = "draft", "Brouillon"
    PENDING = "pending", "En attente de validation"
    PUBLISHED = "published", "Publié"
    UNPUBLISHED = "unpublished", "Dépublié"


class PublishableQuerySet(models.QuerySet):
    def public(self):
        """Contenus visibles par le public : publiés et dont la date de publication est atteinte."""
        return self.filter(status=Status.PUBLISHED, publish_at__lte=timezone.now())


class PublishableModel(TimeStampedModel):
    """Base pour tout contenu soumis au circuit de validation éditorial."""

    title = models.CharField("titre", max_length=220)
    slug = models.SlugField("slug (URL)", max_length=220, unique=True, blank=True)
    status = models.CharField("statut", max_length=12, choices=Status.choices, default=Status.DRAFT, db_index=True)
    publish_at = models.DateTimeField(
        "date de publication", default=timezone.now, db_index=True,
        help_text="Une date future programme la publication.",
    )
    seo_title = models.CharField("titre SEO", max_length=70, blank=True)
    seo_description = models.CharField("description SEO", max_length=170, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+"
    )
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+"
    )

    objects = PublishableQuerySet.as_manager()

    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(self, self.title)
        super().save(*args, **kwargs)

    @property
    def is_public(self):
        return self.status == Status.PUBLISHED and self.publish_at <= timezone.now()

    def __str__(self):
        return self.title
