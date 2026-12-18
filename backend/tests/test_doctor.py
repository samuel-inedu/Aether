from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

DOCTOR = Path(__file__).resolve().parents[2] / "scripts" / "doctor.py"


def test_doctor_json_report_shape() -> None:
    out = subprocess.run(  # noqa: S603
        [sys.executable, str(DOCTOR), "--json"],
        capture_output=True,
        text=True,
        check=True,
        timeout=120,
    )
    report = json.loads(out.stdout)
    assert set(report) >= {
        "os",
        "cpu",
        "memory",
        "gpus",
        "disk",
        "toolchain",
        "inference",
        "capability",
    }
    assert report["capability"]["tier"] in {"A", "B", "C", "D"}
    assert report["cpu"]["arch"]
    assert report["toolchain"]["python"]


def test_doctor_human_output() -> None:
    out = subprocess.run(  # noqa: S603
        [sys.executable, str(DOCTOR)], capture_output=True, text=True, check=True, timeout=120
    )
    assert "nothing transmitted" in out.stdout
    assert "Capability tier" in out.stdout
