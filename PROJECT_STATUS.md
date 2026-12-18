# AETHER — Project status

Last updated: 2026-12-18 · Spec: handover v1.1 · Phase: **Stage 0 + M0 built and tested → awaiting
founder demo review before M1**

## Summary

| Stage | State |
|---|---|
| Stage 0 — preflight, contracts, ADRs, licences | Mostly done. **Blocked:** model benchmark; founder-machine report. Contract sign-off pending. |
| M0 — walking skeleton | Thin path works end to end against real services; e2e, tenant isolation and golden-brand eval pass, and **CI is green on GitHub** (run 50272134469). |
| M1+ | Not started (needs founder go-ahead after the M0 demo). |

## Blockers and decisions needed (founder)

1. **Handover file not in the repo.** It was pasted into chat, so it is not committed. Please add
   `AETHER_Master_Project_Handover.md` to the repo root so it can be committed byte-exact; it was
   not retyped. Charters and agent files were copied verbatim from the pasted text.
2. **Run `python3 scripts/doctor.py` on your machine** and share the output. The only machine
   inspected so far is the build container (CPU-only, tier C), which is not your machine.
3. **Stage 0 model benchmark is blocked here:** huggingface.co, ollama.com and registry.ollama.ai
   are refused by this container's network policy. Either allow those hosts for this environment
   or run the benchmark locally. No model is adopted (`models/registry.yaml`). M0 needs none.
4. **Confirm the first asset type:** social post, square 1080×1080 + portrait 1080×1350 (the
   handover default, implemented).
5. **ADR-0016** (OpenAI-compatible chat adapter, hosted backends off) and **ADR-0019** (agency
   wedge) are marked Proposed pending your decision.

## Requests to other teams

- **All teams → Proposal 0001** (`docs/contracts/proposals/0001-stage0-contracts.md`): review and
  sign off the v1 contracts. Built provisionally; nothing is signed off yet.
- **Team A:** review the five golden brands (written by the orchestrator, not Team A).
  `hearth-and-loom` switched from Playfair Display to DM Serif Display (see licences below).
  Review the M0 screens' copy and empty/error states.
- **Team B:** confirm `facts.value` typing and token naming (`brand.on_primary`).
- **Team C:** review ADR-0017 (shared renderer) and the `editorial_stack/1` layout; decide whether
  M1 editing needs rotation/grouping in `design-document`.
- **Team D (verification gate):** every M0 change below was written in one session and has **not
  had an independent cross-team review**, so none of it meets the full definition of done yet.

## Incomplete work and known risks

- Cross-team review and contract sign-off (see above).
- `docker compose` is untested here (no Docker daemon in the container); native Postgres used.
- Playfair Display was removed from the font catalog: it declares a Reserved Font Name, and our
  copy was subset and converted, which may make it a Modified Version. Revisit with upstream TTFs.
- Asset deletion (content-addressed dedupe) needs reference counting before deletes are exposed.
- M0 "editor" displays the document through the shared renderer; direct manipulation is M1.

---

## Task reports

### S0-1 Repository restructure to handover §11
- **Goal / acceptance:** layout matches §11 and §14 path ownership; nothing lost; all tests pass.
- **Owner:** orchestrator + Team D.
- **Files:** `backend/` → `services/api/{app,migrations,tests}`, `engines/`, `workers/`, root
  `pyproject.toml`/`uv.lock`; `apps/web/src` → `apps/web/{app,components,features,lib/api-client}`.
- **Contracts:** none changed.
- **Tests:** full suite green after the move (see M0-6).
- **Risks:** history of moved files follows `git mv` where possible.

### S0-2 Shared contracts (JSON Schema → Python + TS)
- **Goal / acceptance:** §14.6 contracts as JSON Schema; generated types; CI fails on drift.
- **Owner:** orchestrator (drafting for owners B, C, D).
- **Files:** `packages/contracts/**`, `packages/design-schema/schema/`, `scripts/gen_contracts.py`,
  `scripts/gen_contracts_ts.mjs`, `scripts/export_openapi.py`, `docs/contracts/**`.
- **Tests:** `test_contracts.py` (OpenAPI current, generated types current, schemas valid,
  `JobOut` == `job` schema fields); engines validate every profile/brief/document at runtime.
- **Risks:** sign-off pending (proposal 0001).

