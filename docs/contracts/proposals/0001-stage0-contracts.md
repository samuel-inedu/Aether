# Proposal 0001 — Stage 0 shared contracts (v1)

- Status: **Proposed — sign-off pending** (see table). Implemented provisionally so that the M0
  walking skeleton could be built and tested; any change requested in review goes through a
  follow-up proposal before M1 work starts.
- Author: orchestrator (lead session), 2026-12-18
- Scope: `brand-profile`, `design-brief`, `design-document`, `job` (v1, used by M0);
  `preference-event` and `evaluation-report` (drafts for M1).

## Sign-off

The four teams have not yet reviewed this as independent sessions. In this single build session
they were roles, so the rule "no team approves its own work" means the boxes stay unticked until
real cross-team review happens.

| Contract | Owner | Owner sign-off | Consumers | Consumer sign-off | Orchestrator |
|---|---|---|---|---|---|
| brand-profile | B (structure), A (meanings) | ☐ B ☐ A | C, D | ☐ C ☐ D | ☐ |
| design-brief | B | ☐ | C | ☐ | ☐ |
| design-document | C | ☐ | A, B, D | ☐ A ☐ B ☐ D | ☐ |
| job | D | ☐ | A, B, C | ☐ A ☐ B ☐ C | ☐ |
| preference-event (draft) | B | ☐ | A, C | ☐ A ☐ C | ☐ |
| evaluation-report (draft) | C | ☐ | A, D | ☐ A ☐ D | ☐ |

## Key decisions to review

1. **Brand Profile** follows handover §6.2: `identity`, `personality`, `visual_identity`
   (`color_roles` with required `primary`/`background`/`text`, optional `secondary`, `accents`,
   `neutrals`; `typography` by role `display`/`body` with weight 400|700 and licence), `rules`
   (hard/soft), `tensions`, `facts` (each with `source_type`, `confidence`,
   `confirmation_status`, `profile_version`), and `open_questions`. Snapshots are immutable;
   every correction is a new version (ADR-0010).
2. **Colour tokens** are derived, not stored: `brand.primary`, `brand.secondary`,
   `brand.background`, `brand.text`, `brand.accent.N`, `brand.neutral.N`, and `brand.on_primary`
   (whichever of the brand's own background/text colours has the higher WCAG contrast on the
   primary). Fonts resolve by role (`display`, `body`). Documents and briefs only ever reference
   tokens (ADR-0011).
3. **Design Brief** pins `profile_version`; M0 supports `task: social_post`, formats `square`
   (1080×1080) and `portrait` (1080×1350); `generation_preferences.editable_text` is the constant
   `true`; `image_generation` is `false` in M0.
4. **Design document**: canvas in px (≤ 8000), elements `shape` (rectangle/ellipse, `fill_token`),
   `text` (box, `font_role`, `color_token`, `font_size` with `min_font_size` for shrink-to-fit,
   alignment, `text_case`), `image` (`asset_id`, `fit`). The renderer flags overflow instead of
   hiding text.
5. **Job** mirrors the API's `JobOut` (a test asserts the field sets match).

## Questions for reviewers

- Team A: are the field meanings in `brand-profile` right for the interview in M1? Is weight
  400/700 enough for the first customers?
- Team C: will direct manipulation in M1 need rotation or grouping in `design-document` v1, or can
  it wait for v2?
- Team B: should `facts.value` be typed per `attribute_key` rather than free JSON?
