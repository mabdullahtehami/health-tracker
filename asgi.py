"""Vercel entrypoint — loads the FastAPI app from backend/app/main.py.

Vercel looks for a top-level `app` variable in asgi.py at the project root.
Locally this file is not used (start.bat runs `uvicorn main:app` instead).
"""

import sys
from pathlib import Path

# make `backend/` importable so `app.*` modules resolve
sys.path.insert(0, str(Path(__file__).resolve().parent / "backend"))

from app.main import app  # noqa: E402

__all__ = ["app"]
