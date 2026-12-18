# AETHER — Project status

Last updated: 2026-12-18 · Current milestone: **M1 complete → awaiting review before M2**

## Summary
| Milestone | State |
|---|---|
| M0 Foundations | ✅ Done |
| M1 Platform skeleton | ✅ Done, demonstrated live |
| M2 Brand setup + interview | ⏸ Not started (gated on review + master handover) |

## Open items / blockers
1. **`AETHER_Master_Project_Handover.md` is not in the repo.** Docs, charters and milestones are
   derived from `CLAUDE.md` and marked provisional. Reconcile before M2.
2. Draft contracts in `docs/contracts/proposals.md` need owner sign-off before parallel M2 work.
3. No authentication yet: the API binds to 127.0.0.1 only. Local accounts are planned for M6 (earlier if
   the handover requires multi-user).
4. Asset deletion needs reference counting (content-addressed dedupe), an M2 task.

## Environment verified (dev container, via `scripts/doctor.py`)
Linux x86_64, 4 threads, 15.7 GiB RAM, **no GPU → capability tier C** (deterministic composition
fallback instead of diffusion). Python 3.13, Node 22, pnpm 10.28, uv, PostgreSQL 16.15 + pgvector
0.6.0. The Docker CLI is present but its daemon is unavailable in this container, so the compose
file is untested here.

---

## Task reports

### M0-1 Environment doctor
- **Goal:** report hardware/toolchain/inference backends locally, with nothing transmitted.
- **Acceptance:** OS, CPU arch, RAM, GPU/VRAM or unified memory, disk, Python, Node, Docker,
  Postgres, torch/TF/Ollama/llama.cpp; capability tier; `--json`; stdlib only; no network.
- **Owner:** Agent 6 · **Files:** `scripts/doctor.py`, `backend/tests/test_doctor.py`
- **Contracts:** tier A–D feeds model-adapter selection (ADR-0006).
- **Tests:** 2 tests (JSON shape, human output) pass. Manual run: tier C.
- **Risks:** Windows/ROCm/Apple branches are untested on real hardware.

### M0-2 Docs, ADRs, licences, charters, milestones
- **Owner:** Agent 0 (+6 for licences) · **Files:** `docs/**`, `PROJECT_STATUS.md`
- ADR-0001…0005 accepted, ADR-0006 proposed. The licence inventory was read from installed package
  metadata; psycopg is LGPL-3.0 (OK unmodified); no models adopted.
- **Risk:** provisional until the handover is reconciled.

### M1-1 Monorepo + tooling
- **Goal:** one-command lint, typecheck, test and run.
- **Owner:** Agent 6 · **Files:** `Makefile`, `package.json`, `pnpm-workspace.yaml`,
  `backend/pyproject.toml`, `scripts/dev.sh`, `docker-compose.yml`, `infra/postgres/init.sql`
- **Tests:** `make check` → ruff ✅, ruff format ✅, eslint ✅, mypy --strict ✅ (31 files),
  tsc ✅, pytest **31 passed**, vitest **6 passed**; `pnpm build` ✅.

### M1-2 FastAPI health/readiness
- **Acceptance:** `/health` liveness; `/health/ready` checks DB, pgvector, migration head, storage,
  and worker heartbeat; returns 503 when degraded.
- **Owner:** Agent 5/6 · **Files:** `backend/src/aether/api/**`
- **Tests:** `test_api.py` (health, degraded without worker, ready with worker).

### M1-3 PostgreSQL + pgvector + migrations
- **Owner:** Agent 6 · **Files:** `backend/src/aether/db/**`, `backend/migrations/**`
- **Tests:** downgrade→upgrade round trip; ORM↔migration autogenerate diff is empty; pgvector cosine
  nearest-neighbour query returns the expected order.

### M1-4 Asset storage abstraction
- **Owner:** Agent 6 · **Files:** `backend/src/aether/storage/**`, `api/routes/assets.py`
- **Contracts:** `AssetStorage` Protocol (ADR-0005); asset provenance `source`.
- **Tests:** round trip and dedupe, size cap leaves no temp files, 4 path-traversal/invalid-key
  cases, delete; API upload → verify job → download is byte-identical; type 415, size 413;
  tampered bytes → verify job fails "checksum mismatch".

### M1-5 Background worker
- **Owner:** Agent 6 · **Files:** `backend/src/aether/{jobs,worker}/**`
- **Contracts:** job kinds `<module>.<verb>`; handlers idempotent (ADR-0004).
- **Tests:** success; retry with backoff then failure; unknown kind fails permanently; expired lease
  reclaimed; **4 concurrent claimers × 20 jobs → no double claims**; heartbeat upsert; graceful stop.

### M1-6 Next.js shell
- **Owner:** Agent 5 · **Files:** `apps/web/**`
- Same-origin proxy `/api/aether/*` → API (no CORS); no remote fonts (works offline).
- **Tests:** vitest 6 (payload guard, 200, degraded 503 body, 502 error page, network failure).

### M1 live demonstration (2026-12-18)
`make dev` started API + worker + web against real Postgres:
- `GET :3000/api/aether/health/ready` → `ready` (database, pgvector 0.6.0, migrations 0001,
  1 live worker, storage).
- PNG uploaded through the web proxy → `asset.verify` job succeeded in about 1 s → download matched
  the upload byte for byte.
- `system.ping` job enqueued → succeeded with the worker id.
- Browser (Playwright/Chromium) shows **ready** ([screenshot](docs/assets/m1-shell-ready.png)).
  After killing the worker, the panel showed **degraded · Background worker not ready · 0 live
  worker(s)** once the 30 s heartbeat window expired.
