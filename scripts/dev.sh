#!/usr/bin/env bash
# Run API, worker and web together. Assumes Postgres is up and migrated (make db-migrate)
# and the renderer is built (make renderer).
set -euo pipefail
cd "$(dirname "$0")/.."
trap 'kill 0' EXIT INT TERM
uv run uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8000 &
uv run aether-worker &
pnpm --filter web dev &
wait
