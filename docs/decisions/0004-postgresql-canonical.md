# ADR-0004: PostgreSQL as the canonical database

- Status: Accepted
- Date: 2026-12-18
- Owner: Team D
- Source: handover v1.1 §20 item 4

## Context

Brand profiles, versions, preference events, jobs and documents need transactions, constraints and JSON.

## Decision

PostgreSQL 16 is the single source of truth. JSONB holds contract documents (profiles, briefs, design documents) next to relational keys. Every tenant-owned table carries `workspace_id`; composite foreign keys `(workspace_id, x_id)` make cross-workspace references impossible at the database level.

## Consequences

+ Isolation is enforced by the schema, not only by code.
− JSONB documents need contract validation in code (done with the JSON Schemas in `packages/contracts`).
