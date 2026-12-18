"""FastAPI application factory. Run: `make api` (or `uv run aether-api`)."""

from __future__ import annotations

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import Engine

from app import __version__, models_registry  # noqa: F401  (registers all ORM models)
from app.api.v1 import health
from app.api.v1.router import router as v1
from app.core import errors
from app.core.config import Settings, get_settings
from app.core.db import get_engine, get_sessionmaker
from app.core.storage import AssetStorage, LocalFileStorage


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
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH"],
        allow_headers=["*"],
    )
    errors.install(app)
    app.include_router(health.router)
    app.include_router(v1)
    return app


def run() -> None:
    s = get_settings()
    uvicorn.run("app.main:create_app", factory=True, host=s.api_host, port=s.api_port)
