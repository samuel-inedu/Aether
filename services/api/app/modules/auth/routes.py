from __future__ import annotations

import uuid
from datetime import datetime

from fastapi import APIRouter, Request, Response, status
from pydantic import BaseModel, Field

from app.api.deps import AppSettings, CurrentUser, DbSession, session_token
from app.modules.auth import service
from app.modules.auth.models import User

router = APIRouter(prefix="/auth", tags=["auth"])


class Credentials(BaseModel):
    email: str = Field(min_length=3, max_length=320, pattern=r"^[^@\s]+@[^@\s]+$")
    password: str = Field(min_length=1, max_length=1024)


class UserOut(BaseModel):
    id: uuid.UUID
    email: str
    created_at: datetime


class LoginOut(BaseModel):
    user: UserOut
    token: str = Field(description="Bearer token for API clients; browsers use the cookie")


def _user_out(u: User) -> UserOut:
    return UserOut(id=u.id, email=u.email, created_at=u.created_at)


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(body: Credentials, db: DbSession) -> UserOut:
    user = service.register(db, body.email, body.password)
    db.commit()
    db.refresh(user)
    return _user_out(user)


@router.post("/login", response_model=LoginOut)
def login(body: Credentials, db: DbSession, settings: AppSettings, response: Response) -> LoginOut:
    user = service.authenticate(db, body.email, body.password)
    token = service.create_session(db, user, settings.session_ttl_hours)
    db.commit()
    response.set_cookie(
        settings.session_cookie_name,
        token,
        httponly=True,
        samesite="lax",
        secure=settings.session_cookie_secure,
        max_age=settings.session_ttl_hours * 3600,
        path="/",
    )
    return LoginOut(user=_user_out(user), token=token)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(request: Request, db: DbSession, settings: AppSettings) -> Response:
    token = session_token(request, settings)
    if token:
        service.end_session(db, token)
        db.commit()
    resp = Response(status_code=status.HTTP_204_NO_CONTENT)
    resp.delete_cookie(settings.session_cookie_name, path="/")
    return resp


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser) -> UserOut:
    return _user_out(user)
