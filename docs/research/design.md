# Visual direction: "Aether, the fifth element" (proposal for docs/DESIGN.md)

Date: 2026-12-08. Mode 1, report 1 part B.
Honesty note: I did not open the reference sites below in this sprint (budget went to hosting facts). Descriptions are from general knowledge of the products and must be eyeballed by the orchestrator or Samuel before they drive decisions. Font licences are from the fonts' public listings and must be re-read at install. Contrast ratios are my hand calculations (WCAG relative-luminance formula) and must be confirmed in CI with axe and a token-contrast script before anything ships. Colour values are proposals, not decisions.

## 1. The idea

Aether means clear sky, pure air, the purest essence. So: **air, not chrome.** A light, quiet, editorial interface: warm paper, deep ink, lots of space, one luminous accent that feels like clear sky at the edge of dusk, and one warm "ember" accent used only for human signals (critique requested, needs attention). Craft is shown through typography and restraint, not gradients and glass. The visual idea of "refinement" is also the product idea: less, but finished.

Signature moves (what makes it not a template):
- **Editorial serif for headlines and manifesto lines**, a clean sans for UI, a mono for code and evidence metadata.
- **"Quintessence" mark**: five points/elements motif used sparingly (logo, empty states, the "you're caught up" state). Four muted marks (earth, water, air, fire) and the fifth lit up in accent. Built as inline SVG, no stock illustration.
- **Evidence as the visual hero**: proof-of-work cards show the real artifact with a thin ruled "edge note" column, like a margin note in a printed book. Cards are not rounded SaaS tiles.
- **Hairline rules and generous leading** instead of boxes and shadows.
- **A restrained "thin air" background**: a very subtle large soft radial wash behind hero areas only, never on app screens.

## 2. Reference products (3-5) and what to take

| Reference | Link | Take | Avoid |
|---|---|---|---|
| Are.na | https://www.are.na | Calm, content-first layout; plain typography; the sense of a curated space rather than a feed machine. | Its austerity can read as unfinished to clients; add more warmth and clearer hierarchy. |
| Linear | https://linear.app | Precision: tight spacing system, restrained colour, keyboard-first, fast micro-interactions, excellent dark mode. | Linear's dark-gradient look is now widely copied; do not replicate the purple glow. |
| Stripe | https://stripe.com | Documentation and marketing craft: typographic hierarchy, clear diagrams, accessible dense information. | Heavy animated gradients. |
| Peerlist | https://peerlist.io | The closest functional peer: proof-of-work profiles, weekly launches. Study its profile and feed patterns for what builders expect. | Its look is fairly standard; differentiate through evidence-first cards and type. |
| Cosmos | https://www.cosmos.so | Quiet curation, image-led layouts, calm motion. For the Show feed's media presentation. | Pure moodboard layouts do not carry text-heavy critique threads. |

Spec Appendix A also lists Contra, Dribbble, Behance and Product Hunt as products to study; none is a visual model to copy.

## 3. Type pairing (all free, all SIL Open Font Licence 1.1 unless noted)

| Role | Font | Licence | Why |
|---|---|---|---|
| Display / headlines / manifesto | **Fraunces** (variable) | OFL 1.1 [verify at install] | Warm, characterful old-style serif with optical-size axis. Use at large sizes with the softness/"wonk" axes at low settings so it looks refined, not quirky. |
| UI and body | **Geist Sans** (alt: Inter) | OFL 1.1 [verify] | Clean, neutral, excellent small-size legibility. Geist is common in Vercel-style sites, so keep it as body only and let Fraunces carry identity. Inter is the safe alternative. |
| Code, evidence metadata, diffs | **JetBrains Mono** (alt: Geist Mono) | OFL 1.1 [verify] | Distinct zero and l/1, good for code and hashes. |

Alternatives for the display slot: Instrument Serif (OFL, more elegant and condensed, single weight), Newsreader (OFL, text-optimised). Check that the chosen families cover the Latin Extended characters used in Yoruba and Igbo names (underdot letters such as ẹ, ọ, ṣ and tone marks): render a test line in each before adopting [verify].

Delivery: self-host via the `@fontsource-variable/*` packages (pin versions after `npm view`) rather than calling Google Fonts: faster, no third-party request, cleaner for NDPA/GDPR. Subset to Latin + Latin Extended, `font-display: swap`, preload the two main files only. Type scale: fluid `clamp()` with a 1.200 ratio; body 17px/1.6; max line length 68ch.

## 4. Colour (WCAG 2.2 AA, light and dark)

Method: tokens first (CSS custom properties; Tailwind v4 `@theme`), semantic names (`--bg`, `--surface`, `--ink`, `--ink-muted`, `--accent`, `--accent-ink`, `--ember`, `--line`, `--focus`), never raw hex in components. Hand-computed contrast against the page background (AA needs 4.5:1 for body text, 3:1 for large text, UI borders and focus rings):

| Token | Light | Dark | Contrast vs own bg (hand-calculated, approximate) |
|---|---|---|---|
| `--bg` | #FAF9F6 (warm paper) | #0E1116 (ink night) | n/a |
| `--ink` | #15171C | #ECEAE4 | light about 17:1; dark about 15:1 |
| `--ink-muted` | #5B606B | #9AA0AB | light about 6:1; dark about 7:1 |
| `--accent` (links, key UI; "ether") | #0B5E70 (deep teal-blue) | #5CC8DC (clear sky) | light about 7:1; dark about 9.7:1 |
| `--accent-ink` (text on accent fills) | #FFFFFF on #0B5E70 | #0E1116 on #5CC8DC | about 7:1 and about 9.7:1 |
| `--ember` (human-attention signal) | #B4451F | #F08A5D | light about 5.2:1; dark about 7.6:1 |
| `--line` (hairlines, decorative) | #E4E1DA | #242A33 | decorative only; interactive borders must use 3:1+ (`--ink-muted` at 40% is not enough; use a dedicated `--border-strong`) |
| `--focus` ring | accent, 2px with 2px offset | same | needs 3:1 against both the element and the background |

