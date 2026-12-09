# Handoff

**Resume prompt for a new Claude Code chat** (open this folder or a fresh clone first):

> Read CLAUDE.md and HANDOFF.md, then continue from the first item under "Left". Follow the build-loop skill.

Updated 2026-12-09 by Samuel's Claude (orchestrator + builder). Phase: **slice 0 built locally, waiting on accounts**.
Branch `slice-0-foundation` (pushed, draft PR). Nothing merged to `main` yet.

## Done (check with the README "Run it locally" steps)
- Next.js 16.5.1 app, exact pins + lockfile; Tailwind v4 tokens (DESIGN.md), contrast script passes light and dark.
- Schema `supabase/migrations/20261208000100_foundation.sql`: evidence model, `event` (14A enum), `job`,
  RLS on every table, triggers (profile on sign-up, `signup` event, version numbering, evaluations go historical).
- `npm run test:rls`: 15 tests pass (visitor/owner/other member, consent grant and revoke, no client-written
  evaluations, events insert-only). It caught two real bugs, both fixed.
- Helpers with unit tests (28 pass): `src/lib/events.ts` (`track()`, names checked against spec and DB),
  `money.ts` (minor units, no floats), `time.ts` (business days in the deadline's zone), `payout.ts` (RecordedOnlyProvider).
- Auth: email sign-up with 18+ checkbox, Turnstile, verification by token link (works on any device), sign-in,
  sign-out, `/welcome/confirm-age` for OAuth sign-ups, plain-word errors, OAuth buttons only when enabled.
- `npm run test:e2e`: 21 pass (desktop + mobile, light + dark, axe, 375 px, real sign-up through the mail catcher).
- Guards: no-exec, pins, `npm audit` (0 high). CI workflow, nightly backup with restore test, keep-awake.
- CI on PR #4 all green on Linux, including Lighthouse budgets (perf >= 0.9, a11y 1.0, LCP < 2.5 s, CLS < 0.1).
- OpenNext Workers build passes (now a CI job), and all 21 e2e tests pass against the Worker running locally in
  workerd (`npm run cf:preview`, then `E2E_BASE_URL=http://localhost:8788 npm run test:e2e`).
- DEC-015: UX bar (Samuel: "I really care about functionality and user experience"); in build-loop and TESTER.md.

## Left (in order)
1. **Samuel:** copy `setup/env.example` to `.env.example` and delete `setup/` (a local hook blocks Claude
   from writing `.env*` files): `Copy-Item setup\env.example .env.example; Remove-Item -Recurse setup`
2. **Samuel creates accounts** (spec step 0.2-0.3; OFAC check first, no VPN): Supabase prod + staging (EU),
   Cloudflare, Resend, private repo `aether-backups`, age key, secrets per `docs/RUNBOOK-backup.md`.
3. Then: Workers CPU spike (Netlify if over 10 ms), PR previews on Workers against staging, paste
   `supabase/templates/confirm.html` and the Turnstile secret into staging/prod Auth settings, one manual restore.
4. Mark the PR ready, open a `role:test` issue for the tester, collect `TESTER VERDICT`, merge.
5. Waiting for their slice: sending domain (1); AI judge, user-CI Action (3); Offers (4); legal items (before beta).
6. Samuel's Demand Track: 10 Mom Test interviews (`docs/research/wedge-clients.md`).

## Watch out
- **Next.js 16.5.x security release on 2026-12-15:** bump `next` + `eslint-config-next` before any public deploy.
- npm held back install scripts for esbuild and workerd (`npm install-scripts ls`); builds work, but if
  wrangler or the OpenNext build fails, approve those two first.
- Lighthouse can't launch Chrome on native Windows (`spawn UNKNOWN`); it runs in CI on Linux.
- OpenNext warns that Next 16's Node-runtime `proxy.ts` is experimental on Workers. It passes every e2e test in local
  workerd; the CPU spike must include a signed-in page so the proxy is measured. Fallbacks: deprecated edge
  `middleware.ts`, or Netlify.
- Samuel's local plugins (maisecrets, Install Checkpoint) rewrite or pause some commands. Claude can't read
  `.env.local` (deny rule); regenerate it with `npm run --silent env:local >> .env.local`.
- Supabase config changes (templates, auth) need `supabase stop` + `npm run db:start`; `db reset` isn't enough.
- GitHub Actions use major tags (`@v4`); pin to commit SHAs in a later hardening pass.
- **The repo is public.** Never commit `.env*` (except `.env.example`), keys or client data.
