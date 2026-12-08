# Research report 1: stack and hosting (Phase 1, $0/month)

Date: 2026-12-08. Mode 1. Constraints: Nigeria, $0/month (DEC-009), Claude Pro, solo dev on Windows 11, TypeScript, commercial use required.
Budget note: about 22 fetches were used (over the ~15 target) because hosting, database, auth and email each needed an official page. Nothing below is guessed: items I could not confirm on an official page today are marked [verify].

Legend: "Official 12-08" = read on the vendor page on 2026-12-08. [verify] = not confirmed on an official page today.

## 0. The honest headline

1. **Commercial use is the weak spot of every free tier.** None of the pricing pages I read (Cloudflare Workers limits, Netlify, Render, Neon, Sentry) state whether the free plan allows commercial use. Only the vendor's Terms of Service answers that. I could not read those terms in budget. Cloudflare and Supabase free plans are widely used for commercial products, but that is not proof. **Action for orchestrator/Samuel: read the Terms pages for Cloudflare, Supabase, Neon, Resend, PostHog and Sentry once before any sign-up (30 minutes), and log the clause in DECISIONS.md.** Vercel Hobby stays out per spec.
2. **Cloudflare Workers Free gives 10 ms CPU per request** (Official 12-08). Next.js rendering on Workers can exceed that, and the failure is a hard error for that request. This is the single biggest technical risk of the $0 stack. Mitigations are in section 1.
3. **Supabase Free pauses after one week without activity and has no automatic backups** (Official 12-08). Both are handled in section 3 at $0.
4. **Resend Free allows only 100 emails per day** (Official 12-08). That, not the monthly 3,000, is the first limit a growing app hits.

## 1. Framework and hosting

Need: server-rendered TypeScript app, preview deploys, commercial use allowed, $0, reachable from Nigeria.

| Candidate | Licence / terms | Free-tier numbers | Commercial use on free | Fit and risk |
|---|---|---|---|---|
| **Next.js 16 on Cloudflare Workers via OpenNext** (`opennextjs/opennextjs-cloudflare`) | Next MIT; adapter MIT, 1.9k stars, 871 commits (GitHub page 12-08). npm latest 1.20.20; peer `next >=15.5.29 <16 \|\| >=16.4.5`, `wrangler ^4.148.0` (npm registry 12-08). Repo shows no tagged Releases on its page; versions live on npm. | Workers Free: 100,000 requests/day (resets 00:00 UTC), 10 ms CPU/request, 50 subrequests/invocation, 128 MB memory, 64 MiB uncompressed script (Official 12-08). Static assets are free and unlimited [verify]. | Not stated on limits page [verify in Cloudflare ToS]. The CDN terms page I read does not restrict commercial use, only large media served from the free CDN without Developer Platform products. | Best free edge network and a Lagos presence [verify PoP list]. Risks: 10 ms CPU, Node-compat gaps, adapter is not built by the Next.js team, OpenNext on native Windows is poorly supported (use WSL2 or CI for builds) [verify]. |
| **Next.js on Netlify Free** | Proprietary service | Credit-based: 300 credits/month; bandwidth costs 20 credits/GB, so about 15 GB total before credits run out; no per-feature quantities shown (Official 12-08). | Not stated on pricing page [verify in Netlify ToS]. | Good Next.js support, deploy previews built in. A traffic spike can exhaust credits and pause the site (behaviour [verify]). Runner-up. |
| Render Free web service | Proprietary | 512 MB RAM web service; free Postgres 256 MB RAM, 100 connections (Official 12-08). Spin-down and DB expiry are on docs.render.com/free, not read [verify]. | Pricing page frames Hobby for "personal projects and prototypes" [verify ToS]. | Free web services sleep after idle and free Postgres historically expires after 30 days [verify]. Not suitable for a live marketplace. Rejected. |
| Fly.io | Proprietary | I did not confirm any current free allowance [verify]. | n/a | Treated as paid. Rejected for $0. |
| Self-host Node on an always-free VM (e.g. Oracle Cloud Always Free) | n/a | Not checked [verify] | [verify] | Solo ops burden plus Nigerian card verification problems. Rejected for Phase 1. |
| Vercel Hobby | Non-commercial only | n/a | **No** | Out (spec). |

