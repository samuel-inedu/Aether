#!/usr/bin/env bash
# Started by Playwright (tests/e2e): fresh-migrated aether_e2e database, then API + worker.
# Playwright stops the whole process group when the run ends.
set -euo pipefail
cd "$(dirname "$0")/.."
export AETHER_DATABASE_URL="${AETHER_E2E_DATABASE_URL:-postgresql+psycopg://aether:aether@localhost:5432/aether_e2e}"
export AETHER_STORAGE_ROOT="${AETHER_STORAGE_ROOT:-$PWD/data/e2e-assets}"
export AETHER_WORKER_POLL_INTERVAL_S=0.2
rm -rf "$AETHER_STORAGE_ROOT"
uv run alembic -c services/api/alembic.ini downgrade base
uv run alembic -c services/api/alembic.ini upgrade head
trap 'kill 0' EXIT INT TERM
uv run aether-worker &
uv run uvicorn app.main:create_app --factory --host 127.0.0.1 --port "${AETHER_E2E_API_PORT:-8100}" &
wait
