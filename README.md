# AETHER

AI-powered Brand Intelligence & Design Platform. It interviews a business, learns its visual
preferences and produces distinctive, consistent, **editable** brand designs. It is local-first:
no paid APIs, local models only.

**Status:** Milestone 1 (platform skeleton) complete. See [PROJECT_STATUS.md](PROJECT_STATUS.md).

## Quick start
```bash
python3 scripts/doctor.py   # what can this machine run? (offline)
make setup
make db-up                  # or native Postgres: docs/runbooks/local-setup.md
make db-migrate
make dev                    # http://localhost:3000
make check                  # lint + types + tests
```

## Layout
```
apps/web/            Next.js 16 shell (pnpm workspace)
backend/             Python modular monolith: `aether` package (API + worker), Alembic migrations, tests
scripts/             doctor.py, dev.sh
infra/               Postgres init
docs/                architecture, ADRs, agent charters, contracts, licences, runbooks, plans
```

Read in this order: [CLAUDE.md](CLAUDE.md) → [architecture](docs/architecture/system-architecture.md)
→ [ADRs](docs/adr/) → [milestones](docs/plans/milestones.md) → [contract proposals](docs/contracts/proposals.md).
