#!/usr/bin/env sh
set -eu

if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
  docker compose config >/dev/null
elif command -v docker-compose >/dev/null 2>&1; then
  docker-compose config >/dev/null
else
  echo "Docker Compose is not installed; skipping compose validation."
fi

npm run lint --prefix frontend

if command -v go >/dev/null 2>&1; then
  (cd backend && GOCACHE=/private/tmp/sentinelos-go-cache go test ./...)
else
  echo "Go is not installed; skipping backend tests."
fi

if command -v python3 >/dev/null 2>&1; then
  python3 -m compileall ai-engine
else
  python -m compileall ai-engine
fi
