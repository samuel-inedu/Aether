"""Job handler registry. Handlers are plain functions: (session, payload, ctx) -> result.
Modules register their own handlers; load_all_handlers() imports them for the worker."""

from __future__ import annotations

import uuid
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any

from sqlalchemy.orm import Session

from app.core.models import Asset
from app.core.storage import AssetStorage


@dataclass(frozen=True)
class JobContext:
    storage: AssetStorage
    worker_id: str
    job_id: str = ""


Handler = Callable[[Session, dict[str, Any], JobContext], dict[str, Any] | None]
_HANDLERS: dict[str, Handler] = {}


class UnknownJobKindError(Exception):
    pass


class PermanentJobError(Exception):
    """Raise from a handler when retrying cannot help."""


def register(kind: str) -> Callable[[Handler], Handler]:
    def deco(fn: Handler) -> Handler:
        if kind in _HANDLERS:
            raise ValueError(f"duplicate job handler for {kind!r}")
        _HANDLERS[kind] = fn
        return fn

    return deco


def get_handler(kind: str) -> Handler:
    try:
        return _HANDLERS[kind]
    except KeyError:
        raise UnknownJobKindError(kind) from None


def registered_kinds() -> list[str]:
    return sorted(_HANDLERS)


# --- Milestone 1 handlers -------------------------------------------------------------------


@register("system.ping")
def _ping(session: Session, payload: dict[str, Any], ctx: JobContext) -> dict[str, Any]:
    if payload.get("fail"):
        raise RuntimeError("requested failure")
    return {"pong": True, "echo": payload.get("echo"), "worker_id": ctx.worker_id}


@register("asset.verify")
def _verify_asset(session: Session, payload: dict[str, Any], ctx: JobContext) -> dict[str, Any]:
    asset = session.get(Asset, uuid.UUID(str(payload["asset_id"])))
    if asset is None:
        raise PermanentJobError(f"asset {payload['asset_id']} not found")
    ok = ctx.storage.verify(asset.storage_key, asset.sha256)
    if not ok:
        raise PermanentJobError("checksum mismatch")
    asset.verified_at = datetime.now(UTC)
    return {"asset_id": str(asset.id), "verified": True}


def load_all_handlers() -> None:
    """Import modules whose handlers self-register. Idempotent."""
    import app.modules.exports.handlers  # noqa: PLC0415
    import app.modules.generation.handlers  # noqa: F401, PLC0415
