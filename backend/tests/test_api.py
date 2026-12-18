from __future__ import annotations

import uuid

from fastapi.testclient import TestClient
from sqlalchemy import Engine

from aether.config import Settings
from aether.storage import LocalFileStorage
from aether.worker.main import Worker

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32


def test_health(client: TestClient) -> None:
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "service": "aether-api", "version": "0.1.0"}


def test_ready_degraded_without_worker(client: TestClient) -> None:
    r = client.get("/health/ready")
    assert r.status_code == 503
    body = r.json()
    assert body["status"] == "degraded"
    assert body["checks"]["database"]["ok"] is True
    assert body["checks"]["pgvector"]["ok"] is True
    assert body["checks"]["migrations"] == {"ok": True, "detail": "0001"}
    assert body["checks"]["storage"]["ok"] is True
    assert body["checks"]["worker"]["ok"] is False


def test_ready_when_worker_alive(
    client: TestClient, engine: Engine, storage: LocalFileStorage, settings: Settings
) -> None:
    Worker(engine, storage, settings).heartbeat()
    r = client.get("/health/ready")
    assert r.status_code == 200, r.json()
    assert r.json()["status"] == "ready"


def test_job_roundtrip_through_worker(
    client: TestClient, engine: Engine, storage: LocalFileStorage, settings: Settings
) -> None:
    r = client.post("/api/v1/jobs", json={"kind": "system.ping", "payload": {"echo": 42}})
    assert r.status_code == 202
    job_id = r.json()["id"]
    assert r.json()["status"] == "queued"
    Worker(engine, storage, settings).run_once()
    r = client.get(f"/api/v1/jobs/{job_id}")
    assert r.json()["status"] == "succeeded"
    assert r.json()["result"]["echo"] == 42


def test_job_kind_is_restricted(client: TestClient) -> None:
    r = client.post("/api/v1/jobs", json={"kind": "asset.verify", "payload": {}})
    assert r.status_code == 422


def test_job_404(client: TestClient) -> None:
    assert client.get(f"/api/v1/jobs/{uuid.uuid4()}").status_code == 404


def test_asset_upload_verify_download(
    client: TestClient, engine: Engine, storage: LocalFileStorage, settings: Settings
) -> None:
    r = client.post("/api/v1/assets", files={"file": ("logo.png", PNG, "image/png")})
    assert r.status_code == 201, r.text
    asset = r.json()
    assert asset["size_bytes"] == len(PNG) and asset["verified_at"] is None
    assert asset["source"] == "user_upload"

    Worker(engine, storage, settings).run_once()
    assert client.get(f"/api/v1/jobs/{asset['verify_job_id']}").json()["status"] == "succeeded"
    assert client.get(f"/api/v1/assets/{asset['id']}").json()["verified_at"] is not None

    r = client.get(f"/api/v1/assets/{asset['id']}/content")
    assert r.status_code == 200
    assert r.content == PNG
    assert r.headers["content-type"] == "image/png"
    assert r.headers["x-content-type-options"] == "nosniff"


def test_asset_rejects_type_and_size(client: TestClient) -> None:
    r = client.post("/api/v1/assets", files={"file": ("x.exe", b"MZ", "application/x-msdownload")})
    assert r.status_code == 415
    r = client.post("/api/v1/assets", files={"file": ("big.png", b"x" * 2048, "image/png")})
    assert r.status_code == 413


def test_tampered_asset_fails_verification(
    client: TestClient, engine: Engine, storage: LocalFileStorage, settings: Settings
) -> None:
    asset = client.post("/api/v1/assets", files={"file": ("a.png", PNG, "image/png")}).json()
    key = f"sha256/{asset['sha256'][:2]}/{asset['sha256'][2:4]}/{asset['sha256']}"
    (storage.root / key).write_bytes(b"tampered")
    Worker(engine, storage, settings).run_once()
    job = client.get(f"/api/v1/jobs/{asset['verify_job_id']}").json()
    assert job["status"] == "failed"
    assert "checksum mismatch" in job["last_error"]
