# ADR-0015: Licence review for every model, library, font and seed asset

- Status: Accepted
- Date: 2026-12-18
- Owner: Team D
- Source: handover v1.1 §20 item 15

## Context

Commercial use of designs requires clean rights for every component.

## Decision

Nothing is adopted before an entry in `docs/security/licence-inventory.md`. Model weights are checked separately from code. Fonts are open-licence only (OFL-1.1) and bundled with their licence text; the editor and export use only catalog fonts. Seed references must be original, user-provided or properly licensed; no scraping of Pinterest, Instagram or other platforms.

## Consequences

+ Outputs are safe to use commercially.
− Some popular models and fonts are excluded.
