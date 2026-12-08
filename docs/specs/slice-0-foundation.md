# Slice 0: Foundation

Spec version: MASTER_SPEC v2 · Date: 2026-12-08 · Status: **approved for build** (stack per DEC-010)

## Goal
No user-facing features. At the end of this slice a contributor can clone the repo,
run it locally, push a branch and get CI checks plus a preview URL. Sign-in works
against Supabase, every table's access rules are tested, the evidence data model and
event tracking exist, and a database backup has been restored once. Every later slice builds on this.

## Codes covered
- Requirements: R43 (evidence model), R34/R37 (events from day one), R46 (no code execution: CI guard), R26/R59 (deterministic CI), R58 (backup, retention groundwork)
- Decisions: D3, E1, M11, C8, C9, W4, DEC-010
- 10A/10B ideas: none directly (data model leaves room for reviews with context, M16)
- Experiments touched: X10 (cost tracking via `ai_call` event shape)

## Inputs from reality
None yet. The Demand Track starts this week. Slice 0 has no user-facing copy.

## Order of work
0. **Samuel-only setup (Claude can't do these: accounts and secrets).**
   1. ~~Vendor Terms check~~ **done** (DEC-014, PR #3): go with caveats; PostHog deferred.
      Before signing up, check OFAC's country list for Nigeria; never sign up through a VPN.
   2. Samuel creates: two Supabase Free projects (`aether-prod`, `aether-staging`, nearest
      region to Lagos), a Cloudflare account, a private repo `samuel-inedu/aether-backups`,
      and an `age` key pair (private key kept offline and in a password manager).
   3. Samuel adds the GitHub Actions secrets listed under "Secrets" below. Claude never sees or types them.
   4. Optional: WSL2 if OpenNext builds fail on native Windows.
1. **CPU spike (1 hour, before anything else).** A minimal Next.js 16 page on Workers Free
   (OpenNext) that runs an authenticated Supabase query and renders 50 rows. Measure CPU per
   request (`wrangler tail` or the dashboard). Record the result in DECISIONS.md.
   **If it goes over 10 ms, switch to Netlify Free now**, then continue.
2. Repo scaffolding, then CI, then the database and RLS tests, then auth, then events, then backups.

## User stories
- As a contributor, I clone the repo, follow README.md, and have the app running locally in under 15 minutes.
- As a contributor, every push and pull request runs lint, type check, unit, end-to-end, accessibility, Lighthouse, secret and dependency scans, and RLS tests, and I see one pass/fail.
- As a contributor, each pull request gets a preview URL against the staging database.
- As a visitor, I can sign up and sign in with email (verified), GitHub or Google on a placeholder page, and sign out.
- As Samuel, I have a nightly encrypted backup and proof that it restores.

## Acceptance criteria
1. `README.md` setup steps work on a clean machine (tester follows them literally). `.env.example` lists every variable name with no values.
2. CI (GitHub Actions) on every PR and on `main`: ESLint, `tsc --noEmit`, Vitest, Playwright, axe via `@axe-core/playwright`, Lighthouse CI on the placeholder home page, secret scan, `npm audit --audit-level=high` (or OSV), and the RLS test suite. All required to pass.
3. Every dependency is pinned exactly in `package.json` (no `^` or `~`), with a lockfile committed. No `@latest` anywhere, including workflows.
4. PR previews deploy to Workers (or Netlify after a failed spike) and point at `aether-staging`.
5. **Evidence model** tables exist via SQL migrations: `profile` (1:1 with `auth.users`), `skill`, `artifact`, `artifact_version` (content hash, source, created_at), `contribution` (who did what on a version), `evidence_claim` (capability claimed, skill), `evaluation` (method, rubric_version, evaluator_type, per-criterion results as rows or JSON with `pass | fail | not_tested | needs_review`, limitations, `is_historical`), `consent_grant` (visibility `private | client_only | sanitized_public | public`, revoked_at). Adding an `artifact_version` marks earlier evaluations of that artifact historical (trigger, unit-tested).
6. **RLS on every table**, with no exceptions. An automated test fails CI if any table in `public` has RLS disabled. Per-table tests cover a visitor, an owner and another member: owners read and write their own private rows; others cannot read private rows; public rows are readable only through an active `consent_grant` with `public` visibility; revoking consent hides them immediately.
7. **Events (spec 14A):** an `event` table (name, actor_id nullable, subject type and id, properties JSON, occurred_at with time zone) and one typed `track()` helper. The event-name union contains every 14A name. `signup` fires on sign-up; `ai_call` has a `cost_minor` + `currency` shape. Events are insert-only for clients, and no one can read other users' events.
8. **Money and time helpers:** a `Money` type (integer minor units + ISO 4217 code), with no floats anywhere (lint rule or test). Deadlines are stored as `timestamptz` plus an IANA time-zone column. A business-days helper is unit-tested, including a deadline across a weekend.
9. **Payout abstraction:** a `PayoutProvider` interface and a `RecordedOnlyProvider` implementation, so Phase 1 records payments and never moves money. Unit tests only, no provider SDK.
10. **Auth scaffold:** email (with verification), GitHub and Google sign-in through Supabase Auth; Turnstile on the email sign-up form; sign-out; an 18+ checkbox at sign-up stored on `profile` (DEC-008). Supabase Auth's SMTP is Resend (one account shared by prod and staging, DEC-014), or a documented TODO if the sending domain isn't chosen yet. Local and CI email goes to a mail catcher, never to Resend. A daily-send counter alerts before 100.
11. **Backups:** a nightly GitHub Actions workflow dumps `aether-prod` through the session pooler, encrypts with `age`, uploads to the private backup repo as a release asset, and prunes to 14 daily + 8 weekly. A plaintext dump never touches the public repo or its artifacts. A **restore test** loads the latest dump into a Postgres service container matching Supabase's major version and checks row counts. Samuel does one full manual restore and records it in DECISIONS.md.
12. **Keep-awake:** a workflow every 3 days makes one trivial read against both projects.
13. **No-execution guard:** a CI check fails if server code imports `child_process`, `vm`, `eval`, or `new Function` (R46), with a short allowlist for build tooling only.
14. **Test fixtures:** seed scripts create named test users per role (visitor, member, builder, client, steward, admin) in staging and locally. Credentials live only in the seed file and env, never in chat.
15. Design tokens from DESIGN.md exist in Tailwind v4 `@theme` with the CI contrast script (every token pair checked). The placeholder home page uses them and passes axe.

## Screens and states
Placeholder home (plain benefit line, sign-in/out), sign-up, sign-in, auth error. Each has loading and error states, keyboard access, a mobile layout, and light and dark themes. No feed or profile UI yet.

## Data changes
As in criteria 5-9. All schema changes are SQL migrations in the repo, applied to staging by CI and to prod by a manual workflow.

## API and jobs
Auth callbacks; `track()` server helper; Cloudflare Cron Trigger stub for the jobs table (no jobs yet); rate limiting on auth endpoints (Supabase settings plus Turnstile).

## Events to track
`signup` (now). The rest exist as types and fire when their slices ship.

## Threat model
- **Assets:** user identities, evidence rows, backups, Actions secrets.
- **Attackers:** a bot mass-signing up, a member reading another member's private evidence, anyone downloading a backup from the public repo, a malicious PR from a fork stealing secrets.
- **Mitigations:** Turnstile; RLS everywhere with tests; dumps encrypted and stored privately; fork PRs run without secrets (`pull_request`, never `pull_request_target`, for untrusted code); least-privilege tokens; the no-execution guard.
- **Must never happen:** service-role keys in client code or in the repo; a plaintext dump anywhere public.

## Fairness and honesty checks
None user-facing. The placeholder copy makes no claims beyond the benefit line.

## Dependencies (pin exact versions on install day with `npm view`)
next 16.5.1, @opennextjs/cloudflare 1.20.20, wrangler 4.148.0, @supabase/supabase-js, @supabase/ssr, drizzle-orm 0.45.4 + drizzle-kit, tailwindcss v4 + @tailwindcss/postcss, vitest, @playwright/test, @axe-core/playwright, @lhci/cli, @fontsource-variable/{fraunces,geist,jetbrains-mono}. Source: docs/STACK.md (DEC-010). Anything else needs a research note or a DECISIONS entry first.

## Out of scope
PostHog (deferred, DEC-014). Profiles UI (slice 1), proof-of-work (2), Essence (3), email templates beyond auth, payments.

## Open questions for Samuel
- Sending domain for auth email (can be a TODO until slice 1).
