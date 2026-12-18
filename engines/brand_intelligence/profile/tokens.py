"""Resolve a Brand Profile version into renderer tokens. Composition references roles/tokens,
never raw values (handover §6.2); this is the only place tokens become concrete colours/fonts."""

from __future__ import annotations

from typing import Any


def _linear(c: int) -> float:
    s = c / 255
    return s / 12.92 if s <= 0.03928 else ((s + 0.055) / 1.055) ** 2.4


def _luminance(hex_color: str) -> float:
    h = hex_color.lstrip("#")
    r, g, b = (int(h[i : i + 2], 16) for i in (0, 2, 4))
    return 0.2126 * _linear(r) + 0.7152 * _linear(g) + 0.0722 * _linear(b)


def contrast_ratio(a: str, b: str) -> float:
    """WCAG 2 contrast ratio (1..21)."""
    la, lb = sorted((_luminance(a), _luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def resolve_tokens(profile: dict[str, Any]) -> dict[str, Any]:
    roles = profile["visual_identity"]["color_roles"]
    colors: dict[str, str] = {
        "brand.primary": roles["primary"],
        "brand.background": roles["background"],
        "brand.text": roles["text"],
    }
    if roles.get("secondary"):
        colors["brand.secondary"] = roles["secondary"]
    for i, c in enumerate(roles.get("accents", []), start=1):
        colors[f"brand.accent.{i}"] = c
    for i, c in enumerate(roles.get("neutrals", []), start=1):
        colors[f"brand.neutral.{i}"] = c
    # Text placed ON the primary colour uses whichever of the brand's own colours reads best.
    colors["brand.on_primary"] = max(
        (roles["background"], roles["text"]), key=lambda c: contrast_ratio(c, roles["primary"])
    )
    typo = {
        t["role"]: {"family": t["family"], "weight": t["weight"]}
        for t in profile["visual_identity"]["typography"]
    }
    fonts = {
        "display": typo.get("display") or typo["body"],
        "body": typo.get("body") or typo["display"],
    }
    return {"colors": colors, "fonts": fonts}
