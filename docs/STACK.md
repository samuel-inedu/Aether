# Stack (Phase 1, $0/month): approved 2026-12-08 (DEC-010)

Date: 2026-12-08 · Status: **approved (DEC-010)** · Sources: `docs/research/stack.md` (report 1),
`essence-tools.md` (report 2), `payments-nigeria.md` (report 3).
Versions are the npm "latest" on 2026-12-08 and get re-checked and pinned on install day.
Nothing gets installed or signed up for until Samuel approves this file.

## One line per choice

| Layer | Choice | Runner-up | Why this one |
|---|---|---|---|
| Framework | Next.js 16.5.1 + TypeScript (App Router) | none | Largest ecosystem; spec candidate |
| Hosting | Cloudflare Workers Free via `@opennextjs/cloudflare` 1.20.20 | Netlify Free | 100k requests/day free; global edge. Vercel Hobby is non-commercial |
| Database | Supabase Free Postgres: one prod and one staging project | Neon Free | RLS, auth, realtime and storage from one vendor; matches the wedge's own stack |
| Auth | Supabase Auth (email, GitHub, Google) + Cloudflare Turnstile | Better Auth | Identity flows straight into RLS (`auth.uid()`) |
| Real-time | Supabase Realtime, only for DMs and notifications | Durable Objects | 200 concurrent / 2M messages a month free |
| File storage | Supabase Storage (1 GB) | Cloudflare R2 | R2 needs a card on file, which conflicts with $0 |
| ORM / migrations | Drizzle 0.45.4 + plain SQL migrations (RLS policies in SQL) | Prisma | Thin, SQL-first, fits RLS |
| Search | Postgres full-text search + `pg_trgm` | Meilisearch | No extra service |
| Email | Resend Free + React Email, also used as Supabase Auth's SMTP | Brevo | 3,000 a month but only **100 a day** |
| Background jobs | Postgres job table + `pg_cron` + Cloudflare Cron Trigger | pg-boss (needs a long-lived Node process, so not here) | No extra service |
| CI / previews | GitHub Actions on the public repo; Workers preview URLs against the staging DB | Workers Builds | Free for public repos [verify] |
| Backups | Nightly `pg_dump`, encrypted with `age`, kept as a release asset in a private repo `samuel-inedu/aether-backups`; restore tested in slice 0 | Backblaze B2 | Supabase Free has no automatic backups. The public repo must never hold plaintext dumps |
| Keep-awake | GitHub Actions ping every 3 days to both Supabase projects | none | Supabase Free pauses after one week of inactivity |
| Errors + analytics | Our own Postgres `event` table (spec 14A) only. PostHog deferred (DEC-014: trains on customer data by default) | Sentry Free [check its Terms first] | Events are needed for metrics anyway |
| UI | Tailwind v4 tokens, Radix primitives, shadcn/ui as restyled source, Motion, Lucide | React Aria | See `docs/DESIGN.md` |
| Fonts | Self-hosted via `@fontsource-variable` (Fraunces, Geist, JetBrains Mono) | Instrument Serif, Inter | No third-party font requests (NDPA/GDPR) |
| Payments | **None in Phase 1** (recorded by both sides). Data model ready: minor units, ledger, payout abstraction | Phase 2: Paystack split payments; Flutterwave runner-up | Aether never holds funds (report 3) |
| Dev environment | WSL2 on Windows for builds and Supabase CLI | none | OpenNext and Docker tooling are weak on native Windows [verify] |

## Monthly cost (estimates from published free-tier limits, not measurements)

| | 0 users | 1,000 users | 10,000 users |
|---|---|---|---|
| Hosting | $0 | $0 | ~$5 Workers Paid [verify] |
| Supabase | $0 | $0 | $25 Pro |
| Email | $0 | $0 | ~$20 Resend Pro [verify] |
| Everything else | $0 | $0 | $0 to low |
| **Total** | **$0** | **$0** | **~$50 [estimate]** |

## What breaks first (in order)

1. **Workers Free CPU: 10 ms per request.** Next.js server rendering can go over that,
   and the request then fails hard. Slice 0 starts with a one-hour spike: an
   authenticated Supabase query rendering 50 items. If it fails, switch to Netlify
   before more code exists.
2. **Email: 100 a day.** A daily budget counter; digests are the lowest priority.
3. **Database: 500 MB.** Keep events compact and media out of the database.
4. **Storage: 1 GB.** Video edge notes would fill it within weeks.
5. **Keep-awake and backup jobs:** GitHub may disable scheduled workflows after
   60 days without repository activity [verify]. The admin dashboard should show the age of the last dump.

## Orchestrator's review: where I'd change the reports

- **Stay at a true $0: no card on file.** Report 1 suggests a card for R2 and the Workers
  Paid fallback. I recommend against it for now: Netlify is the free fallback, and
  slice 2 caps uploads (images and short clips only). Video and screen-recording edge
  notes link to the builder's own unlisted host, or are transcribed and kept as text,
  until the budget changes.
- **Essence Check v0 without running binaries on our servers.** Report 2 says the
  scanners (Gitleaks, OSV-Scanner, Opengrep) can't run at $0 on our side. My proposal
  for slice 3, all static and all $0:
  - secret patterns as TypeScript regexes ported from Gitleaks' MIT-licensed rules, run in the browser;
  - dependency vulnerabilities by parsing lockfiles and calling the free public OSV.dev API [verify rate limits];
  - the Supabase RLS check as SQL the user runs themselves and pastes back (the query is untested; test it first);
  - writing coaching as rules in TypeScript.

  The full scanners then run in the **user's own CI** through an Aether GitHub Action
  (spec C3), brought forward only if Samuel agrees.
- **Read the commercial-use terms before signing up.** No pricing page said whether
  free plans allow commercial use. Before any sign-up, the orchestrator reads the
  Terms of Service for Cloudflare, Supabase, Resend, PostHog and Turnstile and logs
  the clause in `DECISIONS.md`.
- **Legal costs money.** Report 3 recommends one lawyer session before the beta
  (CAC entity or legal capacity, NDPA tier, terms and privacy policy, EU users). That
  conflicts with the $0 ceiling, so it needs Samuel's decision well before slice 5, not now.

## Decisions for Samuel

**Needed before slice 0:**
1. Approve this stack (or name changes).
2. Keep $0 with no card on file (recommended), or allow a card for R2 and Workers Paid.
3. Approve the design direction in `docs/DESIGN.md` and pick the accent and the display serif.

**Can wait until the slice that needs them:**
4. Sending domain for email (slice 1).
5. Free AI judge (Groq or Workers AI) and whether to bring the user-CI GitHub Action forward (slice 3).
6. Offers scope (slice 4).
7. Entity and CAC, a lawyer session, a named DPO, EU/UK users in the beta (before the beta gate).