**Recommendation: Next.js 16 + TypeScript on Cloudflare Workers via `@opennextjs/cloudflare`.** It is the only option here with a published free request quota large enough for a pilot (100k/day), global edge, and a path to $5/month Workers Paid if CPU limits bite [verify price].

**Runner-up: Next.js on Netlify Free**, as the fallback if OpenNext/10 ms CPU proves unworkable in the slice 0 spike.

**Slice 0 spike (mandatory, 1 hour):** deploy a page that does an authenticated Supabase query and renders a 50-item list. Measure CPU time. If it fails on the Free plan, fall back to Netlify (runner-up) before more code exists. Keep pages mostly static or cached; push heavy work to the database and to client components.

Risks: CPU limit; Windows builds (use WSL2: `wsl --install`, work inside the Linux filesystem); Next.js major bumps breaking the adapter (pin both).

Install (pin on install day; versions below are the npm "latest" I read today):
```
npx create-next-app@16.5.1 aether --ts --eslint --app --src-dir --import-alias "@/*"
npm i -D @opennextjs/cloudflare@1.20.20 wrangler@4.148.0
```
Also needed: `open-next.config.ts` and `wrangler.jsonc` per the adapter README; ask orchestrator to run `npm view wrangler version` to confirm 4.148.0 is current enough.

Preview deploys: Cloudflare Workers Builds (git integration) or `wrangler versions upload` from GitHub Actions for per-PR preview URLs [verify both on Cloudflare docs]. A preview needs its own database: Supabase Free allows 2 active projects (Official 12-08), so use project 1 = production, project 2 = staging/preview. Supabase branching is a paid feature [verify].

Region: place the database in the nearest Supabase region to Lagos with good latency (Europe, e.g. London or Frankfurt; check whether an Africa region exists [verify]). Cloudflare Hyperdrive (connection pooling for Workers) may be available on Free [verify].

## 2. Database, auth, real-time, storage (the core choice)

| Candidate | Licence | Free-tier numbers (Official 12-08) | Fit |
|---|---|---|---|
| **Supabase** (`supabase/supabase`, Apache-2.0 [verify]) | Apache-2.0 [verify] | 500 MB database, 1 GB file storage, 5 GB egress + 5 GB cached, 50,000 MAU, Realtime 200 concurrent peak connections and 2 million messages/month and 256 KB max message, 2 active projects, **pauses after 1 week of inactivity, no automatic backups**. Pro from $25/month. | Postgres + Auth (email, GitHub, Google) + Realtime + Storage + Row Level Security with `auth.uid()`. One vendor covers four needs; RLS tests in slice 0 are natural; Aether's wedge clients build on Supabase, so dogfooding the RLS check is valuable. Lock-in: moderate (standard Postgres; Auth/Realtime/Storage APIs are Supabase-specific). |
| **Neon** (`neondatabase/neon`, Apache-2.0 [verify]) + Better Auth | | Free $0 permanent: 100 projects, 1 GB per project (20 GB total), 100 CU-hours/project/month, autoscale to 2 CU, **scale to zero after 5 min, cannot be turned off**, 5 GB egress/project, 6-hour history window (1 GB limit), no instant restore, 1 manual snapshot, 10 branches, **managed Better Auth up to 60,000 MAU**, Object Storage 5 GB/project (Neon page). If CU-hours or egress run out, compute is suspended until next period; data is not deleted. | Bigger DB, branches (good for preview DBs), real PITR only 6 h. No realtime and no row-level user identity out of the box; you add realtime elsewhere. Cold starts after 5 min idle. 100 CU-hours is about 400 hours at 0.25 CU, so an always-awake app could be suspended mid-month [my arithmetic; minimum CU not confirmed, verify]. |
| Cloudflare D1 / Durable Objects | | Not checked [verify] | SQLite, not Postgres; breaks the "Postgres FTS, RLS, pg_dump" plan. Rejected. |
| Self-hosted Postgres | | | No free host without ops burden. Rejected. |

