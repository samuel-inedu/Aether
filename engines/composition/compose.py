"""Composition engine (owner Team C): Design Brief -> editable design document.
Deterministic for a given (brief, seed): the seed and layout version are logged with the output."""

from __future__ import annotations

import random
import uuid
from typing import Any

from aether_contracts.validate import validate
from engines.composition.layouts import editorial_stack

COMPOSER_VERSION = "composition/1"
_LAYOUTS = {"editorial_stack": editorial_stack}


def compose(
    brief: dict[str, Any], *, brand_name: str, document_id: uuid.UUID, seed: int
) -> tuple[dict[str, Any], dict[str, Any]]:
    """Return (document, generation_log)."""
    family = brief["design_constraints"]["layout_family"]
    layout = _LAYOUTS.get(family)
    if layout is None:
        raise ValueError(f"unknown layout family {family}")
    variant = random.Random(seed).randrange(2)  # noqa: S311 - layout variation, not security
    elements = layout.build(brief, brand_name, variant)
    document = {
        "schema_version": 1,
        "document_id": str(document_id),
        "brand_id": brief["brand_id"],
        "brand_profile_version": brief["profile_version"],
        "canvas": {**brief["canvas"], "unit": "px"},
        "elements": elements,
    }
    validate("design-document", document)
    log = {
        "engine": COMPOSER_VERSION,
        "layout": layout.VERSION,
        "variant": variant,
        "seed": seed,
        "profile_version": brief["profile_version"],
        "model": None,  # no ML model in M0: deterministic composition, image generation off
        "image_generation": False,
    }
    return document, log
