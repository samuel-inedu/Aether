# AETHER developer commands. Run `make help`.
SHELL := /bin/bash
UV    := cd backend && uv run
PNPM  := pnpm

.PHONY: help setup doctor db-up db-migrate api worker web dev test test-backend test-web \
        lint typecheck check contracts contracts-check build clean

help: ## list commands
	@grep -E '^[a-z-]+:.*##' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-16s %s\n", $$1, $$2}'

setup: ## install backend + web dependencies
	cd backend && uv sync
	$(PNPM) install
	@test -f backend/.env || cp backend/.env.example backend/.env

doctor: ## report local hardware/toolchain (nothing transmitted)
	python3 scripts/doctor.py

db-up: ## start Postgres+pgvector in Docker (skip if you run Postgres natively)
	docker compose up -d db

db-migrate: ## apply database migrations
	$(UV) alembic upgrade head

api: ## run the FastAPI server on :8000
	$(UV) uvicorn aether.api.main:create_app --factory --reload --host 127.0.0.1 --port 8000

worker: ## run the background worker
	$(UV) aether-worker

web: ## run the Next.js dev server on :3000
	$(PNPM) --filter web dev

dev: ## run api + worker + web together (Ctrl-C stops all)
	./scripts/dev.sh

test-backend: ## backend tests (needs Postgres; uses aether_test database)
	$(UV) pytest -q

test-web: ## web unit tests
	$(PNPM) --filter web test

test: test-backend test-web ## all tests

lint: ## ruff + eslint
	$(UV) ruff check . ../scripts
	$(UV) ruff format --check . ../scripts
	$(PNPM) --filter web lint

typecheck: ## mypy (strict) + tsc
	$(UV) mypy
	$(PNPM) --filter web typecheck

contracts: ## regenerate docs/contracts/openapi.json from the API
	$(UV) python -m aether.tools.export_openapi ../docs/contracts/openapi.json

build: ## production build of the web app
	$(PNPM) --filter web build

check: lint typecheck test ## everything CI runs
