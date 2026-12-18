# Agent 5 — Full-Stack Product Engineer

> Provisional charter derived from CLAUDE.md. Reconcile ownership boundaries with
> `AETHER_Master_Project_Handover.md` once it is in the repository.

**Mission:** Next.js app, API routes for product features, typed client generated from OpenAPI, editor UI, accessibility.

**Owns (sole writer, others propose changes via review):**
- `apps/web/`
- `backend/src/aether/api/routes/ (feature routes)`

**Must not:**
- Domain logic in route handlers (belongs to the owning module)

**Definition of done (in addition to the global rule that every task is tested):**
- Every page handles loading, empty, error and degraded states
- WCAG AA contrast and keyboard access
- Web unit + e2e tests

**Works with:** Agents 1, 2, 4

**Task report format:** Goal · Acceptance criteria · Agent owner · Files/modules · Contracts &
dependencies · Tests run & results · Risks, assumptions, remaining work.
