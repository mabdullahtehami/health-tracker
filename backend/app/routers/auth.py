"""Register / login / guest / current-user endpoints.

All other /api/* routes require a valid JWT (see app.security).
"""

import secrets

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.schemas import LoginIn, RegisterIn
from app.security import (
    create_token,
    get_current_user,
    hash_password,
    read_token,
    verify_password,
)
from app.seed import (
    GUEST_EMAIL_SUFFIX,
    seed_user_defaults,
    transfer_user_data,
)

router = APIRouter()

# Shown to the visitor when the database cannot be reached — much clearer
# than a bare "Request failed", and points at the real cause (DATABASE_URL).
DB_DOWN = "Database unavailable — check DATABASE_URL on the server and try again"


def _guest_user(db: Session, token: str | None) -> User | None:
    """Resolve an optional guest token into its user, if it really is a guest."""
    if not token:
        return None
    user_id = read_token(token)
    if user_id is None:
        return None
    user = db.get(User, user_id)
    if user is None or not user.email.endswith(GUEST_EMAIL_SUFFIX):
        return None
    return user


@router.post("/api/auth/guest", status_code=201)
def create_guest(db: Session = Depends(get_db)):
    """Anonymous session: a throwaway account so anyone can use the app
    without signing in. Each browser gets its own private guest data."""
    user = User(
        email=f"guest-{secrets.token_hex(8)}{GUEST_EMAIL_SUFFIX}",
        password_hash=hash_password(secrets.token_hex(16)),
    )
    try:
        db.add(user)
        db.flush()  # assigns the id while keeping account + defaults in one commit
        seed_user_defaults(db, user)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=503, detail=DB_DOWN)
    return {"token": create_token(user.id), "user": user.as_dict()}


@router.post("/api/auth/register", status_code=201)
def register(payload: RegisterIn, db: Session = Depends(get_db)):
    """Create an account, adopt any guest data, seed defaults, return a token."""
    if db.query(User).filter(User.email == payload.email).first() is not None:
        raise HTTPException(status_code=409, detail="Email already registered")

    user = User(email=payload.email, password_hash=hash_password(payload.password))
    try:
        # one transaction: account + guest data + defaults land together or
        # not at all, so a failed signup can simply be retried
        db.add(user)
        db.flush()
        guest = _guest_user(db, payload.migrate_token)
        if guest is not None and guest.id != user.id:
            transfer_user_data(db, guest.id, user.id)
        seed_user_defaults(db, user)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=503, detail=DB_DOWN)

    return {"token": create_token(user.id), "user": user.as_dict()}


@router.post("/api/auth/login")
def login(payload: LoginIn, db: Session = Depends(get_db)):
    try:
        user = db.query(User).filter(User.email == payload.email).first()
    except SQLAlchemyError:
        raise HTTPException(status_code=503, detail=DB_DOWN)
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return {"token": create_token(user.id), "user": user.as_dict()}


@router.get("/api/auth/me")
def me(user: User = Depends(get_current_user)):
    return user.as_dict()
