# Vendor Terms check: commercial use on free plans (issue #2)

Checked 2026-12-08 by the researcher. Not legal advice: anything touching NDPA compliance goes to the lawyer session.
Question: do the free plans of Cloudflare (Workers, Turnstile), Supabase, Resend and PostHog Cloud allow commercial use
by a pre-revenue marketplace run from Nigeria, and what else in their Terms affects Aether?

## Summary table

| Vendor | Commercial use on free | Clause (short quote) | DPA | Card to sign up | Nigeria / sanctions | Terms version |
|---|---|---|---|---|---|---|
| Cloudflare Workers (+ Turnstile) | **Yes** (no non-commercial limit found) | §2.6: "We may offer free or trial versions of the Services" | Incorporated by reference (§6.1); EU SCCs Modules 2+3, UK, Swiss. Scope: European data subjects and CCPA only | Card required for Paid Services only (§4.1); Free sign-up not stated [verify at sign-up] | §7.1 bars sanctioned/listed parties; Nigeria not named | Self-Serve Subscription Agreement, last updated 2025-09-12; service terms 2026-09-28 |
| Supabase | **Yes**: the Terms *expect* business use | §3(e): "not primarily directed at personal, family, or household use" | **Automatic**: incorporated in Terms §7(b); accepting = signing SCCs (DPA 12.2), Module 2, Irish law | Not stated; §5(c) allows validating a payment method at account creation [verify at sign-up] | §14(h) bars comprehensively sanctioned/embargoed countries (US, UN, EU, UK, Singapore); Nigeria not named | No date on page; AUP v1, 2026-06-01 |
| Resend | **Yes** (no non-commercial limit found) | §6: Free Tier gives "limited access to the Service without requiring payment" | **Automatic** (DPA preamble: binding on entering the Agreement); EU and UK SCCs; processing primarily in the US | **No**: §6 says billing information is not required for the Free Tier | No sanctions clause found; Nigeria not named | ToS 2026-08-27; AUP 2026-12-07; DPA 2025-12-31 |
| PostHog Cloud | **Yes** (no non-commercial limit found) | Pricing: "Free — No credit card required"; Terms have no free-use restriction | **Not automatic**: generate it in-app at app.posthog.com/legal, then sign it ("Any plan, including the free one"); EU SCCs Module 2, UK addendum, Swiss | **No** | Terms bar use "from a country subject to U.S. sanctions"; Nigeria not named | Terms last updated 2026-06-29 |

Nigeria: none of the four names Nigeria. Their sanctions clauses cover comprehensively embargoed countries and listed
parties (SDN and similar). Nigeria is not a comprehensively embargoed country [verify on OFAC's "Sanctions Programs and
Country Information" page before sign-up]. Do not sign up through a VPN: Supabase §14(h) treats hiding location via
VPN/proxy as a breach.

## Verdict

| Vendor | Verdict | Why |
|---|---|---|
| Cloudflare Workers | **Go with caveats** | Commercial use fine. Caveats 1 and 2 below |
| Cloudflare Turnstile | **Go (unclear)** | No Turnstile-specific terms found in the Self-Serve Agreement or the three service-terms pages; the general agreement applies [verify: Turnstile product docs] |
| Supabase Free | **Go with caveats** | Commercial use expected. Caveats 3 and 4 |
| Resend Free | **Go with caveats** | Caveats 5 and 6 |
| PostHog Cloud Free | **Go only with opt-out + signed DPA, or defer** (recommended: defer) | Caveat 7: trains its own models on our data by default |

No vendor is a no-go, so no fallback is forced. The `docs/STACK.md` runners-up were not checked in this pass (budget);
check Netlify, Neon, Brevo or Sentry Terms before switching to any of them.

## Caveats that affect the build

1. **Cloudflare: no card data on any free-plan property.** Self-Serve Agreement §2.2.1(h) forbids processing or
   collecting credit card information on a web property receiving Free Services. Phase 2 payments must use Paystack's
   hosted checkout or redirect, never card fields on our pages. Heads-up for the payments slice.
2. **Cloudflare: large media.** Application-services terms bar serving video or "a disproportionate percentage" of
   large files through the CDN unless you use paid products (Images, Stream, Developer Platform). The rule is tied to
   the CDN; I found no statement applying it to Workers. Our plan already keeps files in Supabase Storage. Keep video
   out of Cloudflare-proxied routes. Also: `workers.dev` subdomains can change with one week's notice (custom domains
   excluded), so use a custom domain before the beta.
