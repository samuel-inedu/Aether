from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Literal

from fastapi import APIRouter, status
from pydantic import BaseModel, Field

from app.api.deps import CurrentUser, DbSession, Page
from app.core.errors import not_found
from app.modules.brands import service
from app.modules.brands.models import Brand, BrandProfileVersion
from engines.brand_intelligence.profile import contrast_ratio, font_catalog, resolve_tokens

router = APIRouter(tags=["brands"])

Hex = Field(pattern=r"^#[0-9A-Fa-f]{6}$")


class ColorRolesIn(BaseModel):
    primary: str = Hex
    secondary: str | None = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")
    accents: list[str] = Field(default_factory=list, max_length=4)
    neutrals: list[str] = Field(default_factory=list, max_length=4)
    background: str = Hex
    text: str = Hex


class TypographyIn(BaseModel):
    role: Literal["display", "body"]
    family: str = Field(min_length=1, max_length=100)
    weight: Literal[400, 700]


class VisualIdentityIn(BaseModel):
    color_roles: ColorRolesIn
    typography: list[TypographyIn] = Field(min_length=1, max_length=2)


class BrandCreate(BaseModel):
    workspace_id: uuid.UUID
    name: str = Field(min_length=1, max_length=200)
    visual_identity: VisualIdentityIn | None = None


class ProfilePatch(BaseModel):
    """User corrections. Produces a new immutable profile version."""

    name: str | None = Field(default=None, min_length=1, max_length=200)
    visual_identity: VisualIdentityIn


class BrandOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    name: str
    created_at: datetime
    profile_version: int | None


class ProfileOut(BaseModel):
    brand_id: uuid.UUID
    version: int
    created_at: datetime
    profile: dict[str, Any]
    tokens: dict[str, Any]
    warnings: list[str]


class FontOut(BaseModel):
    family: str
    weights: list[int]
    licence: str


def _brand_out(db: DbSession, b: Brand) -> BrandOut:
    latest = service.latest_profile(db, b)
    return BrandOut(
        id=b.id,
        workspace_id=b.workspace_id,
        name=b.name,
        created_at=b.created_at,
        profile_version=latest.version if latest else None,
    )


def _profile_out(row: BrandProfileVersion) -> ProfileOut:
    roles = row.profile["visual_identity"]["color_roles"]
    warnings = []
    ratio = contrast_ratio(roles["text"], roles["background"])
    if ratio < 4.5:
        warnings.append(f"text/background contrast is {ratio:.2f}:1 (WCAG AA needs 4.5:1)")
    return ProfileOut(
        brand_id=row.brand_id,
        version=row.version,
        created_at=row.created_at,
        profile=row.profile,
        tokens=resolve_tokens(row.profile),
        warnings=warnings,
    )


@router.get("/fonts", response_model=list[FontOut])
def list_fonts() -> list[FontOut]:
    """Fonts the renderer can use: bundled, open-licence only (ADR-0015)."""
    return [
        FontOut(
            family=f["family"], weights=sorted(int(w) for w in f["weights"]), licence=f["licence"]
        )
        for f in font_catalog().values()
    ]


@router.post("/brands", response_model=BrandOut, status_code=status.HTTP_201_CREATED)
def create_brand(body: BrandCreate, user: CurrentUser, db: DbSession) -> BrandOut:
    vi = body.visual_identity.model_dump() if body.visual_identity else None
    brand = service.create(db, user.id, body.workspace_id, body.name, vi)
    db.commit()
    return _brand_out(db, brand)


@router.get("/workspaces/{workspace_id}/brands", response_model=list[BrandOut])
def list_brands(
    workspace_id: uuid.UUID, user: CurrentUser, db: DbSession, page: Page
) -> list[BrandOut]:
    return [
        _brand_out(db, b)
        for b in service.list_for_workspace(db, user.id, workspace_id, page.limit, page.offset)
    ]


@router.get("/brands/{brand_id}", response_model=BrandOut)
def get_brand(brand_id: uuid.UUID, user: CurrentUser, db: DbSession) -> BrandOut:
    return _brand_out(db, service.get_for_user(db, user.id, brand_id))


@router.get("/brands/{brand_id}/profile", response_model=ProfileOut)
def get_profile(brand_id: uuid.UUID, user: CurrentUser, db: DbSession) -> ProfileOut:
    brand = service.get_for_user(db, user.id, brand_id)
    row = service.latest_profile(db, brand)
    if row is None:
        raise not_found("profile")
    return _profile_out(row)


@router.patch("/brands/{brand_id}/profile", response_model=ProfileOut)
def patch_profile(
    brand_id: uuid.UUID, body: ProfilePatch, user: CurrentUser, db: DbSession
) -> ProfileOut:
    brand = service.get_for_user(db, user.id, brand_id)
    if body.name:
        brand.name = body.name.strip()
    row = service.save_profile(
        db, user.id, brand, name=brand.name, **body.visual_identity.model_dump()
    )
    db.commit()
    return _profile_out(row)


@router.get("/brands/{brand_id}/profile/versions", response_model=list[ProfileOut])
def list_profile_versions(
    brand_id: uuid.UUID, user: CurrentUser, db: DbSession
) -> list[ProfileOut]:
    brand = service.get_for_user(db, user.id, brand_id)
    return [_profile_out(r) for r in service.list_versions(db, brand)]
