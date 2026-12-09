---
name: build-loop
description: The loop every Aether slice follows (spec section 13). Use when starting, continuing or closing a slice.
---

# Build loop (one slice per session)

1. **Spec.** Write `docs/specs/<slice>.md` with the `slice-spec` skill. Pull in:
   requirement codes (R/P/F/decision IDs), every 10A/10B idea tagged for this
   slice (map v1 numbers via spec Appendix C), real briefs and findings from
   `docs/research/demand.md` and `docs/research/beta.md`, events from 14A, and a
   threat model for anything public, uploaded or AI-powered. Use plan mode for
   complex slices.
2. **Research** (researcher, Mode 1) only if a real unknown remains. Budget ~15
   searches. Afterwards: `git status` and revert anything outside `docs/research/`.
3. **Build** (builder): database -> API -> UI -> end to end. Approved, pinned
   deps only. Unit tests, CI green, commit per working slice.
4. **Test** (tester): CI suites plus attacks, roles, a11y, performance,
   fairness, Essence fixtures, anti-slop in Aether's own copy. Report in
   `docs/test-reports/<slice>-<date>.md`.
5. **FAIL** goes back to the builder with the report. Third failure on the same
   slice: stop and tell Samuel what is blocking.
6. **Close.** Update `docs/PROGRESS.md`, `docs/REQUIREMENTS.md`,
   `docs/DECISIONS.md`, one line in `docs/COSTS.md`. Give Samuel a one-paragraph
   demo note (what works, how to try it). Remind him to check `/usage` and run `/clear`.
7. **Checkpoints only** (after slices 1, 5, 9, 11, 14): one radar sweep plus one
   literature item (researcher, Modes 2 and 3); show Samuel the top 3 new ideas,
   two lines each. `STANDOUT.md` is a parking lot.

**[ASK SAMUEL]** to see the running app after slices 0, 3, 5 (beta gate), 9 and 14.

## Guardrails while building

- Never execute user-submitted code on our servers; URL checks only on verified domains.
- Row-level security on every table, tested.
- Money as integer minor units + ISO currency; deadlines with time zones.
- Every event the spec names gets tracked when its feature is built.
- No new dependency without a research note or decision entry, pinned.
- Stop after three identical failures.

## UX bar (DEC-015): no PASS without it

- Every flow in the slice spec works end to end on a real database: no dead buttons, mocks or "coming soon".
- Empty, loading, error, success and not-found/no-permission states are designed, in plain words.
  Errors keep what the user typed.
- Mobile LCP < 2.5 s, CLS < 0.1, feedback within 100 ms of any action.
- Keyboard only, axe clean, AA contrast, 375 px wide, reduced motion.
- The tester walks every flow in a real browser; the demo note says exactly how to try it.
