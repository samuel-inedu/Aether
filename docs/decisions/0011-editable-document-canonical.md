# ADR-0011: Editable document JSON as the canonical design representation

- Status: Accepted
- Date: 2026-12-18
- Owner: Team C
- Source: handover v1.1 §20 item 11

## Context

Designs must stay editable and brand-consistent; a flat image cannot be corrected or re-themed.

## Decision

The canonical output is a versioned design document (`packages/design-schema/schema/design-document.schema.json`): canvas, shapes, text and image elements referencing colour and font **tokens**, never raw brand values. Exports (PNG, SVG, JSON) are derived from it.

## Consequences

+ Re-theming after a profile change is a token re-resolution.
− Every new visual capability needs a schema change through a proposal.
