# ADR-0002: Modular monolith with background workers

- Status: Accepted · Date: 2026-12-18 · Owner: Agent 0

## Context
The MVP has one team, one deployment target (a developer machine) and fast-moving domain
boundaries. The constraints forbid premature microservices.

## Decision
One Python package, `aether`, with two entrypoints: the API (FastAPI) and the worker. Domain
modules live in subpackages with explicit service interfaces. The frontend is a separate Next.js
app in a pnpm workspace (`apps/web`). Python tooling is uv; JS tooling is pnpm.

## Consequences
+ One schema, one migration history, transactional consistency across modules.
+ Cheap refactoring while boundaries settle.
− Module discipline must be enforced by review and ownership, not by the network.
