from __future__ import annotations

import uuid
from collections.abc import Iterator

from fastapi import APIRouter, HTTPException, UploadFile, status
from fastapi.responses import StreamingResponse

from aether.api.deps import AppSettings, DbSession, Storage
from aether.api.schemas import AssetOut
from aether.db.models import Asset
from aether.jobs import queue
from aether.storage import StorageError

router = APIRouter(prefix="/api/v1/assets", tags=["assets"])

ALLOWED_TYPES = {"image/png", "image/jpeg", "image/webp", "image/svg+xml", "application/pdf"}


@router.post("", response_model=AssetOut, status_code=status.HTTP_201_CREATED)
def upload_asset(
    file: UploadFile, db: DbSession, storage: Storage, settings: AppSettings
) -> AssetOut:
    content_type = file.content_type or "application/octet-stream"
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, f"unsupported type {content_type}"
        )
    try:
        obj = storage.put(file.file, max_bytes=settings.max_upload_bytes)
    except StorageError as exc:
        raise HTTPException(status.HTTP_413_CONTENT_TOO_LARGE, str(exc)) from exc
    asset = Asset(
        storage_key=obj.key,
        sha256=obj.sha256,
        size_bytes=obj.size_bytes,
        content_type=content_type,
        original_filename=(file.filename or None),
        source="user_upload",
    )
    db.add(asset)
    db.flush()
    job = queue.enqueue(db, "asset.verify", {"asset_id": str(asset.id)})
    db.commit()
    out = AssetOut.model_validate(asset)
    out.verify_job_id = job.id
    return out


@router.get("/{asset_id}", response_model=AssetOut)
def get_asset(asset_id: uuid.UUID, db: DbSession) -> AssetOut:
    asset = db.get(Asset, asset_id)
    if asset is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "asset not found")
    return AssetOut.model_validate(asset)


@router.get("/{asset_id}/content")
def get_asset_content(asset_id: uuid.UUID, db: DbSession, storage: Storage) -> StreamingResponse:
    asset = db.get(Asset, asset_id)
    if asset is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "asset not found")
    try:
        fh = storage.open(asset.storage_key)
    except StorageError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "asset content missing") from exc

    def stream() -> Iterator[bytes]:
        with fh:
            while chunk := fh.read(64 * 1024):
                yield chunk

    return StreamingResponse(
        stream(),
        media_type=asset.content_type,
        headers={"X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox"},
    )
