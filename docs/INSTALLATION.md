# Installation, mise en production et maintenance

## 1. Serveur

- Linux (Ubuntu Server 22.04/24.04 LTS recommandé), 2 vCPU, 4 Go de RAM, 40 Go de disque minimum.
- Docker Engine et le plugin Docker Compose.
- Nom de domaine (ex. `www.rsu.td`) pointant vers l'adresse IP du serveur, ports 80 et 443 ouverts.

## 2. Première installation

```bash
git clone https://github.com/Djonwan/rsu-tchad.git /opt/rsu-tchad
cd /opt/rsu-tchad
cp .env.example .env
nano .env    # DOMAIN, SITE_URL, DJANGO_SECRET_KEY, mots de passe, super administrateur
```

Générer une clé secrète : `python3 -c "import secrets;print(secrets.token_urlsafe(50))"`.

```bash
docker compose up -d --build                    # base, API, site (en HTTP au premier lancement)
sh deployment/scripts/init-https.sh admin@rsu.td  # certificat Let's Encrypt, bascule en HTTPS
```

Au premier démarrage, l'API applique les migrations, crée le super administrateur défini dans `.env` et, si `SEED_ON_START=1`, charge les contenus initiaux. Passez ensuite `SEED_ON_START=0`.

Connexion : `https://www.rsu.td/administration`. Changez immédiatement le mot de passe initial.

## 3. Mise à jour du code

```bash
cd /opt/rsu-tchad
sh deployment/scripts/backup.sh       # toujours sauvegarder avant
git pull
docker compose up -d --build
```

## 4. Surveillance

- État des services : `docker compose ps` (contrôle de santé intégré à l'API).
- Journaux : `docker compose logs -f backend` / `frontend`.
- Surveillance externe recommandée (UptimeRobot, Uptime Kuma…) sur `https://www.rsu.td/api/settings/`.
- Renouvellement du certificat (cron hebdomadaire) :
  `0 3 * * 1 cd /opt/rsu-tchad && docker compose run --rm certbot renew && docker compose restart frontend`

## 5. Opérations courantes

| Besoin | Commande |
|---|---|
| Créer un super administrateur | `docker compose exec backend python manage.py createsuperuser` |
| Déverrouiller un compte | Administration › Utilisateurs › icône cadenas |
| Console d'administration technique Django | `https://www.rsu.td/django-admin/` (super administrateur) |
| Recharger les contenus initiaux manquants | `docker compose exec backend python manage.py seed_rsu` |

## 6. Développement local avec VS Code

Ouvrir le dossier `rsu-tchad`, installer les extensions recommandées (Python, Tailwind CSS IntelliSense), puis suivre la section « Démarrage rapide » du README : `runserver` (port 8000) et `npm run dev` (port 5173, qui relaie `/api` et `/media` vers Django).
