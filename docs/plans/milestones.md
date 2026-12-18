# Milestone plan

Each milestone closes only with: a running demo, passing `make check`, and an updated
`PROJECT_STATUS.md`. Milestones are provisional until reconciled with the master handover.

| M | Goal | Lead agents | Exit criteria |
|---|---|---|---|
| **0** | Foundations: repo, doctor, docs, ADRs, licences, charters | 0, 6 | ✅ doctor runs offline; docs committed |
| **1** | Platform skeleton: monorepo, Next shell, FastAPI health, Postgres+pgvector, migrations, storage abstraction, worker, lint/type/test, clean startup | 6, 5, 7 | ✅ `make check` green; live stack verified (see PROJECT_STATUS) |
| 2 | Workspace & brand setup + adaptive interview v1 (rule-based question graph, persisted answers), Brand Profile draft schema, confirm/correct UI | 1, 2, 5, 7 | Create a workspace, complete the interview, see an evidence-linked draft Brand Profile, edit it, persist it |
| 3 | Model adapters + visual discovery: local embedding model (licence-checked), reference upload → embeddings in pgvector → preference pairs → profile visual attributes | 3, 2, 6, 7 | Profile visual attributes change measurably with user choices; adapter falls back deterministically on tier C |
| 4 | Design Brief + composition engine: brief from profile + task, editable scene-graph composition with real text, optional local image asset, SVG/PNG/PDF export | 4, 5, 3 | First creative task produces an editable, exportable design |
| 5 | Evaluation & feedback loop: brand-consistency scoring, rubric, feedback → brand memory update, eval regression set | 7, 2, 4 | Feedback changes the next output; eval scores tracked per version |
| 6 | MVP hardening: auth (local accounts), backups, perf, accessibility, end-to-end journey test | 6, 5, 7 | Full MVP journey e2e passes from a clean machine |

Prediction ("what the brand needs next") and platform APIs come after the MVP and need data,
dates and evaluation before any claim ships.
