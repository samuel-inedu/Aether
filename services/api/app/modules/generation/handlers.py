"""Worker handlers for generation (owner Team C). Idempotent: re-running a compose job for a
project that already has a document from that job returns the existing result."""

from __future__ import annotations

import uuid
import zlib
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.modules.brands.models import Brand
from app.modules.projects.models import DesignBrief, DesignDocumentVersion, DesignProject
from engines.composition import compose
from workers.jobs.registry import JobContext, PermanentJobError, register


@register("design.compose")
def compose_project(db: Session, payload: dict[str, Any], ctx: JobContext) -> dict[str, Any]:
    project = db.get(DesignProject, uuid.UUID(str(payload["project_id"])))
    if project is None:
        raise PermanentJobError("project not found")
    existing = db.execute(
        select(DesignDocumentVersion).where(
            DesignDocumentVersion.project_id == project.id,
            DesignDocumentVersion.generation["job_id"].astext == ctx.job_id,
        )
    ).scalar_one_or_none()
    if existing is not None:
        return {"project_id": str(project.id), "document_version": existing.version}

    brief = db.get(DesignBrief, project.brief_id)
    brand = db.get(Brand, project.brand_id)
    if brief is None or brand is None:
        raise PermanentJobError("brief or brand missing")
    seed = zlib.crc32(f"{project.id}:{ctx.job_id}".encode())
    document, log = compose(brief.brief, brand_name=brand.name, document_id=uuid.uuid4(), seed=seed)
    version = (
        db.execute(
            select(func.coalesce(func.max(DesignDocumentVersion.version), 0)).where(
                DesignDocumentVersion.project_id == project.id
            )
        ).scalar_one()
    ) + 1
    db.add(
        DesignDocumentVersion(
            workspace_id=project.workspace_id,
            project_id=project.id,
            version=version,
            document=document,
            generation={
                **log,
                "job_id": ctx.job_id,
                "brief_id": str(brief.id),
                "inputs": {"message": brief.brief["message"], "format": project.format},
            },
        )
    )
    project.status = "ready"
    return {"project_id": str(project.id), "document_version": version, "seed": seed}
