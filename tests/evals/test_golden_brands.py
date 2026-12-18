"""Golden-brand evaluation benchmark (handover §16.2, §16.5; owner Team D).

Every golden brand x every format is composed by the real engines, validated against the
design-document contract and rendered by the real export renderer (Node + resvg). The run fails
if any text overflows its box or the output size is wrong. Run with `make eval`; CI runs it as
part of `make test`. Writes a JSON summary to tests/evals/results/latest.json (git-ignored).
"""

from __future__ import annotations

import json
import shutil
import subprocess
import uuid
from pathlib import Path
from typing import Any

import pytest

from engines.brand_intelligence.profile import build_profile, resolve_tokens
from engines.composition import compose
from engines.design_brief import FORMATS, build_brief

ROOT = Path(__file__).resolve().parents[2]
GOLDEN = sorted((ROOT / "data/fixtures/golden").glob("*.json"))
RENDERER = ROOT / "packages/design-schema/dist/render.mjs"
FONTS = ROOT / "packages/design-schema/fonts"
RESULTS = Path(__file__).resolve().parent / "results"
_summary: list[dict[str, Any]] = []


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


@pytest.fixture(scope="module", autouse=True)
def _write_summary() -> Any:
    yield
    RESULTS.mkdir(exist_ok=True)
    (RESULTS / "latest.json").write_text(json.dumps({"runs": _summary}, indent=2) + "\n")


@pytest.mark.skipif(
    shutil.which("node") is None or not RENDERER.is_file(),
    reason="renderer not built (run `make setup`)",
)
@pytest.mark.parametrize("fmt", sorted(FORMATS))
@pytest.mark.parametrize("fixture", GOLDEN, ids=lambda p: p.stem)
def test_golden_brand_renders_without_overflow(fixture: Path, fmt: str, tmp_path: Path) -> None:
    fx, profile = _brand(fixture)
    brief = build_brief(profile, {**fx["sample_brief"], "format": fmt})
    doc, log = compose(brief, brand_name=fx["name"], document_id=uuid.UUID(int=7), seed=7)
    src, out = tmp_path / "in.json", tmp_path / "out.png"
    src.write_text(json.dumps({"document": doc, "tokens": resolve_tokens(profile)}))
    proc = subprocess.run(
        [
            "node",
            str(RENDERER),
            "--format",
            "png",
            "--fonts",
            str(FONTS),
            "--in",
            str(src),
            "--out",
            str(out),
        ],
        capture_output=True,
        text=True,
        timeout=60,
        check=False,
    )
    assert proc.returncode == 0, proc.stderr
    report = json.loads(proc.stdout.strip().splitlines()[-1])
    _summary.append(
        {
            "brand": fixture.stem,
            "format": fmt,
            "layout": log["layout"],
            "seed": log["seed"],
            "overflow_ids": report["overflow_ids"],
        }
    )
    assert report["overflow_ids"] == [], f"{fixture.stem}/{fmt} overflow: {report}"
    png = out.read_bytes()
    w, h = int.from_bytes(png[16:20], "big"), int.from_bytes(png[20:24], "big")
    assert (w, h) == (FORMATS[fmt]["width"], FORMATS[fmt]["height"])
