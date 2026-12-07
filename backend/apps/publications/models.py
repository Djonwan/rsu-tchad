from django.db import models

from apps.core.models import PublishableModel


class Publication(PublishableModel):
    class Kind(models.TextChoices):
        REPORT = "rapport", "Rapport institutionnel"
        BULLETIN = "bulletin", "Bulletin d'information"
        PRESENTATION = "presentation", "Document de présentation"
        TECHNICAL = "note-technique", "Note technique"
        PRESS = "communique", "Communiqué"
        BROCHURE = "brochure", "Brochure"
        AWARENESS = "sensibilisation", "Document de sensibilisation"
        REFERENCE = "reference", "Texte de référence"

    category = models.CharField("catégorie", max_length=20, choices=Kind.choices, default=Kind.REPORT)
    description = models.TextField("description", max_length=800, blank=True)
    date = models.DateField("date du document")
    file = models.FileField("fichier PDF", upload_to="publications/%Y/", blank=True)
    file_size = models.PositiveIntegerField(default=0, editable=False)
    pages = models.PositiveIntegerField("nombre de pages", null=True, blank=True)
    cover = models.ImageField("vignette", upload_to="publications/vignettes/", blank=True)
    downloads = models.PositiveIntegerField("téléchargements", default=0)

    class Meta:
        db_table = "publications"
        ordering = ("-date",)
        verbose_name = "publication"

    def save(self, *args, **kwargs):
        if self.file:
            try:
                self.file_size = self.file.size
            except (FileNotFoundError, OSError):
                pass
        super().save(*args, **kwargs)

    def publication_errors(self):
        return [] if self.file else ["Ajoutez le fichier PDF avant de publier ce document."]
