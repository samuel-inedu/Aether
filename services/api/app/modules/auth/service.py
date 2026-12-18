from __future__ import annotations

from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.core.errors import ApiError
from app.core.security import hash_password, new_session_token, token_digest, verify_password
from app.modules.auth.models import User, UserSession

MIN_PASSWORD_LEN = 10
# Pre-computed so unknown emails cost the same as wrong passwords (no user enumeration by timing).
_DUMMY_HASH = hash_password("timing-equaliser-not-a-real-password")


def register(db: Session, email: str, password: str) -> User:
    email = email.strip()
    if len(password) < MIN_PASSWORD_LEN:
        raise ApiError(422, f"password must be at least {MIN_PASSWORD_LEN} characters")
    exists = db.execute(
        select(User.id).where(func.lower(User.email) == email.lower())
    ).scalar_one_or_none()
    if exists is not None:
        raise ApiError(409, "an account with this email already exists")
    user = User(email=email, password_hash=hash_password(password))
    db.add(user)
    db.flush()
    return user


def authenticate(db: Session, email: str, password: str) -> User:
    user = db.execute(
        select(User).where(func.lower(User.email) == email.strip().lower())
    ).scalar_one_or_none()
    if user is None:
        verify_password(password, _DUMMY_HASH)
        raise ApiError(401, "invalid email or password")
    if not verify_password(password, user.password_hash):
        raise ApiError(401, "invalid email or password")
    return user


def create_session(db: Session, user: User, ttl_hours: int) -> str:
    token = new_session_token()
    db.add(
        UserSession(
            user_id=user.id,
            token_hash=token_digest(token),
            expires_at=datetime.now(UTC) + timedelta(hours=ttl_hours),
        )
    )
    db.flush()
    return token


def resolve_session(db: Session, token: str) -> User | None:
    row = db.execute(
        select(UserSession).where(UserSession.token_hash == token_digest(token))
    ).scalar_one_or_none()
    if row is None or row.expires_at <= datetime.now(UTC):
        return None
    return db.get(User, row.user_id)


def end_session(db: Session, token: str) -> None:
    db.execute(delete(UserSession).where(UserSession.token_hash == token_digest(token)))
