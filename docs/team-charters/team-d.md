<!-- Copied verbatim from AETHER_Master_Project_Handover.md v1.1 §14. Change the handover first, then re-copy. -->

## Team D — Platform, Data, Security & Quality

**Mission:** make AETHER run reliably from a clean checkout, keep data safe, and prove that everything works.

Owns:

- Monorepo tooling, lint/format/type/test commands and CI.
- The FastAPI application shell (`main.py`, `core/`, `api/v1/` routing), auth, workspaces and tenant isolation.
- Database tooling and migration order. Each team writes migrations for its own tables; Team D reviews every migration.
- The job queue and worker; the asset storage interface.
- `scripts/doctor.py`, setup scripts, `models/registry.yaml` and local model-cache configuration.
- Security basics (upload validation, secrets) and the licence inventory.
- The **evaluation harness** (benchmarks over golden brands, CI gating, §16.5) and end-to-end tests.
- The **verification gate** for every merge.

Paths: root config files, `services/api/app/{main.py,core/,api/v1/}`, `services/api/app/modules/{auth,workspaces}/`, `workers/`, `infra/`, `scripts/`, `models/`, `tests/e2e/`, `tests/evals/`, `docs/evaluation/`, `docs/security/`, CI config.

Must not: patch other teams' feature code during verification (report it with evidence instead); weaken a check to make it pass.

---

## 14.3 Ownership boundaries

| Shared boundary | Owner | Must agree |
|---|---|---|
| Brand Profile structure | Team B | A, C, D |
| Brand Profile field meanings, question bank | Team A | B |
| Design Brief schema | Team B | C |
| Editor document schema | Team C | A, B, D |
| Feedback / preference event schema | Team B | A, C |
| Evaluation report format | Team C | D |
| Job schema, API conventions, error shapes | Team D | All |
| Model adapter interfaces | Team B (chat, embedding, OCR), Team C (image) | D |
| Evaluation harness and CI gates | Team D | All |
| Database migrations | Each team for its own tables | D reviews and orders |
| Product acceptance criteria | Team A | Orchestrator, D |
| Architecture and integration | Orchestrator | All |

## 14.4 Dependency order

```text
Stage 0:  D (repo, doctor.py, CI, DB)  +  A (field meanings, golden brands)  +  B, C (draft contracts)
          → contracts agreed and frozen
M0:       D leads; A, B and C each add one thin piece of the walking skeleton
M1+:      A, B, C in parallel; D verifies every merge and owns infrastructure changes
```

Run at most two teams in parallel until the contracts are frozen at the end of Stage 0.

## 14.5 Operating rules

- One task per branch or worktree; small, reviewable pull requests.
- Edit only the paths your team owns. Anything else goes in `PROJECT_STATUS.md` under "Requests to other teams".
- **No team approves its own work.** Every merge needs a review from another team's session and a pass through Team D's verification gate (tests, lint, type checks, and the evaluation run if Team B or C code changed). Team D's own changes are reviewed by Team B or C.
- **Definition of done:** code, tests, green CI, evaluation run where relevant, cross-team review, and `PROJECT_STATUS.md` updated.
- Mocks are allowed in unit tests only. A feature that works only with mocked data is not done.
- Record licences before downloading any model, font, dataset or library.
- Every task ends with the task report in §22.

## 14.6 Shared contracts and how they change

Contracts live in `packages/contracts/` (JSON Schema as the source of truth, with generated Pydantic models and TypeScript types) and `packages/design-schema/`.

| Contract | Owner | Consumers |
|---|---|---|
| `brand-profile` | Team B (structure), Team A (field meanings) | All |
| `design-brief` | Team B | C |
| `design-document` (editor schema) | Team C | A, B, D |
| `preference-event` / `feedback-event` | Team B | A, C |
| `evaluation-report` | Team C | A, D |
| `job` | Team D | All |
| Model adapter protocols + contract tests | Team B (chat, embedding, OCR), Team C (image) | D |

A contract changes only through a written proposal in `docs/contracts/proposals/`, approved by the owner, every consumer and the orchestrator. Generated types are rebuilt in CI; a mismatch fails the build.
