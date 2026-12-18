# ADR-0004: PostgreSQL-backed job queue (no Redis/Celery for MVP)

- Status: Accepted · Date: 2026-12-18 · Owner: Agent 6

## Context
The worker must run long tasks (embeddings, image generation, evaluation). Options were Celery or
RQ on Redis, versus a queue table in Postgres.

## Decision
A `jobs` table claimed with `SELECT … FOR UPDATE SKIP LOCKED`:
- **lease** (`locked_until`): jobs held by a crashed worker are reclaimed after expiry
- **bounded retries** with exponential backoff (2^n s, cap 300 s); `PermanentJobError` and unknown
  kinds fail immediately
- **claim and execution in separate transactions**, so a slow handler doesn't hold a row lock
- **heartbeats** in `worker_heartbeats`, which readiness uses

Handlers must be idempotent, since at-least-once delivery is possible after lease expiry.

## Consequences
+ One fewer service to run. Enqueue is transactional with the domain write (an asset row and its
  verify job commit together).
− Throughput ceiling around hundreds of jobs/s, far above MVP needs. Revisit if GPU job scheduling needs
  priorities or routing (would be ADR-00xx).
