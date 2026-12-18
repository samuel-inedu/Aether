"""Typed runtime configuration, loaded from environment variables / .env (prefix AETHER_)."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

REPO_ROOT = Path(__file__).resolve().parents[4]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="AETHER_", env_file=".env", env_file_encoding="utf-8", extra="ignore"
    )

    env: str = "development"
    database_url: str = "postgresql+psycopg://aether:aether@localhost:5432/aether"
    storage_root: Path = REPO_ROOT / "data" / "assets"
    max_upload_bytes: int = Field(default=25 * 1024 * 1024, gt=0)
    cors_origins: list[str] = ["http://localhost:3000"]
    api_host: str = "127.0.0.1"
    api_port: int = 8000
    worker_poll_interval_s: float = Field(default=1.0, gt=0)
    worker_heartbeat_stale_s: int = Field(default=30, gt=0)
    job_lease_s: int = Field(default=300, gt=0)
    session_ttl_hours: int = Field(default=24 * 14, gt=0)
    session_cookie_name: str = "aether_session"
    session_cookie_secure: bool = False  # set true behind HTTPS
    # Single shared renderer (ADR-0017): the worker shells out to the Node export CLI.
    node_bin: str = "node"
    renderer_cli: Path = REPO_ROOT / "packages" / "design-schema" / "dist" / "render.mjs"
    fonts_dir: Path = REPO_ROOT / "packages" / "design-schema" / "fonts"
    render_timeout_s: int = Field(default=60, gt=0)


@lru_cache
def get_settings() -> Settings:
    return Settings()
