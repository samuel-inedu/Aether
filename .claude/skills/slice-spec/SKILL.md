---
name: slice-spec
description: Template for an Aether slice spec in docs/specs/<slice>.md. Use when writing or revising a slice spec.
---

# Slice spec template

Copy into `docs/specs/slice-<n>-<short-name>.md` and fill every section. Write
"none" rather than deleting a section. Keep it specific: names, numbers, states.

```markdown
# Slice <n>: <name>

Spec version: MASTER_SPEC v2 · Date: <YYYY-MM-DD> · Status: draft | approved | built | PASS

## Goal
One paragraph: what a real user can do at the end of this slice that they couldn't before.

## Codes covered
- Requirements: R..
- Problems: P.. / F..
- Decisions: D.. E.. C.. M.. K.. L..
- 10A/10B ideas pulled in (with source): ...
- Experiments touched: X..

## Inputs from reality
Real briefs, interview notes or beta findings that shaped this slice
(docs/research/demand.md, beta.md). "None yet" is allowed, but say so.

## User stories
- As a <visitor | member | builder | client | steward | admin>, I can ... so that ...

## Acceptance criteria
Numbered, each one testable by the tester (deterministic where possible).
1. ...

## Screens and states
For each screen: purpose, main actions, empty / loading / error states,
mobile layout, keyboard path.

## Data changes
Tables, columns, RLS policies (who can read and write each row), migrations,
indexes. Money in minor units + currency; times with time zones.

## API and jobs
Routes / server actions, validation, rate limits, background jobs.

## Events to track (spec 14A)
event name -> when it fires -> properties.

## Threat model
For anything public, uploaded or AI-powered: assets, attackers (spammer, fake
client, bot, prompt injection, data scraper), abuse cases, mitigations, and
what must never happen (e.g. executing submitted code).

## Fairness and honesty checks
Newcomer exposure, no rank penalty for declines or holidays, no language-style
signal in hiring rank, no dark patterns, no unsupported claims in copy.

## Dependencies
Each with its approval source (docs/research/... or DECISIONS.md entry) and pinned version.

## Out of scope
What this slice deliberately does not do, and where it goes instead.

## Open questions for Samuel
```
