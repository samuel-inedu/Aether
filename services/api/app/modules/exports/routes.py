from __future__ import annotations

import uuid
from collections.abc import Iterator
from datetime import datetime
from typing import Annotated, Literal

from fastapi import APIRouter, Header, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from app.api.deps import CurrentUser, DbSession, Storage
from app.api.v1.jobs import JobOut, job_out
from app.core import jobs
from app.core.errors import ApiError, not_found
from app.core.models import Asset
from app.core.storage import StorageError
from app.modules.exports.models import Export
from app.modules.projects import service as projects
from app.modules.workspaces.service import is_member

router = APIRouter(tags=["exports"])


class ExportCreate(BaseModel):
    format: Literal["png", "svg", "json"] = "png"


class ExportOut(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    document_version: int
    format: str
    status: str
    job: JobOut | None
    download_url: str | None
    created_at: datetime


def _out(db: DbSession, e: Export) -> ExportOut:
    job = jobs.get_job(db, e.job_id) if e.job_id else None
    return ExportOut(
        id=e.id,
        project_id=e.project_id,
        document_version=e.document_version,
        format=e.format,
        status=e.status,
        job=job_out(job) if job else None,
        created_at=e.created_at,
        download_url=f"/api/v1/exports/{e.id}/download" if e.asset_id else None,
    )


@router.post(
    "/design-projects/{project_id}/export",
    response_model=ExportOut,
    status_code=status.HTTP_202_ACCEPTED,
)
def create_export(
    project_id: uuid.UUID,
    body: ExportCreate,
    user: CurrentUser,
    db: DbSession,
    idempotency_key: Annotated[str | None, Header(max_length=200)] = None,
) -> ExportOut:
    project = projects.get_for_user(db, user.id, project_id)
    doc = projects.latest_document(db, project)
    if doc is None:
        raise ApiError(409, "project has no design yet: generate it first")
    export = Export(
        workspace_id=project.workspace_id,
        project_id=project.id,
        document_version=doc.version,
        format=body.format,
    )
    db.add(export)
    db.flush()
    try:
        job = jobs.enqueue(
            db,
            "design.export",
            {"export_id": str(export.id)},
            workspace_id=project.workspace_id,
            idempotency_key=idempotency_key,
        )
    except jobs.IdempotencyConflictError as exc:
        raise ApiError(409, "idempotency key reused for a different request") from exc
    if job.payload["export_id"] != str(export.id):  # pragma: no cover - guarded by conflict check
        raise ApiError(409, "idempotency key reused")
    export.job_id = job.id
    db.commit()
    return _out(db, export)


def _export_for_user(db: DbSession, user_id: uuid.UUID, export_id: uuid.UUID) -> Export:
    e = db.get(Export, export_id)
    if e is None or not is_member(db, user_id, e.workspace_id):
        raise not_found("export")
    return e


@router.get("/exports/{export_id}", response_model=ExportOut)
def get_export(export_id: uuid.UUID, user: CurrentUser, db: DbSession) -> ExportOut:
    return _out(db, _export_for_user(db, user.id, export_id))


@router.get("/exports/{export_id}/download")
def download_export(
    export_id: uuid.UUID, user: CurrentUser, db: DbSession, storage: Storage
) -> StreamingResponse:
    e = _export_for_user(db, user.id, export_id)
    asset = db.get(Asset, e.asset_id) if e.asset_id else None
    if asset is None:
        raise ApiError(409, "export is not ready")
    try:
        fh = storage.open(asset.storage_key)
    except StorageError as exc:
        raise not_found("export content") from exc

    def stream() -> Iterator[bytes]:
        with fh:
            while chunk := fh.read(64 * 1024):
                yield chunk

    return StreamingResponse(
        stream(),
        media_type=asset.content_type,
        headers={
            "Content-Disposition": f'attachment; filename="{asset.original_filename}"',
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "sandbox",
        },
    )