**Recommendation: Supabase Free** (prod + staging projects), with the workarounds in section 3.
Reasons: RLS and Realtime and Storage and Auth in one; the spec's RLS test requirement; no extra services to wire. **Runner-up: Neon Free + Better Auth + Cloudflare R2 + a separate realtime service**, chosen if Supabase's pausing or 500 MB cap becomes a daily pain. Neon's real advantage is branching and 20 GB total.

Data terms: Supabase and Neon act as hosting processors, not model trainers; I did not read their DPAs today [verify, and sign the DPA if offered; needed for NDPA/GDPR].

### Auth

| Candidate | Licence | Numbers | Notes |
|---|---|---|---|
| **Supabase Auth** | Apache-2.0 (GoTrue fork) [verify] | 50,000 MAU on Free (Official 12-08); email, GitHub, Google OAuth supported [verify config steps] | Integrates with RLS. Default Supabase email sender is heavily rate-limited, so configure custom SMTP (Resend) before real users [verify limit]. CAPTCHA (Cloudflare Turnstile) support in Auth settings [verify]. |
| Better Auth (`better-auth/better-auth`) | MIT, npm 1.7.30 (registry 12-08) | Neon includes managed version up to 60,000 MAU (Neon page) | Strong TS library, self-run; you own sessions in your DB. Runner-up. No RLS identity without extra plumbing. |
| Auth.js / NextAuth | ISC [verify] | n/a | Not rechecked; Better Auth is the active choice in current starters (see GitHub section). |
| Clerk, WorkOS, Kinde | Proprietary | Free MAU tiers [verify] | Data and lock-in concerns; commercial terms unverified. Rejected. |

**Recommendation: Supabase Auth. Runner-up: Better Auth 1.7.30** (if the DB moves to Neon).
Bot protection: Cloudflare Turnstile [verify terms; free for commercial use as I understand it, not confirmed].

### Real-time

Supabase Realtime (broadcast, presence, Postgres changes). Free: 200 concurrent peak connections and 2M messages/month (Official 12-08). That is plenty for DMs and notifications in the pilot; a feed with live counters would burn messages, so use Realtime only for DMs, notifications, and presence-free features. Runner-up: Cloudflare Durable Objects / PartyKit-style rooms [verify free limits]. Not needed yet.

### File storage

| Candidate | Free numbers | Notes |
|---|---|---|
| **Supabase Storage** | 1 GB (Official 12-08); per-file size cap on Free [verify] | RLS-aware, signed URLs; counts toward 5 GB egress. |
| Cloudflare R2 | 10 GB-month, 1M Class A ops, 10M Class B ops, free egress (Official 12-08) | Best free quota; R2 needs a payment method on file to enable [verify], which conflicts with $0 policy unless Samuel agrees. |
| Neon Object Storage | 5 GB/project (Neon page) | Only if Neon is chosen. |
| Backblaze B2 | [verify] | Candidate for backups only. |

**Recommendation: Supabase Storage in slices 1-5; move large media (video/screen recordings, slice 2) to R2 when 1 GB is near, if Samuel approves a card on file.** Spec cost rule: uploads are fair-use limited. Runner-up: R2.

## 3. Supabase Free at $0: pausing and backups

**Pausing.** Official 12-08: projects pause after one week without activity. Facts and plan:
- Real pilot traffic keeps it awake. Before launch and in quiet weeks, a GitHub Actions scheduled workflow (`cron: "17 6 */3 * *"`) performs a trivial authenticated read (a `select 1` via an RPC or a read on a tiny public table) every 3 days against both projects. It is a keepalive, not an abuse; keep it to one tiny request.
- **GitHub disables scheduled workflows in public repos after 60 days without repository activity** [verify on GitHub docs]. Keep commits flowing or add a manual monthly reminder. Scheduled runs may also be delayed or skipped under load.
- A paused project can be restored from the dashboard for a limited window [verify the window, believed to be 90 days]. After that the data can only come from our own dump.

