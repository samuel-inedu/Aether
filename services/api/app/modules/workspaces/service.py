"""Tenant boundary. Every workspace-scoped read/write goes through require_member()."""

from __future__ import annotations

import uuid
from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import not_found
from app.modules.workspaces.models import Workspace, WorkspaceMember


def create(db: Session, user_id: uuid.UUID, name: str) -> Workspace:
    ws = Workspace(name=name.strip())
    db.add(ws)
    db.flush()
    db.add(WorkspaceMember(workspace_id=ws.id, user_id=user_id, role="owner"))
    db.flush()
    return ws


def is_member(db: Session, user_id: uuid.UUID, workspace_id: uuid.UUID | None) -> bool:
    if workspace_id is None:
        return False
    return (
        db.execute(
            select(WorkspaceMember.user_id).where(
                WorkspaceMember.workspace_id == workspace_id, WorkspaceMember.user_id == user_id
            )
        ).scalar_one_or_none()
        is not None
    )


def require_member(db: Session, user_id: uuid.UUID, workspace_id: uuid.UUID | None) -> None:
    if not is_member(db, user_id, workspace_id):
        raise not_found("workspace")


def get_for_user(db: Session, user_id: uuid.UUID, workspace_id: uuid.UUID) -> Workspace:
    require_member(db, user_id, workspace_id)
    ws = db.get(Workspace, workspace_id)
    if ws is None:
        raise not_found("workspace")
    return ws


def list_for_user(db: Session, user_id: uuid.UUID, limit: int, offset: int) -> Sequence[Workspace]:
    return (
        db.execute(
            select(Workspace)
            .join(WorkspaceMember, WorkspaceMember.workspace_id == Workspace.id)
            .where(WorkspaceMember.user_id == user_id)
            .order_by(Workspace.created_at, Workspace.id)
            .limit(limit)
            .offset(offset)
        )
        .scalars()
        .all()
    )
