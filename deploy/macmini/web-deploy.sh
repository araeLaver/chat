#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

if [ ! -f .env ]; then
  echo "[macmini] .env file not found."
  echo "Run: cp .env.example .env"
  exit 1
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

FRONTEND_API_URL="${VITE_API_URL:-${EXPO_PUBLIC_API_URL:-http://localhost:8081}}"
FRONTEND_WS_URL="${VITE_WS_URL:-${EXPO_PUBLIC_WS_URL:-ws://localhost:8081/ws}}"

echo "[macmini] building frontend with:"
echo "  VITE_API_URL=${FRONTEND_API_URL}"
echo "  VITE_WS_URL=${FRONTEND_WS_URL}"

cd ../../frontend
VITE_API_URL="${FRONTEND_API_URL}" \
VITE_WS_URL="${FRONTEND_WS_URL}" \
npm run build

echo "[macmini] frontend build complete: $(pwd)/dist"

cd "$SCRIPT_DIR"
if docker compose ps -q caddy 2>/dev/null | grep -q .; then
  echo "[macmini] reloading caddy proxy..."
  docker compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile || docker compose restart caddy
  echo "[macmini] caddy reloaded successfully."
fi
