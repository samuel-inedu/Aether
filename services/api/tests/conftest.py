from __future__ import annotations

import os
import uuid
from collections.abc import Callable, Iterator
from pathlib import Path
from typing import Any

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine, text

from app.core.config import Settings
from app.core.storage import LocalFileStorage
from app.main import create_app
from app.models_registry import metadata
from workers.worker import Worker

API_DIR = Path(__file__).resolve().parents[1]
TEST_DB_URL = os.environ.get(
    "AETHER_TEST_DATABASE_URL", "postgresql+psycopg://aether:aether@localhost:5432/aether_test"
)


def alembic_config(url: str) -> Config:
    cfg = Config(str(API_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(API_DIR / "migrations"))
    cfg.attributes["database_url"] = url
    return cfg


@pytest.fixture(scope="session")
def engine() -> Iterator[Engine]:
    cfg = alembic_config(TEST_DB_URL)
    command.downgrade(cfg, "base")
    command.upgrade(cfg, "head")
    eng = create_engine(TEST_DB_URL)
    yield eng
    eng.dispose()


@pytest.fixture(autouse=True)
def _clean_db(request: pytest.FixtureRequest) -> None:
    if "engine" not in request.fixturenames:
        return
    eng: Engine = request.getfixturevalue("engine")
    tables = ", ".join(t.name for t in metadata.sorted_tables)
    with eng.begin() as conn:
        conn.execute(text(f"TRUNCATE {tables} CASCADE"))


@pytest.fixture
def storage(tmp_path: Path) -> LocalFileStorage:
    return LocalFileStorage(tmp_path / "assets")


@pytest.fixture
def settings(tmp_path: Path) -> Settings:
    return Settings(
        database_url=TEST_DB_URL,
        storage_root=tmp_path / "assets",
        max_upload_bytes=1024,
        worker_poll_interval_s=0.05,
    )


@pytest.fixture
def client(engine: Engine, storage: LocalFileStorage, settings: Settings) -> Iterator[TestClient]:
    app = create_app(settings=settings, engine=engine, storage=storage)
    with TestClient(app) as c:
        yield c


@pytest.fixture
def worker(engine: Engine, storage: LocalFileStorage, settings: Settings) -> Worker:
    return Worker(engine, storage, settings)


AuthHeaders = dict[str, str]


@pytest.fixture
def make_user(client: TestClient) -> Callable[[], AuthHeaders]:
    def _make() -> AuthHeaders:
        email = f"user-{uuid.uuid4().hex[:8]}@example.test"
        r = client.post("/api/v1/auth/register", json={"email": email, "password": "correct horse"})
        assert r.status_code == 201, r.text
        r = client.post("/api/v1/auth/login", json={"email": email, "password": "correct horse"})
        assert r.status_code == 200, r.text
        client.cookies.clear()  # tests authenticate explicitly with bearer tokens
        return {"Authorization": f"Bearer {r.json()['token']}"}

    return _make


VISUAL_IDENTITY: dict[str, Any] = {
    "color_roles": {
        "primary": "#3E6B5C",
        "background": "#F7F3EE",
        "text": "#1E2622",
        "accents": ["#C9B8A6"],
    },
    "typography": [
        {"role": "display", "family": "Fraunces", "weight": 700},
        {"role": "body", "family": "Inter", "weight": 400},
    ],
}


@pytest.fixture
def brand_setup(
    client: TestClient, make_user: Callable[[], AuthHeaders]
) -> Callable[[], tuple[AuthHeaders, str, str]]:
    """Create user + workspace + brand with profile v1.

    Returns (headers, workspace_id, brand_id)."""

    def _setup() -> tuple[AuthHeaders, str, str]:
        h = make_user()
        ws = client.post("/api/v1/workspaces", json={"name": "Studio"}, headers=h).json()
        brand = client.post(
            "/api/v1/brands",
            headers=h,
            json={
                "workspace_id": ws["id"],
                "name": "Lumen Skin",
                "visual_identity": VISUAL_IDENTITY,
            },
        )
        assert brand.status_code == 201, brand.text
        return h, ws["id"], brand.json()["id"]

    return _setup
