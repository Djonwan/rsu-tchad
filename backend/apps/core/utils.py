import hashlib
import os

import nh3
from django.conf import settings
from django.core.exceptions import ValidationError

ALLOWED_TAGS = {
    "p", "br", "strong", "b", "em", "i", "u", "s", "h2", "h3", "h4", "ul", "ol", "li",
    "blockquote", "a", "img", "figure", "figcaption", "table", "thead", "tbody", "tr", "th", "td",
    "hr", "span", "code", "pre",
}
ALLOWED_ATTRS = {
    "a": {"href", "title", "target"},
    "img": {"src", "alt", "title", "width", "height"},
    "th": {"colspan", "rowspan"},
    "td": {"colspan", "rowspan"},
    "span": {"class"},
}


def sanitize_html(value: str) -> str:
    """Nettoie le HTML produit par l'éditeur riche (protection XSS)."""
    if not value:
        return ""
    return nh3.clean(
        value, tags=ALLOWED_TAGS, attributes=ALLOWED_ATTRS,
        url_schemes={"http", "https", "mailto", "tel"}, link_rel="noopener noreferrer",
    )


IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp"}
IMAGE_SIGNATURES = (b"\xff\xd8\xff", b"\x89PNG\r\n\x1a\n", b"RIFF")


def validate_image(f):
    ext = os.path.splitext(f.name)[1].lower()
    if ext not in IMAGE_EXT:
        raise ValidationError("Format d'image non autorisé (JPG, PNG ou WEBP).")
    if f.size > settings.MAX_IMAGE_SIZE_MB * 1024 * 1024:
        raise ValidationError(f"Image trop lourde (max {settings.MAX_IMAGE_SIZE_MB} Mo).")
    head = f.read(12)
    f.seek(0)
    if not head.startswith(IMAGE_SIGNATURES):
        raise ValidationError("Le contenu du fichier ne correspond pas à une image valide.")


def validate_pdf(f):
    ext = os.path.splitext(f.name)[1].lower()
    if ext != ".pdf":
        raise ValidationError("Seuls les documents PDF sont acceptés.")
    if f.size > settings.MAX_DOCUMENT_SIZE_MB * 1024 * 1024:
        raise ValidationError(f"Document trop lourd (max {settings.MAX_DOCUMENT_SIZE_MB} Mo).")
    head = f.read(5)
    f.seek(0)
    if head != b"%PDF-":
        raise ValidationError("Le fichier n'est pas un PDF valide.")


def client_ip(request):
    fwd = request.META.get("HTTP_X_FORWARDED_FOR")
    return (fwd.split(",")[0].strip() if fwd else request.META.get("REMOTE_ADDR")) or ""


def hash_ip(ip: str) -> str:
    """Empreinte non réversible de l'adresse IP (minimisation des données personnelles)."""
    return hashlib.sha256(f"{settings.SECRET_KEY}:{ip}".encode()).hexdigest()[:32]
