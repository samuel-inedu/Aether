"""FastAPI application factory. Run: `uv run aether-api`."""

from __future__ import annotations

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import Engine

from aether import __version__
from aether.api.routes import assets, health, jobs
from aether.config import Settings, get_settings
from aether.db.session import get_engine, get_sessionmaker
from aether.storage import AssetStorage, LocalFileStorage


def create_app(
    settings: Settings | None = None,
    engine: Engine | None = None,
    storage: AssetStorage | None = None,
) -> FastAPI:
    settings = settings or get_settings()
    app = FastAPI(title="AETHER API", version=__version__)
    app.state.settings = settings
    app.state.sessionmaker = get_sessionmaker(engine or get_engine(settings.database_url))
    app.state.storage = storage or LocalFileStorage(settings.storage_root)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["GET", "POST"],
        allow_headers=["*"],
    )
    app.include_router(health.router)
    app.include_router(jobs.router)
    app.include_router(assets.router)
    return app


def run() -> None:
    s = get_settings()
    uvicorn.run("aether.api.main:create_app", factory=True, host=s.api_host, port=s.api_port)
