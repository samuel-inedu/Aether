#!/usr/bin/env python3
"""Seed a local demo account with the five fictional golden brands and one social post each.

    uv run python scripts/seed_demo.py            # uses AETHER_DATABASE_URL (default: aether)
    uv run python scripts/seed_demo.py --compose  # also run the compose jobs now (no worker needed)

Goes through the real HTTP API in-process (auth, tenancy and contract validation all apply).
Idempotent: re-running reuses the demo account and skips brands that already exist.
Local development only; the demo password is printed, never use it anywhere real.
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path
from typing import Any

from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.core.db import get_engine
from app.core.storage import LocalFileStorage
from app.main import create_app
from workers.worker import Worker

ROOT = Path(__file__).resolve().parents[1]
GOLDEN = sorted((ROOT / "data/fixtures/golden").glob("*.json"))
EMAIL = os.environ.get("AETHER_DEMO_EMAIL", "demo@aether.local")
PASSWORD = os.environ.get("AETHER_DEMO_PASSWORD", "aether-demo-only")


def _ok(r: Any, *codes: int) -> Any:
    if r.status_code not in codes:
        raise SystemExit(f"{r.request.method} {r.request.url} -> {r.status_code}: {r.text}")
    return r.json() if r.content else None


def main() -> int:
    if os.environ.get("AETHER_ENV", "development") == "production":
        print("refusing to seed demo data in production", file=sys.stderr)
        return 1
    settings = get_settings()
    engine = get_engine(settings.database_url)
    storage = LocalFileStorage(settings.storage_root)
    app = create_app(settings=settings, engine=engine, storage=storage)
    with TestClient(app) as c:
        r = c.post("/api/v1/auth/register", json={"email": EMAIL, "password": PASSWORD})
        _ok(r, 201, 409)
        token = _ok(c.post("/api/v1/auth/login", json={"email": EMAIL, "password": PASSWORD}), 200)[
            "token"
        ]
        c.cookies.clear()
        h = {"Authorization": f"Bearer {token}"}
        workspaces = _ok(c.get("/api/v1/workspaces", headers=h), 200)
        ws = next((w for w in workspaces if w["name"] == "Demo Studio"), None) or _ok(
            c.post("/api/v1/workspaces", json={"name": "Demo Studio"}, headers=h), 201
        )
        existing = {
            b["name"] for b in _ok(c.get(f"/api/v1/workspaces/{ws['id']}/brands", headers=h), 200)
        }
        for path in GOLDEN:
            fx = json.loads(path.read_text())
            if fx["name"] in existing:
                print(f"  = {fx['name']} (exists)")
                continue
            brand = _ok(
                c.post(
                    "/api/v1/brands",
                    headers=h,
                    json={
                        "workspace_id": ws["id"],
                        "name": fx["name"],
                        "visual_identity": fx["visual_identity"],
                    },
                ),
                201,
            )
            project = _ok(
                c.post(
                    f"/api/v1/brands/{brand['id']}/design-projects",
                    headers=h,
                    json=fx["sample_brief"],
                ),
                201,
            )
            _ok(c.post(f"/api/v1/design-projects/{project['id']}/generate", headers=h), 202)
            print(f"  + {fx['name']}: profile v1, post queued")
    if "--compose" in sys.argv:
        worker = Worker(engine, storage, settings)
        n = 0
        while worker.run_once():
            n += 1
        print(f"composed {n} job(s)")
    print(f"\nDemo login (local only): {EMAIL} / {PASSWORD}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
