# Requirements traceability (R1-R60)

Source: `docs/MASTER_SPEC.md` v2, section 1A. Nothing here may silently
disappear: an item leaves only as **done**, an **ongoing standard** with its
signal, or **backlog** with Samuel's OK (logged in `DECISIONS.md`).

Status values: not started · in progress · done · backlog · ongoing standard.
Vision items (R1-R13) are never "done" because a screen exists; they carry a
measurable signal, reviewed at each checkpoint (after slices 1, 5, 9, 11, 14).

Last updated: 2026-12-08 (project setup).

## Vision and values

| ID | Requirement (short) | Status | Delivered by | Progress signal |
|---|---|---|---|---|
| R1 | Solve real problems for vibe coders and AI users | ongoing standard | All slices; every feature traces to a P- or F-code | % of shipped features traced to a P/F code (target 100%); beta users naming a problem Aether solved for them |
| R2 | Cover every craft AI helps produce | ongoing standard | Slice 0-1 (craft taxonomy), 3 (per-craft checks or honest "not tested"), 4 (every craft can post) | Number of crafts with at least one posted brief and one evidence record; no craft blocked from posting |
| R3 | Social platform like X for AI-native workers | not started | Slice 8 (feed), 6 (messaging) | Weekly active posters; share of posts that are proof-of-work, before/after, lessons or critique requests |
| R4 | Freelance marketplace, fast and functional work | not started | Slices 4-5 | Time to first qualified match; % deliveries accepted against criteria; delivery vs agreed deadline |
| R5 | Community to learn, get prompts, grow | not started | Slices 9-10 | Critiques given per request; requests answered within 48 h; Refine Library entries with fresh dates |
| R6 | Creating differs from managing: teach running and maintaining | not started | Slice 5 (Handover Pack), 9 (running-what-you-built tracks); backlog: Explain my app | Handover Packs completed per delivery; track completions |
| R7 | Nothing generic, no AI slop | ongoing standard | Slice 3 (Essence), 8 (flags), 12 (abuse), tester check 10 on every slice | Accepted coaching suggestions; verified improvements on retest; objective-abuse blocks with upheld appeals rate |
| R8 | Freedom with AI; as free as possible | ongoing standard | Section 15 rules on every slice | Core features behind no paywall (audit each slice); published fair-use limits exist |
| R9 | Profit later, fairly, never robbing users | backlog | Phase 2 (16.1); data model ready in slice 0 | Payout abstraction + minor-units ledger exist; no fee in Phase 1 |
| R10 | Solve LinkedIn/Upwork/Fiverr problems | ongoing standard | F1-F14 across slices 4, 5, 12 | Each F-code mapped to a shipped feature and a tester check |
| R11 | Prevent oversaturation | not started | Slice 4 (matching, capacity), 13 (market health) | Invites per builder; unanswered invites; exposure distribution per craft |
| R12 | Start a movement (name: Aether) | not started | Slice 9 (Refine Friday), 14 (manifesto), post sign-off marketing | Refine Friday participants per week; Proof Cards shared externally |
| R13 | Stand out and keep discovering | ongoing standard | Standout Radar at checkpoints | Radar sweeps run on schedule; top-3 ideas shown to Samuel at each checkpoint |

## Product features

| ID | Requirement | Status | Slice | Notes |
|---|---|---|---|---|
| R14 | Slop and genericness detector (Essence Engine) | not started | 3 | Four pipelines (R48) |
| R15 | Tester before shipping (Essence Check) | not started | 3 | Static only (R46) |
| R16 | Prompt Refiner | not started | 10 | |
| R17 | Prompt library and prompting lessons | not started | 9, 10 | |
| R18 | Fast discovery of services and people | not started | 11 (search), 4 (matching) | |
| R19 | Modern, smooth, interactive design | ongoing standard | All; polish in 14 | DESIGN.md from research report 1 |
| R20 | AI agency direction (later phase) | backlog | Phase 3 (16.2) | Approved as later phase in the spec |

## How it gets built

