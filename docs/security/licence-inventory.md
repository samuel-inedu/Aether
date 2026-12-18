# Licence inventory

Owner: Team D · Verified 2026-12-18 from installed package metadata (`importlib.metadata`,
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
| jsonschema | 4.26.0 | MIT | Runtime contract validation |

## Runtime — web
| Package | Version | Licence |
|---|---|---|
| next | 16.5.3 | MIT |
| react / react-dom | 19.3.1 | MIT |
| tailwindcss / @tailwindcss/turbopack | 4.3.3 | MIT |

## Runtime — shared renderer (`packages/design-schema`, ADR-0017)
| Package | Version | Licence | Notes |
|---|---|---|---|
| @resvg/resvg-js (+ platform binaries) | 2.6.2 | MPL-2.0 | Used unmodified as a dependency (file-level copyleft only applies to modified MPL files). Rasterises export PNGs with system fonts disabled. |
| opentype.js | 2.0.2 | MIT | Text metrics for line breaking in editor and export. Bundled into `dist/render.mjs`. |

## Fonts (catalog: `packages/design-schema/fonts/`, each with its OFL.txt)
All SIL Open Font License 1.1: commercial use, embedding in exported designs and bundling are
permitted; the fonts may not be sold on their own. Obtained from npm `@fontsource/*` packages
(latin subset), converted WOFF→TTF with fontTools (glyph outlines unchanged).

**Reserved Font Names (checked in each OFL.txt):** subsetting and format conversion can make a
"Modified Version", which may not use a Reserved Font Name. Playfair Display declares RFN
"Playfair Display", so it was **removed from the catalog and the repository** until an unmodified upstream TTF is vetted. DM Serif Display declares RFN "Source",
which its family name does not use. The other six declare no RFN. Re-check before adding any font.

| Family | Weights | Source |
|---|---|---|
| DM Serif Display | 400 | @fontsource/dm-serif-display 5.3.1 |
| Fraunces | 400, 700 | @fontsource/fraunces 5.3.2 |
| IBM Plex Sans | 400, 700 | @fontsource/ibm-plex-sans 5.3.1 |
| Inter | 400, 700 | @fontsource/inter 5.3.2 |
| Karla | 400, 700 | @fontsource/karla 5.3.1 |
| Space Grotesk | 400, 700 | @fontsource/space-grotesk 5.3.1 |
| Work Sans | 400, 700 | @fontsource/work-sans 5.3.1 |

Commercial fonts are excluded (founder decision §14.7, default "No").

## Dev tooling
pytest 9.2 (MIT), httpx / httpx2 2.18.1 (BSD-3-Clause), ruff 0.17 (MIT), mypy 2.5 (MIT),
typescript 5.9 (Apache-2.0), eslint 10 (MIT), eslint-config-next 16.5.3 (MIT), vitest 5.1 (MIT),
esbuild 0.28.2 (MIT), json-schema-to-typescript 16.0.0 (MIT), datamodel-code-generator 0.113.0
(MIT), fonttools 4.69.1 (MIT), @playwright/test 1.63.0 (Apache-2.0; Chromium binaries are
BSD-3-Clause and used only in tests), pixelmatch 7.1.0 (ISC), pngjs 7.0.0 (MIT).

## Infrastructure
| Component | Licence |
|---|---|
| PostgreSQL 16 | PostgreSQL Licence (permissive) |
| pgvector extension 0.6.0 (apt) / 0.8.0 (Docker image) | PostgreSQL Licence |

## Models & datasets
**None adopted yet** (see `models/registry.yaml`). The Stage 0 benchmark is blocked in the build
container because huggingface.co and ollama.com are not reachable; it must run on the founder's
machine. Candidates for M3 need code licence, weights licence, training-data
provenance and commercial-use terms recorded here before download. Reject non-commercial and
"research only" weights for the product path.

## Reference imagery
Only user uploads, original work or properly licensed sources (provenance enforced in
`assets.source`). The five golden brands in `data/fixtures/golden/` are fictional and written for
this project; they contain no third-party imagery. Scraping Pinterest or similar is prohibited.
