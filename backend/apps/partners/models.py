from django.db import models

from apps.core.models import TimeStampedModel


class Partner(TimeStampedModel):
    class Kind(models.TextChoices):
        STATE = "etat", "Institution nationale"
        TFP = "ptf", "Partenaire technique et financier"
        UN = "onu", "Agence des Nations Unies"
        PROGRAM = "programme", "Programme / projet"
        NGO = "ong", "ONG / société civile"

    name = models.CharField("nom", max_length=180)
    acronym = models.CharField("sigle", max_length=40, blank=True)
    kind = models.CharField("type", max_length=12, choices=Kind.choices, default=Kind.TFP)
    logo = models.ImageField("logo autorisé", upload_to="partenaires/", blank=True)
    description = models.TextField("description courte", max_length=600, blank=True)
    role = models.TextField("rôle dans le dispositif", max_length=600, blank=True)
    website = models.URLField("site officiel", blank=True)
    order = models.PositiveSmallIntegerField("ordre d'affichage", default=0)
    is_active = models.BooleanField("affiché sur le site", default=True)

    class Meta:
        db_table = "partners"
        ordering = ("order", "name")
        verbose_name = "partenaire"

    def __str__(self):
        return self.acronym or self.name
