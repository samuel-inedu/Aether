from __future__ import annotations

import uuid
from collections.abc import Iterator
from datetime import datetime

from fastapi import APIRouter, UploadFile, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from app.api.deps import AppSettings, CurrentUser, DbSession, Storage
from app.core import jobs
from app.core.errors import ApiError, not_found
from app.core.models import Asset
from app.core.storage import StorageError
from app.modules.workspaces.service import is_member, require_member

router = APIRouter(tags=["assets"])

# Declared type must match the file signature (magic bytes), not just the client's claim (§17.2).
SIGNATURES: dict[str, tuple[bytes, ...]] = {
    "image/png": (b"\x89PNG\r\n\x1a\n",),
    "image/jpeg": (b"\xff\xd8\xff",),
    "image/webp": (b"RIFF",),
}


class AssetOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    sha256: str
    size_bytes: int
    content_type: str
    original_filename: str | None
    source: str
    verified_at: datetime | None
    created_at: datetime
    verify_job_id: uuid.UUID | None = None


def _out(a: Asset, verify_job_id: uuid.UUID | None = None) -> AssetOut:
    return AssetOut(
        id=a.id,
        workspace_id=a.workspace_id,
        sha256=a.sha256,
        size_bytes=a.size_bytes,
        content_type=a.content_type,
        original_filename=a.original_filename,
        source=a.source,
        verified_at=a.verified_at,
        created_at=a.created_at,
        verify_job_id=verify_job_id,
    )


@router.post(
    "/workspaces/{workspace_id}/assets",
    response_model=AssetOut,
    status_code=status.HTTP_201_CREATED,
)
def upload_asset(
    workspace_id: uuid.UUID,
    file: UploadFile,
    user: CurrentUser,
    db: DbSession,
    storage: Storage,
    settings: AppSettings,
) -> AssetOut:
    require_member(db, user.id, workspace_id)
    content_type = file.content_type or "application/octet-stream"
    sigs = SIGNATURES.get(content_type)
    if sigs is None:
        raise ApiError(415, f"unsupported type {content_type}")
    head = file.file.read(16)
    file.file.seek(0)
    if not any(head.startswith(s) for s in sigs) or (
        content_type == "image/webp" and head[8:12] != b"WEBP"
    ):
        raise ApiError(415, "file content does not match its declared type")
    try:
        obj = storage.put(file.file, max_bytes=settings.max_upload_bytes)
    except StorageError as exc:
        raise ApiError(413, str(exc)) from exc
    asset = Asset(
        workspace_id=workspace_id,
        storage_key=obj.key,
        sha256=obj.sha256,
        size_bytes=obj.size_bytes,
        content_type=content_type,
        original_filename=(file.filename or None),
        source="user_upload",
    )
    db.add(asset)
    db.flush()
    job = jobs.enqueue(db, "asset.verify", {"asset_id": str(asset.id)}, workspace_id=workspace_id)
    db.commit()
    return _out(asset, job.id)


def _asset_for_user(db: DbSession, user_id: uuid.UUID, asset_id: uuid.UUID) -> Asset:
    asset = db.get(Asset, asset_id)
    if asset is None or not is_member(db, user_id, asset.workspace_id):
        raise not_found("asset")
    return asset


@router.get("/assets/{asset_id}", response_model=AssetOut)
def get_asset(asset_id: uuid.UUID, user: CurrentUser, db: DbSession) -> AssetOut:
    return _out(_asset_for_user(db, user.id, asset_id))


@router.get("/assets/{asset_id}/content")
def get_asset_content(
    asset_id: uuid.UUID, user: CurrentUser, db: DbSession, storage: Storage
) -> StreamingResponse:
    asset = _asset_for_user(db, user.id, asset_id)
    try:
        fh = storage.open(asset.storage_key)
    except StorageError as exc:
        raise not_found("asset content") from exc

    def stream() -> Iterator[bytes]:
        with fh:
            while chunk := fh.read(64 * 1024):
                yield chunk

    return StreamingResponse(
        stream(),
        media_type=asset.content_type,
        headers={"X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox"},
    )
