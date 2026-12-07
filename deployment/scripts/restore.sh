#!/bin/sh
# Restauration depuis un dossier de sauvegarde.
# Usage : sh deployment/scripts/restore.sh backups/20261202-0130
set -e
. ./.env
SRC=${1:?"Indiquez le dossier de sauvegarde"}
( cd "$SRC" && sha256sum -c SHA256SUMS )
printf "La base et les médias actuels vont être remplacés. Continuer ? (oui/non) "; read R; [ "$R" = "oui" ] || exit 1
docker compose stop backend
docker compose exec -T db pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists < "$SRC/base.dump"
docker compose run --rm --entrypoint sh -T backend -c "rm -rf /app/media/* && tar xzf - -C /app" < "$SRC/media.tar.gz"
docker compose start backend
echo "Restauration terminée depuis $SRC"
