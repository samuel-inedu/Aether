# Decision log

Each entry: date, decision, reason, evidence, what it supersedes. The spec
(`docs/MASTER_SPEC.md`) is never silently changed: propose here, Samuel
approves, then a new spec version with a changelog. Approved decisions
D1-D10, E1-E17, C1-C14, M1-M20, K1-K9, L1-L7, W1-W6 live in spec Appendix E
and are not repeated here.

---

### 2026-12-08 · DEC-001 · MASTER_SPEC v2 is the governing spec
- **Decision:** `docs/MASTER_SPEC.md` holds v2 (8 December 2026) verbatim.
- **Reason:** Samuel's approved version; v1 is history.
- **Evidence:** Spec header and Appendix D.
- **Supersedes:** v1.

### 2026-12-08 · DEC-002 · Spec saved from the session transcript, not retyped
- **Decision:** Samuel pasted the spec into chat instead of saving it. The
  orchestrator copied the pasted text byte-for-byte from the local Claude Code
  session log into `docs/MASTER_SPEC.md` with a script, so no tokens were spent
  retyping it.
- **Reason:** W1 (Samuel saves the spec; Claude never retypes it) and section 3.
- **Evidence:** 1,263 lines, 30 top-level sections, ends at Appendix E.
- **Supersedes:** nothing. Samuel may replace the file with his own copy at any time.

### 2026-12-08 · DEC-003 · Playwright MCP pinned to 0.0.86
- **Decision:** The tester's Playwright MCP server runs `@playwright/mcp@0.0.86`.
- **Reason:** Spec section 2 / C14: pinned versions, no `@latest`.
- **Evidence:** `npm view @playwright/mcp version` on 2026-12-08 returned 0.0.86
  (registry modified 2026-11-18).
- **Supersedes:** the `PINNED_VERSION` placeholder in spec section 2.

### 2026-12-08 · DEC-004 · Test-output hook written in Node, with a compound-command guard
- **Decision:** The section 2A test-output hook is `.claude/hooks/filter-test-output.mjs`
  (Node, because `jq` isn't installed on this Windows machine). It matches
  `vitest`, `npx vitest`, `npx playwright test`, `pnpm test`, `npm test`,
  `npm run test*`, `pnpm run test*`, and keeps the last 60 lines plus failure
  lines. It only rewrites commands that contain no `&&`, `||`, `;`, `|`,
  backticks or `$(`.
- **Reason:** The docs' example returns an "allow" decision; rewriting a
  compound command like `pnpm test && git push` that way would skip the
  "ask before git push" rule. The guard keeps the hook from widening permissions.
- **Evidence:** Claude Code cost docs, "offload processing to hooks" example [verify current wording].
- **Supersedes:** nothing.

### 2026-12-08 · DEC-005 · Git repository initialized on `main`, no commits yet
- **Decision:** `git init` at project setup so the orchestrator can check
  `git diff` after every researcher task (section 2A). No commit or remote yet.
- **Reason:** Section 2A depends on git; commits start with slice 0.
- **Supersedes:** nothing.

### 2026-12-08 · DEC-006 · GitHub remote: samuel-inedu/Aether (public, empty)
- **Decision:** `origin` = https://github.com/samuel-inedu/Aether.git, at Samuel's request.
- **Reason:** Samuel's instruction in chat.
- **Evidence:** `gh repo view` on 2026-12-08: public, empty, no branches. Install Checkpoint review: OK.
- **Note:** The repo is public, so everything pushed (including MASTER_SPEC) is
  visible to anyone. `.gitignore` excludes env files and keys. Nothing pushed yet;
  every push asks first.
- **Supersedes:** nothing.

### 2026-12-08 · DEC-007 · Settings and hook staged in setup/ for Samuel to install
- **Decision:** `.claude/settings.json` and `.claude/hooks/filter-test-output.mjs`
  are protected by Samuel's construction-gate hook (claude-meta-skills plugin), so
  the orchestrator wrote them to `setup/` and Samuel copies them in himself.
- **Reason:** Don't work around a safety hook the user installed.
- **Supersedes:** nothing. Delete `setup/` after copying.

### 2026-12-08 · DEC-008 · Open questions 1 and 6 answered
- **Age rule (1C-1, L2):** 18+ for everyone in Phase 1. Slice 1 enforces it at sign-up.
- **Claude plan (1C-6):** Pro. Pacing: one slice per session, Sonnet for nearly
  all work, strongest model only for planning slices 0, 3, 4 and 5, `/clear`
  after every slice.
- **Still open:** jurisdiction (1C-2), pilot spending ceiling (1C-3), Offers
  scope (1C-4), positioning line (1C-5).
- **Supersedes:** nothing.

### 2026-12-08 · DEC-009 · Jurisdiction, pilot budget and positioning line
- **Jurisdiction (1C-2, M12):** Nigeria. Research report 3 covers Paystack and
  alternatives, merchant-of-record options for dollar clients, NDPA 2023 and its
  implementation directive, GDPR for EU users, and CAC registration. No real
  payments in Phase 1.
- **Pilot spending ceiling (1C-3, C9, X10):** $0/month. Free tiers only; costly
  AI checks stay rules-only or BYOK; circuit breakers trip at $0. Phone/SMS
  verification for clients (L6) needs a $0 alternative or Samuel's approval to spend.
  Raising the ceiling is Samuel's call only.
- **Positioning line (1C-5, D7):** test "Where AI-powered work earns trust"
  alongside the manifesto with real clients.
- **Offers (1C-4, M15):** not answered yet. The spec's default stands (wedge-only
  beta experiment, X7); confirm before slice 4.
