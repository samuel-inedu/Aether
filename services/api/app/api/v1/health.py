from __future__ import annotations

from datetime import UTC, datetime, timedelta
from typing import Literal

from fastapi import APIRouter, Response, status
from pydantic import BaseModel
from sqlalchemy import func, select, text

from app import __version__
from app.api.deps import AppSettings, DbSession, Storage
from app.core.models import WorkerHeartbeat

router = APIRouter(tags=["system"])


class Health(BaseModel):
    status: Literal["ok"]
    service: str
    version: str


class CheckResult(BaseModel):
    ok: bool
    detail: str | None = None


class Readiness(BaseModel):
    status: Literal["ready", "degraded"]
    version: str
    checks: dict[str, CheckResult]


@router.get("/health", response_model=Health)
def health() -> Health:
    """Liveness: process is up. No dependencies touched."""
    return Health(status="ok", service="aether-api", version=__version__)


@router.get("/health/ready", response_model=Readiness)
def ready(db: DbSession, storage: Storage, settings: AppSettings, response: Response) -> Readiness:
    """Readiness: database, pgvector, migrations, storage and worker heartbeat."""
    checks: dict[str, CheckResult] = {}
    try:
        db.execute(text("SELECT 1"))
        checks["database"] = CheckResult(ok=True)
        ver = db.execute(
            text("SELECT extversion FROM pg_extension WHERE extname = 'vector'")
        ).scalar_one_or_none()
        checks["pgvector"] = CheckResult(ok=ver is not None, detail=ver or "extension missing")
        rev = db.execute(text("SELECT version_num FROM alembic_version")).scalar_one_or_none()
        checks["migrations"] = CheckResult(ok=rev is not None, detail=rev)
        cutoff = datetime.now(UTC) - timedelta(seconds=settings.worker_heartbeat_stale_s)
        live = db.execute(
            select(func.count()).where(WorkerHeartbeat.last_seen_at >= cutoff)
        ).scalar_one()
        checks["worker"] = CheckResult(ok=live > 0, detail=f"{live} live worker(s)")
    except Exception as exc:  # surface as degraded, never 500
        db.rollback()
        checks.setdefault("database", CheckResult(ok=False, detail=type(exc).__name__))
    renderer = settings.renderer_cli.is_file() and settings.fonts_dir.is_dir()
    checks["renderer"] = CheckResult(ok=renderer, detail=None if renderer else "run `make setup`")
    try:
        storage.healthcheck()
        checks["storage"] = CheckResult(ok=True)
    except Exception as exc:
        checks["storage"] = CheckResult(ok=False, detail=type(exc).__name__)

    all_ok = all(c.ok for c in checks.values())
    if not all_ok:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return Readiness(status="ready" if all_ok else "degraded", version=__version__, checks=checks)
