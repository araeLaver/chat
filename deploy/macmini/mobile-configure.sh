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

API_URL="${EXPO_PUBLIC_API_URL:-http://localhost:8081}"
WS_URL="${EXPO_PUBLIC_WS_URL:-ws://localhost:8081/ws}"
TARGET="../../mobile/src/config/endpoints.ts"

cat > "$TARGET" <<EOF
export const PROD_API_BASE_URL = '${API_URL}';
export const PROD_WS_URL = '${WS_URL}';
EOF

echo "[macmini] mobile endpoint config written: $TARGET"
echo "  PROD_API_BASE_URL=${API_URL}"
echo "  PROD_WS_URL=${WS_URL}"
