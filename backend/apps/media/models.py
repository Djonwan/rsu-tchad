import re

from django.db import models

from apps.core.models import TimeStampedModel, unique_slug


class Album(TimeStampedModel):
    title = models.CharField("titre", max_length=200)
    slug = models.SlugField(max_length=210, unique=True, blank=True)
    description = models.TextField(blank=True)
    date = models.DateField("date", null=True, blank=True)
    activity = models.ForeignKey(
        "activities.Activity", null=True, blank=True, on_delete=models.SET_NULL,
        related_name="albums", verbose_name="activité liée",
    )
    cover = models.ImageField("couverture", upload_to="galerie/couvertures/", blank=True)
    cover_external = models.URLField("couverture (URL externe)", blank=True)
    is_published = models.BooleanField("publié", default=False)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        db_table = "albums"
        ordering = ("order", "-date", "-created_at")
        verbose_name = "album"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(self, self.title)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title


class MediaItem(TimeStampedModel):
    class Kind(models.TextChoices):
        PHOTO = "photo", "Photographie"
        VIDEO = "video", "Vidéo"

    album = models.ForeignKey(Album, on_delete=models.CASCADE, related_name="items")
    kind = models.CharField(max_length=6, choices=Kind.choices, default=Kind.PHOTO)
    image = models.ImageField(upload_to="galerie/%Y/%m/", blank=True)
    image_external = models.URLField("image (URL externe)", blank=True)
    video_url = models.URLField("lien vidéo (YouTube / Vimeo)", blank=True)
    caption = models.CharField("légende", max_length=240, blank=True)
    alt = models.CharField("texte alternatif", max_length=200, blank=True)
    credit = models.CharField("crédit", max_length=120, blank=True)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        db_table = "media"
        ordering = ("order", "id")
        verbose_name = "média"

    @property
    def embed_url(self):
        url = self.video_url or ""
        m = re.search(r"(?:youtu\.be/|v=|embed/)([\w-]{11})", url)
        if m:
            return f"https://www.youtube-nocookie.com/embed/{m.group(1)}"
        m = re.search(r"vimeo\.com/(\d+)", url)
        if m:
            return f"https://player.vimeo.com/video/{m.group(1)}"
        return ""

    def __str__(self):
        return self.caption or f"{self.get_kind_display()} {self.pk}"
