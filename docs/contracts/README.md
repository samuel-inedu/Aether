# Shared contracts

Source of truth: **JSON Schema (draft 2020-12)**. Generated code is never edited by hand.

| Contract | Schema | Owner | Consumers | Status |
|---|---|---|---|---|
| `brand-profile` | `packages/contracts/schemas/brand-profile.schema.json` | Team B (structure), Team A (field meanings) | All | v1 proposed, used by M0 |
| `design-brief` | `packages/contracts/schemas/design-brief.schema.json` | Team B | C | v1 proposed, used by M0 |
| `design-document` | `packages/design-schema/schema/design-document.schema.json` | Team C | A, B, D | v1 proposed, used by M0 |
| `job` | `packages/contracts/schemas/job.schema.json` | Team D | All | v1 proposed, used by M0 |
| `preference-event` | `packages/contracts/schemas/preference-event.schema.json` | Team B | A, C | **draft** for M1, not used |
| `evaluation-report` | `packages/contracts/schemas/evaluation-report.schema.json` | Team C | A, D | **draft** for M1, not used |
| HTTP API | `packages/contracts/openapi.json` (generated from FastAPI) | Team D (conventions), each team for its routes | web, e2e | generated |

Generated artefacts (`make contracts`; CI runs `make contracts-check` and fails on drift):

- Python (Pydantic v2): `packages/contracts/python/aether_contracts/generated/`
- TypeScript: `packages/contracts/ts/generated/`, `packages/design-schema/src/generated/`
- Runtime validation in Python: `aether_contracts.validate.validate(name, data)`. The engines
  validate every profile, brief and document they produce against the canonical schema files.

API conventions (Team D): JSON bodies; errors are
`{"error": {"code", "message", "request_id", "details?"}}` with an `X-Request-ID` header; other
tenants' objects return 404 (never 403); list endpoints take `limit` (≤ 100) and `offset`;
`POST /generate` accepts an `Idempotency-Key` header.

**Changing a contract:** never edit a schema directly. Write a proposal in `proposals/`, get
sign-off from the owner, every consumer and the orchestrator, then change the schema, regenerate,
and bump `schema_version` for breaking changes.
