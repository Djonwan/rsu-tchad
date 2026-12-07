import re

from django.core.exceptions import ValidationError


class ComplexityValidator:
    """Exige au moins une majuscule, une minuscule, un chiffre et un caractère spécial."""

    def validate(self, password, user=None):
        checks = [r"[A-Z]", r"[a-z]", r"\d", r"[^A-Za-z0-9]"]
        if not all(re.search(c, password) for c in checks):
            raise ValidationError(
                "Le mot de passe doit contenir une majuscule, une minuscule, un chiffre et un caractère spécial.",
                code="password_complexity",
            )

    def get_help_text(self):
        return "Au moins une majuscule, une minuscule, un chiffre et un caractère spécial."
