<!-- Copied verbatim from AETHER_Master_Project_Handover.md v1.1 §14. Change the handover first, then re-copy. -->

## Team B — Brand Intelligence & ML

**Mission:** understand, structure, remember and learn each brand.

Owns:

- Ingestion of the user's own website URL and uploaded files into provisional profile facts.
- Discovery state and the question policy.
- Brand Profile structure, facts, provenance, versioning and conflict handling.
- Brand Memory (explicit rules vs observed preferences vs task-specific overrides).
- Brand Taste Graph (relational tables + pgvector).
- Visual intelligence: embeddings, palette extraction, OCR features.
- Preference learning, candidate scoring and reranking, recommendation and diversity (MMR).
- The Design Brief Engine.
- Chat, embedding and OCR model adapters; model benchmarks and model cards.

Paths: `engines/brand_intelligence/`, `engines/visual_intelligence/`, `engines/preference_learning/`, `engines/recommendation/`, `engines/design_brief/`, `engines/model_adapters/`, `services/api/app/modules/{brands,discovery,references,preferences}/`, `docs/ml/`.

Must not: render designs; own the job queue or database tooling; fetch from any third-party platform.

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
