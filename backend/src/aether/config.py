"""Typed runtime configuration, loaded from environment variables / .env."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="AETHER_", env_file=".env", env_file_encoding="utf-8", extra="ignore"
    )

    env: str = "development"
    database_url: str = "postgresql+psycopg://aether:aether@localhost:5432/aether"
    storage_root: Path = Path("./var/assets")
    max_upload_bytes: int = Field(default=25 * 1024 * 1024, gt=0)
    cors_origins: list[str] = ["http://localhost:3000"]
    api_host: str = "127.0.0.1"
    api_port: int = 8000
    worker_poll_interval_s: float = Field(default=1.0, gt=0)
    worker_heartbeat_stale_s: int = Field(default=30, gt=0)
    job_lease_s: int = Field(default=300, gt=0)


@lru_cache
def get_settings() -> Settings:
    return Settings()
