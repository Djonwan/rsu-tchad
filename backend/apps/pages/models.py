from django.conf import settings
from django.db import models

from apps.core.models import TimeStampedModel


class Page(TimeStampedModel):
    """Page institutionnelle éditable (accueil, à propos, objectifs, activités, contact, FAQ)."""

    slug = models.SlugField("identifiant", max_length=40, unique=True)
    title = models.CharField("titre", max_length=200)
    subtitle = models.CharField("sous-titre", max_length=300, blank=True)
    content = models.TextField("contenu principal", blank=True)
    sections = models.JSONField(
        "blocs structurés", default=dict, blank=True,
        help_text="Blocs de contenu propres à chaque page (missions, vision, étapes…).",
    )
    hero_image = models.ImageField("image de bannière", upload_to="pages/", blank=True)
    hero_external = models.URLField("image de bannière (URL externe)", blank=True)
    seo_title = models.CharField(max_length=70, blank=True)
    seo_description = models.CharField(max_length=170, blank=True)
    updated_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)

    class Meta:
        db_table = "pages"
        ordering = ("slug",)
        verbose_name = "page institutionnelle"

    def __str__(self):
        return self.title


class PageRevision(models.Model):
    """Historique des versions d'une page (traçabilité des modifications)."""

    page = models.ForeignKey(Page, on_delete=models.CASCADE, related_name="revisions")
    data = models.JSONField()
    edited_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
        verbose_name = "révision de page"


class FAQ(TimeStampedModel):
    question = models.CharField(max_length=300)
    answer = models.TextField("réponse")
    category = models.CharField("thème", max_length=80, blank=True, default="Général")
    order = models.PositiveSmallIntegerField(default=0)
    is_published = models.BooleanField("publiée (réponse validée)", default=True)

    class Meta:
        db_table = "faqs"
        ordering = ("order", "id")
        verbose_name = "question fréquente"

    def __str__(self):
        return self.question


class KeyFigure(TimeStampedModel):
    """Indicateur statistique validé affiché sur la page d'accueil."""

    value = models.CharField("valeur", max_length=30)
    label = models.CharField("libellé", max_length=120)
    description = models.CharField(max_length=255, blank=True)
    source = models.CharField(max_length=160, blank=True)
    order = models.PositiveSmallIntegerField(default=0)
    is_published = models.BooleanField("validé et publié", default=True)

    class Meta:
        ordering = ("order", "id")
        verbose_name = "indicateur clé"

    def __str__(self):
        return f"{self.value} {self.label}"


class SiteSettings(models.Model):
    """Coordonnées institutionnelles et message officiel (instance unique)."""

    address = models.CharField("adresse", max_length=255, default="INSEED, N'Djamena, Tchad")
    po_box = models.CharField("boîte postale", max_length=60, blank=True)
    email = models.EmailField("adresse électronique officielle", default="contact@rsu.td")
    phone = models.CharField("téléphone", max_length=40, blank=True)
    toll_free = models.CharField("numéro vert", max_length=40, blank=True)
    opening_hours = models.CharField("horaires", max_length=120, default="Lundi – vendredi, 7h30 – 15h30")
    latitude = models.DecimalField(max_digits=9, decimal_places=6, default=12.1067)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, default=15.0444)
    facebook = models.URLField(blank=True)
    x_twitter = models.URLField("X (Twitter)", blank=True)
    linkedin = models.URLField(blank=True)
    youtube = models.URLField(blank=True)
    inseed_website = models.URLField("site de l'INSEED", blank=True, default="https://www.inseed.td")
    message_author = models.CharField("auteur du message institutionnel", max_length=120, blank=True)
    message_role = models.CharField("fonction de l'auteur", max_length=160, blank=True)
    message_text = models.TextField("message institutionnel", blank=True)
    message_photo = models.ImageField(upload_to="institution/", blank=True)
    announcement = models.CharField("bandeau d'annonce", max_length=200, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "paramètres du site"

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def __str__(self):
        return "Paramètres du site"


class VisitStat(models.Model):
    """Fréquentation agrégée par jour et par chemin (aucune donnée personnelle stockée)."""

    date = models.DateField(db_index=True)
    path = models.CharField(max_length=200)
    views = models.PositiveIntegerField(default=0)
    sessions = models.PositiveIntegerField(default=0)

    class Meta:
        unique_together = ("date", "path")
        verbose_name = "statistique de visite"
