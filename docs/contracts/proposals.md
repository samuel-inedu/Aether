# Contract proposals (DRAFT, for review before Milestone 2 parallel work)

Status: Proposed by Agent 0 · Needs sign-off from the owners listed. Nothing here is implemented.

## 1. Brand Profile (owner: Agent 2; consumers: 4, 5, 7)
```jsonc
{
  "id": "uuid", "workspace_id": "uuid", "version": 3,          // immutable versions; edits create new version
  "status": "draft | confirmed",
  "identity":   { "name": "", "mission": "", "audience": [], "values": [], "voice": [] },
  "visual":     {
    "palette":     [{ "hex": "#4B3CF5", "role": "primary", "confidence": 0.8, "evidence": ["ev_1"] }],
    "typography":  [{ "family": "", "role": "heading", "licence": "OFL-1.1", "evidence": [] }],
    "style_axes":  { "minimal_ornate": -0.6, "warm_cool": 0.2, "classic_modern": 0.7 },  // -1..1
    "avoid":       []
  },
  "evidence": [{ "id": "ev_1", "kind": "interview_answer | asset | user_correction", "ref": "uuid", "at": "iso8601" }],
  "corrections": [{ "field": "visual.palette[0]", "from": {}, "to": {}, "by": "user", "at": "iso8601" }]
}
```
Rules: every inferred field links to evidence and carries confidence. A user correction always
beats an inference and is recorded.

## 2. Design Brief (owner: Agent 4; producer input from Agent 2)
`{ id, workspace_id, brand_profile_version, task: {type: "social_post|logo_lockup|flyer", format: {w,h,unit}}, goals[], copy: {headline, body, cta}, constraints: {must[], avoid[]}, references[asset_id] }`
This pins `brand_profile_version` so outputs are reproducible.

## 3. Composition (owner: Agent 4; editor: Agent 5)
A scene graph: `{ id, brief_id, canvas: {w,h,background}, layers: [{id, type: "text|image|shape", frame:{x,y,w,h,rotation}, ...}] }`.
Text layers hold `text`, `font_family`, `size`, `color`, `align`; they are **never rasterised in
generation**. Image layers reference `asset_id` with provenance.

## 4. Model adapter interfaces (owner: Agent 3)
```python
class TextEmbedder(Protocol):   dim: int; def embed(self, texts: list[str]) -> list[list[float]]: ...
class ImageEmbedder(Protocol):  dim: int; def embed(self, asset_ids: list[UUID]) -> list[list[float]]: ...
class ImageGenerator(Protocol): def generate(self, prompt: str, *, seed: int, size: tuple[int,int]) -> UUID: ...
# every adapter exposes: name, version, licence, is_fallback: bool
```

## 5. Job kinds (owner: Agent 6 registry; handlers by module owner)
Naming convention `<module>.<verb>`: `asset.verify` (M1), `discovery.embed_asset` (M3),
`design.render_export` (M4), `eval.score_composition` (M5). Handlers must be idempotent.
