from __future__ import annotations

from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from sqlalchemy import Engine, inspect, text

from app.models_registry import metadata
from tests.conftest import TEST_DB_URL, alembic_config


def test_pgvector_similarity_query(engine: Engine) -> None:
    with engine.begin() as conn:
        conn.execute(text("CREATE TEMP TABLE v (id int, e vector(3))"))
        conn.execute(text("INSERT INTO v VALUES (1,'[1,0,0]'),(2,'[0,1,0]'),(3,'[0.9,0.1,0]')"))
        rows = (
            conn.execute(text("SELECT id FROM v ORDER BY e <=> '[1,0,0]' LIMIT 2")).scalars().all()
        )
    assert rows == [1, 3]


def test_migrations_downgrade_and_upgrade_cleanly(engine: Engine) -> None:
    cfg = alembic_config(TEST_DB_URL)
    command.downgrade(cfg, "base")
    assert "jobs" not in inspect(engine).get_table_names()
    command.upgrade(cfg, "head")
    tables = set(inspect(engine).get_table_names())
    assert {
        "workspaces",
        "assets",
        "jobs",
        "worker_heartbeats",
        "users",
        "brands",
        "brand_profile_versions",
        "design_projects",
        "design_documents",
        "exports",
    } <= tables


def test_models_match_migrations(engine: Engine) -> None:
    """Autogenerate diff must be empty: ORM models and migrations stay in sync."""
    with engine.connect() as conn:
        diff = compare_metadata(MigrationContext.configure(conn), metadata)
    assert diff == []
