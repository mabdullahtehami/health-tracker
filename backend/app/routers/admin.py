"""Data management: JSON backup export, full reset, health check."""

from collections import defaultdict

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    DailyLog,
    Habit,
    Meal,
    Profile,
    RoutineCheck,
    SleepEntry,
    Vital,
    WeightEntry,
    WorkoutLog,
)
from app.seed import reset_data

router = APIRouter()


@router.get("/api/export")
def export_data(db: Session = Depends(get_db)):
    """Full backup, same shape as the old JSON database."""
    profile = db.query(Profile).first()

    routine: dict[str, list[int]] = defaultdict(list)
    for check in db.query(RoutineCheck).order_by(RoutineCheck.date, RoutineCheck.habit_id):
        routine[check.date.isoformat()].append(check.habit_id)

    daily = db.query(DailyLog).order_by(DailyLog.date).all()

    return {
        "profile": profile.as_dict() if profile else {},
        "meals": [m.as_dict() for m in db.query(Meal).order_by(Meal.id)],
        "workout_logs": [w.as_dict() for w in db.query(WorkoutLog).order_by(WorkoutLog.id)],
        "steps": {r.date.isoformat(): r.steps for r in daily},
        "water": {r.date.isoformat(): r.water_ml for r in daily},
        "weight": [w.as_dict() for w in db.query(WeightEntry).order_by(WeightEntry.date)],
        "sleep": [s.as_dict() for s in db.query(SleepEntry).order_by(SleepEntry.date)],
        "vitals": [v.as_dict() for v in db.query(Vital).order_by(Vital.date)],
        "habits": [h.as_dict() for h in db.query(Habit).order_by(Habit.id)],
        "routine": dict(routine),
    }


@router.delete("/api/reset")
def reset(db: Session = Depends(get_db)):
    """Delete everything and restore the default profile & habits."""
    reset_data(db)
    return {"ok": True}


@router.get("/api/health")
@router.get("/health")
def health():
    return {"status": "ok"}
