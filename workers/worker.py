"""Background worker process. Run: `make worker` (or `uv run aether-worker`)."""

from __future__ import annotations

import logging
import os
import signal
import socket
import threading
import time
import traceback
from datetime import UTC, datetime
from types import FrameType

from sqlalchemy import Engine
from sqlalchemy.dialects.postgresql import insert

from app import models_registry  # noqa: F401  (registers all ORM models)
from app.core import jobs as queue
from app.core.config import Settings, get_settings
from app.core.db import get_engine, session_scope
from app.core.models import WorkerHeartbeat
from app.core.storage import AssetStorage, LocalFileStorage
from workers.jobs.registry import (
    JobContext,
    PermanentJobError,
    UnknownJobKindError,
    get_handler,
    load_all_handlers,
)

log = logging.getLogger("aether.worker")


class Worker:
    def __init__(self, engine: Engine, storage: AssetStorage, settings: Settings) -> None:
        self.engine = engine
        self.settings = settings
        self.worker_id = f"{socket.gethostname()}:{os.getpid()}:{id(self):x}"
        self.storage = storage
        load_all_handlers()
        self.stop_event = threading.Event()
        self.processed = 0

    def heartbeat(self) -> None:
        with session_scope(self.engine) as s:
            stmt = insert(WorkerHeartbeat).values(
                worker_id=self.worker_id,
                last_seen_at=datetime.now(UTC),
                jobs_processed=self.processed,
            )
            s.execute(
                stmt.on_conflict_do_update(
                    index_elements=[WorkerHeartbeat.worker_id],
                    set_={
                        "last_seen_at": stmt.excluded.last_seen_at,
                        "jobs_processed": stmt.excluded.jobs_processed,
                    },
                )
            )

    def run_once(self) -> bool:
        """Claim and execute at most one job. Returns True if a job was processed."""
        with session_scope(self.engine) as s:
            job = queue.claim_next(s, self.worker_id, lease_s=self.settings.job_lease_s)
            if job is None:
                return False
            job_id, kind, payload = job.id, job.kind, dict(job.payload)
        # Claim is committed; run the handler in its own transaction.
        log.info("running job %s kind=%s", job_id, kind)
        try:
            with session_scope(self.engine) as s:
                ctx = JobContext(storage=self.storage, worker_id=self.worker_id, job_id=str(job_id))
                result = get_handler(kind)(s, payload, ctx)
                job = queue.get_job(s, job_id)
                if job is None:
                    raise RuntimeError(f"job {job_id} vanished")
                queue.mark_succeeded(s, job, result)
        except Exception as exc:
            permanent = isinstance(exc, PermanentJobError | UnknownJobKindError)
            log.warning("job %s failed (permanent=%s): %s", job_id, permanent, exc)
            with session_scope(self.engine) as s:
                job = queue.get_job(s, job_id)
                if job is None:
                    raise RuntimeError(f"job {job_id} vanished") from exc
                if permanent:
                    job.attempts = job.max_attempts
                queue.mark_failed(s, job, "".join(traceback.format_exception_only(exc)).strip())
        self.processed += 1
        return True

    def run_forever(self) -> None:
        log.info("worker %s started", self.worker_id)
        last_beat = 0.0
        while not self.stop_event.is_set():
            if time.monotonic() - last_beat > 5:
                self.heartbeat()
                last_beat = time.monotonic()
            try:
                did_work = self.run_once()
            except Exception:
                log.exception("worker loop error")
                did_work = False
            if not did_work:
                self.stop_event.wait(self.settings.worker_poll_interval_s)
        log.info("worker %s stopped", self.worker_id)


def run() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    settings = get_settings()
    worker = Worker(get_engine(), LocalFileStorage(settings.storage_root), settings)

    def _stop(signum: int, _frame: FrameType | None) -> None:
        log.info("signal %s received, finishing current job", signum)
        worker.stop_event.set()

    signal.signal(signal.SIGTERM, _stop)
    signal.signal(signal.SIGINT, _stop)
    worker.run_forever()


if __name__ == "__main__":
    run()
