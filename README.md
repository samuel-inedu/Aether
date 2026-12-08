# Aether

Where AI-powered work earns trust: a social network, freelance marketplace and learning
community for people who work with AI. Phase 1 goal: make it functional.

**Status:** slice 0 (foundation) in progress on branch `slice-0-foundation`.

## Continue building with Claude Code

1. Clone the repo and open the folder in Claude Code.
2. Send: *"Read CLAUDE.md and HANDOFF.md, then continue from the first item under 'Left'. Follow the build-loop skill."*

Everything a new chat needs is in the repo:

| File | What it holds |
|---|---|
| `CLAUDE.md` | Rules, roles, credit discipline, decisions summary (loaded automatically) |
| `HANDOFF.md` | Where work stopped, what's next, what to watch out for |
| `docs/MASTER_SPEC.md` | The full build specification (the original prompt) |
| `docs/DECISIONS.md` | Every decision Samuel has made, with reasons |
| `docs/REQUIREMENTS.md` | Requirements R1-R60 with status |
| `docs/PROGRESS.md` | Slice status |
| `docs/STACK.md`, `docs/DESIGN.md` | Approved stack and design direction |
| `docs/specs/` | Slice specs |
| `docs/research/` | Research reports |
| `.claude/` | Subagents (researcher, builder, tester), skills, permissions, hooks |

## Run it locally (about 15 minutes the first time)

You need Node 22 or newer, Docker Desktop (running), and git. Windows, macOS and Linux all work.

1. Install exactly what the lockfile says:
   ```
   npm ci
   ```
2. Start local Supabase (Postgres, Auth, a mail catcher). The first run downloads Docker images:
   ```
   npm run db:start
   ```
   It applies everything in `supabase/migrations/` automatically.
3. Write your local settings (local-only keys that the Supabase CLI prints; not secrets):
   ```
   npm run --silent env:local >> .env.local
   ```
   `.env.example` lists every variable the app reads, with no values.
4. Create the test users, one per role (`member`, `builder`, `client`, `steward`, `admin`
   `@seed.aether.test`). Pick any password of 10+ characters and keep it in `.env.local`:
   ```
   SEED_PASSWORD=your-local-password npm run seed:users
   ```
   (PowerShell: `$env:SEED_PASSWORD="your-local-password"; npm run seed:users`)
5. Run the app:
   ```
   npm run dev
   ```
   Open http://localhost:3000. Sign-up emails land in the mail catcher at http://127.0.0.1:54324.

## Checks (CI runs all of these on every pull request)

| Command | What it checks |
|---|---|
| `npm run lint` · `npm run typecheck` | Code style and types |
| `npm test` | Unit tests (money, time zones, events, payouts, auth messages) |
| `npm run test:rls` | Row-level security for every table (needs `npm run db:start`) |
| `npm run test:e2e` | Real browser flows, axe accessibility, 375 px layout |
| `npm run lhci` | Lighthouse: mobile speed and accessibility budgets (after `npm run build`) |
| `npm run check:contrast` · `check:no-exec` · `check:pins` | Colour contrast, the no-code-execution rule, exact version pins |

Stop local Supabase with `npm run db:stop`.
