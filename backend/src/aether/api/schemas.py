"""API response contracts (exported to OpenAPI -> docs/contracts/openapi.json)."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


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


class JobCreate(BaseModel):
    kind: Literal["system.ping"] = "system.ping"
    payload: dict[str, Any] = Field(default_factory=dict)


class JobOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    kind: str
    status: str
    attempts: int
    max_attempts: int
    result: dict[str, Any] | None
    last_error: str | None
    created_at: datetime
    finished_at: datetime | None


class AssetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    sha256: str
    size_bytes: int
    content_type: str
    original_filename: str | None
    source: str
    verified_at: datetime | None
    created_at: datetime
    verify_job_id: uuid.UUID | None = None
