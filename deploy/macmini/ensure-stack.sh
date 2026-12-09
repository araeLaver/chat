#!/usr/bin/env bash
set -euo pipefail

export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
export HOME="/Users/down"
export DOCKER_HOST="unix:///Users/down/.colima/default/docker.sock"

# Fast-path: already healthy
if curl -fsS -m 3 http://127.0.0.1:8081/actuator/health >/dev/null 2>&1; then
  exit 0
fi

# Ensure Colima VM is running
if ! colima status >/dev/null 2>&1; then
  colima start --cpu 4 --memory 4
fi

# Start BEAM Docker Compose stack
cd /Volumes/WorkDrive/Develop/09_chat/deploy/macmini
docker compose up -d

# Wait up to 30s for BEAM health
for _ in $(seq 1 15); do
  if curl -fsS -m 3 http://127.0.0.1:8081/actuator/health >/dev/null 2>&1; then
    exit 0
  fi
  sleep 2
done

echo "BEAM stack failed health check after startup" >&2
exit 1
