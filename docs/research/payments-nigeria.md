# Payments, entity, data protection and verification for a Nigeria-based Aether (research sprint 3 of 4)

Date: 2026-12-08. Mode 1. Constraints: DEC-008/009 (Samuel in Nigeria, $0/month, 18+, no real payments in Phase 1, never hold users' funds without a licensed provider). Not legal advice. Items needing a lawyer are tagged [LAWYER]. Unconfirmed numbers are tagged [verify]. Most search results were secondary sources (law-firm notes, vendor blogs); primary pages that failed to load are listed under "Gaps".

## 1. Bottom line

- Phase 1 (beta): record payments only, as specced. Add NO payment provider SDK. Keep the Phase 2 data model (ledger, minor units, payout-provider abstraction, escrow states).
- Phase 2 recommended path: Paystack (owned by Stripe) as the collection and escrow-side rail for NGN clients, with Aether never in the flow of funds (split at collection to subaccounts, or provider-held milestones). For USD clients and non-Nigerian builders, no clean option exists for a Nigerian-only entity; a US/UK entity or a licensed escrow partner is the likely answer [LAWYER].
- Merchant-of-record products (Paddle, Lemon Squeezy, Polar) are for selling Aether's OWN products (Creator Pro, tools). They are not for marketplace/service payouts.
- Before beta: CAC registration (or a clear decision to operate as an individual), NDPA-compliant privacy notice and processing records, DPO named, breach procedure, ToS/IP terms reviewed [LAWYER], EU AI Act position documented (coaching only, R47).

## 2. Need 1: marketplace payouts from Nigeria

| Candidate | What it does | Fit for Aether | Flags |
|---|---|---|---|
| Paystack split payments / subaccounts | One payment divided between main account and subaccounts; single split, saved split code, dynamic multi-split ([docs](https://paystack.com/docs/v2/payments/split-payments), [multi-split](https://paystack.com/docs/v2/payments/split-payments/multi-split)). Marketplace use is a documented case. | Best Nigeria fit. Split at collection means Aether does not hold the builder's share. | Subaccounts settle into bank accounts in Paystack-supported countries (Nigeria, Ghana, Kenya, South Africa per a secondary source). Builders elsewhere cannot be paid directly [verify with Paystack]. Escrow/milestone holding is not a Paystack feature I could confirm. |
| Paystack Transfers | API payouts to bank accounts. | Moves money from Aether's balance, which means Aether holds funds. Avoid for marketplace payouts. | Docs page returned 403; international/USD transfer availability not confirmed [verify]. |
| Flutterwave split payments / subaccounts | Subaccounts and split ratios at collection ([docs](https://developer.flutterwave.com/docs/split-payments)); Send for cross-border payouts across 30+ countries (secondary source, [HelloDuty](https://helloduty.com/blogs/what-is-flutterwave-and-how-to-benefit-from-its-payment-solutions)). | Runner-up. Wider payout reach. | USD settlement for Nigerian subaccounts unconfirmed; recent Caliza/Tempo USD partnerships are news items, not confirmed products for Aether [verify]. Vendor blog claims (200 subaccounts per split, ~1.4% fee) unverified. |
| Stripe Connect | Global marketplace standard. | Stripe lists Nigeria as "Extended network"; Nigerian customers can pay Naira methods via a Nigerian merchant-of-record partner, but only for Stripe accounts in the US ([Stripe Nigeria page](https://docs.stripe.com/payments/countries/nigeria)). Several commercial guides say Nigerian-registered businesses cannot open direct accounts ([Kolonell](https://kolonell.com/en/blog/stripe-vs-paystack-international-payments-nigeria-2026), vendor, low trust). | Needs a US/UK entity [LAWYER]. Strongest option for paying builders in many countries from a foreign entity (Connect Express). |
| Licensed escrow partner (CBN-licensed escrow or a bank-partnered escrow provider) | Holds milestone funds so Aether does not. | The right Phase 2 answer for "payment protection". | Not researched by name this session; needs a dedicated sprint and [LAWYER]. |
| Hold funds yourself | n/a | Rejected (spec 16.1 "Never"). | CBN framework: PSSPs, processors and switches are not permitted to hold customer funds; fund holding is reserved for other licence classes such as MMOs ([PwC summary of CBN circular](https://www.pwc.com/ng/en/assets/pdf/cbn-circular-payment-service-providers.pdf), [CBN PSP page](https://www.cbn.gov.ng/PaymentsSystem/PSPs.html)). Capital/escrow-deposit figures vary by source [verify]. |

Never-hold-funds design rules: (a) funds route provider to builder, with Aether's fee split at source, or (b) provider-held milestone escrow; (c) Aether's ledger records events and never balances it can spend; (d) no wallet or stored-value feature; (e) money kept as integers in minor units, with currency; (f) payout-provider abstraction with provider reference IDs only. Legal view on whether even a split-payment "commission" model needs registration is [LAWYER].

## 3. Need 2: dollar payments from international clients

| Candidate | Marketplace/service payouts? | Notes |
|---|---|---|
| Paddle | No. Acceptable-use policy prohibits products that "enable non-Paddle sellers to sell", e.g. digital marketplaces ([Paddle AUP](https://paddle.com/support/aup/)). | Fine for Aether's own subscriptions only; approval is not guaranteed. |
| Lemon Squeezy | No. Prohibited-products list excludes marketplaces that "partner" to sell others' products ([LS docs](https://docs.lemonsqueezy.com/help/getting-started/prohibited-products)). | Same. |
| Polar (merchant of record) | Docs mention no marketplace restriction but it is built for software/digital products. Nigeria appears in its payout-country list via Stripe Connect Express; buyers allowed everywhere except Cuba, Iran, North Korea, Russia, Syria ([Polar supported countries](https://polar.sh/docs/merchant-of-record/supported-countries)). Fees conflicting across third-party pages (5% + $0.50 vs 4% + $0.40) [verify on polar.sh]. | Best option for Aether's OWN Creator Pro (Phase 2 item 2) from Nigeria. Not for service escrow. |
| Stripe via US entity | Yes, Connect. | See section 2. |
| Foreign entity (US LLC via Stripe Atlas, or UK Ltd) | Enables Stripe Connect, USD banking. | Costs not verified this session [verify]: Atlas fee, registered agent, annual state fees, US tax filings (a foreign-owned single-member LLC has IRS filing obligations even with no income) [LAWYER/accountant]. Also triggers Nigerian tax/CBN questions on remitting profits and Nigerian-resident control [LAWYER]. Worth it only once real USD volume exists; not before beta. |

## 4. Need 3: company registration in Nigeria (CAC)

- Options: business name (sole-proprietor style, no liability separation) vs limited company (separate legal person under CAMA 2020 s.18) ([WithinNigeria guide](https://www.withinnigeria.com/2026/07/08/business-name-and-limited-company-what-nigerian-entrepreneurs-need-to-understand/)).
- Costs reported by secondary sources only: business name roughly N10,000-N20,000 plus N1,000 reservation; limited company with up to N1m share capital about N10,000 statutory, N30,000-N70,000 all-in; 1-7 days via the CAC portal [verify against CAC schedule] ([Legit.ng](https://www.legit.ng/ask-legit/guides/1709408-everything-budget-cac-registration-fees-nigeria/)).
- Not confirmed this session: age rules for directors/shareholders, minimum share capital, and whether DEC-008 "legal capacity" is satisfied for Samuel. Spec Appendix says to confirm legal capacity [LAWYER]. Note Paystack/Flutterwave live accounts and any contract with a client or escrow partner will need a registered entity and a BVN/director ID.
- What registration gives: ability to sign contracts in the company name, open a corporate bank account, apply for payment-provider live mode, and register with NDPC. A TIN (FIRS) is also required for the bank account and tax filings [verify].
- Recommendation: register a limited company before the beta if Samuel is legally an adult and any paid wedge-client relationship, domain, or provider contract is signed in Aether's name; otherwise a business name is the cheapest stopgap. [LAWYER]

## 5. Need 4: data protection

Nigeria Data Protection Act 2023 (NDPA) plus the GAID (issued 20 March 2025; one source says effective 19 September 2025 [verify]), which replaced NDPR 2019 ([NDPC GAID PDF](https://ndpc.gov.ng/wp-content/uploads/2025/07/NDP-ACT-GAID-2025-MARCH-20TH.pdf), [DLA Piper summary](https://privacymatters.dlapiper.com/2025/06/nigeria-ndpc-issues-gaid-key-compliance-insights/), [KPMG review](https://assets.kpmg.com/content/dam/kpmg/ng/pdf/2025/05/Review%20of%20the%20NDPA%20General%20Application%20and%20Implementation%20Directive%20GAID%202025.pdf), the KPMG link returned 404 to my fetch; the figures below come from search snippets).

| Topic | What sources say | Status |
|---|---|---|
| Registration | Controllers/processors "of major importance" register with NDPC in three tiers: Ultra-High (UHL), Extra-High (EHL), Ordinary-High (OHL) ([Legal500/Mondaq](https://www.legal500.com/intelligence/nigeria/privacy/the-guidance-notice-on-the-registration-of-data-controllers-and-processors-of-major-importance)). | The tier thresholds (data-subject counts) and registration fees were NOT confirmed this session. Read the NDPC Guidance Notice before launch. [verify] [LAWYER] |
| DPO | Every controller/processor must designate a DPO (internal or contracted) and tell NDPC; annual credential assessment of the DPO ([Afriwise](https://www.afriwise.com/blog/key-updates-from-the-nigeria-data-protection-act---general-application-and-implementation-directive-2025)). | Samuel can be the DPO for the pilot; confirm that is allowed [LAWYER]. |
| Audit | Compliance audit within 15 months of starting operations, then annually. CAR (Compliance Audit Return) filing is only for major-importance entities; UHL and EHL must file through a Data Protection Compliance Organisation. Filing fees N100,000-N1,000,000 by volume from the 2026 cycle (KPMG via search snippet) [verify]. | Not due in the pilot. Budget later; cannot be $0 once Aether is major-importance. |
| Cross-border transfers | NDPC adequacy list not published; transfer instruments (BCRs, SCCs) need Commission approval; other bases (consent, etc.) are narrow ([DLA Piper](https://privacymatters.dlapiper.com/2025/06/nigeria-ndpc-issues-gaid-key-compliance-insights/)). | Matters because Supabase, Vercel, AI providers are outside Nigeria. Document transfers, choose EU/UK-region hosting where possible, get lawyer view on consent wording. [LAWYER] |
| Breach notification | NDPA requires notice to NDPC within 72 hours of awareness (from my background knowledge; not confirmed this session) [verify]. | Have a one-page incident procedure. |
| GDPR for EU users | Not researched in this sprint beyond general knowledge. If Aether offers services to people in the EU, GDPR applies extraterritorially: lawful basis, privacy notice, data-subject rights, records of processing, transfer mechanism, possibly an EU representative (Art. 27) unless occasional/low risk [verify] [LAWYER]. | Cheapest control: invite-only, no EU marketing, and an explicit "not offered in the EU/UK" gate in the beta, until counsel advises. |

$0 pilot minimum before ANY public surface (even invite-only): privacy notice and terms (plain language, DB-backed consent records), records of processing (a simple table), named DPO contact, 18+ attestation, data-subject request process (access, delete, export), breach procedure, vendor list with data terms, cross-border disclosure, no sensitive categories collected, minimum data (no BVN/ID numbers stored), retention schedule. Free templates: no vetted open-source NDPA template found; the one GitHub search I ran returned only two tiny unlicensed hobby repos (a Paystack escrow streaming-subscription demo and an event-vendor splitter), not usable references. Treat NDPC guidance and counsel as source of truth.

## 6. Need 5: phone/OTP and bot protection

| Option | Cost (unconfirmed numbers) | Notes |
|---|---|---|
| Termii SMS/WhatsApp (Nigeria) | Third-party listings: SMS from about $0.0107, WhatsApp OTP about $0.0566 per message in Nigeria; sources conflict [verify]; own pricing page lists no unit prices ([apis.io](https://apis.io/plans/termii/termii-plans-pricing/)). | Best for Nigerian numbers; DND and sender-ID registration friction. Requires a funded account (not $0). |
| Twilio Verify | $0.05 per successful verification plus channel fees ([Twilio Verify pricing](https://www.twilio.com/en-us/user-authentication-identity/pricing/verify)); Nigeria SMS rate on [Twilio NG page](https://www.twilio.com/en-us/sms/pricing/ng) [verify]. | Global reach, most expensive. |
| Message Central, others | WhatsApp OTP in Nigeria about $0.0055 (vendor page) ([Message Central](https://www.messagecentral.com/product/verify-now/pricing/nigeria)) [verify]. | Reference point only. |
| $0 alternatives that deter fake clients | Work-email or domain verification (a client posts from a company domain); GitHub/LinkedIn/Google OAuth with account-age checks; DNS-TXT or meta-tag proof of company site (already spec'd for URL checks); manual approval of the first brief during the invite-only beta; one active brief until first accepted delivery; Turnstile on signup and post. | Cheapest sequence: Turnstile + OAuth/domain proof + manual approval, phone OTP only when abuse appears (spec section 15 already limits it to clients posting briefs). |
| Cloudflare Turnstile | Free: unlimited challenges; widget limit shown as 20 on the [plans page](https://developers.cloudflare.com/turnstile/plans) but 10 on the widget concept page, 10 hostnames per widget; branding removal needs Enterprise; third-party claim of a 1M siteverify cap is unconfirmed [verify]. | Fits the free tier for the pilot. Privacy: Cloudflare processes visitor data, so list it in the vendor table and privacy notice. |

## 7. Need 6: EU AI Act exposure

- Annex III point 4 (employment/workers management) covers AI used to recruit or select, place targeted job ads, filter applications and evaluate candidates ([Morgan Lewis, June 2026](https://www.morganlewis.com/pubs/2026/06/changes-to-eu-ai-act-deadlines-what-it-means-for-employers-and-hr-technology-providers)). Whether AI ranking of freelancers for a client brief falls under 4(a) (recruitment or selection) is arguable, and freelancers are not clearly "workers"; counsel must decide [LAWYER].
- Timing: the AI Omnibus defers Annex III high-risk obligations to 2 December 2027 (Annex I products to 2 August 2028) ([FPF](https://fpf.org/blog/the-ai-act-implementation-timeline-what-changes-under), [Ogletree](https://ogletree.com/insights-resources/blog-posts/eu-nears-approval-of-agreement-to-delay-rules-for-ai-use-in-employment-decisions/)). Sources disagree on whether the amendment is formally in force [verify in the Official Journal]. A delay is not a repeal.
- Design stance that already lowers exposure: R47 (AI coaches, never decides who is hired in the pilot); matching ranks on stated evidence, availability and outcomes with visible reasons; humans (clients) decide; no emotion inference; log and explain rankings; offer an opt-out from ranking. Do not market to the EU before counsel has reviewed. The Annex III angle remains a risk if matching is later described as "AI selects the best candidate".

## 8. Recommendation and runner-up

Recommendation (Phase 1 now, Phase 2 later):
1. Phase 1: payments recorded by both sides, no provider code. Register a Nigerian limited company (or, at minimum, confirm legal capacity) before the beta. Do the NDPA basics above. Turnstile + domain/OAuth proof for clients + manual approval of first briefs; no SMS cost.
2. Phase 2, Nigeria-first: Paystack split payments with subaccounts (Aether's published client fee split at source; builders in Nigeria, Ghana, Kenya, South Africa), with an escrow partner for milestones [LAWYER]. Polar (MOR) only for Aether's own Creator Pro.

Runner-up: Flutterwave split/subaccounts and Send, if Paystack cannot reach enough builder countries or lacks a needed milestone-hold product. After real USD demand: consider a US LLC with Stripe Connect Express, taken with legal and tax advice.

## 9. Risks

- Regulatory: any structure where Aether's account receives a builder's money before payout can look like unlicensed fund-holding in Nigeria. Mitigate via split-at-source or licensed escrow [LAWYER].
- Provider terms: Paddle and Lemon Squeezy forbid marketplaces; using them for service payments risks account termination and frozen funds.
- Stripe/Atlas availability for Nigerian founders is unconfirmed; vendor blogs selling incorporation services are biased.
- NDPC thresholds, fees and deadlines were not confirmed from primary text; major-importance status can arrive faster than expected and audit costs are not $0.
- Cross-border transfers to non-Nigerian hosts and AI providers rest on consent wording not yet reviewed [LAWYER].
- Foreign entity creates tax filing duties in both countries [LAWYER/accountant].
- Prompt-injection note: none of the pages fetched attempted to instruct me.

## 10. "Before the beta" legal checklist

1. [LAWYER] Confirm Samuel's legal capacity to contract and take payments; choose and register entity (business name vs Ltd). Obtain TIN and a business bank account.
2. [LAWYER] Terms of service with: 18+ only, role as an introducer/software platform not an employer or payer, dispute process, IP default (client owns on confirmed delivery), limitation of liability, governing law, "payments are recorded, not processed by Aether" statement.
3. Privacy notice (NDPA lawful bases, transfers, retention, rights, DPO contact) and consent records. [LAWYER] review.
4. NDPC: read the current Guidance Notice, determine whether Aether is "of major importance", register if so; name a DPO and notify NDPC. [LAWYER]
5. Records of processing and vendor/data-terms table (Supabase, Vercel, Cloudflare, AI providers; confirm no training on user inputs).
6. 72-hour breach procedure and contact route [verify duration].
7. Data-subject requests: export and delete flows work for the beta.
8. Geography gate: no EU/UK users until GDPR and AI Act position is reviewed [LAWYER].
9. Written "no funds held" rule and a visible statement on payment records; no wallet or stored value.
10. AI Act file: one-page note recording R47 (coaching only), what ranking does, how it is explained.
11. Bot/fake client controls (Turnstile, domain/OAuth proof, manual first-brief approval) documented.
12. Safeguarding of PII: no BVN/ID numbers; payout details never stored in Phase 1.

## 11. Decisions for Samuel

1. Entity: Nigerian Ltd now vs business name vs wait; who is the legal contracting party at beta.
2. Phase 2 rail: accept Paystack-first (Nigeria/Ghana/Kenya/South Africa builders) or insist on global builder payouts, which implies a foreign entity and Stripe Connect.
3. Foreign entity (US LLC/UK Ltd): defer until real USD volume? Costs unverified.
4. EU/UK users: exclude in the beta (recommended) or fund a legal review first.
5. Budget for a one-off lawyer session (Nigerian fintech/data counsel); the checklist is not completable at $0 without it.
6. DPO: Samuel himself for the pilot, or a contracted one.

## 12. Gaps (not confirmed this session)

Paystack transfers/international payouts page (403); KPMG GAID review (404); NDPC GAID primary text (not read); NDPC tier thresholds and registration fees; Termii official unit prices; CAC official fee schedule, minimum capital and age rules; Stripe Atlas for Nigerian residents; Stripe/Atlas/LLC costs; GDPR Art. 27 position; named licensed escrow partners; Flutterwave USD for Nigerian subaccounts.

## 13. Sources

- https://paystack.com/docs/v2/payments/split-payments
- https://paystack.com/docs/v2/payments/split-payments/multi-split
- https://developer.flutterwave.com/docs/split-payments
- https://helloduty.com/blogs/what-is-flutterwave-and-how-to-benefit-from-its-payment-solutions
- https://docs.stripe.com/payments/countries/nigeria
- https://kolonell.com/en/blog/stripe-vs-paystack-international-payments-nigeria-2026
- https://polar.sh/docs/merchant-of-record/supported-countries
- https://paddle.com/support/aup/
- https://docs.lemonsqueezy.com/help/getting-started/prohibited-products
- https://www.pwc.com/ng/en/assets/pdf/cbn-circular-payment-service-providers.pdf
- https://www.cbn.gov.ng/PaymentsSystem/PSPs.html
- https://www.withinnigeria.com/2026/07/08/business-name-and-limited-company-what-nigerian-entrepreneurs-need-to-understand/
- https://www.legit.ng/ask-legit/guides/1709408-everything-budget-cac-registration-fees-nigeria/
- https://ndpc.gov.ng/wp-content/uploads/2025/07/NDP-ACT-GAID-2025-MARCH-20TH.pdf
- https://privacymatters.dlapiper.com/2025/06/nigeria-ndpc-issues-gaid-key-compliance-insights/
- https://www.legal500.com/intelligence/nigeria/privacy/the-guidance-notice-on-the-registration-of-data-controllers-and-processors-of-major-importance
- https://www.afriwise.com/blog/key-updates-from-the-nigeria-data-protection-act---general-application-and-implementation-directive-2025
- https://apis.io/plans/termii/termii-plans-pricing/
- https://www.twilio.com/en-us/user-authentication-identity/pricing/verify
- https://www.messagecentral.com/product/verify-now/pricing/nigeria
- https://developers.cloudflare.com/turnstile/plans
- https://www.morganlewis.com/pubs/2026/06/changes-to-eu-ai-act-deadlines-what-it-means-for-employers-and-hr-technology-providers
- https://fpf.org/blog/the-ai-act-implementation-timeline-what-changes-under
- https://ogletree.com/insights-resources/blog-posts/eu-nears-approval-of-agreement-to-delay-rules-for-ai-use-in-employment-decisions/
- GitHub REST search (paystack marketplace split): only two tiny unlicensed repos, not recommended.

No install commands: nothing is recommended for installation in Phase 1.