**Backups (no automatic backups on Free).** Nightly pipeline in the public repo `samuel-inedu/Aether`:
1. GitHub Actions `schedule` job at 02:00 UTC, runner `ubuntu-latest` (free for public repos [verify]).
2. Install the Postgres client matching the Supabase major version, run `pg_dump --format=custom --no-owner --schema=public --schema=auth` (plus data for `storage.objects` metadata) through the Supabase **session pooler** connection string; the direct connection is IPv6-only on Free and GitHub runners are IPv4 [verify both].
3. **Encrypt before it leaves the runner** with `age` (public key stored in the repo; private key held offline by Samuel and in a password manager). The repo is public and dumps contain personal data (NDPA/GDPR), so never upload plaintext, and never use workflow artifacts of the public repo as the store (artifact downloads on public repos are visible to any signed-in GitHub user [verify]).
4. Store the encrypted dump as a **release asset in a separate PRIVATE GitHub repo** (`samuel-inedu/aether-backups`) using a fine-scoped token held as an Actions secret; prune to the last 14 daily + 8 weekly. Cost $0; per-file limit 2 GB is far above a 500 MB DB [verify]. Runner-up store: Cloudflare R2 (card on file) or Backblaze B2 [verify].
5. Storage-bucket files are not in the dump. Keep user uploads reproducible (originals also referenced in evidence records), or accept the gap and document it.
6. **Restore test:** a weekly workflow downloads the latest dump, decrypts with a restore-only test key... simplest version: Samuel runs the decryption by hand once for the slice 0 "one tested restore", and the weekly job only checks the dump's `pg_restore --list` succeeds and size is within 50% of last week. Full restore into a throwaway Postgres 17 service container in Actions is the target for slice 0 [Postgres version must match Supabase's, verify].

Secrets in Actions: `SUPABASE_DB_URL_SESSION_POOLER`, `AGE_PUBLIC_KEY`, `BACKUP_REPO_TOKEN`. Never in repo.

## 4. ORM and migrations

| Candidate | Licence | Version | Notes |
|---|---|---|---|
| **Drizzle ORM** (`drizzle-team/drizzle-orm`) | Apache-2.0 per general knowledge; field not read, [verify] | 0.45.4 (npm registry 12-08) | TS-native, SQL-first, supports RLS policy definitions, small bundle (good for Workers). |
| Prisma | Apache-2.0 [verify] | not checked | Heavier on Workers; query engine history. Runner-up. |
| Supabase CLI plain SQL migrations | Apache-2.0 [verify] | | Needed anyway for RLS and policies; **use SQL migration files for RLS/policies/triggers and Drizzle for typed queries**, keeping one source of truth (SQL migrations) and generating Drizzle schema with `drizzle-kit pull`. |

Recommendation: Drizzle + SQL migrations through the Supabase CLI. Runner-up: Prisma.
```
npm i drizzle-orm@0.45.4 postgres
npm i -D drizzle-kit
```
Ask orchestrator to run `npm view drizzle-kit version` and `npm view postgres version` to pin; I did not read them.

## 5. Search

| Candidate | Licence | Free? | Notes |
|---|---|---|---|
| **Postgres full-text search** (`tsvector` generated columns, GIN index, `websearch_to_tsquery`) + `pg_trgm` for typo tolerance | PostgreSQL licence | Included in Supabase | $0, nothing extra to run, respects RLS. Spec says first. |
| Meilisearch (`meilisearch/meilisearch`) | MIT [verify] | Self-host only; no free managed tier checked | Needs a server. Only when FTS fails user tests. Runner-up. |
| Typesense, Algolia | | Free tiers [verify] | Extra vendor, data copy. Not now. |

