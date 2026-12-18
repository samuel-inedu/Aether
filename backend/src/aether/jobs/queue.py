"""PostgreSQL-backed job queue (ADR-0004): FOR UPDATE SKIP LOCKED claiming, leases so crashed
workers' jobs are reclaimed, bounded retries with exponential backoff."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from aether.db.models import Job, JobStatus


def enqueue(
    session: Session, kind: str, payload: dict[str, Any] | None = None, *, max_attempts: int = 3
) -> Job:
    job = Job(kind=kind, payload=payload or {}, max_attempts=max_attempts, status=JobStatus.QUEUED)
    session.add(job)
    session.flush()
    return job


def claim_next(session: Session, worker_id: str, *, lease_s: int) -> Job | None:
    """Claim one runnable job. Caller must commit to release the row lock."""
    now = datetime.now(UTC)
    stmt = (
        select(Job)
        .where(
            or_(
                (Job.status == JobStatus.QUEUED) & (Job.run_after <= now),
                # lease expired: a worker died mid-job
                (Job.status == JobStatus.RUNNING) & (Job.locked_until < now),
            )
        )
        .order_by(Job.run_after, Job.created_at)
        .limit(1)
        .with_for_update(skip_locked=True)
    )
    job = session.execute(stmt).scalar_one_or_none()
    if job is None:
        return None
    job.status = JobStatus.RUNNING
    job.attempts += 1
    job.locked_by = worker_id
    job.locked_until = now + timedelta(seconds=lease_s)
    session.flush()
    return job


def mark_succeeded(session: Session, job: Job, result: dict[str, Any] | None) -> None:
    job.status = JobStatus.SUCCEEDED
    job.result = result
    job.last_error = None
    job.locked_by = None
    job.locked_until = None
    job.finished_at = datetime.now(UTC)


def mark_failed(session: Session, job: Job, error: str) -> None:
    job.last_error = error[:4000]
    job.locked_by = None
    job.locked_until = None
    if job.attempts >= job.max_attempts:
        job.status = JobStatus.FAILED
        job.finished_at = datetime.now(UTC)
    else:
        job.status = JobStatus.QUEUED
        job.run_after = datetime.now(UTC) + timedelta(seconds=min(2**job.attempts, 300))


def get_job(session: Session, job_id: uuid.UUID) -> Job | None:
    return session.get(Job, job_id)
