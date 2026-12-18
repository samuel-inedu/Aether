from __future__ import annotations

import uuid
from collections.abc import Sequence
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.errors import ApiError, not_found
from app.modules.brands.models import Brand, BrandProfileVersion
from app.modules.workspaces.service import is_member, require_member
from engines.brand_intelligence.profile import FontNotAvailableError, build_profile


def create(
    db: Session,
    user_id: uuid.UUID,
    workspace_id: uuid.UUID,
    name: str,
    visual_identity: dict[str, Any] | None,
) -> Brand:
    require_member(db, user_id, workspace_id)
    brand = Brand(workspace_id=workspace_id, name=name.strip())
    db.add(brand)
    db.flush()
    if visual_identity is not None:
        save_profile(db, user_id, brand, name=brand.name, **visual_identity)
    return brand


def get_for_user(db: Session, user_id: uuid.UUID, brand_id: uuid.UUID) -> Brand:
    brand = db.get(Brand, brand_id)
    if brand is None or not is_member(db, user_id, brand.workspace_id):
        raise not_found("brand")
    return brand


def list_for_workspace(
    db: Session, user_id: uuid.UUID, workspace_id: uuid.UUID, limit: int, offset: int
) -> Sequence[Brand]:
    require_member(db, user_id, workspace_id)
    return (
        db.execute(
            select(Brand)
            .where(Brand.workspace_id == workspace_id)
            .order_by(Brand.created_at, Brand.id)
            .limit(limit)
            .offset(offset)
        )
        .scalars()
        .all()
    )


def latest_profile(db: Session, brand: Brand) -> BrandProfileVersion | None:
    return db.execute(
        select(BrandProfileVersion)
        .where(BrandProfileVersion.brand_id == brand.id)
        .order_by(BrandProfileVersion.version.desc())
        .limit(1)
    ).scalar_one_or_none()


def profile_version(db: Session, brand: Brand, version: int) -> BrandProfileVersion:
    row = db.execute(
        select(BrandProfileVersion).where(
            BrandProfileVersion.brand_id == brand.id, BrandProfileVersion.version == version
        )
    ).scalar_one_or_none()
    if row is None:
        raise not_found("profile version")
    return row


def list_versions(db: Session, brand: Brand) -> Sequence[BrandProfileVersion]:
    return (
        db.execute(
            select(BrandProfileVersion)
            .where(BrandProfileVersion.brand_id == brand.id)
            .order_by(BrandProfileVersion.version)
        )
        .scalars()
        .all()
    )


def save_profile(
    db: Session,
    user_id: uuid.UUID,
    brand: Brand,
    *,
    name: str | None = None,
    color_roles: dict[str, Any],
    typography: list[dict[str, Any]],
) -> BrandProfileVersion:
    """Append a new immutable version. The brand row is locked so concurrent edits serialise."""
    db.execute(select(Brand.id).where(Brand.id == brand.id).with_for_update())
    current = latest_profile(db, brand)
    next_version = (
        db.execute(
            select(func.coalesce(func.max(BrandProfileVersion.version), 0)).where(
                BrandProfileVersion.brand_id == brand.id
            )
        ).scalar_one()
    ) + 1
    try:
        profile = build_profile(
            brand_id=brand.id,
            version=next_version,
            name=name or brand.name,
            color_roles=color_roles,
            typography=typography,
            previous=current.profile if current else None,
        )
    except (FontNotAvailableError, ValueError) as exc:
        raise ApiError(422, str(exc)) from exc
    row = BrandProfileVersion(
        workspace_id=brand.workspace_id,
        brand_id=brand.id,
        version=next_version,
        profile=profile,
        created_by=user_id,
    )
    db.add(row)
    db.flush()
    return row
