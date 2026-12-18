from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from fastapi import APIRouter
from pydantic import BaseModel

from app.api.deps import CurrentUser, DbSession
from app.core import jobs
from app.core.errors import not_found
from app.core.models import Job
from app.modules.workspaces.service import is_member

router = APIRouter(prefix="/jobs", tags=["jobs"])


class JobOut(BaseModel):
    """Mirrors packages/contracts/schemas/job.schema.json (checked by test_contracts)."""

    id: uuid.UUID
    kind: str
    status: str
    attempts: int
    max_attempts: int
    result: dict[str, Any] | None
    last_error: str | None
    created_at: datetime
    finished_at: datetime | None


def job_out(job: Job) -> JobOut:
    return JobOut(
        id=job.id,
        kind=job.kind,
        status=job.status.value,
        attempts=job.attempts,
        max_attempts=job.max_attempts,
        result=job.result,
        last_error=job.last_error,
        created_at=job.created_at,
        finished_at=job.finished_at,
    )


@router.get("/{job_id}", response_model=JobOut)
def get_job(job_id: uuid.UUID, user: CurrentUser, db: DbSession) -> JobOut:
    job = jobs.get_job(db, job_id)
    # System jobs (workspace_id NULL) and other tenants' jobs are invisible.
    if job is None or not is_member(db, user.id, job.workspace_id):
        raise not_found("job")
    return job_out(job)
