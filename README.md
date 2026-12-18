# AETHER

AI-powered Brand Intelligence & Design Platform. It interviews a business, learns its visual
preferences and produces distinctive, consistent, **editable** brand designs. It is local-first:
no paid APIs, local models only.

**Status:** Stage 0 + M0 walking skeleton built and tested; awaiting founder demo and sign-offs.
See [PROJECT_STATUS.md](PROJECT_STATUS.md).

## Quick start

```bash
python3 scripts/doctor.py
```

```bash
make setup
```

```bash
make db-up
```

(or native Postgres: [runbook](docs/runbooks/local-setup.md))

```bash
make db-migrate && make seed && make dev
```

Then open http://localhost:3000. To verify: `make check` (lint, types, contracts, tests),
`make test-e2e` (real services in Chromium), `make eval` (golden brands).

## Layout (handover §11)

```text
apps/web/                 Next.js app: app/ (screens), features/ (brand-profile, design-editor), lib/api-client
services/api/             FastAPI: app/{main.py, core/, api/v1/, modules/}, migrations/, tests/
engines/                  brand_intelligence/profile, design_brief, composition (Python packages)
workers/                  Postgres job-queue worker and handler registry
packages/contracts/       JSON Schemas (source of truth), generated Python/TS types, openapi.json
packages/design-schema/   editor document schema, shared renderer, OFL font catalog, export CLI
data/fixtures/golden/     five fictional golden brands
tests/e2e, tests/evals    Playwright thin path + parity; golden-brand benchmark
models/registry.yaml      model metadata (no weights in Git; none adopted yet)
docs/                     architecture, decisions (ADRs), team charters, contracts, security, runbooks, plans
.claude/agents/           the four team subagents
```

Read in this order: [CLAUDE.md](CLAUDE.md) → [PROJECT_STATUS.md](PROJECT_STATUS.md) →
[architecture](docs/architecture/system-architecture.md) → [ADRs](docs/decisions/) →
[milestones](docs/plans/milestones.md) → [contracts](docs/contracts/README.md).
