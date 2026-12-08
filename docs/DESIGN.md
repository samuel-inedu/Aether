# Design direction: "air, not chrome"

Status: **approved 2026-12-08 (DEC-010)**: teal accent, Fraunces display. Detail and reasoning:
`docs/research/design.md`. The builder follows this file on every screen.
Caveat: the researcher didn't open the reference sites, and the contrast ratios are
hand-calculated. Both get checked (by eye and by a CI contrast script) before slice 1 ships.

## The idea

Aether means clear sky and pure air. The interface is light, quiet and editorial:
warm paper, deep ink, a lot of space, one clear-sky accent, and one warm "ember"
accent kept for human signals (critique requested, needs attention). Refinement is
the product idea and the visual idea: less, but finished.

## Signature moves (what makes it not a template)

1. Editorial serif headlines, a clean sans for the UI, monospace for code and evidence metadata.
2. **Evidence is the hero.** Proof-of-work cards show the real artifact with a thin ruled
   edge-note column, like a margin note in a printed book. They are square-edged, not rounded SaaS tiles.
3. Hairline rules and generous leading instead of boxes and shadows.
4. The **quintessence mark**: four muted marks (earth, water, air, fire) and the fifth
   lit in the accent. Inline SVG, used only for the logo, empty states and "you're caught up".
5. Asymmetric two-column layouts with a margin column. Never the formula of a centred
   hero, three feature cards and a pricing table.
6. A very soft radial "thin air" wash, only behind hero areas, never on app screens.

## Type

| Role | Font | Notes |
|---|---|---|
| Display, manifesto | Fraunces variable (alt: Instrument Serif) | Low "soft" and "wonk" axes so it reads refined, not quirky |
| UI and body | Geist Sans (alt: Inter) | Body 17px / 1.6, max 68ch, fluid `clamp()` scale at a 1.2 ratio |
| Code, hashes, diffs | JetBrains Mono | Tabular numbers for money and counts |

Self-host with `@fontsource-variable/*` (no Google Fonts requests), subset to Latin and
Latin Extended, preload two files. **Test Yoruba and Igbo characters** (ẹ, ọ, ṣ, tone
marks) in each font before adopting it. All fonts are under the SIL Open Font License [verify at install].

## Colour tokens (CSS variables in Tailwind v4 `@theme`; no raw hex in components)

| Token | Light | Dark |
|---|---|---|
| `--bg` | #FAF9F6 warm paper | #0E1116 ink night |
| `--ink` | #15171C | #ECEAE4 |
| `--ink-muted` | #5B606B | #9AA0AB |
| `--accent` (links, key UI) | #0B5E70 deep teal | #5CC8DC clear sky |
| `--accent-ink` (text on accent) | #FFFFFF | #0E1116 |
| `--ember` (human attention only) | #B4451F | #F08A5D |
| `--line` (decorative hairlines) | #E4E1DA | #242A33 |
| `--border-strong` (interactive borders, ≥3:1) | to define in slice 1 | to define in slice 1 |
| `--focus` | accent, 2px ring, 2px offset | same |

Rules: WCAG 2.2 AA (4.5:1 body text, 3:1 large text, borders and focus). State is never
shown by colour alone. Success, warning and error get a dual-theme table before use. A CI
script checks every token pair. Follow `prefers-color-scheme` with a user toggle. No
blue-violet gradients, pure black or pure white text.

## Motion

- Motion explains a change; it never decorates. 120-200 ms for feedback, 250-400 ms for
  layout changes; ease-out entering, ease-in leaving. No bounce on deals, payments or disputes.
- `prefers-reduced-motion`: opacity or instant changes only (`<MotionConfig reducedMotion="user">`).
- No scroll-jacking and no endless feed: it ends at "you're caught up".
- At most one hero moment per page. CSS first; the Motion library only for layout and orchestration.
- Animate only `transform` and `opacity`; design for low-end Android phones on slow networks.

## Components

Tailwind v4 + Radix primitives + shadcn/ui (copied in, then restyled) + Motion + Lucide
(1.5px stroke). React Aria is the fallback for hard widgets.
- On day one, replace shadcn's default theme: our tokens, 2-6px radius (square for
  evidence cards), no drop shadows.
- Restyle the 12 core components once in a single `ui/` layer. App code never imports
  Radix or shadcn directly. The evidence card and edge note are the recognisable shapes.
- **Template test** at slices 1, 5 and 14: cover the logo. Would someone still recognise Aether?

## Accessibility baseline

WCAG 2.2 AA, 44px touch targets, visible focus, skip links, semantic landmarks, axe in CI,
a manual NVDA screen-reader pass at slice 14.

## Choices for Samuel

1. Accent: deep teal / clear sky (proposed), or a warmer alternative. Two static mockups before slice 1.
2. Display serif: Fraunces (more character) or Instrument Serif (more elegant).
3. Landing order follows spec section 4: the plain benefit line ("Where AI-powered work
   earns trust") first, then the manifesto.
