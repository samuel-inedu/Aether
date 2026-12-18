# ADR-0005: Content-addressed asset storage behind a protocol

- Status: Accepted · Date: 2026-12-18 · Owner: Agent 6

## Decision
All binary assets go through the `AssetStorage` Protocol (`put/open/exists/delete/verify/
healthcheck`). The first implementation, `LocalFileStorage`, stores bytes at
`sha256/aa/bb/<digest>` under `AETHER_STORAGE_ROOT`. Writes stream to a temp file with a size cap,
are fsynced, then atomically renamed. Keys are validated by a strict regex, which also prevents path traversal.
Every asset row records provenance (`source ∈ user_upload | licensed | generated`). This supports
the "original, user-provided or properly licensed references only" rule.

Downloads are served with `X-Content-Type-Options: nosniff` and `CSP: sandbox` (SVG uploads).

## Consequences
+ Free dedupe and integrity checks. An S3-compatible adapter (e.g. MinIO) can be added later without
  touching callers.
− Deleting bytes requires reference counting once several rows share a digest (M2 task).
