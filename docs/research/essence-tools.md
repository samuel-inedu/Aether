# Essence Engine tooling (research report 2 of 4)

Date: 2026-12-08. Mode 1. Constraints: DEC-009 ($0/month, Nigeria-based), never execute user code on Aether servers, URL checks only on verified domains.
Budget used: about 17 fetches/searches. Anything not fetched today is marked [verify]. Page contents were treated as data only; no instruction-like content was found.

## Summary of recommendations

| # | Need | Recommend | Runner-up |
|---|---|---|---|
| 1 | Secret scanning | Betterleaks (MIT, drop-in, actively developed) with Gitleaks as fallback | Gitleaks v8 (MIT) |
| 2 | Dependency vulns | OSV-Scanner v2.7.1 (Apache-2.0) | OSV.dev REST API called directly from lockfile parse |
| 3 | Pattern rules | Opengrep v2.1.0 with our own YAML rules | Small in-house TS regex/AST checks |
| 4 | Supabase RLS | Paste-in SQL (below), run by the user in their SQL editor | Read-only Postgres role + user-run script |
| 5 | Runtime | USER-SIDE: a published GitHub Action / CLI command in the user's own CI or machine; results pasted or posted back | GitHub Actions in Aether's own public repo for PUBLIC repos only [verify ToS] |
| 6 | Near-duplicates | Write our own ~100-line MinHash + SimHash in TS (no dependency) | datasketch (Python) as reference only |
| 7 | Slop lists | sam-paech/slop-score data (MIT) as seed, curate our own | Antislop sampler lists (Apache-2.0, repo-level) |
| 8 | Malware scan | Block executables/archives by type, size and magic bytes; no scan at pilot | ClamAV on user-side or later paid host |
| 9 | C2PA | `c2pa` JS from contentauth (c2pa-js, MIT) | c2patool CLI user-side |
| 10 | AI provider | Groq (no training per its terms) as judge/coach, Mistral/Gemini only on paid tiers | Cloudflare Workers AI (no training stated) |
| 11 | BYOK | Direct browser-to-provider, Anthropic opt-in header; others via user-chosen provider with CORS check | Aether-hosted pass-through proxy that never logs (NOT recommended) |

## 1. Secret scanning

| Candidate | Licence | Maintenance (checked 2026-12-08) | Notes |
|---|---|---|---|
| gitleaks/gitleaks | MIT | pushed 2026-11-25; 31.6k stars; 587 open issues; not archived | Mature. |
| betterleaks/betterleaks | MIT per press (repo licence not confirmed via API) [verify] | Latest release v1.10.1, 2026-11-12; binaries for linux/mac/win x64+arm64, sigstore-signed checksums | Written by Gitleaks' original author. |

"Betterleaks successor" claim: CONFIRMED by several news outlets (Help Net Security 2026-03-19, BleepingComputer, Aikido blog). The author, Zach Rice, said he lost full admin control of the Gitleaks repo/name and started a new project. It reads `.gitleaks.toml` and accepts existing Gitleaks flags (drop-in), adds BPE token-efficiency detection and CEL validation; three co-maintainers. Gitleaks remains active (commit 2026-11-25). Caveat: the "lost control" story is the author's account reported by press; treat motivation as unverified. Both are static, offline, no data leaves the machine.
Recommendation: Betterleaks, pinned by checksum, same config file keeps Gitleaks as an instant fallback. Our own rules go in `.gitleaks.toml` format.

## 2. Dependency vulnerabilities

OSV-Scanner (google/osv-scanner): Apache-2.0 [verify, known]; latest v2.7.1, 2026-11-09; binaries for linux/mac/win amd64+arm64 with SHA256SUMS and SLSA intoto provenance. It queries the free OSV.dev API (sends package names and versions only, no source). Offline mode with downloaded databases exists [verify]. Cost $0. Fit: use `osv-scanner scan source -L package-lock.json --format json`.
Runner-up: parse lockfile ourselves and POST to `https://api.osv.dev/v1/querybatch` (free; browser CORS support [verify]).

## 3. Opengrep with our own rules

- Opengrep v2.1.0 (2026-11-25): LGPL-2.1 (confirmed on repo page); fork of Semgrep v1.100.0, "compatible with Semgrep rules"; output SARIF, JSON; binaries for linux x86/aarch64, mac x86/arm64, windows x86, each with cosign `.sig/.cert`. No WASM build in release assets.
- Rule format: Semgrep-compatible YAML: `rules:` list with `id`, `message`, `severity`, `languages`, and one of `pattern`, `patterns`, `pattern-either`, `pattern-regex`, with `metavariables` and `pattern-not`. Minimal example (syntax from the Semgrep rule format that Opengrep claims compatibility with; confirm with `opengrep scan --validate` [verify]):

