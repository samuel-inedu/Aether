from __future__ import annotations

import uuid
from collections.abc import Sequence
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import ApiError, not_found
from app.modules.brands import service as brands
from app.modules.brands.models import Brand
from app.modules.projects.models import DesignBrief, DesignDocumentVersion, DesignProject
from app.modules.workspaces.service import is_member
from engines.design_brief import build_brief


def create(db: Session, user_id: uuid.UUID, brand: Brand, request: dict[str, Any]) -> DesignProject:
    profile_row = brands.latest_profile(db, brand)
    if profile_row is None:
        raise ApiError(409, "brand has no profile yet: add colours and fonts first")
    try:
        brief = build_brief(profile_row.profile, request)
    except ValueError as exc:
        raise ApiError(422, str(exc)) from exc
    brief_row = DesignBrief(
        workspace_id=brand.workspace_id,
        brand_id=brand.id,
        profile_version=profile_row.version,
        brief=brief,
    )
    db.add(brief_row)
    db.flush()
    project = DesignProject(
        workspace_id=brand.workspace_id,
        brand_id=brand.id,
        brief_id=brief_row.id,
        task=brief["task"],
        format=brief["format"],
        status="draft",
    )
    db.add(project)
    db.flush()
    return project


def get_for_user(db: Session, user_id: uuid.UUID, project_id: uuid.UUID) -> DesignProject:
    project = db.get(DesignProject, project_id)
    if project is None or not is_member(db, user_id, project.workspace_id):
        raise not_found("design project")
    return project


def list_for_brand(db: Session, brand: Brand, limit: int, offset: int) -> Sequence[DesignProject]:
    return (
        db.execute(
            select(DesignProject)
            .where(DesignProject.brand_id == brand.id)
            .order_by(DesignProject.created_at.desc(), DesignProject.id)
            .limit(limit)
            .offset(offset)
        )
        .scalars()
        .all()
    )


def brief_of(db: Session, project: DesignProject) -> DesignBrief:
    brief = db.get(DesignBrief, project.brief_id)
    if brief is None:
        raise not_found("brief")
    return brief


def latest_document(db: Session, project: DesignProject) -> DesignDocumentVersion | None:
    return db.execute(
        select(DesignDocumentVersion)
        .where(DesignDocumentVersion.project_id == project.id)
        .order_by(DesignDocumentVersion.version.desc())
        .limit(1)
    ).scalar_one_or_none()
