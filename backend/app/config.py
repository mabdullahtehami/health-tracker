"""Settings loaded from backend/.env (no secrets in code)."""

import os
from pathlib import Path
from urllib.parse import urlparse, urlunparse

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

# Hosts that only accept encrypted connections (Neon, Supabase, Render, RDS…)
CLOUD_HOSTS = ("neon.tech", "supabase", "render.com", "amazonaws.com", "azure")


def normalize_database_url(url: str) -> str:
    """Prepare any hosted-Postgres URL (Neon, Supabase, Render…) for psycopg2.

    - `postgres://` (the scheme Neon/Heroku hand out) → `postgresql://`
    - cloud hosts get `sslmode=require` unless it was set explicitly —
      without it Neon refuses the connection and every query fails.
    """
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://"):]

    parsed = urlparse(url)
    host = parsed.hostname or ""
    if any(h in host for h in CLOUD_HOSTS) and "sslmode=" not in (parsed.query or ""):
        query = (parsed.query + "&" if parsed.query else "") + "sslmode=require"
        url = urlunparse(parsed._replace(query=query))
    return url


DATABASE_URL = normalize_database_url(
    os.getenv(
        "DATABASE_URL",
        "postgresql+psycopg2://postgres:postgres@localhost:5432/fitpulse",
    )
)

# JWT signing key — set a strong value in production (Vercel env var).
JWT_SECRET = os.getenv("JWT_SECRET", "fitpulse-dev-secret-change-me-32bytes!")
JWT_EXPIRES_MINUTES = int(os.getenv("JWT_EXPIRES_MINUTES", str(60 * 24 * 7)))  # 7 days
