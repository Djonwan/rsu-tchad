#!/bin/sh
# Obtient le certificat HTTPS Let's Encrypt pour $DOMAIN puis recharge Nginx en HTTPS.
# Usage : sh deployment/scripts/init-https.sh admin@rsu.td
set -e
. ./.env
EMAIL=${1:?"Indiquez l'adresse e-mail de l'administrateur"}
docker compose run --rm certbot certonly --webroot -w /var/www/certbot -d "$DOMAIN" --email "$EMAIL" --agree-tos --no-eff-email
docker compose restart frontend
echo "HTTPS activé pour https://$DOMAIN"
echo "Renouvellement : ajoutez au cron  0 3 * * 1  cd $(pwd) && docker compose run --rm certbot renew && docker compose restart frontend"
