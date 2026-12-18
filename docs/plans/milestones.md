# Milestone plan (handover v1.1 §15)

Every milestone is a vertical slice (UI → API → database → engine) and ends with a demo of the
running app plus test and evaluation output. Only Stage 0 and M0 are in progress; M1 starts after
the founder has seen the M0 demo.

| Stage | Goal | Lead | Status |
|---|---|---|---|
| **Stage 0** | Preflight, contracts, ADRs, licences, golden brands, skeleton | Orchestrator + Team D | Mostly done. **Blocked:** model benchmark (network) and founder-machine report. Contracts proposed, sign-off pending. |
| **M0** | Walking skeleton: workspace → brand → colours/fonts by hand → profile v1 → social post → worker fills one layout → editor shows it → export PNG | Team D (+A, B, C one thin piece each) | **Built and tested** (e2e against real services, tenant isolation, CI config). Awaiting founder demo and first CI run on GitHub. |
| M1 | Vertical slice of the core loop: ingest-first onboarding, adaptive interview, visual discovery, profile review, editing, feedback → memory, evaluation | A, B, C in parallel; D verifies | Not started |
| M2 | Pilot with real users | All | Not started |
| M3 | Learning loop and local image generation | B, C | Not started |
| M4 | Agency workflow (scope confirmed after M2/M3) | All | Not started |

## Stage 0 exit criteria

| Criterion | State |
|---|---|
| Machine report committed without sensitive data | Build container report only (`docs/architecture/system-architecture.md`); founder machine report **pending** |
| Model choices documented with licence + benchmark; fallback confirmed | **Blocked** (huggingface.co / ollama.com refused here). No-model fallback confirmed: M0 needs no model. |
| Contract schemas validate and generate types in CI | Done (`make contracts-check`, `test_contracts.py`) |
| All four teams signed off | **Pending** (proposal 0001) |

## M0 exit criteria

| Criterion | Evidence |
|---|---|
| E2E thin path against real services, no mocks | `tests/e2e/specs/thin-path.spec.ts` (Postgres, API, worker, Node renderer, production web build, Chromium) |
| Clean checkout starts with documented commands | `docs/runbooks/local-setup.md`; verified in the build container |
| Tenant-isolation test passes | `services/api/tests/test_api.py::test_tenant_isolation` (12 reads + 6 writes → 404) and the UI e2e test |
| CI green | `.github/workflows/ci.yml` written; **first run on GitHub pending** after push |
