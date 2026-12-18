# ADR-0018: Orchestrator plus four teams with path ownership

- Status: Accepted
- Date: 2026-12-18
- Owner: Orchestrator
- Source: handover v1.1 §20 item 18

## Context

Handover v1.1 replaced eight agents with an orchestrator and four teams to cut coordination cost.

## Decision

Teams A–D own the paths in §14 (charters in `docs/team-charters/`, subagents in `.claude/agents/`). Contracts change only through proposals in `docs/contracts/proposals/`. No team approves its own work; Team D verifies merges and is itself reviewed by Team B or C.

## Consequences

+ Clear ownership.
− In a single session the teams are roles, not independent reviewers; sign-offs are recorded as pending until real cross-team review happens.
