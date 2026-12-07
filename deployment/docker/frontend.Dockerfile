# Étape 1 : compilation du site (Vite + TypeScript + Tailwind)
FROM node:20-alpine AS build
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ .
RUN npm run build

# Étape 2 : service par Nginx (reverse proxy vers l'API Django)
FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY deployment/nginx/ /etc/nginx/templates-src/
COPY deployment/docker/nginx-start.sh /docker-entrypoint.d/40-rsu.sh
RUN chmod +x /docker-entrypoint.d/40-rsu.sh
