from django.db import models

from apps.core.models import PublishableModel


class Activity(PublishableModel):
    class Kind(models.TextChoices):
        FIELD = "mission", "Mission de terrain"
        ENROLMENT = "enrolement", "Opération d'enrôlement"
        TRAINING = "formation", "Formation des agents"
        WORKSHOP = "atelier", "Atelier technique"
        MEETING = "reunion", "Réunion institutionnelle"
        AWARENESS = "sensibilisation", "Sensibilisation des communautés"
        COORDINATION = "coordination", "Activité de coordination"

    kind = models.CharField("type d'activité", max_length=20, choices=Kind.choices, default=Kind.FIELD)
    summary = models.TextField("résumé", max_length=400, blank=True)
    description = models.TextField("description", blank=True)
    date = models.DateField("date de l'activité")
    end_date = models.DateField("date de fin", null=True, blank=True)
    location = models.CharField("lieu", max_length=160, blank=True)
    province = models.CharField("province", max_length=80, blank=True)
    cover = models.ImageField("photo principale", upload_to="activites/%Y/", blank=True)
    cover_external = models.URLField("photo principale (URL externe)", blank=True)
    cover_alt = models.CharField("texte alternatif", max_length=200, blank=True)

    class Meta:
        db_table = "activities"
        ordering = ("-date",)
        verbose_name = "activité"


class ActivityPhoto(models.Model):
    activity = models.ForeignKey(Activity, on_delete=models.CASCADE, related_name="photos")
    image = models.ImageField(upload_to="activites/photos/%Y/")
    caption = models.CharField("légende", max_length=200, blank=True)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ("order", "id")
        verbose_name = "photo d'activité"

    def __str__(self):
        return self.caption or f"Photo {self.pk}"
