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

docker compose pull || true

if [ "${BEAM_USE_LOCAL_BUILD:-0}" = "1" ]; then
  echo "[macmini] BEAM_USE_LOCAL_BUILD=1, building local image."
  docker build -t "${BEAM_IMAGE:-beam-server:latest}" ../..
fi

docker compose up -d
echo "[macmini] deployment started."
echo "[macmini] logs: ./logs.sh"
