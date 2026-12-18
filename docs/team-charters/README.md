<!-- Copied verbatim from AETHER_Master_Project_Handover.md v1.1 §14. Change the handover first, then re-copy. -->

# Team charters

## 14.1 How the former agents map to the teams

| Former agent | Now |
|---|---|
| Agent 0 — CTO / Orchestrator | Orchestrator (lead session) |
| Agent 1 — Product, UX Research & Creative Direction | Team A |
| Agent 2 — Brand Intelligence Engine Engineer | Team B |
| Agent 3 — Applied ML & Multimodal AI Engineer | Team B |
| Agent 4 — Generative AI & Design Systems Engineer | Team C |
| Agent 5 — Full-Stack Product Engineer | Split: product screens → Team A; editor → Team C; API shell, auth and jobs → Team D. Each team writes the API routes for its own modules. |
| Agent 6 — Data, MLOps, Platform & Security Engineer | Team D |
| Agent 7 — QA & AI Evaluation Engineer | Team D (evaluation harness and verification gate), plus the cross-team review rule |

## 14.2 Team interaction map

```mermaid
flowchart TD
  ORCH[Orchestrator: lead session + founder]
  A[Team A: Product, UX & Design]
  B[Team B: Brand Intelligence & ML]
  C[Team C: Generation & Composition]
  D[Team D: Platform, Data, Security & Quality]

  ORCH --> A
  ORCH --> B
  ORCH --> C
  ORCH --> D
  A <--> B
  A <--> C
  B <--> C
  D -->|verifies| A
  D -->|verifies| B
  D -->|verifies| C
  B -.reviews.-> D
```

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

Charters: [orchestrator](orchestrator.md) · [Team A](team-a.md) · [Team B](team-b.md) · [Team C](team-c.md) · [Team D](team-d.md). Subagent definitions: `.claude/agents/`.
