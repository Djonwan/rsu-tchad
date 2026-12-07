"""Tests de recette de l'API (permissions, circuit éditorial, sécurité)."""
from datetime import timedelta

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import Role, User
from apps.articles.models import Article
from apps.audit.models import AuditLog
from apps.contacts.models import ContactMessage
from apps.publications.models import Publication

PWD = "Motdepasse@2026"


def make(role, name):
    return User.objects.create_user(username=name, email=f"{name}@rsu.td", password=PWD, role=role)


class Base(TestCase):
    def setUp(self):
        cache.clear()
        self.admin = make(Role.SUPERADMIN, "sa")
        self.com = make(Role.COMMUNICATION, "com")
        self.contrib = make(Role.CONTRIBUTOR, "redac")
        self.c = APIClient()

    def login(self, user):
        r = self.c.post("/api/auth/login/", {"username": user.username, "password": PWD}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        self.c.credentials(HTTP_AUTHORIZATION=f"Bearer {r.data['access']}")


class AuthTests(Base):
    def test_login_and_me(self):
        self.login(self.com)
        r = self.c.get("/api/auth/me/")
        self.assertEqual(r.data["role"], "communication")

    def test_lockout_after_failures(self):
        for _ in range(5):
            self.c.post("/api/auth/login/", {"username": "com", "password": "faux"}, format="json")
        self.com.refresh_from_db()
        self.assertTrue(self.com.is_locked)
        self.assertTrue(AuditLog.objects.filter(action="login_failed").exists())

    def test_admin_api_requires_auth(self):
        self.assertEqual(self.c.get("/api/admin/dashboard/").status_code, 401)


class EditorialWorkflowTests(Base):
    def test_contributor_cannot_publish(self):
        self.login(self.contrib)
        r = self.c.post("/api/admin/articles/", {"title": "Brouillon", "content": "<p>Texte</p>"}, format="json")
        self.assertEqual(r.status_code, 201)
        aid = r.data["id"]
        self.assertEqual(self.c.post(f"/api/admin/articles/{aid}/submit/").status_code, 200)
        self.assertEqual(self.c.post(f"/api/admin/articles/{aid}/publish/").status_code, 403)
        r = self.c.post("/api/admin/articles/", {"title": "X", "status": "published"}, format="json")
        self.assertEqual(r.status_code, 403)
        self.assertEqual(self.c.delete(f"/api/admin/articles/{aid}/").status_code, 403)

    def test_communication_publishes_and_public_sees(self):
        self.login(self.com)
        r = self.c.post("/api/admin/articles/", {"title": "Annonce", "content": "<p>Contenu</p><script>alert(1)</script>"}, format="json")
        aid, slug = r.data["id"], r.data["slug"]
        self.assertNotIn("<script", Article.objects.get(pk=aid).content)
        self.assertEqual(APIClient().get(f"/api/articles/{slug}/").status_code, 404)
        self.assertEqual(self.c.post(f"/api/admin/articles/{aid}/publish/").status_code, 200)
        self.assertEqual(APIClient().get(f"/api/articles/{slug}/").status_code, 200)
        self.c.post(f"/api/admin/articles/{aid}/unpublish/")
        self.assertEqual(APIClient().get(f"/api/articles/{slug}/").status_code, 404)

    def test_scheduled_publication(self):
        self.login(self.com)
        r = self.c.post("/api/admin/articles/", {"title": "Futur", "content": "<p>x</p>"}, format="json")
        future = (timezone.now() + timedelta(days=2)).isoformat()
        self.c.post(f"/api/admin/articles/{r.data['id']}/publish/", {"publish_at": future}, format="json")
        self.assertEqual(APIClient().get(f"/api/articles/{r.data['slug']}/").status_code, 404)

    def test_publication_requires_pdf(self):
        self.login(self.com)
        r = self.c.post("/api/admin/publications/", {"title": "Rapport", "date": "2026-01-01"}, format="json")
        self.assertEqual(self.c.post(f"/api/admin/publications/{r.data['id']}/publish/").status_code, 400)
        fake = SimpleUploadedFile("a.pdf", b"not a pdf", content_type="application/pdf")
        r2 = self.c.patch(f"/api/admin/publications/{r.data['id']}/", {"file": fake}, format="multipart")
        self.assertEqual(r2.status_code, 400)
        pdf = SimpleUploadedFile("b.pdf", b"%PDF-1.4\n%%EOF", content_type="application/pdf")
        r3 = self.c.patch(f"/api/admin/publications/{r.data['id']}/", {"file": pdf}, format="multipart")
        self.assertEqual(r3.status_code, 200, r3.content)
        self.assertEqual(self.c.post(f"/api/admin/publications/{r.data['id']}/publish/").status_code, 200)
        pub = Publication.objects.get(pk=r.data["id"])
        dl = APIClient().get(f"/api/publications/{pub.slug}/download/")
        self.assertEqual(dl.status_code, 200)


class PermissionsTests(Base):
    def test_only_superadmin_manages_users(self):
        self.login(self.com)
        self.assertEqual(self.c.get("/api/admin/users/").status_code, 403)
        self.c.credentials()
        self.login(self.admin)
        r = self.c.post("/api/admin/users/", {"username": "n", "email": "n@rsu.td", "first_name": "N", "last_name": "M",
                                              "role": "contributor", "password": "faible"}, format="json")
        self.assertEqual(r.status_code, 400)

    def test_contributor_cannot_read_messages(self):
        self.login(self.contrib)
        self.assertEqual(self.c.get("/api/admin/contacts/").status_code, 403)


class ContactTests(Base):
    def test_contact_and_honeypot(self):
        ok = {"name": "Awa", "email": "awa@example.td", "message": "Je souhaite des informations sur le RSU.", "consent": True}
        self.assertEqual(self.c.post("/api/contacts/", ok, format="json").status_code, 201)
        self.assertEqual(self.c.post("/api/contacts/", {**ok, "website": "spam"}, format="json").status_code, 201)
        self.assertEqual(ContactMessage.objects.count(), 1)
        self.assertEqual(self.c.post("/api/contacts/", {**ok, "consent": False}, format="json").status_code, 400)

    def test_seo_files(self):
        self.assertEqual(self.c.get("/robots.txt").status_code, 200)
        self.assertIn(b"urlset", self.c.get("/sitemap.xml").content)
