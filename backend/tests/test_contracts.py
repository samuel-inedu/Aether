from __future__ import annotations

from pathlib import Path

from aether.tools.export_openapi import render

CONTRACT = Path(__file__).resolve().parents[2] / "docs" / "contracts" / "openapi.json"


def test_committed_openapi_contract_is_current() -> None:
    assert CONTRACT.read_text() == render(), "run `make contracts` and commit the result"