Rules: state is never colour alone (icon + text); error/success/warning colours get the same dual-theme table before use; check disabled states for readability even though WCAG exempts them; test with a script (compute ratios for every token pair in CI) plus axe and a manual forced-colors (Windows High Contrast) pass. Respect `prefers-color-scheme` by default with a user toggle (slice 14). Avoid the default blue-violet gradient, pure black backgrounds and pure white text.

## 5. Motion principles

1. Motion explains change (something arrived, moved, was saved); it never decorates.
2. Fast and quiet: 120-200 ms for UI feedback, 250-400 ms for layout changes, ease-out for entering, ease-in for leaving. No bounce on serious surfaces (deals, payments, disputes).
3. **Honour `prefers-reduced-motion`:** with the media query, remove translation, parallax and scale effects and keep only opacity or instant state changes. In Motion, wrap the app in `<MotionConfig reducedMotion="user">`; in CSS, use `@media (prefers-reduced-motion: reduce)`. No autoplaying video or looping animation without a pause control (WCAG 2.2.2).
4. No scroll-jacking, no infinite scroll animation; the feed ends with the "you're caught up" state (spec section 11, slice 8).
5. One hero moment per page at most (the manifesto reveal or the quintessence mark lighting up). Everything else is still.
6. CSS first (transitions, `@starting-style`, view transitions where supported [verify browser support in Nigeria's common browsers]); the Motion library only for orchestrated or layout animations.
7. Performance budget: animations only on `transform` and `opacity`; no animation library on the landing page above the fold unless needed (Cloudflare Workers Free CPU does not affect client bundles, but low-end Android phones and slow networks do).

## 6. Components and libraries

| Library | Licence | Role | Notes |
|---|---|---|---|
| Tailwind CSS v4 (`tailwindlabs/tailwindcss`) | MIT [verify] | Utility layer; tokens in `@theme` | CSS-first config; our tokens replace the defaults entirely. |
| Radix Primitives (`radix-ui/primitives`) | MIT [verify] | Accessible unstyled behaviour (dialog, popover, tabs, menus) | Good keyboard and screen reader behaviour. |
| shadcn/ui (`shadcn-ui/ui`) | MIT [verify] | Source-copied components (we own the code) | Use as scaffolding only, then restyle (below). |
| Motion (`motiondivision/motion`) | MIT [verify] | Layout and gesture animation | `reducedMotion="user"`. |
| Lucide (`lucide-icons/lucide`) | ISC [verify] | Icons | Use at 1.5px stroke, consistent size; consider custom glyphs for the five elements. |
| React Aria Components (`adobe/react-spectrum`) | Apache-2.0 [verify] | Runner-up to Radix for hard widgets (date pickers, comboboxes) | Strong accessibility record; styling is also unstyled. |

Install (pin on install day; ask orchestrator to run `npm view <pkg> version` for each, I did not read these versions):
```
npm i tailwindcss @tailwindcss/postcss radix-ui motion lucide-react @fontsource-variable/fraunces @fontsource-variable/geist @fontsource-variable/jetbrains-mono
npx shadcn@latest init
```
(`@latest` is for exploration only; record the resolved version and pin it in `package.json` before commit.)

### How to stop it looking like a shadcn template

1. **Delete the default theme on day one.** Replace shadcn's neutral greys, `--radius: 0.5rem` and card shadows with our tokens: paper background, hairline rules, radius 2-6px (small, consistent) or square for evidence cards, no drop shadows (use borders and tonal surfaces).
2. **Typography does the branding**: Fraunces headlines, tight tracking on large text, small caps for metadata labels, tabular numbers for money and counts.
3. **Re-skin the 12 components we use most** (button, input, select, dialog, tabs, badge, card, toast, tooltip, dropdown, avatar, table) once, in a single `ui/` layer; app code never imports Radix or shadcn directly. A shared "evidence card" and "edge note" component become the recognisable shapes.
4. **Break the grid on purpose**: asymmetric two-column editorial layouts with a margin column for notes; avoid the centred hero + three feature cards + pricing table formula.
5. **Custom iconography and illustration** limited to the five-element mark and empty states; no stock 3D blobs, no purple gradients, no emoji as icons.
6. **Voice in the micro-copy** (welcoming, plain) is part of the design (spec R35).
7. **Review checkpoint**: at slices 1, 5 and 14, compare screens against the "template test": cover the logo, would someone identify it as Aether? If not, adjust.

Accessibility baseline: WCAG 2.2 AA, 44px touch targets on mobile, visible focus, skip links, semantic landmarks, axe in CI (`@axe-core/playwright`), manual screen reader check (NVDA is free on Windows) at slice 14.

## 7. Open choices for Samuel

1. Accent hue: teal-blue "ether" (proposed) vs a warmer alternative. Show him two static mockups before slice 1.
2. Display serif: Fraunces (more character) vs Instrument Serif (more elegant).
3. Whether the manifesto appears before or after the plain benefit line on the landing page (spec 4: plain benefit first).
