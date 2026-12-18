from __future__ import annotations

import threading
from datetime import UTC, datetime, timedelta

from sqlalchemy import Engine, select, update
from sqlalchemy.orm import Session

from app.core import jobs as queue
from app.core.config import Settings
from app.core.db import session_scope
from app.core.models import Job, JobStatus, WorkerHeartbeat
from app.core.storage import LocalFileStorage
from workers.worker import Worker


def _worker(engine: Engine, storage: LocalFileStorage, settings: Settings) -> Worker:
    return Worker(engine, storage, settings)


def test_ping_job_succeeds(engine: Engine, storage: LocalFileStorage, settings: Settings) -> None:
    with session_scope(engine) as s:
        job_id = queue.enqueue(s, "system.ping", {"echo": "hi"}).id
    w = _worker(engine, storage, settings)
    assert w.run_once() is True
    assert w.run_once() is False
    with Session(engine) as s:
        job = s.get(Job, job_id)
        assert job is not None
        assert job.status == JobStatus.SUCCEEDED
        assert job.result == {"pong": True, "echo": "hi", "worker_id": w.worker_id}
        assert job.attempts == 1 and job.locked_by is None and job.finished_at is not None


def test_failure_retries_with_backoff_then_fails(
    engine: Engine, storage: LocalFileStorage, settings: Settings
) -> None:
    with session_scope(engine) as s:
        job_id = queue.enqueue(s, "system.ping", {"fail": True}, max_attempts=2).id
    w = _worker(engine, storage, settings)
    assert w.run_once()
    with Session(engine) as s:
        job = s.get(Job, job_id)
        assert job is not None
        assert job.status == JobStatus.QUEUED and job.attempts == 1
        assert job.run_after > datetime.now(UTC)
        assert "requested failure" in (job.last_error or "")
    assert not w.run_once()  # backoff: not yet runnable
    with session_scope(engine) as s:
        s.execute(update(Job).values(run_after=datetime.now(UTC) - timedelta(seconds=1)))
    assert w.run_once()
    with Session(engine) as s:
        job = s.get(Job, job_id)
        assert job is not None
        assert job.status == JobStatus.FAILED and job.attempts == 2


def test_unknown_kind_fails_permanently(
    engine: Engine, storage: LocalFileStorage, settings: Settings
) -> None:
    with session_scope(engine) as s:
        job_id = queue.enqueue(s, "does.not.exist", max_attempts=5).id
    _worker(engine, storage, settings).run_once()
    with Session(engine) as s:
        job = s.get(Job, job_id)
        assert job is not None
        assert job.status == JobStatus.FAILED and job.attempts == 5


def test_expired_lease_is_reclaimed(
    engine: Engine, storage: LocalFileStorage, settings: Settings
) -> None:
    with session_scope(engine) as s:
        job = queue.enqueue(s, "system.ping")
        claimed = queue.claim_next(s, "dead-worker", lease_s=60)
        assert claimed is not None and claimed.id == job.id
        job_id = job.id
    w = _worker(engine, storage, settings)
    assert not w.run_once()  # lease still valid
    with session_scope(engine) as s:
        s.execute(update(Job).values(locked_until=datetime.now(UTC) - timedelta(seconds=1)))
    assert w.run_once()
    with Session(engine) as s:
        j = s.get(Job, job_id)
        assert j is not None and j.status == JobStatus.SUCCEEDED and j.attempts == 2


def test_concurrent_claims_never_double_claim(engine: Engine) -> None:
    with session_scope(engine) as s:
        for _ in range(20):
            queue.enqueue(s, "system.ping")
    claimed: list[str] = []
    lock = threading.Lock()

    def claimer(name: str) -> None:
        while True:
            with session_scope(engine) as s:
                job = queue.claim_next(s, name, lease_s=60)
                if job is None:
                    return
                with lock:
                    claimed.append(str(job.id))

    threads = [threading.Thread(target=claimer, args=(f"w{i}",)) for i in range(4)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert len(claimed) == 20
    assert len(set(claimed)) == 20


def test_heartbeat_upserts(engine: Engine, storage: LocalFileStorage, settings: Settings) -> None:
    w = _worker(engine, storage, settings)
    w.heartbeat()
    w.processed = 3
    w.heartbeat()
    with Session(engine) as s:
        rows = s.execute(select(WorkerHeartbeat)).scalars().all()
        assert len(rows) == 1 and rows[0].jobs_processed == 3


def test_run_forever_stops_on_event(
    engine: Engine, storage: LocalFileStorage, settings: Settings
) -> None:
    with session_scope(engine) as s:
        job_id = queue.enqueue(s, "system.ping").id
    w = _worker(engine, storage, settings)
    t = threading.Thread(target=w.run_forever)
    t.start()
    deadline = datetime.now(UTC) + timedelta(seconds=10)
    while datetime.now(UTC) < deadline:
        with Session(engine) as s:
            j = s.get(Job, job_id)
            if j is not None and j.status == JobStatus.SUCCEEDED:
                break
    w.stop_event.set()
    t.join(timeout=5)
    assert not t.is_alive()
    with Session(engine) as s:
        j = s.get(Job, job_id)
        assert j is not None and j.status == JobStatus.SUCCEEDED


def test_idempotency_key_returns_same_job_and_rejects_mismatch(engine: Engine) -> None:
    import pytest  # noqa: PLC0415

    with session_scope(engine) as s:
        a = queue.enqueue(s, "system.ping", {"x": 1}, idempotency_key="k1")
        b = queue.enqueue(s, "system.ping", {"x": 1}, idempotency_key="k1")
        assert a.id == b.id
        with pytest.raises(queue.IdempotencyConflictError):
            queue.enqueue(s, "system.ping", {"x": 2}, idempotency_key="k1")
