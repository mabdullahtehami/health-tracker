"""Workout library and the daily workout log."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.library.workouts import WORKOUTS
from app.models import User, WorkoutLog
from app.schemas import WorkoutLogIn
from app.security import get_current_user
from app.utils import parse_date

router = APIRouter(dependencies=[Depends(get_current_user)])


@router.get("/api/workouts/library")
def workout_library():
    return [
        {
            "id": i + 1,
            "name": w[0],
            "category": w[1],
            "minutes": w[2],
            "calories": w[3],
            "level": w[4],
            "description": w[5],
        }
        for i, w in enumerate(WORKOUTS)
    ]


@router.get("/api/workout-logs")
def list_workout_logs(
    date: str | None = Query(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    day = parse_date(date)
    logs = (
        db.query(WorkoutLog)
        .filter(WorkoutLog.user_id == user.id, WorkoutLog.date == day)
        .order_by(WorkoutLog.id)
        .all()
    )
    return [w.as_dict() for w in logs]


@router.post("/api/workout-logs")
def add_workout_log(
    payload: WorkoutLogIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    log = WorkoutLog(
        user_id=user.id,
        date=payload.date,
        name=payload.name,
        category=payload.category,
        minutes=payload.minutes,
        calories=payload.calories,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log.as_dict()


@router.delete("/api/workout-logs/{log_id}")
def delete_workout_log(
    log_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    log = (
        db.query(WorkoutLog)
        .filter(WorkoutLog.id == log_id, WorkoutLog.user_id == user.id)
        .first()
    )
    if log is None:
        raise HTTPException(404, "Workout log not found")
    db.delete(log)
    db.commit()
    return {"ok": True}
