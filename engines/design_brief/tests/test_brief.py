from __future__ import annotations

import uuid

import pytest

from aether_contracts.validate import ContractError
from engines.brand_intelligence.profile import build_profile
from engines.design_brief import build_brief

PROFILE = build_profile(
    brand_id=uuid.UUID("00000000-0000-4000-8000-000000000002"),
    version=3,
    name="Ledgerly",
    color_roles={"primary": "#1D4ED8", "background": "#FFFFFF", "text": "#0F172A"},
    typography=[
        {"role": "display", "family": "IBM Plex Sans", "weight": 700},
        {"role": "body", "family": "Inter", "weight": 400},
    ],
)


def test_brief_pins_profile_version_and_uses_tokens_only() -> None:
    b = build_brief(
        PROFILE,
        {
            "format": "portrait",
            "message": {"headline": "  Hi  ", "body": "", "call_to_action": "Go"},
        },
    )
    assert b["profile_version"] == 3
    assert b["canvas"] == {"width": 1080, "height": 1350}
    assert b["message"] == {"headline": "Hi", "body": None, "call_to_action": "Go"}
    assert all(t.startswith("brand.") for t in b["design_constraints"]["palette_tokens"])
    assert "#1D4ED8" not in str(b["design_constraints"])
    assert b["generation_preferences"]["editable_text"] is True
    assert b["generation_preferences"]["image_generation"] is False


def test_unknown_format_and_overlong_copy_are_rejected() -> None:
    with pytest.raises(ValueError, match="format"):
        build_brief(PROFILE, {"format": "banner", "message": {"headline": "x"}})
    with pytest.raises(ContractError):
        build_brief(PROFILE, {"format": "square", "message": {"headline": "x" * 141}})
