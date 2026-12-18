from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

import pytest

from aether_contracts.validate import ContractError
from engines.brand_intelligence.profile import build_profile, contrast_ratio, resolve_tokens

BRAND = uuid.UUID("00000000-0000-4000-8000-000000000001")
COLORS = {"primary": "#3e6b5c", "background": "#F7F3EE", "text": "#1E2622", "accents": ["#c9b8a6"]}
TYPO = [
    {"role": "display", "family": "Fraunces", "weight": 700},
    {"role": "body", "family": "Inter", "weight": 400},
]
T0 = datetime(2026, 1, 1, tzinfo=UTC)


def _v1() -> dict[str, Any]:
    return build_profile(
        brand_id=BRAND, version=1, name="Lumen", color_roles=COLORS, typography=TYPO, now=T0
    )


def test_v1_profile_is_contract_valid_and_normalised() -> None:
    p = _v1()
    assert p["version"] == 1 and p["schema_version"] == 1
    assert p["visual_identity"]["color_roles"]["primary"] == "#3E6B5C"
    assert p["visual_identity"]["color_roles"]["accents"] == ["#C9B8A6"]
    assert p["visual_identity"]["typography"][0]["licence"] == "OFL-1.1"
    keys = {f["attribute_key"] for f in p["facts"]}
    assert {
        "identity.name",
        "visual_identity.color_roles.primary",
        "visual_identity.typography.display",
    } <= keys
    for f in p["facts"]:
        assert f["source_type"] == "user_answer"
        assert f["confirmation_status"] == "confirmed"
        assert f["profile_version"] == 1


def test_unchanged_facts_carry_over_and_changed_facts_are_restamped() -> None:
    v1 = _v1()
    v2 = build_profile(
        brand_id=BRAND,
        version=2,
        name="Lumen",
        color_roles={**COLORS, "primary": "#1D4ED8"},
        typography=TYPO,
        previous=v1,
        now=datetime(2026, 2, 1, tzinfo=UTC),
    )
    f1 = {f["attribute_key"]: f for f in v1["facts"]}
    f2 = {f["attribute_key"]: f for f in v2["facts"]}
    assert f2["visual_identity.color_roles.text"] == f1["visual_identity.color_roles.text"]
    assert f2["visual_identity.color_roles.primary"]["profile_version"] == 2
    assert (
        f2["visual_identity.color_roles.primary"]["fact_id"]
        != f1["visual_identity.color_roles.primary"]["fact_id"]
    )
    # v1 is not mutated by building v2 (immutability of earlier snapshots).
    assert v1["visual_identity"]["color_roles"]["primary"] == "#3E6B5C"


def test_fonts_outside_catalog_or_weight_are_rejected() -> None:
    with pytest.raises(ValueError, match="catalog"):
        build_profile(
            brand_id=BRAND,
            version=1,
            name="x",
            color_roles=COLORS,
            typography=[{"role": "body", "family": "Helvetica", "weight": 400}],
        )
    with pytest.raises(ValueError):
        build_profile(
            brand_id=BRAND,
            version=1,
            name="x",
            color_roles=COLORS,
            typography=[{"role": "display", "family": "DM Serif Display", "weight": 700}],
        )


def test_invalid_colour_violates_contract() -> None:
    with pytest.raises(ContractError):
        build_profile(
            brand_id=BRAND,
            version=1,
            name="x",
            color_roles={**COLORS, "primary": "red"},
            typography=TYPO,
        )


def test_contrast_ratio_matches_wcag_reference_values() -> None:
    assert contrast_ratio("#000000", "#FFFFFF") == pytest.approx(21.0)
    assert contrast_ratio("#FFFFFF", "#FFFFFF") == pytest.approx(1.0)
    assert contrast_ratio("#767676", "#FFFFFF") == pytest.approx(4.54, abs=0.01)


def test_tokens_and_on_primary_choose_the_readable_brand_colour() -> None:
    t = resolve_tokens(_v1())
    assert t["colors"]["brand.accent.1"] == "#C9B8A6"
    assert t["fonts"] == {
        "display": {"family": "Fraunces", "weight": 700},
        "body": {"family": "Inter", "weight": 400},
    }
    # Dark green primary -> light background colour reads best on it.
    assert t["colors"]["brand.on_primary"] == "#F7F3EE"
    light = build_profile(
        brand_id=BRAND,
        version=1,
        name="x",
        color_roles={**COLORS, "primary": "#F5D547"},
        typography=TYPO,
    )
    assert resolve_tokens(light)["colors"]["brand.on_primary"] == "#1E2622"


def test_single_font_role_fills_both_roles() -> None:
    p = build_profile(
        brand_id=BRAND,
        version=1,
        name="x",
        color_roles=COLORS,
        typography=[{"role": "body", "family": "Karla", "weight": 400}],
    )
    t = resolve_tokens(p)
    assert t["fonts"]["display"] == t["fonts"]["body"] == {"family": "Karla", "weight": 400}