### S0-3 ADRs, charters, subagents, licences, model registry
- **Owner:** orchestrator; licences Team D.
- **Files:** `docs/decisions/0001–0019`, `docs/team-charters/*`, `.claude/agents/*` (verbatim from
  Appendix A), `docs/security/licence-inventory.md`, `models/registry.yaml`, `CLAUDE.md` (founder's
  text with Team D's commands filled in), `docs/plans/milestones.md`, architecture doc, runbook.
- **Tests:** n/a (docs). Licence data read from installed package metadata and each font's OFL.txt.
- **Risks:** ADR-0016 and ADR-0019 need founder decisions.

### S0-4 Golden brands (fixtures)
- **Owner:** Team A (drafted by orchestrator, review requested).
- **Files:** `data/fixtures/golden/*.json` (5 fictional brands, each with a sample brief).
- **Tests:** `tests/evals/test_golden_brands.py`: all 5 brands × 2 formats compose, validate and
  render with **no text overflow** (10/10).

### M0-1 Auth, workspaces, tenancy
- **Owner:** Team D. **Files:** `services/api/app/modules/{auth,workspaces}`, `core/security.py`,
  `api/deps.py`, migration `0002`.
- **Acceptance:** register/login/logout/me; HttpOnly cookie + Bearer; every tenant row scoped to a
  workspace; other tenants get 404; composite FKs enforce same-workspace references.
- **Tests:** auth flows (duplicate 409, bad password 401, short password 422, cookie logout);
  `test_tenant_isolation`: user B gets 404 on 12 reads and 6 writes into A's workspace; UI e2e
  isolation test.

### M0-2 Brand Profile v1 from manual colours and fonts
- **Owner:** Team B. **Files:** `engines/brand_intelligence/profile`, `modules/brands`.
- **Acceptance:** profile validates against the contract; versions immutable; correction → v(N+1);
  unchanged facts carry over; fonts only from the OFL catalog; contrast warning below 4.5:1.
- **Tests:** 7 engine tests + API tests (v1→v2 immutability, unknown font 422, contrast warning).

### M0-3 Design Brief + composition + compose job
- **Owner:** Team B (brief), Team C (composition, projects, generation).
- **Files:** `engines/design_brief`, `engines/composition`, `modules/{projects,generation}`.
- **Acceptance:** brief pins profile version and uses tokens only; worker composes one layout
  deterministically from a logged seed; generation log has inputs, profile version, model
  (none), seed, layout; idempotent per job; `Idempotency-Key` supported.
- **Tests:** brief tests, determinism/token tests, API thin path, idempotency test, golden eval.

### M0-4 Shared renderer, editor view, PNG/SVG/JSON export
- **Owner:** Team C. **Files:** `packages/design-schema/src/**`, `apps/web/features/design-editor`,
  `modules/exports`, `.../dist/render.mjs` (built).
- **Acceptance:** the editor and export use the same `renderSvg` and the same font files;
  real `<text>` elements; overflow flagged; colour values restricted to `#RRGGBB`.
- **Tests:** 8 renderer tests (wrapping, shrink-to-fit, overflow, escaping, colour validation,
  raster); API export PNG is a 1080×1080 PNG; **e2e parity: 0.002% differing pixels between the
  editor (Chromium) and the exported PNG, negative control 8.07%** (threshold < 2%).

### M0-5 Web screens
- **Owner:** Team A (screens), Team D (API client).
- **Files:** `apps/web/app/{login,studio/**}`, `features/brand-profile`, `components/*`,
  `lib/api-client/*`.
- **Tests:** vitest 13 (API client errors/proxy/poll); e2e thin path, isolation, auth redirect.

### M0-6 Tooling, CI, seed, e2e harness
- **Owner:** Team D. **Files:** `Makefile`, `scripts/{dev.sh,e2e_backend.sh,seed_demo.py}`,
  `tests/e2e/**`, `.github/workflows/ci.yml`, `infra/postgres/init.sql` (+`aether_e2e`).
- **Results (build container, 2026-12-18):** `make check` ✅: ruff + format ✅, eslint ✅,
  mypy --strict ✅ (78 files), tsc (web, renderer, e2e) ✅, contracts-check ✅, **pytest 63
  passed** (incl. 10 golden renders), renderer vitest 8 ✅, web vitest 13 ✅. `make test-e2e`:
  **3 passed**. GitHub Actions run 50272134469 (commit c2a6ae7): lint, types, contracts, tests and e2e all passed. `make seed`: 5 brands, 5 posts composed.

### M0 live demonstration (2026-12-18)
API + worker + production web build against the dev database, seeded with `make seed`:
readiness `ready` (database, pgvector 0.6.0, migrations 0002, 1 live worker, renderer, storage).
Signed in as the local demo user → studio → Ledgerly → composed post → **Export PNG** → download.
Screenshots: [home/status](docs/assets/m0-home-status.png) · [studio](docs/assets/m0-studio.png) ·
[brand profile](docs/assets/m0-brand-profile.png) · [editor + export](docs/assets/m0-editor-export.png)
· [exported PNG](docs/assets/m0-export-ledgerly.png).