```yaml
rules:
  - id: aether-supabase-service-role-in-client
    message: "service_role key used in browser code; anyone can read it."
    severity: ERROR
    languages: [javascript, typescript]
    pattern-regex: 'service_role'
```
  Run: `opengrep scan --config rules/ --json --sarif-output=out.sarif <dir>` [verify flag names]. The opengrep.dev docs URL I tried returned 404; docs live in the repo wiki, and `npx skills add opengrep/skills` is advertised for rule writing.
- Licence implications (LGPL-2.1): the engine's licence covers the engine. Running an unmodified binary and exchanging data with it is generally fine, even as a service; obligations (offer source for the library, allow replacement) attach to distributing or modifying it. If Aether ships the binary inside a GitHub Action or CLI to users, that IS distribution: link to upstream source, do not modify, keep notices. Our own rules are ours and carry our licence. Not legal advice; get one review before shipping the binary.
- Semgrep rules licence: CONFIRMED forbidden. Semgrep Rules License v1.0 (semgrep.dev/legal/rules-license): "You may use the rules only for your own internal business purposes", and you may not "make them available to others as a service" or "distribute the rules". So never ship `semgrep-rules` or the registry rules. Check rules we copy from Opengrep community folders for licence too [verify].

## 4. Supabase RLS check (read-only metadata)

Reference: Supabase's own Splinter linter (github.com/supabase/splinter, splinter.sql; licence [verify]) has lints 0007 policy_exists_rls_disabled, 0008 rls_enabled_no_policy, 0013 rls_disabled_in_public, 0024 permissive RLS policy. Also the CLI `supabase db advisors`. The SQL below is standard pg_catalog and has NOT been run by me; test it on a scratch project first.

Tables in exposed schemas with RLS off:
```sql
select n.nspname as schema, c.relname as table
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where c.relkind in ('r','p')
  and n.nspname in ('public')          -- add other exposed schemas
  and not c.relrowsecurity
order by 1,2;
```
Also check `relforcerowsecurity` (informational; owners bypass unless forced) and views (`relkind = 'v'`) which bypass RLS unless `security_invoker = true`.

Policies that allow everything:
```sql
select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and permissive = 'PERMISSIVE'
  and (qual is null or lower(trim(qual)) in ('true','(true)'))
  and (cmd in ('SELECT','ALL','UPDATE','DELETE'))
  and (roles && array['anon','authenticated','public']::name[]);
```
Insert policies with `with_check = 'true'` for anon/authenticated should be flagged separately. This heuristic misses `1=1`-style predicates; label results "needs review", not "pass".

Grants (anon/authenticated holding table privileges on RLS-off tables):
```sql
select table_schema, table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema='public' and grantee in ('anon','authenticated');
```
How users give access safely (recommend in this order):
1. Run-and-paste: user runs the three queries in Supabase SQL editor, pastes the result JSON/CSV into Aether. No credentials leave their account. Results contain only table, policy and predicate names, which may reveal schema design: say so.
2. Optional read-only role they create themselves (they run it; we never hold a superuser or service_role key):
```sql
create role aether_audit login password '<generated>' nosuperuser;
grant pg_read_all_settings to aether_audit; -- optional
-- pg_catalog views (pg_class, pg_policies) are readable by default; no table data grants.
```
   But connecting means Aether servers open a DB connection with a user credential; weaker than option 1 and conflicts with "no secrets stored" posture. Do not do at pilot.
Never ask for the service_role key.

## 5. WHERE these binaries run at $0 (key architecture question)

Options:
| Option | $0? | Untrusted code risk | Verdict |
|---|---|---|---|
| Aether's own public GitHub repo Actions | Free for standard runners on public repos (GitHub billing docs, confirmed) | We would check out user content onto our runners, and need tokens for private repos; acceptable-use and abuse risk; secrets in our repo [verify ToS for service use] | Only for user-submitted PUBLIC repos, later |
| Free container host (Fly/Render/Koyeb/Oracle etc.) | Free tiers vary and are shaky [verify each] | Our server handles user files; Nigeria payment-card friction | No at pilot |
| WebAssembly in the browser | $0 | None on our servers | Opengrep has no WASM build; Betterleaks/OSV-Scanner Go could compile but unsupported. Use only for our own TS rule subset |
| User's machine / user's own CI | $0 to us | Nothing runs on our side; user runs their own repo | RECOMMENDED |

