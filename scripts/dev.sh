#!/usr/bin/env bash
# Run API, worker and web together. Assumes Postgres is up and migrated (make db-migrate).
set -euo pipefail
cd "$(dirname "$0")/.."
trap 'kill 0' EXIT INT TERM
(cd backend && uv run uvicorn aether.api.main:create_app --factory --host 127.0.0.1 --port 8000) &
(cd backend && uv run aether-worker) &
pnpm --filter web dev &
wait
