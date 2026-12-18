# ADR-0010: Versioned Brand Profile and append-only preference events

- Status: Accepted
- Date: 2026-12-18
- Owner: Team B
- Source: handover v1.1 §20 item 10

## Context

Users must be able to see what AETHER believed at any time, and designs must be reproducible from the profile they were made with.

## Decision

`brand_profile_versions` rows are immutable; every correction creates version N+1 (row-locked allocation). Each fact carries provenance (source type, confidence, confirmation status, version). Design briefs and documents pin the profile version they used. Preference/feedback events (M1) are append-only; one-off overrides never become permanent rules without user confirmation.

## Consequences

+ Full history and reproducibility.
− Storage grows with versions (small JSON documents; acceptable).
