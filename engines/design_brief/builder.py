"""Design Brief Engine (owner Team B; consumer Team C). Deterministic in M0: Brand Profile +
task request -> validated brief. The composition engine never reads raw chat or profile text."""

from __future__ import annotations

from typing import Any

from aether_contracts.validate import validate
from engines.brand_intelligence.profile import resolve_tokens

FORMATS: dict[str, dict[str, int]] = {
    "square": {"width": 1080, "height": 1080},
    "portrait": {"width": 1080, "height": 1350},
}
LAYOUT_FAMILY = "editorial_stack"


def build_brief(profile: dict[str, Any], request: dict[str, Any]) -> dict[str, Any]:
    fmt = request["format"]
    if fmt not in FORMATS:
        raise ValueError(f"unsupported format {fmt}")
    tokens = resolve_tokens(profile)
    msg = request["message"]
    brief = {
        "schema_version": 1,
        "brand_id": profile["brand_id"],
        "profile_version": profile["version"],
        "task": request.get("task", "social_post"),
        "format": fmt,
        "canvas": dict(FORMATS[fmt]),
        "objective": request.get("objective"),
        "audience": request.get("audience"),
        "message": {
            "headline": msg["headline"].strip(),
            "body": (msg.get("body") or "").strip() or None,
            "call_to_action": (msg.get("call_to_action") or "").strip() or None,
        },
        "design_constraints": {
            "palette_tokens": sorted(tokens["colors"]),
            "font_roles": {role: f["family"] for role, f in tokens["fonts"].items()},
            "image_direction": None,
            "layout_family": LAYOUT_FAMILY,
            "must_include": [],
            "must_avoid": [],
        },
        "generation_preferences": {
            "variation_count": 1,
            "editable_text": True,
            "editable_shapes": True,
            "image_generation": False,
        },
    }
    validate("design-brief", brief)
    return brief
