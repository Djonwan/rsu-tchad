#!/bin/sh
# Sauvegarde complète : base PostgreSQL + fichiers médias (images, PDF).
# À planifier chaque nuit, par exemple :  30 1 * * *  cd /opt/rsu-tchad && sh deployment/scripts/backup.sh
# Copiez ensuite le dossier backups/ vers un stockage externe (disque, serveur distant, cloud).
set -e
. ./.env
STAMP=$(date +%Y%m%d-%H%M)
DEST=backups/$STAMP
mkdir -p "$DEST"
docker compose exec -T db pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc > "$DEST/base.dump"
docker compose exec -T backend tar czf - -C /app media > "$DEST/media.tar.gz"
sha256sum "$DEST"/* > "$DEST/SHA256SUMS"
find backups -maxdepth 1 -type d -mtime +"${BACKUP_RETENTION_DAYS:-30}" -exec rm -rf {} +
echo "Sauvegarde créée : $DEST"
