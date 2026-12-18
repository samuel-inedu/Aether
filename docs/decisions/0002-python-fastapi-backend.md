# ADR-0002: Python + FastAPI backend

- Status: Accepted
- Date: 2026-12-18
- Owner: Team D
- Source: handover v1.1 §20 item 2

## Context

The ML ecosystem (PyTorch, embeddings, OCR) is Python-first, and the API should share code with the engines without RPC.

## Decision

Python 3.12+ (developed on 3.13), FastAPI, Pydantic v2, SQLAlchemy 2 with psycopg 3, Alembic migrations, managed with uv. Strict mypy and ruff in CI.

## Consequences

+ Engines and API share types and run in one process.
− CPU-heavy work must go to the worker, not the request path.