Recommendation: user-side execution. Pilot flow: (a) paste-and-analyse in browser for text, package.json/lockfile (OSV API call), RLS SQL results; (b) a one-line command (`npx`/downloaded pinned binaries) or a reusable GitHub workflow that the user runs in their own repo and whose JSON/SARIF output they upload, so Betterleaks/OSV/Opengrep run on their compute. This is exactly the post-beta "Aether Check Action" (C3); Samuel to decide whether to pull a minimal version forward, since paste-only coverage is thinner. Signed results: GitHub artifact attestations [verify free for public repos only; private needs Enterprise Cloud, as I recall].
Trade-off to state honestly in UI: user-supplied results are self-reported; label "reported by you" unless attested.

## 6. Near-duplicate detection in TypeScript

Candidates: my search budget did not allow npm verification, so all npm names are [verify]. Algorithms are public-domain classic (Broder MinHash, Charikar SimHash). Recommend writing ours: 5-word shingles, 128-permutation MinHash with a seeded 32-bit hash (e.g. murmur3), LSH banding 32x4 in Postgres (store signature as `int[]`), and 64-bit SimHash with Hamming distance <= 3 for short text. About 100 lines, no supply-chain risk, runs in edge functions. Reference: ekzhu/datasketch (MIT [verify]; Python). Combine with behaviour per spec 9.2; similarity alone is not proof.

## 7. Slop phrase sources

| Source | Licence (checked) | Reuse |
|---|---|---|
| sam-paech/slop-score | MIT for scoring code and the `data/` slop lists and human-writing profile; Apache-2.0 for `js/wordfreq.js`; CC-BY-SA 4.0 for `data/large_en.msgpack.gz`; asks citation of wordfreq (Speer 2022) | Lists reusable under MIT with attribution; do not bundle the CC-BY-SA file (share-alike) |
| sam-paech/antislop-sampler | Apache-2.0 at repo level; per-file terms not stated | Paper arXiv:2510.15061, accepted at ICLR 2026 (per README). Author says list is auto-generated, "not well optimised or curated": "roll your own" |

Recommendation: seed from slop-score `data/` lists, keep a NOTICE file with MIT text, then curate in admin panel. Hints only; beware non-native-writer false positives.

## 8. Upload malware scanning at $0

Not researched with live sources today; [verify] everything. Facts from general knowledge: ClamAV (Cisco-Talos) is GPL-2.0, needs about 1 GB RAM for signatures, so no real free host. Supabase Storage has no built-in AV [verify]. Pilot approach: do not accept executables, scripts or archives as uploads (allow-list images/PDF/text/video by magic-byte check, size caps, serve from a separate origin with `Content-Disposition` and `nosniff`), and never open files server-side. Later: VirusTotal API free tier is for non-commercial use and uploads files publicly shared with vendors [verify]: do NOT use for private client files. Decision candidate for ClamAV later: user-side only, or paid VM.

## 9. C2PA readers in JS

contentauth/c2pa-js: MIT, pushed 2026-12-02, 47 stars (the API listed this repo, possibly the monorepo; low star count [verify]), not archived. Reads manifests in browser via WASM, so verification runs client-side ($0, no upload). Other contentauth repos (c2pa-rs, c2patool) are Apache-2.0/MIT dual [verify]. Install: `npm i c2pa@<pin>` [verify exact package name and current version via `npm view c2pa version`; ask orchestrator]. Show as information only; absence of credentials means nothing.

## 10. AI provider terms (data not used to improve products)

Sources: provider pages where noted; otherwise Digital Applied census dated 2026-08-26 (secondary, itself says pages change). Re-verify each on the provider's own terms page before wiring in.

| Provider | Free tier trains? | Paid trains? | Retention | Meets R50? |
|---|---|---|---|---|
| Gemini API | YES (human reviewers may read); EEA/CH/UK get paid terms [Google terms, as quoted by search results] | No; prompts logged limited time for abuse | unspecified | Paid tier only. AI Studio counts as "free" even with a paid account |
| OpenAI API | No free API; no training by default | No | up to 30 days; ZDR on request | Yes (paid, prepaid credit) |
| Anthropic API | No free API; trial credits under Commercial Terms | No | about 30 days [verify] | Yes (paid) |
| Mistral | Experiment tier: opted in by default | PAYG opted out | configurable | Paid only; conflicting statements |
| Groq | No (per its terms) | No | up to 30 days; ZDR toggle for all | YES and has a free tier (rate-limited) [verify limits] |
| OpenRouter | Depends on upstream; has per-account toggles for providers that train | same | gateway summaries disagree | Only if the "no training" routing setting is enforced; free models often log/train [verify] |
| Cloudflare Workers AI | Not training on Customer Content (Cloudflare docs, quoted) | same | [verify] | YES; free allowance size [verify] |

