#!/bin/sh
# Choisit la configuration HTTPS si le certificat existe, sinon la configuration HTTP (amorçage).
set -e
if [ -f "/etc/letsencrypt/live/${DOMAIN}/fullchain.pem" ]; then
  envsubst '${DOMAIN}' < /etc/nginx/templates-src/rsu-https.conf > /etc/nginx/conf.d/default.conf
else
  echo "Certificat absent : démarrage en HTTP (obtenir le certificat avec deployment/scripts/init-https.sh)"
  envsubst '${DOMAIN}' < /etc/nginx/templates-src/rsu-http.conf > /etc/nginx/conf.d/default.conf
fi
cp /etc/nginx/templates-src/common.inc /etc/nginx/conf.d/common.inc.part
cp /etc/nginx/templates-src/proxy.params /etc/nginx/conf.d/proxy.params
