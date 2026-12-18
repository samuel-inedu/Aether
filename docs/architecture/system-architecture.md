# AETHER — System Architecture

Status: **Milestone 1 baseline** · Owner: Agent 0 (CTO) · Last updated: 2026-12-18

> The master handover (`AETHER_Master_Project_Handover.md`) has not yet been added to the
> repository. This document is derived from `CLAUDE.md` and must be reconciled against the
> handover when it arrives (tracked in `PROJECT_STATUS.md`).

## Shape: modular monolith + background workers (ADR-0002)

```
 Browser ──► Next.js (apps/web, :3000)
               │  /api/aether/* rewrite (same-origin, no CORS)
               ▼
            FastAPI  (backend/src/aether/api, :8000) ──┐
               │                                       │ enqueue
               ▼                                       ▼
            PostgreSQL 16 + pgvector  ◄──── claim (SKIP LOCKED) ──── Worker(s)
            (canonical store, jobs,                       (backend/src/aether/worker)
             vectors)                                      │
               ▲                                           ▼
               └──────── AssetStorage protocol ──► LocalFileStorage (var/assets, sha256-addressed)
                                                   (S3-compatible adapter later)
                                                           │
                                     Model adapters (M3+) ─┘  local-only: PyTorch / Ollama /
                                                              llama.cpp / deterministic fallback
```

One Python package (`aether`) holds both process entrypoints, `aether-api` and `aether-worker`.
They share models, storage and services and differ only in how they are driven.

## Module map (backend/src/aether)

| Module | Responsibility | Status |
|---|---|---|
| `config` | Typed env config (`AETHER_*`) | M1 ✅ |
| `db` | Engine/session, ORM models, Alembic migrations | M1 ✅ |
| `storage` | `AssetStorage` protocol + `LocalFileStorage` | M1 ✅ |
| `jobs` | Postgres job queue, handler registry | M1 ✅ |
| `worker` | Poll/claim/execute loop, heartbeats, graceful stop | M1 ✅ |
| `api` | HTTP routes, schemas (OpenAPI = contract) | M1 ✅ (system, jobs, assets) |
| `brand` | Workspaces, interview, Brand Profile, brand memory | M2+ |
| `discovery` | Visual discovery, embeddings (pgvector) | M3 |
| `models` | Model adapters (embeddings, VLM, image gen, LLM) | M3 |
| `design` | Design Brief, composition engine (real text), export | M4 |
| `evaluation` | Scoring, feedback, eval harness | M5 |

**Rule:** modules talk to each other through service functions and typed schemas. They never
reach into another module's tables. A module that needs an external capability (model, storage)
depends on a Protocol and never on a concrete backend.

## Key flows (M1)

- **Readiness**: `/health/ready` checks DB, pgvector, migration head, storage write probe and a
  live worker heartbeat (<30 s). It returns 503 + `degraded` if any check fails, and the web shell renders that.
- **Asset ingest**: upload → size/type check → streamed to temp → sha256 → atomic rename to
  `sha256/aa/bb/<digest>` → `assets` row (with provenance `source`) → `asset.verify` job → worker
  re-hashes and stamps `verified_at`.

## Cross-cutting

- **Local-first**: no remote fonts, no telemetry, no paid APIs; all ports bind to 127.0.0.1.
- **Contracts**: `docs/contracts/openapi.json` is generated from the code, and a test fails on drift.
- **Testing**: backend tests run against a real Postgres (`aether_test`), not mocks.
