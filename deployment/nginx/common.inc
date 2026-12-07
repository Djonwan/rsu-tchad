# Directives communes (incluses par rsu-http.conf et rsu-https.conf)
root /usr/share/nginx/html;
index index.html;
client_max_body_size 30m;
server_tokens off;

gzip on;
gzip_types text/plain text/css application/json application/javascript application/xml image/svg+xml;

add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "DENY" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;
add_header Content-Security-Policy "default-src 'self'; img-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self'; connect-src 'self'; frame-src https://www.openstreetmap.org https://www.youtube-nocookie.com https://player.vimeo.com; object-src 'none'; base-uri 'self'; form-action 'self'" always;

location /api/auth/login/ {
    limit_req zone=login burst=5 nodelay;
    proxy_pass http://backend:8000;
    include /etc/nginx/conf.d/proxy.params;
}
location ~ ^/(api|django-admin|partage|sitemap\.xml|robots\.txt) {
    proxy_pass http://backend:8000;
    include /etc/nginx/conf.d/proxy.params;
}
location /static/ { proxy_pass http://backend:8000; include /etc/nginx/conf.d/proxy.params; expires 30d; }
location /media/ {
    alias /var/www/media/;
    expires 30d;
    add_header Cache-Control "public";
    add_header X-Content-Type-Options "nosniff" always;
    location ~* \.(php|py|sh|html?)$ { deny all; }
}
location /assets/ { expires 1y; add_header Cache-Control "public, immutable"; try_files $uri =404; }
location / { try_files $uri /index.html; }
