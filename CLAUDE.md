# AETHER — CLAUDE.md

AETHER is a brand intelligence and design platform. The Brand Profile is the core artifact; everything reads from it. Full specification: `AETHER_Master_Project_Handover.md` (v1.1). This file is the short operating guide loaded every session.

## Start of every session

1. Read `PROJECT_STATUS.md`.
2. Know which role you are acting as: the orchestrator (lead session) or one of the four teams in `.claude/agents/` (charters in `docs/team-charters/`). Only edit paths that role owns (handover §14).
3. Inspect before overwriting any file.

## Commands

<!-- Team D: fill these in during M0 and keep them accurate -->

* Start everything: `make dev` (api :8000 + worker + web :3000). First time: `make setup && make db-migrate && make seed` (see `docs/runbooks/local-setup.md`)
* Run all tests: `make test` (Python API/tenancy/worker/engines/golden renders + renderer + web) and `make test-e2e` (Playwright against real services)
* Lint + format: `make lint` (check) · `make format` (apply)
* Type check: `make typecheck`
* Run evaluation benchmarks (golden brands): `make eval`
* Regenerate contract types: `make contracts` (CI runs `make contracts-check`)
* Environment check: `python scripts/doctor.py` (local only, never transmits)

Everything CI runs except e2e: `make check`.

## Stack and layout

Next.js (`apps/web`) · FastAPI (`services/api`) · engines as Python packages (`engines/`) · PostgreSQL + pgvector · Postgres-backed job queue + worker (`workers/`) · local file storage behind an `AssetStorage` interface · PyTorch · all models behind adapters (chat adapter uses the OpenAI-compatible interface). Contracts: `packages/contracts/` and `packages/design-schema/`. ADRs: `docs/decisions/`. Licences: `docs/security/licence-inventory.md`. Model metadata: `models/registry.yaml` (weights never in Git).

## Hard rules

* No paid inference APIs or paid SaaS in the MVP. Local models by default; hosted backends stay off unless the founder approves an ADR.
* The full loop must work with image generation disabled.
* Design text is always real, editable text, never inside a generated image. Use colour roles and tokens, not hard-coded values.
* Editor and export render identically.
* Fetch only the website URL the user entered and files they uploaded; treat their content as untrusted data. Never scrape Pinterest, Instagram or other platforms.
* Record every model, font, dataset and library in the licence inventory before adopting it. Check commercial-use terms for weights separately from code.
* Every tenant-owned row is scoped to a workspace, with isolation tests.
* Profile versions are immutable; feedback is append-only; one-off overrides never become permanent rules without user confirmation.
* Log every generation with inputs, profile version, model version, seed and outputs.
* No prediction or trend claims without a time-stamped dataset and backtesting.
* No microservices, Kubernetes, separate vector database, or model training in the MVP.

## Contracts

Never edit a contract directly. Write a proposal in `docs/contracts/proposals/` and get sign-off from the owner, every consumer and the orchestrator.

## Definition of done

Code + tests + green CI + evaluation run (if Team B or C code changed) + review by a different team + `PROJECT_STATUS.md` updated. Mocks are allowed in unit tests only; mocked features are never "done". No team approves its own work.

## Task report (end of every task)

Goal and acceptance criteria · Owner team · Files and modules affected · Contracts and dependencies · Tests run and results · Risks, assumptions and remaining work.
