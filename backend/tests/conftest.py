from __future__ import annotations

import os
from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine, text

from aether.api.main import create_app
from aether.config import Settings
from aether.storage import LocalFileStorage

BACKEND = Path(__file__).resolve().parents[1]
TEST_DB_URL = os.environ.get(
    "AETHER_TEST_DATABASE_URL", "postgresql+psycopg://aether:aether@localhost:5432/aether_test"
)


def alembic_config(url: str) -> Config:
    cfg = Config(str(BACKEND / "alembic.ini"))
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
    with eng.begin() as conn:
        conn.execute(text("TRUNCATE jobs, assets, workspaces, worker_heartbeats CASCADE"))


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
