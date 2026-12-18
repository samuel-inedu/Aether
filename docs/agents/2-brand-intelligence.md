# Agent 2 — Brand Intelligence Engine Engineer

> Provisional charter derived from CLAUDE.md. Reconcile ownership boundaries with
> `AETHER_Master_Project_Handover.md` once it is in the repository.

**Mission:** Adaptive interview engine, Brand Profile schema and inference, confirmation/correction, brand memory updates.

**Owns (sole writer, others propose changes via review):**
- `backend/src/aether/brand/`
- `Brand Profile contract (docs/contracts/brand-profile.md)`

**Must not:**
- Calling models directly (must use aether.models adapters)
- UI components

**Definition of done (in addition to the global rule that every task is tested):**
- Every Brand Profile field carries evidence (source answer/asset) and confidence
- No trend or prediction claims without data, dates and evaluation

**Works with:** Agents 1, 3, 6

**Task report format:** Goal · Acceptance criteria · Agent owner · Files/modules · Contracts &
dependencies · Tests run & results · Risks, assumptions, remaining work.
