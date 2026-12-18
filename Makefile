# AETHER developer commands. Run `make help`. All commands run from the repository root.
SHELL := /bin/bash
UV    := uv run
PNPM  := pnpm
ALEMBIC := $(UV) alembic -c services/api/alembic.ini

.PHONY: help setup doctor db-up db-migrate seed api worker web dev test test-backend test-web \
        test-renderer test-e2e eval lint format typecheck check contracts contracts-check \
        renderer build clean

help: ## list commands
	@grep -E '^[a-z-]+:.*##' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-16s %s\n", $$1, $$2}'

setup: ## install Python + Node deps, build the export renderer, create .env
	uv sync
	$(PNPM) install
	$(MAKE) renderer
	@test -f .env || cp .env.example .env

doctor: ## report local hardware/toolchain (local only, nothing transmitted)
	python3 scripts/doctor.py

db-up: ## start Postgres+pgvector in Docker (skip if you run Postgres natively)
	docker compose up -d db

db-migrate: ## apply database migrations
	$(ALEMBIC) upgrade head

seed: ## demo account + the five fictional golden brands, one composed post each
	$(UV) python scripts/seed_demo.py --compose

api: ## FastAPI on :8000 (auto-reload)
	$(UV) uvicorn app.main:create_app --factory --reload --host 127.0.0.1 --port 8000

worker: ## background worker
	$(UV) aether-worker

web: ## Next.js dev server on :3000
	$(PNPM) --filter web dev

dev: ## api + worker + web together (Ctrl-C stops all)
	./scripts/dev.sh

renderer: ## build the shared export renderer CLI (packages/design-schema/dist/render.mjs)
	$(PNPM) --filter @aether/design-schema build

test-backend: renderer ## Python tests: API, tenancy, worker, engines, golden renders (aether_test DB)
	$(UV) pytest -q

test-web: ## web unit tests
	$(PNPM) --filter web test

test-renderer: ## renderer unit tests (layout, escaping, rasterisation)
	$(PNPM) --filter @aether/design-schema test

test-e2e: renderer ## end-to-end in Chromium against real services (aether_e2e DB)
	$(PNPM) --filter @aether/e2e test

test: test-backend test-renderer test-web ## all unit + integration tests

eval: renderer ## golden-brand benchmark: compose + render all golden brands x formats
	$(UV) pytest -v tests/evals

lint: ## ruff + eslint
	$(UV) ruff check .
	$(UV) ruff format --check .
	$(PNPM) --filter web lint

format: ## apply ruff formatting
	$(UV) ruff format .
	$(UV) ruff check --fix .

typecheck: ## mypy (strict) + tsc for web, renderer and e2e
	$(UV) mypy
	$(PNPM) --filter web typecheck
	$(PNPM) --filter @aether/design-schema typecheck
	cd tests/e2e && $(PNPM) exec tsc -p .

contracts: ## regenerate OpenAPI + Python/TS types from the JSON Schema contracts
	$(UV) python scripts/export_openapi.py
	$(UV) python scripts/gen_contracts.py

contracts-check: ## fail if generated contracts drifted (CI)
	$(UV) python scripts/export_openapi.py --check
	$(UV) python scripts/gen_contracts.py --check

build: ## production build of the web app
	$(PNPM) --filter web build

check: lint typecheck contracts-check test ## everything CI runs except e2e

clean: ## remove build output and caches (keeps data/)
	rm -rf apps/web/.next packages/design-schema/dist .mypy_cache .ruff_cache .pytest_cache
