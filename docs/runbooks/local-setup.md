# Local setup runbook

## Prerequisites
Python 3.12+, [uv](https://docs.astral.sh/uv/), Node 20+ with pnpm 10, and **either** Docker
**or** a native PostgreSQL 16 with pgvector.

```bash
python3 scripts/doctor.py        # check your machine (offline; nothing is sent anywhere)
make setup                       # uv sync + pnpm install + backend/.env
```

## Database: option A (Docker)
```bash
make db-up                       # pgvector/pgvector:0.8.0-pg16; creates aether + aether_test with the vector extension
```

## Database: option B (native Postgres, e.g. Ubuntu)
```bash
sudo apt-get install postgresql-16 postgresql-16-pgvector
sudo -u postgres psql -c "CREATE ROLE aether LOGIN PASSWORD 'aether' CREATEDB;"
sudo -u postgres psql -c "CREATE DATABASE aether OWNER aether;" -c "CREATE DATABASE aether_test OWNER aether;"
sudo -u postgres psql -d aether -c "CREATE EXTENSION vector;"
sudo -u postgres psql -d aether_test -c "CREATE EXTENSION vector;"
```
(macOS: `brew install postgresql@16 pgvector`.) The extension is created by a superuser because
the app role isn't one, and the migration only runs `CREATE EXTENSION IF NOT EXISTS`.

## Run
```bash
make db-migrate
make dev                         # api :8000, worker, web :3000
```
Open http://localhost:3000. The System status panel should show **ready**. Stop the worker and it
turns **degraded** within about 30 s.

## Verify
```bash
make check                       # ruff, ruff format, eslint, mypy --strict, tsc, pytest, vitest
```
