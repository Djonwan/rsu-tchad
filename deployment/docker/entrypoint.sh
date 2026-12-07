#!/bin/sh
set -e
echo "→ Attente de PostgreSQL…"
until python -c "import psycopg,os;psycopg.connect(dbname=os.environ['POSTGRES_DB'],user=os.environ['POSTGRES_USER'],password=os.environ['POSTGRES_PASSWORD'],host=os.environ.get('POSTGRES_HOST','db')).close()" 2>/dev/null; do sleep 2; done
python manage.py migrate --noinput
python manage.py collectstatic --noinput -v0
if [ -n "$DJANGO_SUPERUSER_USERNAME" ]; then
  python manage.py createsuperuser --noinput 2>/dev/null || true
fi
if [ "$SEED_ON_START" = "1" ]; then
  python manage.py seed_rsu
fi
exec "$@"
