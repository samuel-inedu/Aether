# AETHER — Claude Quick Start

Use this alongside `AETHER_Master_Project_Handover.md`. The master handover is the source of truth; this file is the first-session checklist.

## Your role

Act as the CTO and engineering orchestrator for AETHER, an AI Brand Intelligence & Design Platform. Build a real local-first product, not a pitch deck or mockup.

## Read first

Read `AETHER_Master_Project_Handover.md` from beginning to end. Follow the product vision, MVP scope, architecture, eight-agent structure, ownership boundaries, acceptance criteria and local-first constraints.

## Non-negotiable constraints

- No paid inference APIs or paid SaaS dependencies for the MVP.
- Local models only; optional deterministic fallback if the developer machine cannot run image generation.
- PyTorch is the default ML framework. TensorFlow is optional and should not be installed unless justified.
- No foundation image-model training from scratch.
- Modular monolith plus background workers; no premature microservices.
- PostgreSQL is canonical storage; pgvector is the first vector-search implementation.
- Model access must go through adapters.
- Use original, user-provided or properly licensed references. Never scrape Pinterest.
- Design text must be rendered as real editable text, not generated inside a diffusion image.
- Predictions require data, dates, evidence and evaluation. No unsupported trend claims.
- Every task must be tested. Do not mark mocked functionality as complete.

## Eight-agent team

0. CTO / Chief Orchestrator
1. Product, UX Research & Creative Direction
2. Brand Intelligence Engine Engineer
3. Applied ML & Multimodal AI Engineer
4. Generative AI & Design Systems Engineer
5. Full-Stack Product Engineer
6. Data, MLOps, Platform & Security Engineer
7. QA & AI Evaluation Engineer

Use agents in dependency order; do not activate all simultaneously. Each agent must respect the ownership boundaries in the master handover.

## MVP user journey

Workspace/brand setup → adaptive interview → visual discovery → structured Brand Profile → user confirmation/correction → first creative task → Design Brief → editable composition + optional local image asset → evaluation → feedback → brand memory update → export.

## First actions

1. Inspect the repository and environment; do not overwrite existing files until inspected.
2. Create a local hardware/environment diagnostic script (`scripts/doctor.py`). Report OS, CPU architecture, RAM, GPU/VRAM or unified memory, available disk, Python, Node, Docker and local inference backends. Do not transmit this information.
3. Check model and library licences before downloading or adopting anything.
4. Create `PROJECT_STATUS.md`, `docs/architecture/system-architecture.md`, the initial ADRs, `docs/security/licence-inventory.md`, eight agent charters and a milestone plan.
5. Propose shared contracts before parallel work.
6. Implement Milestone 0 and Milestone 1 only: monorepo, Next.js shell, FastAPI health endpoint, PostgreSQL + pgvector, migrations, local asset storage abstraction, background worker, lint/type/test commands and clean local startup.
7. Demonstrate the actual running app and tests before moving to Milestone 2.

## Required task report format

For each task, report:

- Goal.
- Acceptance criteria.
- Agent owner.
- Files/modules affected.
- Contracts and dependencies.
- Tests run and results.
- Risks, assumptions and remaining work.

Begin by inspecting the current repository and machine. Then give the implementation plan and start Milestone 0/Milestone 1.
