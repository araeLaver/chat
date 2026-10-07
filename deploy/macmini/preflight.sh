#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

if [ ! -f .env ]; then
  echo "[preflight] missing .env"
  echo "Run: ./init-env.sh <public-domain>"
  exit 1
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

require_command() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "[preflight] missing command: $1"
    exit 1
  fi
}

require_command docker
require_command curl
require_command openssl
require_command npm

docker compose version >/dev/null

if [ -z "${PUBLIC_DOMAIN:-}" ]; then
  echo "[preflight] PUBLIC_DOMAIN is empty"
  exit 1
fi

if [ -z "${JWT_SECRET:-}" ] || [ "${JWT_SECRET}" = "replace-with-256-bit-or-higher-secret" ]; then
  echo "[preflight] JWT_SECRET is not configured"
  exit 1
fi

if [ -z "${POSTGRES_PASSWORD:-}" ] || [ "${POSTGRES_PASSWORD}" = "change-this-db-password" ]; then
  echo "[preflight] POSTGRES_PASSWORD is not configured"
  exit 1
fi

if [ -d ../../frontend ] && [ ! -d ../../frontend/node_modules ]; then
  echo "[preflight] frontend/node_modules missing; run npm install in frontend"
  exit 1
fi

if [ -d ../../mobile ] && [ ! -d ../../mobile/node_modules ]; then
  echo "[preflight] warning: mobile/node_modules missing; server/web deployment can continue"
fi

docker compose config >/dev/null

echo "[preflight] ok"
