"""Composition engine unit tests. The golden-brand render benchmark lives in tests/evals/."""

from __future__ import annotations

import json
import uuid
from pathlib import Path
from typing import Any

from engines.brand_intelligence.profile import build_profile, resolve_tokens
from engines.composition import compose
from engines.design_brief import build_brief

ROOT = Path(__file__).resolve().parents[3]
GOLDEN = sorted((ROOT / "data/fixtures/golden").glob("*.json"))


def _brand(path: Path) -> tuple[dict[str, Any], dict[str, Any]]:
    fx = json.loads(path.read_text())
    vi = fx["visual_identity"]
    profile = build_profile(
        brand_id=uuid.uuid5(uuid.NAMESPACE_URL, fx["slug"]),
        version=1,
        name=fx["name"],
        color_roles=vi["color_roles"],
        typography=vi["typography"],
    )
    return fx, profile


def _compose(
    fx: dict[str, Any], profile: dict[str, Any], fmt: str, seed: int = 7
) -> tuple[dict[str, Any], dict[str, Any]]:
    brief = build_brief(profile, {**fx["sample_brief"], "format": fmt})
    return compose(brief, brand_name=fx["name"], document_id=uuid.UUID(int=seed), seed=seed)


def test_golden_fixtures_exist_and_are_fictional() -> None:
    assert len(GOLDEN) >= 5
    for p in GOLDEN:
        assert json.loads(p.read_text())["fictional"] is True


def test_composition_is_deterministic_for_a_seed() -> None:
    fx, profile = _brand(GOLDEN[0])
    a, log_a = _compose(fx, profile, "square", seed=42)
    b, log_b = _compose(fx, profile, "square", seed=42)
    assert a == b and log_a == log_b
    assert log_a["seed"] == 42 and log_a["layout"] == "editorial_stack/1"


def test_document_uses_tokens_and_real_text() -> None:
    fx, profile = _brand(GOLDEN[0])
    doc, _ = _compose(fx, profile, "square")
    tokens = resolve_tokens(profile)["colors"]
    for el in doc["elements"]:
        for key in ("fill_token", "color_token"):
            if key in el:
                assert el[key] in tokens, el
    texts = {e["text"] for e in doc["elements"] if e["type"] == "text"}
    assert fx["sample_brief"]["message"]["headline"] in texts
    assert not any(e["type"] == "image" for e in doc["elements"])  # image generation disabled
