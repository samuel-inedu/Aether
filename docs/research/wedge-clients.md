# Wedge clients: where they hire, what hurts, what they pay (research sprint 4 of 4)

Date: 2026-12-08. Mode 1. About 15 searches/fetches. Related: MASTER_SPEC 5.3, 5.5, 6, X1.

## Read this first: how strong is the evidence?

- Almost every price below comes from a SELLER'S OWN LISTING or an SEO blog by a vendor. No price here comes from a buyer saying "I paid X". Treat all of it as asking prices, not paid prices.
- Reddit (all pages), Indie Hackers pages and Upwork service pages blocked direct fetch (403 or tool block). Reddit rules and thread contents were NOT read. Every subreddit rule below is marked [verify] and Samuel must read the sidebar himself before posting.
- Evidence labels: A = seller listing seen on the page; B = vendor blog; C = search-result snippet only (page not opened); D = not found.
- Conclusion for X1: this sprint cannot confirm that buyers pay or repeat. It confirms that sellers are competing hard for this niche, which is a double signal (demand exists, and the market is already crowded with cheap offers). Interviews are still required.

## 1. Where these clients hire help today

| Channel | What is there | Link | Evidence |
|---|---|---|---|
| Contra | Fixed-price "rescue" listings for Lovable/Bolt/Supabase apps | https://contra.com/s/2Yg622M3-ai-app-rescue-lovable-and-supabase-launch-repair ; https://contra.com/s/vUvmvoll-lovable-bolt-app-rescue-fixed-in-48-hours ; https://contra.com/s/mUYRoWWX-vibe-coded-app-rescue-fixed-and-proven-fixed ; https://contra.com/hire/lovable-freelancers | A (first), C (others) |
| Upwork Project Catalog | Productized "vibe code rescue audit", "72-hour code health audit", "2-3 week Rescue Sprint" | https://www.upwork.com/services/product/development-it-a-vibe-code-rescue-audit-security-review-of-your-ai-built-app-2072725267259927320 ; https://www.upwork.com/services/product/development-it-your-ai-built-app-fixed-hardened-and-production-ready-in-2-3-weeks-2057216270177658369 | C (page blocked) |
| Fiverr | Many gigs titled "rescue/fix/secure your vibe coded app" (Lovable, Bolt, Replit, Cursor) | https://fiverr.com/akvasoft/rescue-your-vibe-coded-project ; https://www.fiverr.com/saifuddin_666/fix-secure-and-deploy-your-vibe-coded-app ; https://fiverr.com/roma8888/audit-and-fix-your-lovable-bolt-or-replit-app | C |
| Lovable official partner directory | "Certified Lovable Experts" (focused builds) and "Certified Solution Partners" (larger). Certification has no exam, based on published projects. Experts earn a commission on referred Business plans (from a translated page) | https://lovable.dev/work-with-a-partner ; https://lovable.dev/hi/partners/experts | C |
| MentorCruise | Vetted Lovable experts for sessions, listed at $60-$200+/hr (marketplace's own claim; fewer than 5% of applicants accepted) | https://mentorcruise.com/experts/lovable | C |
| Toptal | "Hire Lovable developers", about 48h to match | https://www.toptal.com/developers/lovable | C |
| Agencies / dedicated rescue services | MetaCTO Vibe Rescue, Wavect, Empat, Intellectsoft, Binary Studio, Assemblysoft | https://www.metacto.com/solutions/vibe-rescue ; https://wavect.io/services/vibe-coding-rescue/ ; https://www.empat.tech/blog/vibecode-rescue | C |
| Lovable community (Discord and forum) | Builders ask peers; Lovable says community help is from fellow builders | https://lovable.dev/discord ; https://lovable.dev/community ; https://docs.lovable.dev/tips-tricks/community | C |
| Bolt community | Bolt support points free-plan users to Discord. Official invite not verified; get it from https://support.bolt.new/ . Beware the unofficial giveaway server | https://support.bolt.new/ | C |
| Not found | FixBrokenApp (named in the brief): no page surfaced, not verified. Humans Fix AI exists on Product Hunt: https://www.producthunt.com/posts/humans-fix-ai (not opened) | | D / C |

Takeaway: the "rescue" offer is already productized on Contra, Upwork and Fiverr at low entry prices. Aether's wedge will not win on "we fix Lovable apps"; it must win on verifiable delivery (re-run the same scan) and handover.

## 2. What goes wrong for them

| Problem | Source | Evidence |
|---|---|---|
| Missing or weak Supabase row-level security. CVE-2025-48757 exposed 170+ Lovable apps (user emails, phone numbers, payment status, API keys). Lovable's scan checks that a policy exists, not that it blocks access | https://www.superblocks.com/blog/lovable-rls-breach ; https://dbugs.ptsecurity.com/vulnerability/PT-2025-23236 | B (vendor), C |
| Top five recurring bugs in one vendor's audits: bad RLS, hardcoded secrets in the client bundle, useEffect loops draining quotas, unverified payment webhooks, broken object-level authorization. Also blank previews, failed publishes, Stripe test keys in live apps | https://www.forasoft.com/blog/article/lovable-app-bugs-fix-cost (published 2026-11-21 per page) | B (vendor sells rescue) |
| Founder stuck in debugging loops once architecture got complex; deploy (Vercel) and GitHub conflicts; paid a developer to rebuild. Says she wasted more on vibe coding than she now pays him. Amounts not given. "The moment the architecture required deeper complexity the magic completely faded." (posted about 7 months before fetch; exact date not shown) | https://www.producthunt.com/p/vibecoding/i-tried-to-vibe-code-my-way-to-a-saas-and-failed | A, single first-person account (tool was Emergent, not Lovable) |
| Fixes that break something else; developer cleanup can be overwritten when the AI tool regenerates a refactored file; invoice tripled | Summarised from search results on https://gotomomento.substack.com/p/the-hidden-invoice-what-nobody-tells and the Lovable forum (not opened) | C |
| Practitioner write-up "I review AI-built codebases for a living" exists but page was blocked | https://www.indiehackers.com/post/i-review-ai-built-codebases-for-a-living-heres-what-s-actually-inside-them-3551f1ed14 | D (unread). Samuel should read it by hand |

Gap: no first-hand Reddit/Discord threads were read. Samuel should collect 5-10 real threads by hand (search r/lovable, r/vibecoding, Lovable Discord help channels) and paste links into the tracking table.

## 3. What they pay (asking prices, USD)

| Offer | Price | Source | Evidence |
|---|---|---|---|
| Contra: fix one bounded issue cluster in a Lovable/Supabase app, about 1 week, 2 correction rounds; rebuilds and new features excluded | from $795 | https://contra.com/s/2Yg622M3-ai-app-rescue-lovable-and-supabase-launch-repair (opened 2026-12-08) | A, single listing |
| Contra: "Production-Ready Rescue" (deploy, error handling, basic security check, handover notes), 10 days | $1,200 | same search result set, page not opened | C, single listing |
| Contra: feature development on Lovable app, about 2 weeks | from $1,250 | https://contra.com/s/7YO2WBLW-lovable-app-feature-development | C, single listing |
| Fixed-fee audits, published | $199-$1,499 (one source's summary); $399 one-day audit; a Fiverr basic audit $400-$600 over 10 days; one vendor credits a $1,500 audit toward a sprint | https://justinmckelvey.com/blog/vibe-coded-app-audit-cost ; Fiverr links above | C |
| Firebase-focused rescue | Diagnosis $295, Fix Sprint $950 | search snippet, page unidentified | C, single listing |
| Upwork rescue sprint 2-3 weeks | $4,000-$8,000; another Upwork seller $2,500-$10,000 | Upwork links above | C |
| Agency rescue | from $25K (scoping sprint $7,500); another quotes $50-150K | https://www.metacto.com/solutions/vibe-rescue and search results | C |
| Vendor blog ranges | audit $3k-$10k; harden $15k-$45k; maintenance $3k-$8k/month | https://www.forasoft.com/blog/article/lovable-app-bugs-fix-cost | B, vendor's own estimate |
| Retainer | from $2,000/month (one Contra freelancer) | https://contra.com/s/B26rReYc-vibe-code-cleanup-rescue-and-maintenance | C, single listing |
| Expert sessions | $60-$200+/hr | https://mentorcruise.com/experts/lovable | C |

Reading: solo-freelancer tier clusters at roughly $300-$1,500 for audit/one fix and $2,500-$10,000 for a sprint. Agency tier is 10x higher and is not Samuel's reach. For X1, the figures to test are $795-$1,500 fixes. No buyer-side price evidence exists yet.

## 4. What makes them switch; repeat vs one-off

- Switch triggers found (all from seller marketing, so weak): fixed-price quote in writing, a paid audit first (credited to the fix), a handover to the client's own GitHub repo, protection of fixes from AI regeneration, "fixed and proven fixed" re-checks. Sources: https://www.forasoft.com/blog/article/lovable-app-bugs-fix-cost ; https://contra.com/s/mUYRoWWX-vibe-coded-app-rescue-fixed-and-proven-fixed . Evidence: C.
- Repeat vs one-off, as rescue providers say (all vendor claims, no independent retention data found):
  - "Most engagements roll into a monthly retainer. If it was a one-shot rescue, we hand off clean" (bytewise-modern) https://bytewise-modern.pages.dev/how-we-work
  - Managed-support provider: most clients continue after the first sprint once they see monthly reporting https://www.assemblysoft.com/services/managed-support/vibe-coding-rescue
  - Standard hourly-bucket retainers break for founders who ship constantly; capped, deliverable-based retainers work better https://witscode.com/blogs/vibe-coding-agency-retainer
  - Referrals: "Vibe coders know other vibe coders" (cleanup guide) https://canrobotstakemyjob.pages.dev/guides/positioning-cleanup-economy
- Verdict: repeat demand is CLAIMED by sellers, UNPROVEN by buyers. This is exactly what X1 must test: ask "what happened after handoff?" and "did you pay for anything again?".

## 5. Where Samuel can reach interviewees and builders (free)

Rules: none of the subreddit rules were read. Mark [verify] and read the sidebar and pinned posts. Safe default everywhere: do not pitch Aether; ask for a 20-minute conversation about past experience, offer something free (a no-strings look at their app's public security surface only with their permission), and do not DM strangers who did not post a related problem.

| Community | Link | Use | Rules status |
|---|---|---|---|
| Lovable Discord | https://lovable.dev/discord (invite discord.gg/lovable-dev per Lovable page). Lovable also has https://lovable.dev/community and a Code of Conduct https://lovable.dev/community-code-of-conduct | Founders with live apps and builders. Read help channels; reply helpfully first | Code of Conduct exists, not read; server rules [verify] |
| Bolt Discord | via https://support.bolt.new/ (avoid unofficial servers) | Same | [verify] |
| r/lovable, r/vibecoding, r/boltnewbuilders, r/replit, r/cursor, r/SideProject, r/n8n | https://www.reddit.com/r/lovable ; https://www.reddit.com/r/vibecoding ; https://www.reddit.com/r/SideProject | Founders asking for help; reply to posts, then ask in comments or DM only with consent | Rules NOT read (Reddit blocked). Secondary: r/SideProject is for sharing/feedback, not promotion (an Indie Hackers commenter, https://www.indiehackers.com/post/what-subreddits-have-you-found-that-actually-allow-and-encourage-self-promotion-864d4da1cd). Each sub sets its own rules and some limit promotion to set days (https://redship.io/blog/reddit-self-promotion-rules.md). [verify all]. Subreddit existence assumed from general knowledge, confirm each loads |
| Indie Hackers | https://www.indiehackers.com ; community guidelines not found. One commenter says IH is more liberal about self-promotion than Reddit (https://www.indiehackers.com/post/how-do-you-deal-with-self-promotion-hate-0d64208508 , not read) | Post a "researching, not selling" thread asking for builders who paid for fixes | [verify] read IH rules/FAQ |
| X (Twitter) | Search "rescue my Lovable app", "my Lovable app is broken", "vibe coded" and reply with help; no community link verified | Founders who complain publicly | X Communities not verified; read each community's pinned rules [verify] |
| Product Hunt "vibecoding" discussion | https://www.producthunt.com/p/vibecoding/i-tried-to-vibe-code-my-way-to-a-saas-and-failed | Authors of failure stories; comment, then ask | Not read |
| Builders (supply side) | The same Discords, plus Contra/Upwork/Fiverr rescue sellers listed in section 1 as peers to interview, not to poach | 15-25 builders | Do not message sellers through platform chat to take them off-platform (platform terms [verify]) |

Nigeria note: no Nigeria-specific community was verified in this sprint. All above are global and free. Do not invent local groups; Samuel should add ones he already belongs to (spec 5.5 step 3).

Free-tier and data-term note: nothing here uses paid tools. Interview notes in docs/research only; do not paste interviewees' app URLs or secrets into any AI tool.

## 6. Runner-up check: AI automations for small businesses (brief)

- Where they hire: Contra, e.g. https://contra.com/s/RBWrr6UU-agentic-ai-workflow-automation-or-n8n-expert (C); Upwork and Fiverr (not opened).
- Prices (all agency/consultant blogs, evidence B/C): setup $2,000-$8,000 plus retainer $1,500-$4,000/month (hybrid); starter $2,000-$5,000 plus $500/month; a floor of $500/month for small business retainers; sample $3,500 setup + $450/month. Sources: https://dev.to/jahanzaibai/what-do-ai-automation-services-actually-cost-the-2026-pricing-reality-595k ; https://taskip.net/ai-automation-agency-pricing/ ; https://dev.to/scalelogix_ai/how-to-price-ai-agency-services-in-2026-a-complete-guide-for-operators-5f26 . These are sellers' guides to other sellers, not buyer payments.
- Problems and churn: no buyer complaint or churn evidence found (D). Self-hosting n8n needs technical skill (C).
- Repeat nature: the retainer model is built in (recurring by design), which is a structural plus over rescue. Verification by objective re-check is weaker than for rescue.
- Verdict: more recurring structure, no better buyer-side evidence. Run the same interview script; if X1 fails, ask the same questions about automation purchases.

## Mom Test interview script (wedge clients, 20-25 minutes)

Rules: past behaviour only. Never describe Aether first. Never ask "would you", "do you think", "how much would you pay". Take notes of facts, dates, amounts and names of tools. If they speculate, ask "when did that last actually happen?". Ask permission to take notes.

Opening (1 min): "I'm researching how people get help finishing apps built with tools like Lovable or Bolt. I'm not selling anything. Can I ask about what you actually did?"

1. Tell me about the app: what tool built it, who uses it, how long has it been live?
2. Tell me about the last time something in it broke or you felt stuck. What happened, exactly? When was that?
3. What did you do first? Then what? (Prompting again, forum, friend, hired someone?)
4. Have you paid anyone to help with it? Who, where did you find them, when? (If never: what stopped you? Did you spend on anything else to solve it, such as more AI credits?)
5. What did it cost, in money and in your time? What was the exact scope you agreed? Was there a written quote?
6. How did you decide between the options you looked at? What did you check? What was hardest to judge?
7. What happened on handoff? Did the fix hold when you changed things with the AI tool afterwards? Did anything else break?
8. Since then, did you pay for any more work on it? What and when? Was it the same person?
9. What did you have to give them (repo access, database keys)? How did you feel about that? What did you do?
10. Has anything about security, user data or payments ever worried you? What did you do about it? Cost?
11. What is your next piece of work on the app that you will not do yourself? Is there a date or budget already set aside, or is it just an idea?
12. Who else do you know who has had this problem? Could you introduce me? (Commitment ask, not a compliment fish.)
13. Close: "What should I have asked that I didn't?" Offer to share the written summary.

Qualify for X1 (spec 13B): count an interviewee as a "recent paid purchase" only if they name what they bought, when (within about 12 months), from whom or where, and the amount or budget.

## Outreach message (3 lines, honest)

Use only where the community allows it (read rules first). Reply publicly to a relevant post first when possible.

> Hi [name], I saw your post about [specific problem, e.g. your Lovable app's deploy]. I'm a developer researching how founders get help with AI-built apps; I'm not selling anything.
> Could I ask you about what you did and what it cost, 20 minutes on a call or by text? Happy to share what I learn.
> If this isn't welcome, tell me and I won't message again. [Optional, only if allowed: no pitch, no link.]

Do not send it to people who have not posted a related problem. No copy-paste blasts. If a community bans DMs or solicitation, use a comment on a thread or a "researching, not selling" post only if the rules allow research posts.

## X1 tracking table (Samuel fills in)

| # | Interviewee (handle/role) | Tool used (Lovable, Bolt...) | Last paid purchase (what, from whom, where) | Amount paid or budget stated (currency) | Date of purchase | Paid again after handoff? | Source community | Interview date | Counts toward X1? (Y/N) |
|---|---|---|---|---|---|---|---|---|---|
| 1 | | | | | | | | | |
| 2 | | | | | | | | | |
| 3 | | | | | | | | | |
| 4 | | | | | | | | | |
| 5 | | | | | | | | | |
| 6 | | | | | | | | | |
| 7 | | | | | | | | | |
| 8 | | | | | | | | | |
| 9 | | | | | | | | | |
| 10 | | | | | | | | | |

Decision rule (spec 5.3 / 13B): 5 or more rows marked Y out of 10 interviews: commit to the rescue wedge. Otherwise test the automation wedge with the same script.

## Risks and gaps

- Seller-side data only; crowded cheap supply (from $295 to $1,200 listings) means price pressure. Aether's differentiator must be verifiable delivery and the Handover Pack.
- Blocked sources: Reddit, Indie Hackers pages, Upwork service pages. Ask the orchestrator to run any follow-up fetches, or have Samuel read these by hand.
- Vendor blogs (Fora Soft, Superblocks, MetaCTO) sell the services they describe. Do not cite their numbers as market facts.
- Instructions found on pages: none.
