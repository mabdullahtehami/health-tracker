"""Settings loaded from backend/.env (no secrets in code)."""

import os
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg2://postgres:postgres@localhost:5432/fitpulse",
)

# JWT signing key — set a strong value in production (Vercel env var).
JWT_SECRET = os.getenv("JWT_SECRET", "fitpulse-dev-secret-change-me-32bytes!")
JWT_EXPIRES_MINUTES = int(os.getenv("JWT_EXPIRES_MINUTES", str(60 * 24 * 7)))  # 7 days
