from __future__ import annotations

import uuid
from datetime import datetime
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Header, status
from pydantic import BaseModel, Field

from app.api.deps import CurrentUser, DbSession, Page
from app.api.v1.jobs import JobOut, job_out
from app.core import jobs
from app.core.errors import ApiError
from app.modules.brands import service as brands
from app.modules.brands.models import Brand
from app.modules.projects import service
from app.modules.projects.models import DesignProject
from engines.brand_intelligence.profile import resolve_tokens

router = APIRouter(tags=["design-projects"])


class MessageIn(BaseModel):
    headline: str = Field(min_length=1, max_length=140)
    body: str | None = Field(default=None, max_length=400)
    call_to_action: str | None = Field(default=None, max_length=40)


class ProjectCreate(BaseModel):
    task: Literal["social_post"] = "social_post"
    format: Literal["square", "portrait"]
    message: MessageIn
    objective: str | None = Field(default=None, max_length=200)


class DocumentOut(BaseModel):
    version: int
    document: dict[str, Any]
    generation: dict[str, Any]
    tokens: dict[str, Any] = Field(description="Resolved from the document's profile version")
    created_at: datetime


class ProjectOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    brand_id: uuid.UUID
    task: str
    format: str
    status: str
    created_at: datetime
    brief: dict[str, Any]
    document: DocumentOut | None


def project_out(db: DbSession, p: DesignProject) -> ProjectOut:
    brief = service.brief_of(db, p)
    doc = service.latest_document(db, p)
    doc_out = None
    if doc is not None:
        brand = db.get(Brand, p.brand_id)
        assert brand is not None  # noqa: S101 - enforced by composite FK
        profile = brands.profile_version(db, brand, doc.document["brand_profile_version"]).profile
        doc_out = DocumentOut(
            version=doc.version,
            document=doc.document,
            generation=doc.generation,
            tokens=resolve_tokens(profile),
            created_at=doc.created_at,
        )
    return ProjectOut(
        id=p.id,
        workspace_id=p.workspace_id,
        brand_id=p.brand_id,
        task=p.task,
        format=p.format,
        status=p.status,
        created_at=p.created_at,
        brief=brief.brief,
        document=doc_out,
    )


@router.post(
    "/brands/{brand_id}/design-projects",
    response_model=ProjectOut,
    status_code=status.HTTP_201_CREATED,
)
def create_project(
    brand_id: uuid.UUID, body: ProjectCreate, user: CurrentUser, db: DbSession
) -> ProjectOut:
    brand = brands.get_for_user(db, user.id, brand_id)
    project = service.create(db, user.id, brand, body.model_dump())
    db.commit()
    return project_out(db, project)


@router.get("/brands/{brand_id}/design-projects", response_model=list[ProjectOut])
def list_projects(
    brand_id: uuid.UUID, user: CurrentUser, db: DbSession, page: Page
) -> list[ProjectOut]:
    brand = brands.get_for_user(db, user.id, brand_id)
    return [project_out(db, p) for p in service.list_for_brand(db, brand, page.limit, page.offset)]


@router.get("/design-projects/{project_id}", response_model=ProjectOut)
def get_project(project_id: uuid.UUID, user: CurrentUser, db: DbSession) -> ProjectOut:
    return project_out(db, service.get_for_user(db, user.id, project_id))


@router.post(
    "/design-projects/{project_id}/generate",
    response_model=JobOut,
    status_code=status.HTTP_202_ACCEPTED,
)
def generate(
    project_id: uuid.UUID,
    user: CurrentUser,
    db: DbSession,
    idempotency_key: Annotated[str | None, Header(max_length=200)] = None,
) -> JobOut:
    project = service.get_for_user(db, user.id, project_id)
    try:
        job = jobs.enqueue(
            db,
            "design.compose",
            {"project_id": str(project.id)},
            workspace_id=project.workspace_id,
            idempotency_key=idempotency_key,
        )
    except jobs.IdempotencyConflictError as exc:
        raise ApiError(409, "idempotency key reused for a different request") from exc
    project.status = "generating"
    db.commit()
    return job_out(job)
