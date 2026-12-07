from django.db import models

from apps.core.models import PublishableModel, TimeStampedModel, unique_slug


class Category(TimeStampedModel):
    name = models.CharField("nom", max_length=80, unique=True)
    slug = models.SlugField(max_length=90, unique=True, blank=True)
    description = models.CharField(max_length=255, blank=True)
    order = models.PositiveSmallIntegerField("ordre", default=0)

    class Meta:
        db_table = "categories"
        ordering = ("order", "name")
        verbose_name = "catégorie"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(self, self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Article(PublishableModel):
    excerpt = models.TextField("chapeau / résumé", max_length=400, blank=True)
    content = models.TextField("contenu", blank=True)
    category = models.ForeignKey(Category, null=True, blank=True, on_delete=models.SET_NULL, related_name="articles")
    cover = models.ImageField("image de couverture", upload_to="articles/%Y/%m/", blank=True)
    cover_external = models.URLField("image de couverture (URL externe)", blank=True)
    cover_alt = models.CharField("texte alternatif de l'image", max_length=200, blank=True)
    cover_credit = models.CharField("crédit photo", max_length=120, blank=True)
    featured = models.BooleanField("à la une", default=False)
    views = models.PositiveIntegerField("vues", default=0)

    class Meta:
        db_table = "articles"
        ordering = ("-publish_at",)
        verbose_name = "actualité"

    def publication_errors(self):
        errs = []
        if not self.content.strip():
            errs.append("Le contenu de l'article est vide.")
        return errs
