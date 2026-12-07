from django.conf import settings
from django.db import models


class ContactMessage(models.Model):
    class Subject(models.TextChoices):
        INFO = "information", "Demande d'information"
        PARTNER = "partenariat", "Partenariat / coopération"
        PRESS = "presse", "Presse et médias"
        RESEARCH = "recherche", "Recherche / données"
        OTHER = "autre", "Autre"

    class Status(models.TextChoices):
        NEW = "new", "Nouveau"
        PROCESSED = "processed", "Traité"
        ARCHIVED = "archived", "Archivé"

    name = models.CharField("nom complet", max_length=120)
    email = models.EmailField("adresse électronique")
    phone = models.CharField("téléphone", max_length=30, blank=True)
    organisation = models.CharField("organisation", max_length=160, blank=True)
    subject = models.CharField("objet", max_length=12, choices=Subject.choices, default=Subject.INFO)
    message = models.TextField("message", max_length=4000)
    consent = models.BooleanField("consentement au traitement", default=False)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.NEW, db_index=True)
    internal_note = models.TextField("note interne", blank=True)
    processed_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    processed_at = models.DateTimeField(null=True, blank=True)
    ip_hash = models.CharField(max_length=40, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = "contacts"
        ordering = ("-created_at",)
        verbose_name = "message de contact"

    def __str__(self):
        return f"{self.name} — {self.get_subject_display()}"