Recommendation: Postgres FTS + pg_trgm. Risks: weaker ranking, no typo-tolerance without trigram; Nigerian English/Pidgin: use the `simple` configuration for names and tags to avoid wrong stemming.

## 6. Transactional email

| Candidate | Free numbers | Notes |
|---|---|---|
| **Resend** + React Email (`resend/react-email`) | 3,000/month, **100/day**, 3 custom domains, 30-day logs (Official 12-08) | Great DX, React Email templates. 100/day limits sign-up verification bursts. Data terms [verify]. |
| Brevo SMTP | Free daily cap [verify] | Candidate as runner-up for a higher daily cap [verify]. |
| Amazon SES | Not free in general [verify] | Cheap but needs a card. |
| Supabase default SMTP | Strictly limited, not for production [verify] | Pilot testing only. |

Recommendation: Resend, wired as Supabase Auth custom SMTP and used for digests, with a daily-budget counter in the app so digests stop first and verification/reset emails always get through. Runner-up: Brevo [verify]. Install: `npm i resend @react-email/components` (pin after `npm view`). Needs a sending domain (a domain costs money; Samuel decision, see end).

## 7. Background jobs

pg-boss (`timgit/pg-boss`, MIT, npm 12.41.0, needs Node >=22.12.0; registry 12-08) is the spec's candidate, but it needs a long-lived worker process and persistent Postgres connection, which a Workers deployment does not provide, and a Free Supabase database is small.

| Candidate | Numbers | Notes |
|---|---|---|
| **Own `job` table (SKIP LOCKED) drained by a Cloudflare Cron Trigger** that calls a route every minute | Cron triggers run under the same 10 ms Free CPU limit; number of triggers on Free [verify] | $0, tiny; each run processes a small batch. Supabase `pg_cron` can also schedule SQL-only jobs (digests, expiry, auto-close after 14 days) [verify extension is on Free]. |
| pg-boss | MIT | Needs a Node host (not available free). Use if the app later moves to a Node host. Runner-up. |
| Cloudflare Queues | Free tier [verify] | Possible; extra moving part. |
| Inngest / Trigger.dev free tiers | [verify] | Extra vendor and data flow. |
| GitHub Actions schedule | 5-minute minimum, may be delayed | Good for nightly dump and keepalive, not for user-facing jobs. |

Recommendation: Postgres `job` table + `pg_cron` for SQL jobs + Cloudflare Cron Trigger for app jobs. Runner-up: pg-boss on a Node host.

## 8. CI/CD

GitHub Actions on the public repo: standard runners are free and unlimited for public repositories [verify on GitHub docs; I did not fetch]. Pipeline: lint, `tsc --noEmit`, Vitest, Playwright, axe, Lighthouse CI, Gitleaks, OSV-Scanner. Supabase local stack for RLS tests: `supabase start` in Actions (Docker is present on runners). On Windows 11, Docker Desktop is needed locally; its licence is free for small businesses under 250 employees and 10M USD revenue [verify]; alternatively run everything in WSL2 with Docker Engine. Pin Actions by commit SHA. Dependabot for npm and Actions (free).

## 9. Error monitoring and analytics (privacy-respecting)

