# Documentation de l'API REST

Base : `/api/`. Format JSON (multipart pour les fichiers). Pagination : `?page=` et `?page_size=` (réponse `{count, next, previous, results}`).
Recherche : `?search=`. Tri : `?ordering=champ` ou `-champ`.

## Authentification

| Méthode | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/login/` | `{username, password}` (identifiant ou e-mail) → `{access, refresh, user}`. 5 essais/minute, verrouillage après 5 échecs |
| POST | `/api/auth/refresh/` | `{refresh}` → nouveau couple de jetons (rotation) |
| POST | `/api/auth/logout/` | `{refresh}` → invalide le jeton |
| GET | `/api/auth/me/` | Profil de l'utilisateur connecté |
| POST | `/api/auth/change-password/` | `{current_password, new_password}` |

En-tête des appels protégés : `Authorization: Bearer <access>`.

## Endpoints publics

| Méthode | Endpoint | Description / filtres |
|---|---|---|
| GET | `/api/home/` | Agrégat de la page d'accueil (page, 4 actualités, 3 activités, partenaires, indicateurs) |
| GET | `/api/settings/` | Coordonnées, réseaux sociaux, message institutionnel, indicateurs |
| GET | `/api/articles/` | Actualités publiées. `category__slug`, `featured`, `search` |
| GET | `/api/articles/{slug}/` | Détail + `related` (incrémente les vues) |
| GET | `/api/categories/` | Catégories avec nombre d'articles publiés |
| GET | `/api/pages/` · `/api/pages/{slug}/` | Pages institutionnelles (`accueil`, `a-propos`, `objectifs`, `activites`, `actualites`, `publications`, `partenaires`, `galerie`, `faq`, `contact`) |
| GET | `/api/activities/` · `/{slug}/` | Activités publiées. `kind`, `province` |
| GET | `/api/publications/` | Documents publiés. `category` |
| GET | `/api/publications/{slug}/download/` | Téléchargement du PDF (compteur) |
| GET | `/api/partners/` | Partenaires affichés. `kind` |
| GET | `/api/gallery/` · `/{slug}/` | Albums publiés et leurs médias |
| GET | `/api/faqs/` | Questions publiées |
| POST | `/api/contacts/` | `{name, email, phone?, organisation?, subject, message, consent}` — 5 envois/heure |
| POST | `/api/track/` | `{path, new_session}` — mesure d'audience anonyme |

Hors `/api` : `/sitemap.xml`, `/robots.txt`, `/partage/actualites/{slug}/` (métadonnées Open Graph pour les réseaux sociaux).

## Endpoints d'administration (authentifiés)

| Endpoint | Méthodes | Rôles |
|---|---|---|
| `/api/admin/dashboard/` | GET | tous |
| `/api/admin/articles/` | GET, POST, PATCH, DELETE | contributeur : ses brouillons, sans suppression |
| `/api/admin/articles/{id}/submit/` | POST | tous |
| `/api/admin/articles/{id}/publish/` | POST `{publish_at?}` (date future = programmation) | éditeurs |
| `/api/admin/articles/{id}/unpublish/` | POST | éditeurs |
| `/api/admin/activities/`, `/publications/` | idem articles (mêmes actions submit/publish/unpublish) | idem |
| `/api/admin/activity-photos/` | CRUD (`activity`, `image`, `caption`, `order`) | tous |
| `/api/admin/albums/`, `/api/admin/media/` | CRUD | tous (suppression : éditeurs) |
| `/api/admin/categories/`, `/faqs/`, `/key-figures/`, `/partners/` (+ `reorder/`) | CRUD | éditeurs |
| `/api/admin/pages/{slug}/` | GET, PATCH ; `revisions/`, `revisions/{id}/restore/` | éditeurs |
| `/api/admin/settings/` | GET, PATCH | éditeurs |
| `/api/admin/uploads/` | POST `file` (image de l'éditeur riche) | tous |
| `/api/admin/contacts/` | GET, PATCH (`status`, `internal_note`), DELETE ; `purge/` | éditeurs |
| `/api/admin/users/` | CRUD ; `{id}/unlock/` | super administrateur |
| `/api/admin/audit-logs/` | GET | super administrateur |

Statuts éditoriaux : `draft`, `pending`, `published`, `unpublished`. Un contenu est visible du public si `status = published` et `publish_at ≤ maintenant`.
Codes d'erreur : 400 (validation, message en français), 401 (non authentifié), 403 (droits insuffisants), 404, 429 (trop de requêtes).