| ID | Requirement | Status | Where | Notes |
|---|---|---|---|---|
| R21 | Three agents (research, build, test); marketing only after sign-off | in progress | `.claude/agents/` | Created 2026-12-08; marketing waits for "FUNCTIONAL SIGN-OFF" |
| R22 | GitHub repos mandatory in research | ongoing standard | researcher Mode 1 | Every research report lists GitHub candidates |
| R23 | Big ideas from across the web | ongoing standard | researcher, radar | Multiple sources per report |
| R24 | Continuous research on what makes platforms stand out | ongoing standard | Radar at checkpoints | `docs/research/radar/` |
| R25 | Functional first; profit and marketing later | ongoing standard | Build order (section 11) | |
| R26 | Manage Claude credits | ongoing standard | Section 3 rules, `docs/COSTS.md` | One line per slice |
| R27 | Free tools; ask before anything that costs money | ongoing standard | Section 15 | |

## From the outside design review

| ID | Requirement | Status | Slice | Notes |
|---|---|---|---|---|
| R28 | Don't make builders earn trust twice; reusable evidence | not started | 0 (model), 2, 7 | |
| R29 | Essence is a private coach, not a public grade | not started | 3, 12 | Refined by R47 |
| R30 | Working results beat polished words | not started | 3, 8 | Fixture pairs in `tests/slop-fixtures/` |
| R31 | Matching first, fair pitching, newcomer share | not started | 4 | |
| R32 | Fair reputation with context | not started | 5 | |
| R33 | Know the buyer: one launch wedge | in progress | 5.3, experiment X1 | Leading hypothesis: rescue for AI-built apps; Samuel's Demand Track decides |
| R34 | Core hiring loop first; per-pillar metrics | not started | 4-5, 13 | Events from slice 0 |
| R35 | Welcoming public tone | ongoing standard | 14, all copy | |
| R36 | Assess once, ask again only for a gap | not started | 7 | |
| R37 | Prove matches work: outcome tracking | not started | 4 (tracking), 13 (dashboard) | |
| R38 | Matching grows craft by craft, no craft closed | not started | 4, 13 | "matching beta" label |
| R39 | Grounded in buying/selling science and psychology | ongoing standard | Every slice spec pulls 10A/10B; researcher Mode 3 | `docs/research/LITERATURE.md` |
| R40 | Persuasion only when honest | ongoing standard | Tester check 10; all copy | |

## From the Consolidated Decision Register

| ID | Requirement | Status | Slice / where | Notes |
|---|---|---|---|---|
| R41 | Demand from day one (Demand Track) | not started | Samuel, from week 1 (5.5) | Findings in `docs/research/demand.md`; 5 real briefs before slice 4 ships |
| R42 | Invite-only beta after slice 5 | not started | Gate after slice 5 | [ASK SAMUEL] before opening |
| R43 | Evidence is the core data model | not started | 0 | Typed relational tables, ~8 |
| R44 | Evidence labels; scoped "verified" | not started | 2, 7 | |
| R45 | Edge note = key decision, why, how verified | not started | 2 | Text, voice, diff, before/after, timecodes |
| R46 | Never execute submitted code on our servers | ongoing standard | 3; builder rules | Tester attacks every slice |
| R47 | AI coaches, never decides hiring in the pilot | ongoing standard | 3, 4 | |
| R48 | Four Essence pipelines; per-criterion results | not started | 3 | |
| R49 | AI-judge bias controls | not started | 3 (behind a switch) | |
| R50 | Honest "free": free core, fair-use limits, BYOK, no training-on-inputs tiers | not started | 3, 10, 15 | |
| R51 | The deal is explicit | not started | 5 | |
| R52 | Ownership verification of evidence | not started | 2 | |
| R53 | Fair matching: concierge, filters, capacity, newcomers | not started | 4 | |
| R54 | Market rules for a thin market | not started | 4, 5 | |
| R55 | Community modes Show/Refine/Learn/Work | not started | 8, 9 | |
| R56 | Positioning: welcome all; no unsupported claims | ongoing standard | 14; all copy; experiment D7 | |
| R57 | Target work that complements AI | ongoing standard | 3, 7, 9 | |
| R58 | Safety and legal basics before any public surface | not started | 1, 12; before beta | Needs a lawyer (L1) |
| R59 | Credit-efficient building | in progress | Setup (spec saved, skills, hook, permissions); ongoing | |
| R60 | Experiments, not assumptions | not started | 13B register; beta | Decision rules set before testing |
