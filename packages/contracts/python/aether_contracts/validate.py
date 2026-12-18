"""Runtime JSON Schema validation against the canonical contract files (not the generated
models), so Python and TypeScript are checked against the same source of truth."""

from __future__ import annotations

import json
from functools import cache
from pathlib import Path
from typing import Any

from jsonschema import Draft202012Validator, FormatChecker
from jsonschema.exceptions import ValidationError

_ROOT = Path(__file__).resolve().parents[3]
_SCHEMAS = {
    "brand-profile": _ROOT / "contracts/schemas/brand-profile.schema.json",
    "design-brief": _ROOT / "contracts/schemas/design-brief.schema.json",
    "preference-event": _ROOT / "contracts/schemas/preference-event.schema.json",
    "evaluation-report": _ROOT / "contracts/schemas/evaluation-report.schema.json",
    "job": _ROOT / "contracts/schemas/job.schema.json",
    "design-document": _ROOT / "design-schema/schema/design-document.schema.json",
}


class ContractError(ValueError):
    def __init__(self, contract: str, errors: list[str]) -> None:
        super().__init__(f"{contract} contract violation: {'; '.join(errors[:5])}")
        self.contract = contract
        self.errors = errors


@cache
def _validator(name: str) -> Draft202012Validator:
    schema = json.loads(_SCHEMAS[name].read_text())
    Draft202012Validator.check_schema(schema)
    return Draft202012Validator(schema, format_checker=FormatChecker())


def validate(name: str, data: Any) -> None:
    errors = sorted(_validator(name).iter_errors(data), key=lambda e: list(e.path))
    if errors:
        raise ContractError(name, [_fmt(e) for e in errors])


def _fmt(e: ValidationError) -> str:
    path = "/".join(str(p) for p in e.absolute_path) or "<root>"
    return f"{path}: {e.message}"


def schema_names() -> list[str]:
    return sorted(_SCHEMAS)
