#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

if [ "${1:-}" = "" ]; then
  echo "Usage: ./init-env.sh <public-domain> [--force]"
  echo "Example: ./init-env.sh chat.example.com"
  exit 1
fi

DOMAIN="$1"
FORCE="${2:-}"
HTTP_PORT="80"
PUBLIC_DOMAIN="${DOMAIN}"
PUBLIC_ORIGIN="https://${DOMAIN}"
PUBLIC_WS_ORIGIN="${PUBLIC_ORIGIN/https:/wss:}"

if [ "$DOMAIN" = "localhost" ] || [ "$DOMAIN" = "127.0.0.1" ]; then
  PUBLIC_DOMAIN=":80"
  HTTP_PORT="8081"
  PUBLIC_ORIGIN="http://${DOMAIN}:${HTTP_PORT}"
  PUBLIC_WS_ORIGIN="ws://${DOMAIN}:${HTTP_PORT}"
fi

if [ -f .env ] && [ "$FORCE" != "--force" ]; then
  echo "[macmini] .env already exists. Move it first if you want to regenerate it."
  exit 1
fi

if command -v openssl >/dev/null 2>&1; then
  DB_PASSWORD="$(openssl rand -hex 32)"
  JWT_SECRET="$(openssl rand -hex 64)"
else
  echo "[macmini] openssl is required to generate secrets."
  exit 1
fi

cat > .env <<EOF
POSTGRES_DB=beam
POSTGRES_USER=beam
POSTGRES_PASSWORD=${DB_PASSWORD}
POSTGRES_SCHEMA=chat
DATABASE_SSL=false
DATABASE_SSLMODE=disable

BEAM_IMAGE=beam-server:latest
BEAM_USE_LOCAL_BUILD=1
SPRING_PROFILES_ACTIVE=prod
PORT=8080
EXTERNAL_PORT=8080
HTTP_PORT=${HTTP_PORT}

JWT_SECRET=${JWT_SECRET}

PUBLIC_DOMAIN=${PUBLIC_DOMAIN}
CORS_ALLOWED_ORIGINS=${PUBLIC_ORIGIN}
EXPO_PUBLIC_API_URL=${PUBLIC_ORIGIN}
EXPO_PUBLIC_WS_URL=${PUBLIC_WS_ORIGIN}/ws

MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=
MAIL_PASSWORD=
MANAGEMENT_HEALTH_MAIL_ENABLED=false
SERVER_SERVLET_SESSION_COOKIE_SECURE=false
EOF

echo "[macmini] .env created for ${DOMAIN}"
echo "[macmini] next: ./web-deploy.sh && ./mobile-configure.sh && ./deploy.sh"
