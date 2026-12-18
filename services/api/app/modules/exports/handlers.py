"""Export handler (owner Team C): renders through the single shared renderer (Node CLI,
ADR-0017) so the exported file matches the editor."""

from __future__ import annotations

import io
import json
import subprocess
import tempfile
import uuid
from pathlib import Path
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.models import Asset
from app.modules.brands.models import Brand, BrandProfileVersion
from app.modules.exports.models import Export
from app.modules.projects.models import DesignDocumentVersion
from engines.brand_intelligence.profile import resolve_tokens
from workers.jobs.registry import JobContext, PermanentJobError, register

CONTENT_TYPES = {"png": "image/png", "svg": "image/svg+xml"}


def render_document(
    document: dict[str, Any], tokens: dict[str, Any], fmt: str
) -> tuple[bytes, dict[str, Any]]:
    s = get_settings()
    if not s.renderer_cli.is_file():
        raise PermanentJobError(f"renderer not built: {s.renderer_cli} (run `make setup`)")
    with tempfile.TemporaryDirectory() as tmp:
        src, out = Path(tmp) / "in.json", Path(tmp) / f"out.{fmt}"
        src.write_text(json.dumps({"document": document, "tokens": tokens}))
        proc = subprocess.run(  # noqa: S603 - fixed argv, no shell, inputs are files we wrote
            [
                s.node_bin,
                str(s.renderer_cli),
                "--format",
                fmt,
                "--fonts",
                str(s.fonts_dir),
                "--in",
                str(src),
                "--out",
                str(out),
            ],
            capture_output=True,
            text=True,
            timeout=s.render_timeout_s,
            check=False,
        )
        if proc.returncode != 0:
            raise RuntimeError(f"renderer failed ({proc.returncode}): {proc.stderr[-2000:]}")
        report: dict[str, Any] = json.loads(proc.stdout.strip().splitlines()[-1])
        return out.read_bytes(), report


@register("design.export")
def export_document(db: Session, payload: dict[str, Any], ctx: JobContext) -> dict[str, Any]:
    export = db.get(Export, uuid.UUID(str(payload["export_id"])))
    if export is None:
        raise PermanentJobError("export not found")
    if export.status == "succeeded" and export.asset_id is not None:
        return {"export_id": str(export.id), "asset_id": str(export.asset_id)}
    doc = db.execute(
        select(DesignDocumentVersion).where(
            DesignDocumentVersion.project_id == export.project_id,
            DesignDocumentVersion.version == export.document_version,
        )
    ).scalar_one_or_none()
    if doc is None:
        raise PermanentJobError("document version not found")
    brand_id = uuid.UUID(doc.document["brand_id"])
    brand = db.get(Brand, brand_id)
    profile = db.execute(
        select(BrandProfileVersion).where(
            BrandProfileVersion.brand_id == brand_id,
            BrandProfileVersion.version == doc.document["brand_profile_version"],
        )
    ).scalar_one_or_none()
    if brand is None or profile is None or brand.workspace_id != export.workspace_id:
        raise PermanentJobError("profile version not found")
    tokens = resolve_tokens(profile.profile)

    if export.format == "json":
        data = json.dumps({"document": doc.document, "tokens": tokens}, indent=2).encode()
        report: dict[str, Any] = {"renderer": None, "format": "json", "overflow_ids": []}
        content_type = "application/json"
    else:
        data, report = render_document(doc.document, tokens, export.format)
        content_type = CONTENT_TYPES[export.format]
    obj = ctx.storage.put(io.BytesIO(data))
    asset = Asset(
        workspace_id=export.workspace_id,
        storage_key=obj.key,
        sha256=obj.sha256,
        size_bytes=obj.size_bytes,
        content_type=content_type,
        original_filename=f"design-v{doc.version}.{export.format}",
        source="generated",
    )
    db.add(asset)
    db.flush()
    export.asset_id = asset.id
    export.status = "succeeded"
    export.render_log = {
        **report,
        "job_id": ctx.job_id,
        "document_version": doc.version,
        "profile_version": profile.version,
        "tokens": tokens,
    }
    return {
        "export_id": str(export.id),
        "asset_id": str(asset.id),
        "overflow_ids": report["overflow_ids"],
    }
