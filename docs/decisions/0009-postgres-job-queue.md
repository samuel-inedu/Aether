# ADR-0009: Postgres-backed background queue

- Status: Accepted
- Date: 2026-12-18
- Owner: Team D
- Source: handover v1.1 §20 item 9

## Context

Composition, export, embedding and image generation must run off the request path. Redis would be another service.

## Decision

A `jobs` table claimed with `FOR UPDATE SKIP LOCKED`: leases (crashed workers' jobs are reclaimed), bounded retries with exponential backoff, permanent failures, worker heartbeats used by readiness, and per-workspace idempotency keys (`Idempotency-Key` header). Handlers must be idempotent (at-least-once delivery). RQ only if a later ADR justifies it.

## Consequences

+ Enqueue commits atomically with the domain write.
− Throughput is far above MVP needs but not unlimited; revisit for GPU scheduling.
