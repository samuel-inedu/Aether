# Local setup runbook

Everything runs on your machine. No paid APIs, no remote fonts, nothing is transmitted.

## Prerequisites

Python 3.12+, [uv](https://docs.astral.sh/uv/), Node 20+ (22 recommended) with pnpm 10, and
**either** Docker **or** a native PostgreSQL 16 with pgvector.

```bash
python3 scripts/doctor.py
```

```bash
make setup
```

`make setup` runs `uv sync`, `pnpm install`, builds the export renderer
(`packages/design-schema/dist/render.mjs`) and copies `.env.example` to `.env`.

## Database, option A: Docker

```bash
make db-up
```

This uses `pgvector/pgvector:0.8.0-pg16` and creates `aether`, `aether_test` and `aether_e2e`
with the vector extension (`infra/postgres/init.sql`).

## Database, option B: native Postgres (e.g. Ubuntu)

```bash
sudo apt-get install postgresql-16 postgresql-16-pgvector
```

```bash
sudo -u postgres psql -c "CREATE ROLE aether LOGIN PASSWORD 'aether' CREATEDB;"
```

```bash
for db in aether aether_test aether_e2e; do sudo -u postgres psql -c "CREATE DATABASE $db OWNER aether;" && sudo -u postgres psql -d $db -c "CREATE EXTENSION vector;"; done
```

(macOS: `brew install postgresql@16 pgvector`.) A superuser creates the extension because the app
role is not one; migrations only run `CREATE EXTENSION IF NOT EXISTS`.

## Run

```bash
make db-migrate
```

```bash
make seed
```

```bash
make dev
```

Open http://localhost:3000 → **Open studio**. Sign in with the demo account printed by
`make seed` (local only), or create an account. The home page's System status panel should
show **ready** (database, pgvector, migrations, storage, worker, export renderer).

## The M0 thin path by hand

1. Create a workspace, then a brand: name, primary/background/text colours, display and body fonts
   from the open-licence catalog → Brand Profile **v1**.
2. Optional: **Correct profile** → saves **v2**; v1 stays unchanged.
3. **New social post**: format, headline, optional body and call to action → **Generate design**.
4. The worker composes the layout; the editor shows it, rendered with the same renderer and font
   files as export.
5. **Export PNG** → **Download PNG** (1080×1080 or 1080×1350).

## Verify

```bash
make check
```

```bash
make test-e2e
```

```bash
make eval
```

`make check` = ruff, ruff format, eslint, mypy --strict, tsc (web, renderer, e2e), contract drift,
pytest (API, tenancy, worker, engines, golden renders) and vitest. `make test-e2e` starts its own
API (:8100), worker and production web build (:3100) against `aether_e2e` and drives Chromium;
set `PLAYWRIGHT_BROWSERS_PATH` if your Playwright browsers live elsewhere (first time:
`pnpm --filter @aether/e2e exec playwright install chromium`).

## Troubleshooting

- `renderer not built` in readiness or export failures → `make renderer`.
- Fonts missing in the editor → `pnpm --filter web dev` copies them to `apps/web/public/fonts`
  (the `predev`/`prebuild` script).
- Worker shows **degraded** → is `make worker` (or `make dev`) running? The heartbeat goes stale
  after 30 s.
