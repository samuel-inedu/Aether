# Licence inventory

Owner: Agent 6 · Verified 2026-12-18 from installed package metadata (`importlib.metadata`,
`package.json`), not from memory. **Rule:** nothing is adopted or downloaded before it is listed here.

## Runtime — backend (Python)
| Package | Version | Licence | Notes |
|---|---|---|---|
| fastapi | 0.168.3 | MIT | |
| starlette | 1.10.0 | BSD-3-Clause | |
| uvicorn[standard] | 0.58.0 | BSD-3-Clause | |
| sqlalchemy | 2.1.10 | MIT | |
| alembic | 1.20.1 | MIT | |
| psycopg / psycopg-binary | 3.3.10 | LGPL-3.0-only | Used unmodified as a dynamically loaded library: compatible with any project licence. Do not vendor or modify. |
| pydantic / pydantic-settings | 2.14.4 / 2.16.4 | MIT | |
| pgvector (python) | 0.5.1 | MIT | |
| python-multipart | 0.0.36 | Apache-2.0 | |

## Runtime — web
| Package | Version | Licence |
|---|---|---|
| next | 16.5.3 | MIT |
| react / react-dom | 19.3.1 | MIT |
| tailwindcss / @tailwindcss/turbopack | 4.3.3 | MIT |

## Dev tooling
pytest 9.2 (MIT), httpx / httpx2 (BSD-3), ruff 0.17 (MIT), mypy 2.5 (MIT), typescript 5.9
(Apache-2.0), eslint 10 (MIT), eslint-config-next 16.5.3 (MIT), vitest 5.1 (MIT).

## Infrastructure
| Component | Licence |
|---|---|
| PostgreSQL 16 | PostgreSQL Licence (permissive) |
| pgvector extension 0.6.0 (apt) / 0.8.0 (Docker image) | PostgreSQL Licence |

## Models & datasets
**None adopted yet.** Candidates for M3 need code licence, weights licence, training-data
provenance and commercial-use terms recorded here before download. Reject non-commercial and
"research only" weights for the product path.

## Reference imagery
Only user uploads, original work or properly licensed sources (provenance enforced in
`assets.source`). Scraping Pinterest or similar is prohibited.
