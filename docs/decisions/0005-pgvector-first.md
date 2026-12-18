# ADR-0005: pgvector before a separate vector database

- Status: Accepted
- Date: 2026-12-18
- Owner: Team B (use), Team D (ops)
- Source: handover v1.1 §20 item 5

## Context

Visual and text similarity search is needed from M1. A separate vector database is another service to run and keep consistent.

## Decision

Use the pgvector extension in the same database. Revisit only if measured latency or recall at real data sizes is insufficient.

## Consequences

+ Joins between vectors and tenancy/profile data; one backup.
− Index tuning (HNSW/IVFFlat) is our job.
