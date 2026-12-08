# Aether

Where AI-powered work earns trust: a social network, freelance marketplace and learning
community for people who work with AI. Phase 1 goal: make it functional.

**Status:** planning and research done; slice 0 (foundation) is next. No app code yet.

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

App setup instructions will be added in slice 0.