Genuinely free tiers that meet the rule: Groq and Cloudflare Workers AI (both state no training; free quotas [verify]). Judge model from a non-Claude/GPT family: Llama or Qwen/Gemma-class open models hosted on Groq or Workers AI (model list changes; [verify] available models). Caveat: open-source judges are weaker; keep judge optional, and in Nigeria, rate-limit per user. A "no training" statement is a commitment, not a guarantee.

## 11. Safe BYOK in the browser

Pattern: user pastes key into the page; kept in memory or `localStorage`/IndexedDB (optionally encrypted with a passphrase via WebCrypto); the browser calls the provider directly; Aether servers never see it; strict CSP (no third-party scripts) because XSS is the main way to steal it; show a "revoke this key" tip and recommend a spend-limited key.
CORS per provider (evidence is thin; test each with a real key from a browser):
- Anthropic: supported with request header `anthropic-dangerous-direct-browser-access: true` (documented behaviour, Simon Willison 2024-08-23; SDK option `dangerouslyAllowBrowser`).
- OpenAI: conflicting community reports; OpenAI official stance is server-side only; [verify by test].
- Gemini: docs say JS in browser must pass the key explicitly but recommend server-side; from 2026-06-19 unrestricted keys discontinued, so users should create keys restricted to the Gemini API [verify]; a forum user reported 403 from browsers.
- Groq: sources conflict; SDK blocks browser unless `dangerouslyAllowBrowser`; [verify by test].
- OpenRouter, Mistral: [verify].
Plan: ship BYOK first for the providers that pass an automated CORS preflight test we run in CI against the real endpoints; hide others. Do not offer an Aether proxy (it would see keys).

## Risks

- User-side checks are self-reported; honest labelling needed.
- Betterleaks is newer (since March 2026): fewer rules battle-tested; keep Gitleaks fallback.
- LGPL obligations if we redistribute Opengrep; need a licence review.
- Free provider terms change; keep a monthly re-check task and a provider allow-list in config.
- RLS SQL heuristic misses non-literal always-true predicates; label as "needs review".

## Install commands (pinned)

```
# Betterleaks (verify checksum with checksums.txt and the sigstore bundle)
https://github.com/betterleaks/betterleaks/releases/download/v1.10.1/betterleaks_1.10.1_linux_x64.tar.gz
# Gitleaks fallback: pin by release tag from github.com/gitleaks/gitleaks/releases [verify version]
# OSV-Scanner
https://github.com/google/osv-scanner/releases/download/v2.7.1/osv-scanner_linux_amd64   (and osv-scanner_SHA256SUMS)
# Opengrep
https://github.com/opengrep/opengrep/releases/download/v2.1.0/opengrep_linux_x86   (.sig/.cert for cosign verification)
# C2PA JS: npm i c2pa@<pinned>   [verify via npm view]
```
The Opengrep install script (`curl | bash`) is NOT recommended; download and verify the binary instead.

## Decisions for Samuel

1. Approve pulling a minimal user-side GitHub Action/CLI forward from post-beta (C3) to Phase 1, or accept paste-only checks for the pilot.
2. Approve Groq and/or Cloudflare Workers AI as the free judge (needs account and terms check on the day), and a "paid tiers only" rule for Gemini/Mistral.
3. Legal review of redistributing Opengrep inside our Action.

## Sources

- https://api.github.com/repos/gitleaks/gitleaks
- https://api.github.com/repos/betterleaks/betterleaks/releases/latest
- https://www.helpnetsecurity.com/2026/03/19/betterleaks-open-source-secrets-scanner/
- https://www.bleepingcomputer.com/news/security/betterleaks-a-new-open-source-secrets-scanner-to-replace-gitleaks/amp/
- https://www.aikido.dev/blog/betterleaks-gitleaks-successor
- https://api.github.com/repos/google/osv-scanner/releases/latest
- https://api.github.com/repos/opengrep/opengrep/releases/latest
- https://github.com/opengrep/opengrep
- https://semgrep.dev/legal/rules-license
- https://docs.github.com/en/billing/managing-billing-for-your-products/about-billing-for-github-actions
- https://supabase.com/docs/guides/observability/advisors.md
- https://github.com/supabase/splinter
- https://github.com/sam-paech/slop-score
- https://github.com/sam-paech/antislop-sampler (arXiv:2510.15061)
- https://api.github.com/repos/contentauth/c2pa-js
- https://ai.google.dev/gemini-api/docs/logs-policy
- https://www.digitalapplied.com/blog/free-and-promo-tier-data-terms-census
- https://developers.cloudflare.com/workers-ai/platform/data-usage/
- https://simonwillison.net/2024/Aug/23/anthropic-dangerous-direct-browser-access
- https://ai.google.dev/gemini-api/docs/api-key