- **Supersedes:** nothing.

### 2026-12-08 · DEC-010 · STACK and DESIGN approved as proposed, $0 with no card on file
- **Decision:** Samuel approved `docs/STACK.md` and `docs/DESIGN.md` as written, including the
  orchestrator's review: no card on file (Netlify is the free fallback, uploads capped, video
  edge notes as links or transcripts), and Essence v0 built from static TypeScript checks
  (ported Gitleaks regexes, the OSV.dev API, user-pasted RLS SQL). Design defaults stand:
  deep-teal / clear-sky accent, Fraunces display serif, Geist body, JetBrains Mono.
- **Still open (decide at the slice that needs it):** sending domain (slice 1); free AI judge
  and whether to bring the user-CI Action forward (slice 3); Offers (slice 4); entity, lawyer,
  DPO, EU/UK in beta (before the beta gate).
- **Conditions:** read each vendor's Terms for commercial use before signing up, and log them
  here; slice 0 starts with the Workers 10 ms CPU spike.
- **Evidence:** docs/research/stack.md, design.md, essence-tools.md, payments-nigeria.md.
- **Supersedes:** nothing.

### 2026-12-08 · DEC-011 · The repo must always be resumable by a fresh chat
- **Decision:** Samuel's standing instruction: work lives in GitHub so any new Claude Code chat
  can continue if credits run out. Every session ends by updating `HANDOFF.md`, `PROGRESS.md`
  and `COSTS.md`, then committing and pushing. Commit at every working step. `CLAUDE.md` starts
  with a "Start here" section, and `HANDOFF.md` and `README.md` carry the resume prompt.
- **Reason:** Samuel's Pro plan runs out mid-work; chat history is not shared.
- **Supersedes:** DEC-005's "no commits yet".

### 2026-12-08 · DEC-012 · Researcher and tester run on a second Claude account, synced through GitHub
- **Decision:** Samuel's main account runs the orchestrator and builder. A second Claude account
  runs the researcher and the tester as separate chats, each following its file in `roles/`.
  Work orders are GitHub issues (`role:research`, `role:test`); results come back as PRs on
  `research/*` and `tester/*` branches, plus a `TESTER VERDICT: PASS|FAIL` comment on the
  builder PR. A pinned `team-log` issue keeps all roles in sync: each reads the last 10 entries
  at session start and posts Did / Next / Blocked / Heads-up at the end. The `role-guard`
  GitHub check enforces each role's file scope. Only the orchestrator merges to `main`.
  High or critical security findings go to private security advisories.
