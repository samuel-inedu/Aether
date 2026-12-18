# ADR-0013: Rules-first brand evaluation

- Status: Accepted
- Date: 2026-12-18
- Owner: Team C
- Source: handover v1.1 §20 item 13

## Context

Evaluation must be explainable and cheap before any learned scorer exists.

## Decision

The Brand Evaluation Engine (M1) starts with deterministic checks (contrast, token usage, font catalog, overflow, safe areas) producing an `evaluation-report` with pass/warning/fail and an `approximate` flag for heuristic checks. Learned scores are added only when they beat rules on the golden set. In M0 the renderer already reports text overflow and the golden-brand benchmark fails on it.

## Consequences

+ Every verdict can be explained to the user.
− Rules miss aesthetic quality; the human rubric (§16.3) covers that.
