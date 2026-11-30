"""FastAPI application — wires middleware, database and routers together.

Monolithic design: this one process serves the JSON API *and* the built
React frontend, so the whole product is a single deployable unit.
"""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.database import Base, SessionLocal, engine
from app.routers import (
    activity,
    admin,
    meals,
    profile,
    progress,
    routine,
    sleep,
    vitals,
    workouts,
)
from app.seed import seed_defaults


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Create tables and seed default data on first startup."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_defaults(db)
    finally:
        db.close()
    yield


app = FastAPI(title="FitPulse API", version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

for module in (profile, meals, workouts, activity, routine, sleep, vitals, progress, admin):
    app.include_router(module.router)


# ---------------- monolith: serve the React frontend ----------------
# The built SPA lives in <project>/dist. Serving it from this same
# process means one server, one port (8000), one deployable unit.

DIST_DIR = Path(__file__).resolve().parents[2] / "dist"

if DIST_DIR.is_dir():
    assets_dir = DIST_DIR / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa(full_path: str):
        """SPA fallback — any non-API GET returns the React app."""
        candidate = (DIST_DIR / full_path).resolve()
        if full_path and candidate.is_file() and candidate.is_relative_to(DIST_DIR):
            return FileResponse(candidate)
        return FileResponse(DIST_DIR / "index.html")
