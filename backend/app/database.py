"""Database engine, session factory and the FastAPI dependency."""

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.config import DATABASE_URL

# connect_timeout: a wrong/unreachable DATABASE_URL (e.g. localhost on
# Vercel) must fail fast instead of hanging the whole serverless function.
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    connect_args={"connect_timeout": 8} if DATABASE_URL.startswith(("postgresql", "postgres")) else {},
)

SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    """Base class that all ORM models inherit from."""


def get_db():
    """FastAPI dependency: one session per request, always closed."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
