"""Vercel serverless entrypoint for the FastAPI backend."""

import sys
from pathlib import Path

# make `backend/` importable so `app.*` modules resolve
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from app.main import app  # noqa: E402

__all__ = ["app"]
