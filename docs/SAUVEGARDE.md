# Procédure de sauvegarde et de restauration

## Ce qui est sauvegardé

1. **La base PostgreSQL** (contenus, comptes, messages, journal) — `base.dump`
2. **Les médias** (photos, PDF, logos) — `media.tar.gz`
3. Une empreinte de contrôle — `SHA256SUMS`

Le code source est sur GitHub ; le fichier `.env` doit être conservé séparément, en lieu sûr.

## Sauvegarde automatique

```bash
crontab -e
# Tous les jours à 1h30
30 1 * * * cd /opt/rsu-tchad && sh deployment/scripts/backup.sh >> /var/log/rsu-backup.log 2>&1
```

Les sauvegardes de plus de `BACKUP_RETENTION_DAYS` jours (30 par défaut) sont supprimées.

**Externalisation obligatoire** : copiez chaque nuit `backups/` hors du serveur, par exemple :
```bash
45 1 * * * rsync -a /opt/rsu-tchad/backups/ sauvegarde@serveur-distant:/sauvegardes/rsu/
```

## Restauration

```bash
cd /opt/rsu-tchad
sh deployment/scripts/restore.sh backups/AAAAMMJJ-HHMM
```

Le script vérifie l'intégrité des fichiers, demande confirmation, remplace la base et les médias puis relance l'API.

## Test de restauration (recette)

Au moins une fois par trimestre, et avant la recette :
1. Restaurer la dernière sauvegarde sur un serveur de test.
2. Vérifier : connexion à l'administration, affichage d'une actualité avec image, téléchargement d'un PDF, présence des derniers messages.
3. Consigner la date et le résultat du test.