| Candidate | Free numbers | Licence | Notes |
|---|---|---|---|
| **PostHog Cloud (EU region)** | 1M analytics events, 5,000 session recordings, 100,000 error-tracking exceptions, 1M flag requests per month; 1 project; 1 year retention (Official 12-08; pricing page) | MIT (self-host; hosted is proprietary) | One tool for analytics, errors, flags. Billing limits per product with alerts at 80/100% (Official 12-08), so set it to $0 cap. Turn session replay off by default (privacy); use cookieless/memory persistence and no autocapture of text [verify settings]. EU region availability [verify]. |
| Sentry Developer (free) | 5,000 errors/month, 1 user, 30-day lookback (Official 12-08) | FSL/BSL for server; SDKs MIT [verify] | Best error UX; commercial terms not on pricing page [verify]. 1 user is fine for a solo dev. Runner-up for errors. |
| Plausible (`plausible/analytics`) | Self-host free, cloud paid | AGPL-3.0 | Self-hosting needs a server; AGPL fine for unmodified internal use, flag for lawyer. Not at $0. |
| Cloudflare Web Analytics | Free [verify] | Proprietary | Cookieless page views only; good minimal fallback. |
| Own `event` table in Postgres | Within DB budget | n/a | The spec's 14A events (`signup`, `hire`, ...) should be written to our own table first: we own the data, funnel metrics survive any vendor, and NDPA export is trivial. Mirror a subset to PostHog. |

Recommendation: **own Postgres `event` table as the source of truth + PostHog Cloud EU (analytics and error tracking, one SDK)**. Runner-up: Sentry for errors if PostHog error UX is too thin. Risks: 500 MB DB cap, so store events in a compact table and roll up/delete raw rows after 90 days; do not send personal data or evidence payloads to PostHog.

## 10. GitHub search (mandatory): similar stacks and starters

Run via the GitHub REST API today (search results, stars and dates as returned):

| Repo | Stars | Licence | Last push | Relevance |
|---|---|---|---|---|
| `zpg6/better-auth-cloudflare` | 603 | MIT | 2026-10-12 | Better Auth on Cloudflare plus CLI and migrations; reference for Workers + auth wiring (runner-up path). |
| `mickasmt/next-saas-stripe-starter` | 3,020 | MIT | 2026-09-28 | Next.js 16, Better Auth, Drizzle, Neon, Stripe, admin panel. Reference only; Stripe is not our payments path (Nigeria). |
| `zexahq/better-auth-starter` | 377 | MIT | 2026-07-12 | Next.js + Better Auth + Drizzle + Postgres, admin. |
| `jabirdev/nextjs-better-auth` | 113 | MIT | 2026-04-24 | Next.js 16 + Better Auth + Drizzle + Supabase. |
| `reliverse/relivator` | 1,565 | MIT | 2025-10-04 | Next.js 15, Better Auth, Drizzle, Neon. Stale. |
| `daveyplate/better-auth-nextjs-starter`, `RvDstudio/nextjs_drizzle_better-auth` | 134 / 128 | none listed (no licence = cannot copy) | 2025-10 / 2026-02 | Do not copy. |
| `opennextjs/opennextjs-cloudflare` | 1.9k | MIT | n/a (page showed no date) | The adapter itself. |

I found no open-source Supabase + Next.js + Cloudflare Workers marketplace template with an active, licensed codebase in two searches. **No starter is recommended**: start from `create-next-app` and the official Supabase and OpenNext docs, and read the above only as references. Starter templates add unknown dependencies (spec section 14). Two searches only; the orchestrator may request a third round.

## 11. Risks (summary)

| Risk | Severity | Mitigation |
|---|---|---|
| Workers Free 10 ms CPU | High | Slice 0 spike; keep pages cacheable; fallback Netlify; Workers Paid is Samuel's call. |
| Commercial-use clauses unread | High | Read ToS pages; log in DECISIONS.md. |
| Supabase pause + no backups | High | Keepalive cron + encrypted nightly dump + tested restore. |
| GitHub schedules disabled after 60 days inactivity [verify] | Medium | Keep activity; monitor dump age in the admin dashboard. |
| 500 MB DB / 1 GB storage | Medium | Compact events, store media off-DB, quotas per user. |
| Resend 100/day | Medium | Daily budget counter; digests lowest priority. |
| Windows 11 tooling (OpenNext, Supabase local, Docker) | Medium | WSL2 for dev and builds. |
| Personal data in dumps and analytics | Medium | Encrypt; EU region; no PII to PostHog; lawyer review (report 3). |

## 12. Proposed STACK table

