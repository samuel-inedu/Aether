# Agent 4 — Generative AI & Design Systems Engineer

> Provisional charter derived from CLAUDE.md. Reconcile ownership boundaries with
> `AETHER_Master_Project_Handover.md` once it is in the repository.

**Mission:** Design Brief generation, composition engine (layout, typography, colour tokens), optional local image asset generation, export (SVG/PNG/PDF).

**Owns (sole writer, others propose changes via review):**
- `backend/src/aether/design/`
- Design Brief + Composition contracts

**Must not:**
- Rendering design text inside diffusion images (text is always real, editable text)

**Definition of done (in addition to the global rule that every task is tested):**
- Compositions are editable documents (JSON scene graph), not flat images
- Exports are deterministic for identical inputs

**Works with:** Agents 2 (Brand Profile), 3 (image adapter), 5 (editor UI)

**Task report format:** Goal · Acceptance criteria · Agent owner · Files/modules · Contracts &
dependencies · Tests run & results · Risks, assumptions, remaining work.
