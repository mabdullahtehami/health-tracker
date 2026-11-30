"""Register / login / current-user endpoints.

All other /api/* routes require a valid JWT (see app.security).
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.schemas import LoginIn, RegisterIn
from app.security import create_token, get_current_user, hash_password, verify_password
from app.seed import seed_user_defaults

router = APIRouter()


@router.post("/api/auth/register", status_code=201)
def register(payload: RegisterIn, db: Session = Depends(get_db)):
    """Create an account, seed its default profile + habits, return a token."""
    if db.query(User).filter(User.email == payload.email).first() is not None:
        raise HTTPException(status_code=409, detail="Email already registered")

    user = User(email=payload.email, password_hash=hash_password(payload.password))
    db.add(user)
    db.commit()
    db.refresh(user)

    seed_user_defaults(db, user)
    return {"token": create_token(user.id), "user": user.as_dict()}


@router.post("/api/auth/login")
def login(payload: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return {"token": create_token(user.id), "user": user.as_dict()}


@router.get("/api/auth/me")
def me(user: User = Depends(get_current_user)):
    return user.as_dict()