Costs in USD per month. 1,000 and 10,000 users are my estimates from the published free-tier limits, not measurements; paid prices other than Supabase Pro $25 (Official 12-08) are [verify].

| Layer | Choice (runner-up) | $ at 0 users | $ at 1,000 | $ at 10,000 | What breaks first |
|---|---|---|---|---|---|
| Framework | Next.js 16.5.1 + TS (Netlify-hosted Next) | 0 | 0 | 0 | n/a |
| Hosting | Cloudflare Workers Free via OpenNext 1.20.20 (Netlify Free) | 0 | 0 | about 5 (Workers Paid) [verify] | 10 ms CPU per request first; 100k requests/day at around 10,000 daily users |
| Database | Supabase Free Postgres, prod + staging (Neon Free) | 0 | 0 | 25 (Pro) | 500 MB size; pausing if quiet |
| Auth | Supabase Auth, email + GitHub + Google (Better Auth 1.7.30) | 0 | 0 | 0 (Pro includes more MAU [verify]) | Default email sender rate limit |
| Real-time | Supabase Realtime (Durable Objects) | 0 | 0 | included in Pro [verify limits] | 200 concurrent connections at about a few thousand online |
| Storage | Supabase Storage 1 GB (Cloudflare R2 10 GB) | 0 | 0 | 0 to a few dollars [verify] | 1 GB, very early with video |
| ORM | Drizzle 0.45.4 + SQL migrations (Prisma) | 0 | 0 | 0 | n/a |
| Search | Postgres FTS + pg_trgm (Meilisearch) | 0 | 0 | 0 | Relevance quality, then DB CPU |
| Email | Resend + React Email (Brevo) | 0 | 0 | about 20 (Resend Pro) [verify] | 100 emails/day |
| Jobs | Postgres job table + pg_cron + Cron Trigger (pg-boss) | 0 | 0 | 0 | Cron CPU limit with large batches |
| CI | GitHub Actions, public repo | 0 | 0 | 0 | 60-day schedule disabling [verify] |
| Backups | pg_dump + age to private GitHub repo release (R2/B2) | 0 | 0 | 0 | Dump size vs 2 GB asset limit [verify] |
| Errors + analytics | Own event table + PostHog Cloud EU (Sentry free) | 0 | 0 | 0 to low (events above 1M) | DB size from events; PostHog 1M events |
| Bot protection | Cloudflare Turnstile [verify terms] | 0 | 0 | 0 | n/a |
| **Total** | | **0** | **0** | **about 50 [estimate, verify]** | Order: Workers CPU, email/day, DB 500 MB, storage 1 GB |

Moving from pilot to paid launch is spending: **[ASK SAMUEL]**.

## 13. Sources

- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare R2 pricing: https://developers.cloudflare.com/r2/pricing/
- Cloudflare service-specific terms: https://www.cloudflare.com/service-specific-terms-application-services/
- OpenNext Cloudflare: https://github.com/opennextjs/opennextjs-cloudflare ; npm https://registry.npmjs.org/@opennextjs/cloudflare/latest
- Next.js npm: https://registry.npmjs.org/next/latest
- Supabase pricing: https://supabase.com/pricing
- Neon pricing: https://neon.com/pricing
- Netlify pricing: https://www.netlify.com/pricing/
- Render pricing: https://render.com/pricing
- Resend pricing: https://resend.com/pricing
- PostHog pricing: https://posthog.com/pricing
- Sentry pricing: https://sentry.io/pricing/
- Better Auth npm: https://registry.npmjs.org/better-auth/latest
- Drizzle npm: https://registry.npmjs.org/drizzle-orm/latest
- pg-boss npm: https://registry.npmjs.org/pg-boss/latest
- GitHub search API (starter repos): https://api.github.com/search/repositories?q=opennextjs+cloudflare+template+in:readme,name,description&sort=stars&per_page=6 and https://api.github.com/search/repositories?q=better-auth+drizzle+nextjs+starter&sort=stars&per_page=6
