# Handoff

**Resume prompt for a new Claude Code chat** (open this folder or a fresh clone first):

> Read CLAUDE.md and HANDOFF.md, then continue from the first item under "Left". Follow the build-loop skill.


Updated 2026-12-08 by Samuel's Claude (orchestrator). Phase: slice 0 ready to start. No app code yet.

## Done
- Spec v2 saved verbatim: `docs/MASTER_SPEC.md` (read-only).
- `CLAUDE.md`: mission, roles, credit/money rules, decisions table, team and handoff rules.
- Agents `researcher`, `builder`, `tester` in `.claude/agents/`; skills `build-loop`, `slice-spec`.
- `.claude/settings.json`: deny/ask rules (force-push, rm -rf, publish, installs, POSTs, .env reads) + test-output hook.
- `docs/REQUIREMENTS.md` (R1-R60 with status and slice), `docs/DECISIONS.md` (DEC-001 to DEC-009).
- Open questions answered: 18+, Nigeria, $0/month, positioning line. Offers not yet confirmed.
- Research reports in `docs/research/`: `wedge-clients.md` (incl. Mom Test script and X1 table),
  `essence-tools.md`, `payments-nigeria.md`, `stack.md`, `design.md`. All four sprint reports are done.
- `docs/STACK.md` and `docs/DESIGN.md` **approved** (DEC-010), at $0 with no card on file.
- Slice 0 spec: `docs/specs/slice-0-foundation.md` (approved for build).

- Team split (DEC-012): researcher and tester run on a second Claude account from `roles/RESEARCHER.md` and `roles/TESTER.md`; GitHub issues, PRs, the `role-guard` check and a pinned `team-log` issue connect them (`docs/WORKFLOW.md`).

## Left (in order)
1. **Samuel creates the accounts** (slice 0 spec, step 0.2-0.3): check OFAC's list for Nigeria, then (no VPN)
   two Supabase Free projects in an EU region (aether-prod, aether-staging), a Cloudflare account, a Resend
   account, a private repo samuel-inedu/aether-backups, an age key pair, and the GitHub Actions secrets.
   The vendor Terms check is done (DEC-014): go with caveats, PostHog deferred.
2. Then start slice 0 in a **fresh session** ("Build slice 0 from docs/specs/slice-0-foundation.md"),
   beginning with the Workers CPU spike.
3. Decisions that wait for their slice: sending domain (1); free AI judge and the user-CI Action (3);
   Offers scope (4); entity/CAC, lawyer, DPO, EU/UK users in beta (before the beta gate).
4. Samuel's Demand Track (week 1): 10 Mom Test interviews (script in docs/research/wedge-clients.md),
   waitlist page, 15-25 builders, 5 real briefs before slice 4.

## Watch out
- **The repo is public.** Never commit `.env`, keys or client data. Setup and research were pushed on 2026-12-08.
- Wedge prices are sellers' asking prices from single listings; no buyer evidence of repeat work yet.
  Reddit, Indie Hackers and Upwork blocked the researcher: community rules are unread, so read each sidebar before posting.
- Unverified items are marked `[verify]` in the reports (NDPC fees and tiers, CAC fees, ClamAV options, c2pa npm name, CORS for non-Anthropic BYOK).
- The RLS SQL in `essence-tools.md` is untested: test it before shipping.
- Samuel's machine has plugins others won't: Install Checkpoint pauses any command containing `npx`
  (approve or review it); a construction-gate hook blocks Claude from editing `.claude/settings.json` and `.claude/hooks/`.
- Slice 0 must start with the Workers 10 ms CPU spike (STACK.md); fall back to Netlify if it fails.
- Vendor caveats (DEC-014): no card fields on Cloudflare pages; one Resend account shared by prod and staging (100/day), so tests use a mail catcher; no PostHog.
- Samuel is on Claude Pro: keep research budgets and run one slice per session.
