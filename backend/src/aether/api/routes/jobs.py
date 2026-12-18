from __future__ import annotations

import uuid

from fastapi import APIRouter, HTTPException, status

from aether.api.deps import DbSession
from aether.api.schemas import JobCreate, JobOut
from aether.jobs import queue

router = APIRouter(prefix="/api/v1/jobs", tags=["jobs"])


@router.post("", response_model=JobOut, status_code=status.HTTP_202_ACCEPTED)
def create_job(body: JobCreate, db: DbSession) -> JobOut:
    # Only diagnostic job kinds are publicly enqueueable; domain jobs are enqueued by services.
    job = queue.enqueue(db, body.kind, body.payload)
    db.commit()
    return JobOut.model_validate(job)


@router.get("/{job_id}", response_model=JobOut)
def get_job(job_id: uuid.UUID, db: DbSession) -> JobOut:
    job = queue.get_job(db, job_id)
    if job is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "job not found")
    return JobOut.model_validate(job)
