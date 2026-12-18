from __future__ import annotations

from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy.orm import Session

from aether.config import Settings
from aether.storage import AssetStorage


def get_db(request: Request) -> Iterator[Session]:
    session: Session = request.app.state.sessionmaker()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def get_storage(request: Request) -> AssetStorage:
    storage: AssetStorage = request.app.state.storage
    return storage


def get_app_settings(request: Request) -> Settings:
    settings: Settings = request.app.state.settings
    return settings


DbSession = Annotated[Session, Depends(get_db)]
Storage = Annotated[AssetStorage, Depends(get_storage)]
AppSettings = Annotated[Settings, Depends(get_app_settings)]
