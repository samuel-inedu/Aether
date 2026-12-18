# ADR-0012: Deterministic SVG text and layout; diffusion only for image assets

- Status: Accepted
- Date: 2026-12-18
- Owner: Team C
- Source: handover v1.1 §20 item 12

## Context

Diffusion models render text poorly and make it uneditable. Brand typography must be exact.

## Decision

Text and layout are produced deterministically by layout families and rendered as real SVG `<text>` with catalog fonts. A generated image, when enabled (M3), only fills an image element. The full loop works with image generation disabled.

## Consequences

+ Exact, editable, accessible text.
− Layout quality depends on our layout families, not on a model.
