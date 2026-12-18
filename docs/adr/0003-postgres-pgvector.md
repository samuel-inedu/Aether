# ADR-0003: PostgreSQL as canonical store; pgvector for vector search

- Status: Accepted · Date: 2026-12-18 · Owner: Agent 6

## Decision
PostgreSQL 16 is the single source of truth. pgvector is the first vector-search implementation,
accessed behind a repository interface so it can be swapped if it ever fails to scale. Schema is
managed only through Alembic migrations, and a test asserts the ORM models and migrations stay
identical (autogenerate diff is empty).

Access: SQLAlchemy 2 (sync) + psycopg 3. FastAPI runs sync endpoints in its threadpool, which is
adequate for the MVP and keeps code and tests simple.

## Consequences
+ Vectors, metadata and brand memory live together and can be joined and filtered transactionally.
− `CREATE EXTENSION vector` needs superuser. The Docker init script and runbook pre-create it, and
  the migration uses `IF NOT EXISTS`.
