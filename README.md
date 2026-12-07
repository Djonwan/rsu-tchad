# Portail institutionnel du Registre Social Unifié (RSU) du Tchad

Site vitrine officiel du RSU, porté par l'INSEED, conforme au *Cahier des charges du site vitrine du RSU — version 1.0*.

- **Site public** : accueil, à propos, objectifs et méthode, activités, actualités (recherche, catégories, pagination, partage), publications PDF, partenaires, médiathèque, FAQ, contact, mentions légales.
- **Espace d'administration** (`/administration`) : tableau de bord et statistiques de fréquentation, actualités avec éditeur riche et circuit de validation (brouillon → soumission → publication immédiate ou programmée → dépublication), activités et photos, bibliothèque PDF, galerie (albums, photos, vidéos), pages institutionnelles historisées, FAQ, partenaires, indicateurs clés, messages de contact, paramètres du site, utilisateurs et rôles, journal d'audit.

> Le portail est **séparé de la plateforme opérationnelle** du RSU : il n'accède à aucune base de ménages et ne publie aucune donnée individuelle.

## Architecture

```
Visiteur ─► Nginx (HTTPS) ─► Frontend TypeScript sans framework (Vite, Tailwind)
                         └─► /api ─► Django + Django REST Framework (Gunicorn) ─► PostgreSQL
                                                                            └─► médias (volume dédié, sauvegardé)
```

| Dossier | Contenu |
|---|---|
| `frontend/` | Pages en **HTML + TypeScript** (sans framework), Vite, Tailwind CSS, Axios, gabarits Mustache, éditeur riche TipTap |
| `backend/` | Django 5.2, DRF, JWT. Applications : `accounts`, `articles`, `pages`, `activities`, `publications`, `partners`, `media` (galerie), `contacts`, `audit`, `core` |
| `deployment/` | Dockerfiles, configuration Nginx (HTTP/HTTPS), scripts HTTPS, sauvegarde et restauration |
| `docs/` | Documentation API, guide du chargé de communication, installation et maintenance, sauvegardes |

## Démarrage rapide (développement)

Prérequis : Python 3.12+, Node.js 20+.

```bash
# 1. API
cd backend
python -m venv .venv && source .venv/bin/activate      # Windows : .venv\Scripts\activate
pip install -r requirements.txt
export DJANGO_DEBUG=1                                     # Windows PowerShell : $env:DJANGO_DEBUG=1
python manage.py migrate
python manage.py seed_rsu                                 # contenus initiaux
python manage.py createsuperuser
python manage.py runserver                                # http://localhost:8000

# 2. Site (autre terminal)
cd frontend
npm install
npm run dev                                               # http://localhost:5173
```

Sans variable `POSTGRES_DB`, le développement utilise SQLite ; la production utilise PostgreSQL.

## Production (Docker)

```bash
cp .env.example .env        # renseigner domaine, secrets, mots de passe
docker compose up -d --build
sh deployment/scripts/init-https.sh admin@rsu.td    # certificat HTTPS Let's Encrypt
```

Voir [docs/INSTALLATION.md](docs/INSTALLATION.md) et [docs/SAUVEGARDE.md](docs/SAUVEGARDE.md).

## Frontend : pages en HTML + TypeScript (sans framework)

Chaque page est faite de **deux fichiers côte à côte** :

```
src/pages/actualites/
├── actualites.html   ← la structure de la page (HTML + Tailwind)
└── actualites.ts     ← la logique : appel de l'API, préparation des données, interactions
```

Les fichiers `.html` utilisent la syntaxe **Mustache** (moteur de gabarits, pas un framework) :

| Syntaxe | Effet |
|---|---|
| `{{titre}}` | affiche une valeur (échappée automatiquement : protection XSS) |
| `{{{contenu}}}` | insère du HTML déjà nettoyé par l'API (contenu des articles) |
| `{{#liste}}…{{/liste}}` | répète le bloc pour chaque élément, ou l'affiche si la valeur est vraie |
| `{{^liste}}…{{/liste}}` | affiche le bloc si la liste est vide ou la valeur fausse |
| `{{> article-card}}` | inclut un fragment de `src/components/partials/` |
| `{{#ic}}ArrowRight h-4 w-4{{/ic}}` | icône |
| `{{#img}}{{src}}\|{{alt}}\|classes\|largeur{{/img}}` | image optimisée avec image de repli |
| `{{#fmt_date}}{{date}}{{/fmt_date}}` | date en français (aussi `fmt_short`, `fmt_datetime`, `fmt_size`) |

Le fichier `.ts` d'une page exporte une fonction qui renvoie `{ html, mount }` : `html` est le gabarit rempli
avec ses données (`render(tpl, donnees)`), `mount` branche les clics, formulaires, etc.

| Dossier | Rôle |
|---|---|
| `src/pages/<page>/` | pages publiques : `xxx.html` + `xxx.ts` |
| `src/pages/administration/` | back-office : `xxx.html` + `xxx.ts` ; `referentiels/` pour FAQ, partenaires, utilisateurs… |
| `src/components/partials/` | fragments HTML réutilisés (cartes, pagination, fil d'Ariane, panneau de publication…) |
| `src/components/` | en-tête, pied de page, visionneuse (`.html` + `.ts`) |
| `src/layouts/` | gabarits généraux du site public et de l'administration |
| `src/core/` | moteur de gabarits (`template.ts`), routeur (`router.ts`), session et cache (`data.ts`), SEO (`seo.ts`) |

## Rôles

| Rôle | Droits |
|---|---|
| Super administrateur | Accès complet, gestion des utilisateurs, journal d'audit |
| Chargé de communication | Gestion des contenus, validation et publication, messages, paramètres |
| Contributeur | Rédaction et soumission à validation, sans publication ni suppression |

## Sécurité

JWT à courte durée avec rotation et liste noire · verrouillage du compte après 5 échecs · limitation de débit (connexion, contact) · politique de mots de passe (10 caractères, complexité, changement imposé à la première connexion) · nettoyage du HTML (anti-XSS) · contrôle de la signature et de la taille des fichiers (JPG/PNG/WEBP, PDF) · pot de miel anti-robot sur le formulaire · en-têtes de sécurité et CSP · HTTPS/HSTS · journalisation des opérations sensibles · IP des visiteurs jamais stockée en clair · mesure d'audience sans cookie.

## Tests

```bash
cd backend && DJANGO_DEBUG=1 python manage.py test apps.core
cd frontend && npm run build
```

## Contenus initiaux et photographies — à valider

La commande `seed_rsu` charge des textes rédigés **à partir des documents officiels** (Manuel du RSU 2025, Stratégie de déploiement amendée du 14/03/2025, Résumé méthodologique PMT, présentation « Fonctionnement du RSU » de novembre 2026). Les dates et lieux des activités, les indicateurs et les descriptions des partenaires doivent être **relus et validés par l'UGRSU** avant la mise en ligne.

Les photographies de démarrage sont des **images d'illustration libres de droits (licence Unsplash)**, signalées comme telles. Elles doivent être remplacées depuis l'administration par les photographies de terrain de l'INSEED. N'utilisez pas d'images de banques payantes (Getty Images, etc.) sans licence acquise. Les logos des partenaires ne doivent être ajoutés qu'après autorisation.

Les coordonnées (numéro vert, téléphone, réseaux sociaux, position sur la carte) sont à compléter dans *Administration › Paramètres du site*.