3. **Supabase: licence wording.** Terms §2(a) limits use to "Customer's internal business purposes" and §2(c)(ii) bars
   making the Services available to third parties. Read alone, this is odd for a backend whose documented purpose is to
   serve your app's end users. I read it as standard SaaS licence language about Supabase's own dashboard and APIs, so
   low risk. [verify: one email to Supabase support asking them to confirm in writing; or the lawyer session.]
4. **Supabase Free limits** (pricing page, today): 2 active projects (exactly our prod + staging), paused after 1 week
   of inactivity, no automatic backups, no uptime SLA, 1 GB storage, 50 MB max upload, 5 GB egress, 50,000 MAU,
   1-day log retention. All already planned for in STACK.md (keep-awake ping, nightly `pg_dump`). Note the DPA says
   Supabase takes daily backups by default, while the pricing table says Free has none: rely on our own dumps.
5. **Resend: one account only.** The AUP forbids multiple accounts to get around quotas. Prod and staging must share
   one account's 100 emails a day and 3,000 a month (3 domains allowed), or staging uses a local mail catcher.
   Resend may also convert a Free account to paid when usage exceeds limits; with no card on file, expect blocked
   sending instead. Add a daily-send counter and alert before 100.
6. **Resend: deliverability rules.** Bounce rate under 4% and complaint rate under 0.08%, or the account "may be shut
   down without warning". No cold outreach, purchased or scraped lists. Bulk mail needs opt-in, a stated reason and
   unsubscribe honoured within 7 days. Using Resend as Supabase Auth's SMTP is allowed (SMTP relay is listed on Free;
   no ban found). Demand Track outreach to builders must **not** go through Resend.
7. **PostHog: model training is on by default.** Terms §5.1 grant PostHog a licence to use Customer Content for
   "Product and Model Development" (including training its machine-learning models) unless the customer opts out in
   settings. Opt-out is prospective only; PostHog says data used is anonymised and not shared with third parties
   (§5.2). This clashes with our rule against providers that use inputs to improve their products. Options:
   - **(Recommended) Defer PostHog.** Slice 0 uses only our own Postgres `event` table (spec 14A), which we need anyway.
   - Or use PostHog EU with: opt-out set **before the first event**, DPA generated and signed in-app, no personal data sent.
   Free limits today: 1M events, 5,000 session recordings, 1M feature-flag requests a month, 1 project, 1-year retention.
   Not confirmed: whether a card-less account stops ingesting or gets billed above the free allowance.

## DPAs and NDPA

All four DPAs are written for GDPR/UK GDPR (and CCPA); none mentions Nigeria's NDPA. Cloudflare's DPA scope is
explicitly European data subjects and CCPA data. Whether these DPAs satisfy NDPA cross-border transfer rules is a
[LAWYER] question; add it to the lawyer session list (before the beta gate). Resend processes primarily in the US;
Supabase and PostHog let you pick a region (choose EU for both, to match the GDPR paperwork).

## Prompt-injection notes

Two pages carried text addressed to AI agents: the Cloudflare Workers pricing page (front-matter "agent instructions"
pointing to a search endpoint) and the PostHog pricing page (a block pointing to `llms.txt` and a feedback tool).
Both were ignored and nothing they pointed to was fetched.

## Method and budget

About 23 page reads: over the ~15 budget, because PostHog's Terms and DPA render only with JavaScript and needed a
browser pass. Quotes were taken from the live pages on 2026-12-08; long pages (Cloudflare DPA and other-terms) were
only partly read verbatim, as noted above.

## Sources

- Cloudflare Self-Serve Subscription Agreement: https://www.cloudflare.com/terms/
- Cloudflare service-specific terms, application services: https://www.cloudflare.com/service-specific-terms-application-services/
- Cloudflare service-specific terms, developer platform: https://www.cloudflare.com/service-specific-terms-developer-platform/
- Cloudflare service-specific terms, other: https://www.cloudflare.com/service-specific-terms-other-terms/
- Cloudflare customer DPA (v6.4, effective 2026-04-03): https://www.cloudflare.com/cloudflare-customer-dpa/
- Cloudflare Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/
- Supabase Terms: https://supabase.com/terms
- Supabase DPA: https://supabase.com/legal/dpa
- Supabase pricing: https://supabase.com/pricing
- Supabase AUP: https://supabase.com/aup
- Resend Terms: https://resend.com/legal/terms-of-service
- Resend AUP: https://resend.com/legal/acceptable-use
- Resend DPA: https://resend.com/legal/dpa
- Resend pricing: https://resend.com/pricing
- PostHog Terms: https://posthog.com/terms
- PostHog DPA (preview; binding copy is generated in-app): https://posthog.com/dpa
- PostHog pricing: https://posthog.com/pricing
- OFAC sanctions programs (for the Nigeria check): https://ofac.treasury.gov/sanctions-programs-and-country-information
