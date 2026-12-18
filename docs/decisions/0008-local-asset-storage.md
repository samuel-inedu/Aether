# ADR-0008: Local filesystem asset storage behind an interface

- Status: Accepted
- Date: 2026-12-18
- Owner: Team D
- Source: handover v1.1 §20 item 8

## Context

Uploads and exports must be stored locally for the MVP, with a path to object storage later.

## Decision

An `AssetStorage` interface (`app/core/storage`) with a content-addressed local implementation (sha256 paths, atomic writes, traversal protection). Uploads are validated by size and magic bytes (PNG/JPEG/WebP only in M0). Downloads are served with `nosniff` and a sandbox CSP.

## Consequences

+ Swappable for S3-compatible storage later.
− No CDN; fine for local-first.
