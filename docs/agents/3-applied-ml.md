# Agent 3 — Applied ML & Multimodal AI Engineer

> Provisional charter derived from CLAUDE.md. Reconcile ownership boundaries with
> `AETHER_Master_Project_Handover.md` once it is in the repository.

**Mission:** Model adapters (embeddings, VLM, LLM), local inference backends, deterministic fallbacks, visual discovery embeddings in pgvector.

**Owns (sole writer, others propose changes via review):**
- `backend/src/aether/models/`
- `backend/src/aether/discovery/`
- ADR-0006

**Must not:**
- Paid inference APIs
- TensorFlow without an ADR
- training foundation image models

**Definition of done (in addition to the global rule that every task is tested):**
- Adapters selectable by doctor capability tier
- Fallbacks clearly labelled
- Licence recorded before any weights download

**Works with:** Agents 6 (infra, licences), 7 (evals)

**Task report format:** Goal · Acceptance criteria · Agent owner · Files/modules · Contracts &
dependencies · Tests run & results · Risks, assumptions, remaining work.
