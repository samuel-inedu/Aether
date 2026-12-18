"""Builds immutable Brand Profile snapshots (contract: brand-profile, owner Team B).

M0 scope: identity name, colour roles and typography entered by hand. Every entered value is
recorded as a confirmed fact with provenance (source_type=user_answer)."""

from __future__ import annotations

import json
import uuid
from datetime import UTC, datetime
from functools import cache
from pathlib import Path
from typing import Any

from aether_contracts.validate import validate

_CATALOG = Path(__file__).resolve().parents[3] / "packages/design-schema/fonts/catalog.json"


class FontNotAvailableError(ValueError):
    pass


@cache
def font_catalog() -> dict[str, dict[str, Any]]:
    """family -> catalog entry. Only open-licence fonts bundled with the renderer (ADR-0015)."""
    data = json.loads(_CATALOG.read_text())
    return {f["family"]: f for f in data["fonts"]}


def _check_fonts(typography: list[dict[str, Any]]) -> list[dict[str, Any]]:
    out = []
    catalog = font_catalog()
    roles = set()
    for t in typography:
        entry = catalog.get(t["family"])
        if entry is None or str(t["weight"]) not in entry["weights"]:
            raise FontNotAvailableError(f"font {t['family']} {t['weight']} is not in the catalog")
        if t["role"] in roles:
            raise ValueError(f"duplicate typography role {t['role']}")
        roles.add(t["role"])
        out.append({**t, "licence": entry["licence"]})
    return out


def _fact(key: str, value: Any, version: int, now: str) -> dict[str, Any]:
    return {
        "fact_id": str(uuid.uuid4()),
        "attribute_key": key,
        "value": value,
        "source_type": "user_answer",
        "source_id": None,
        "source_excerpt": None,
        "confidence": 1.0,
        "confirmation_status": "confirmed",
        "created_at": now,
        "updated_at": None,
        "profile_version": version,
    }


def build_profile(
    *,
    brand_id: uuid.UUID,
    version: int,
    name: str,
    color_roles: dict[str, Any],
    typography: list[dict[str, Any]],
    previous: dict[str, Any] | None = None,
    now: datetime | None = None,
) -> dict[str, Any]:
    """Return a new, validated profile snapshot. Unchanged facts carry over from `previous`;
    changed or new values get fresh facts stamped with this version."""
    ts = (now or datetime.now(UTC)).isoformat()
    typography = _check_fonts(typography)
    color_roles = {
        "primary": color_roles["primary"].upper(),
        "secondary": (color_roles.get("secondary") or None) and color_roles["secondary"].upper(),
        "accents": [c.upper() for c in color_roles.get("accents", [])],
        "neutrals": [c.upper() for c in color_roles.get("neutrals", [])],
        "background": color_roles["background"].upper(),
        "text": color_roles["text"].upper(),
    }
    current: dict[str, Any] = {"identity.name": name}
    for role, val in color_roles.items():
        if val not in (None, []):
            current[f"visual_identity.color_roles.{role}"] = val
    for t in typography:
        current[f"visual_identity.typography.{t['role']}"] = {
            "family": t["family"],
            "weight": t["weight"],
        }

    prev_facts = {f["attribute_key"]: f for f in (previous or {}).get("facts", [])}
    facts = []
    for key, value in current.items():
        old = prev_facts.get(key)
        facts.append(
            old if old is not None and old["value"] == value else _fact(key, value, version, ts)
        )

    base = previous or {}
    profile = {
        "schema_version": 1,
        "brand_id": str(brand_id),
        "version": version,
        "identity": {**base.get("identity", {}), "name": name},
        "personality": base.get(
            "personality", {"traits": [], "desired_emotions": [], "avoid_traits": []}
        ),
        "visual_identity": {
            **base.get("visual_identity", {}),
            "color_roles": color_roles,
            "typography": typography,
        },
        "rules": base.get("rules", {"hard": [], "soft": []}),
        "tensions": base.get("tensions", []),
        "facts": facts,
        "open_questions": base.get("open_questions", []),
    }
    validate("brand-profile", profile)
    return profile
