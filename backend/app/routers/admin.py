"""Data management: JSON backup export, per-user reset, health check."""

from collections import defaultdict

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    DailyLog,
    Habit,
    Meal,
    Profile,
    RoutineCheck,
    SensorLog,
    SleepEntry,
    User,
    Vital,
    WeightEntry,
    WorkoutLog,
)
from app.security import get_current_user
from app.seed import reset_user_data

router = APIRouter()

# everything except /api/health + /health requires a token
AUTH = Depends(get_current_user)


@router.get("/api/export", dependencies=[AUTH])
def export_data(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Full backup of the current user's data."""
    uid = user.id
    profile = (
        db.query(Profile).filter(Profile.user_id == uid).first()
    )

    routine: dict[str, list[int]] = defaultdict(list)
    for check in (
        db.query(RoutineCheck)
        .filter(RoutineCheck.user_id == uid)
        .order_by(RoutineCheck.date, RoutineCheck.habit_id)
    ):
        routine[check.date.isoformat()].append(check.habit_id)

    daily = (
        db.query(DailyLog)
        .filter(DailyLog.user_id == uid)
        .order_by(DailyLog.date)
        .all()
    )

    return {
        "profile": profile.as_dict() if profile else {},
        "meals": [
            m.as_dict()
            for m in db.query(Meal)
            .filter(Meal.user_id == uid)
            .order_by(Meal.id)
        ],
        "workout_logs": [
            w.as_dict()
            for w in db.query(WorkoutLog)
            .filter(WorkoutLog.user_id == uid)
            .order_by(WorkoutLog.id)
        ],
        "steps": {r.date.isoformat(): r.steps for r in daily},
        "sensor_steps": {
            r.date.isoformat(): r.steps
            for r in db.query(SensorLog).filter(SensorLog.user_id == uid)
        },
        "water": {r.date.isoformat(): r.water_ml for r in daily},
        "weight": [
            w.as_dict()
            for w in db.query(WeightEntry)
            .filter(WeightEntry.user_id == uid)
            .order_by(WeightEntry.date)
        ],
        "sleep": [
            s.as_dict()
            for s in db.query(SleepEntry)
            .filter(SleepEntry.user_id == uid)
            .order_by(SleepEntry.date)
        ],
        "vitals": [
            v.as_dict()
            for v in db.query(Vital)
            .filter(Vital.user_id == uid)
            .order_by(Vital.date)
        ],
        "habits": [
            h.as_dict()
            for h in db.query(Habit)
            .filter(Habit.user_id == uid)
            .order_by(Habit.id)
        ],
        "routine": dict(routine),
    }


@router.delete("/api/reset", dependencies=[AUTH])
def reset(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    """Delete this user's data and restore the default profile & habits."""
    reset_user_data(db, user)
    return {"ok": True}


@router.get("/api/health")
@router.get("/health")
def health(db: Session = Depends(get_db)):
    """Liveness probe — also says whether the database answers, so a wrong
    DATABASE_URL is visible at a glance instead of failing every request."""
    try:
        db.execute(text("SELECT 1"))
        database = "ok"
    except Exception:
        database = "unavailable"
    return {"status": "ok", "database": database}
