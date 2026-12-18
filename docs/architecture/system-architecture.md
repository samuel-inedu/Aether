# AETHER — System Architecture

Status: **Stage 0 + M0** · Owner: orchestrator · Last updated: 2026-12-18 · Spec: handover v1.1
(§8, §9, §11). Decisions: `docs/decisions/`.

## Shape: modular monolith + one worker (ADR-0001)

```text
 Browser ─► Next.js  apps/web  (:3000)        same-origin rewrite /api/aether/* (HttpOnly cookie)
              │   editor = @aether/design-schema renderSvg  ◄── same code, same font files ──┐
              ▼                                                                                │
           FastAPI  services/api/app  (:8000)                                                  │
              │  modules: auth · workspaces · brands · projects · generation · exports         │
              │  engines (in-process): brand_intelligence.profile · design_brief · composition  │
              ▼                                   enqueue (same transaction)                   │
           PostgreSQL 16 + pgvector  ◄── claim FOR UPDATE SKIP LOCKED ── workers/worker.py     │
           (canonical: tenancy, profile versions,      leases · retries · heartbeats          │
            briefs, documents, exports, jobs)          design.compose → engines.composition    │
              ▲                                         design.export → Node CLI ─────────────┘
              │                                                          packages/design-schema/dist/render.mjs
              └── AssetStorage (app/core/storage) ─► LocalFileStorage (data/assets, sha256-addressed)
```

Model adapters (ADR-0007) are not wired yet: the M0 path is deterministic and uses no model.

## Code map (handover §11)

| Path | What | Owner |
|---|---|---|
| `services/api/app/main.py`, `core/`, `api/v1/` | App factory, config, DB, errors, security, jobs queue, storage, health, jobs and assets routes | Team D |
| `services/api/app/modules/auth`, `workspaces` | Users, sessions, workspaces, membership (tenancy root) | Team D |
| `services/api/app/modules/brands` | Brands, immutable profile versions, fonts catalog endpoint | Team B |
| `services/api/app/modules/projects`, `generation`, `exports` | Design projects + briefs, compose job, document versions, export jobs + downloads | Team C |
| `engines/brand_intelligence/profile` | Profile building, fact provenance/carry-over, tokens, WCAG contrast | Team B |
| `engines/design_brief` | Brief from profile + request (pins profile version) | Team B |
| `engines/composition` | Layout families (`editorial_stack/1`), deterministic compose with seed | Team C |
| `packages/design-schema` | Document schema, shared renderer, font catalog, export CLI | Team C |
| `packages/contracts` | JSON Schemas, generated Python/TS types, OpenAPI | owners per contract |
| `workers/` | Worker loop and handler registry | Team D |
| `apps/web/app`, `features/brand-profile` | Screens: sign-in, studio, brand, project | Team A |
| `apps/web/features/design-editor` | Editor canvas (shared renderer) | Team C |
| `apps/web/components`, `lib/api-client` | Shell, auth gate, UI primitives, typed API client | Team A / Team D |
| `tests/e2e`, `tests/evals` | Playwright thin path + parity; golden-brand benchmark | Team D |

## Data model (M0)

All tenant-owned tables carry `workspace_id`. Child rows reference parents with **composite
foreign keys `(workspace_id, parent_id)`**, so a row cannot point at another workspace's data even
through a bug in application code.

`users` → `user_sessions` (sha256 of token only) · `workspaces` → `workspace_members` (role) ·
`brands` → `brand_profile_versions` (immutable, unique `(brand_id, version)`) ·
`design_briefs` (pins profile version) → `design_projects` → `design_documents` (versioned
document JSON + generation log) · `exports` (→ `assets`, render log) · `assets` · `jobs`
(nullable `workspace_id` for system jobs; idempotency key unique per workspace) ·
`worker_heartbeats`.

## M0 flows

1. **Brand setup**: `POST /brands` with colours and catalog fonts → `build_profile` validates
   against `brand-profile` → v1 stored. `PATCH /brands/{id}/profile` locks the brand row and
   writes v(N+1). Unchanged facts carry over; changed ones are re-stamped.
2. **Request a post**: `POST /brands/{id}/design-projects` → `build_brief` (validated, pinned
   to the latest profile version) → project `draft`. `POST /design-projects/{id}/generate`
   (optional `Idempotency-Key`) enqueues `design.compose` and sets `generating`.
3. **Compose (worker)**: seed = crc32(project:job) → `compose()` picks the layout variant from the
   seed → document validated against `design-document` → stored with a generation log (engine,
   layout, variant, seed, profile version, model = none, image_generation = false, job id, inputs).
   Re-running the same job id is a no-op.
4. **Editor**: the web app loads the document plus tokens resolved from **the profile version the
   document was made with**, fetches the catalog TTFs from `/fonts`, and calls `renderSvg`.
5. **Export (worker)**: `POST /design-projects/{id}/export` → `design.export` → Node CLI renders
   the same document with the same fonts and rasterises with resvg → asset stored → download
   served as an attachment with `nosniff` and a sandbox CSP.

## Security and privacy (M0)

- Passwords: scrypt (n=2^14, r=8, p=1) with per-user salt; login equalises timing for unknown
  users. Sessions: random 256-bit tokens, only their sha256 stored, 14-day TTL, HttpOnly
  SameSite=Lax cookie (Bearer accepted for API clients).
- Tenancy: every handler resolves objects through `require_member`; other tenants get 404.
- Uploads: size cap, magic-byte check (PNG/JPEG/WebP), content-addressed storage with traversal
  protection; SVG/PDF uploads are refused in M0.
- Renderer output: text is XML-escaped and colour values must match `#RRGGBB`, so the SVG
  injected into the editor carries no user-controlled markup.
- Local-first: no remote fonts, CDNs, telemetry or paid APIs. Services bind to 127.0.0.1.

## Build-container environment (not the founder's machine)

From `python scripts/doctor.py` (nothing transmitted): Linux x86_64, 4 threads, 15.7 GiB RAM,
no GPU (tier C), Python 3.13, Node 22, PostgreSQL 16 + pgvector 0.6.0 native (Docker daemon
unavailable), no torch/ollama/llama.cpp. **The founder's machine has not been inspected**; image
generation viability is decided from its doctor report.
