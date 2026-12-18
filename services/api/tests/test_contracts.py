from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from aether_contracts.validate import _SCHEMAS, schema_names, validate
from scripts.export_openapi import TARGET, render

ROOT = Path(__file__).resolve().parents[3]


def test_committed_openapi_contract_is_current() -> None:
    assert TARGET.read_text() == render(), "run `make contracts` and commit the result"


def test_generated_contract_types_are_current() -> None:
    r = subprocess.run(
        [sys.executable, str(ROOT / "scripts/gen_contracts.py"), "--check"],
        capture_output=True,
        text=True,
        check=False,
        timeout=300,
    )
    assert r.returncode == 0, r.stderr


def test_all_schemas_are_valid_json_schema() -> None:
    for name in schema_names():
        json.loads(_SCHEMAS[name].read_text())
    validate(
        "job",
        {
            "id": "00000000-0000-0000-0000-000000000000",
            "kind": "design.compose",
            "status": "queued",
            "attempts": 0,
            "max_attempts": 3,
            "created_at": "2026-12-18T00:00:00Z",
        },
    )


def test_job_response_model_matches_job_contract() -> None:
    from app.api.v1.jobs import JobOut  # noqa: PLC0415

    schema = json.loads(_SCHEMAS["job"].read_text())
    assert set(JobOut.model_fields) == set(schema["properties"])
