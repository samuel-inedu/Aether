# Architecture decision records

Short, numbered, immutable. A later ADR supersedes an earlier one; old ADRs are not rewritten. Owner of this folder: the orchestrator.

| # | Decision | Status |
|---|---|---|
| [0001](0001-modular-monolith.md) | Modular monolith rather than microservices | Accepted |
| [0002](0002-python-fastapi-backend.md) | Python + FastAPI backend | Accepted |
| [0003](0003-nextjs-frontend.md) | Next.js / React / TypeScript frontend | Accepted |
| [0004](0004-postgresql-canonical.md) | PostgreSQL as the canonical database | Accepted |
| [0005](0005-pgvector-first.md) | pgvector before a separate vector database | Accepted |
| [0006](0006-pytorch-default.md) | PyTorch as the primary ML framework; TensorFlow optional | Accepted |
| [0007](0007-local-model-adapters.md) | Local model adapter boundary | Accepted |
| [0008](0008-local-asset-storage.md) | Local filesystem asset storage behind an interface | Accepted |
| [0009](0009-postgres-job-queue.md) | Postgres-backed background queue | Accepted |
| [0010](0010-versioned-profile-append-only-events.md) | Versioned Brand Profile and append-only preference events | Accepted |
| [0011](0011-editable-document-canonical.md) | Editable document JSON as the canonical design representation | Accepted |
| [0012](0012-deterministic-text-layout.md) | Deterministic SVG text and layout; diffusion only for image assets | Accepted |
| [0013](0013-rules-first-evaluation.md) | Rules-first brand evaluation | Accepted |
| [0014](0014-no-prediction-claims.md) | No public prediction claims until backtested | Accepted |
| [0015](0015-licence-review.md) | Licence review for every model, library, font and seed asset | Accepted |
| [0016](0016-chat-adapter-openai-compatible.md) | Chat adapter uses the OpenAI-compatible interface; hosted backends off | Proposed — pending founder approval |
| [0017](0017-shared-renderer.md) | One renderer shared by the editor and export | Accepted |
| [0018](0018-orchestrator-four-teams.md) | Orchestrator plus four teams with path ownership | Accepted |
| [0019](0019-first-customer-wedge.md) | First customer wedge: agencies managing several client brands | Proposed — pending founder decision (end of M2) |