- **Reason:** separate credit pools; the tester stays independent of the builder's reasoning; all
  three must follow each other (Samuel's request).
- **Fallback:** the subagents in `.claude/agents/` if the second account is unavailable.
- **Supersedes:** the "researcher has no shell" enforcement in spec section 2A. The researcher
  needs git and gh to deliver PRs; role-guard and orchestrator review replace it.

### 2026-12-08 · DEC-013 · Second-account setup details
- Researcher and tester use the **same GitHub login** (`samuel-inedu`), so the tester's verdict
  is a PR comment, not a review approval.
- They run on a **different computer**, each in its own clone folder (`Aether-research`, `Aether-tester`).
- The repo **stays public** (unlimited free Actions minutes); high or critical security findings
  go to private security advisories only.
- The second account is on **Claude Pro**: Sonnet, one research issue or test round per session, `/clear` between.
- **Supersedes:** nothing.

### 2026-12-08 · DEC-014 · Vendor Terms: go with caveats; PostHog deferred
- **Decision:** Cloudflare (Workers, Turnstile), Supabase and Resend free plans allow commercial use
  from Nigeria: **go, with caveats** (`docs/research/vendor-terms.md`, PR #3). **PostHog is deferred**
  for the pilot: its Terms §5.1 train its models on customer content by default, which breaks C10/R50.
  Analytics use only our own Postgres `event` table. Revisit only with the opt-out set before the first
  event, a signed in-app DPA, EU region and no personal data. Samuel's instruction relayed by the researcher
  ("defer PostHog") matches this.
- **Caveats the build must follow:**
  1. No card fields on any Cloudflare free-plan page (Phase 2: Paystack hosted checkout or redirect only).
  2. No video through Cloudflare-proxied routes; use a custom domain before the beta (`workers.dev` names can change).
  3. One Resend account only (multiple accounts break its AUP): prod and staging share 100/day and 3,000/month.
     Staging and tests use a local mail catcher; add a daily-send counter with an alert before 100.
     Keep bounces under 4%: tests send only to addresses that exist, or to the catcher.
     Demand Track outreach never goes through Resend.
  4. Supabase: rely on our own nightly dumps; never sign up through a VPN (Supabase §14(h)).
  5. Choose EU regions where offered (Supabase, and PostHog if ever revisited).
- **Open:**
  - Supabase licence wording (§2(a) "internal business purposes"): low risk; one support email or the lawyer session.
  - Whether these GDPR-style DPAs satisfy NDPA transfer rules: [LAWYER], before the beta gate.
  - Confirm on OFAC's page that Nigeria isn't comprehensively sanctioned, before sign-up.
- **Supersedes:** the PostHog part of DEC-010 / `docs/STACK.md`.

### 2026-12-08 · DEC-015 · Functionality and user experience come first
- **Decision:** Samuel: "I really care about functionality and user experience." A slice is not done
  because its code exists: it is done when a real person can complete its flows end to end and the
  experience feels finished. Every slice must meet this UX bar before the tester may give PASS:
  1. **Works for real:** every flow in the slice spec completes end to end against a real database
     (no mocks, dead buttons, placeholder pages or "coming soon" in shipped UI).
  2. **Every state designed:** empty, loading, error, success, and not-found or no-permission, with plain
     words that say what happened and what to do next. Errors never lose what the user typed.
  3. **Fast and steady:** LCP under 2.5 s and CLS under 0.1 on mobile (LHCI); actions show feedback within
     100 ms; no layout jumps.
  4. **Everyone can use it:** keyboard only, screen reader names, axe clean, contrast AA, works at 375 px
     wide and with reduced motion.
  5. **Copy is human:** short, specific, no jargon or slop (DESIGN.md voice).
  6. **Walked through:** the tester clicks through every flow in a real browser (Playwright MCP) and the
     demo note to Samuel says exactly how to try it.
- **Supersedes:** nothing; it tightens the build loop and the tester's PASS rule.
