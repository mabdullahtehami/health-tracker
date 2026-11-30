"""Sleep logging with the readiness / recovery score."""

from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import SleepEntry, User, WorkoutLog
from app.schemas import SleepIn
from app.security import get_current_user
from app.services.scores import readiness

router = APIRouter(dependencies=[Depends(get_current_user)])


@router.get("/api/sleep")
def list_sleep(
    days: int = 14,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    cutoff = date.today() - timedelta(days=days - 1)
    entries = (
        db.query(SleepEntry)
        .filter(SleepEntry.user_id == user.id, SleepEntry.date >= cutoff)
        .order_by(SleepEntry.date)
        .all()
    )

    # readiness = last night + yesterday's training load
    last_sleep = (
        db.query(SleepEntry)
        .filter(SleepEntry.user_id == user.id)
        .order_by(SleepEntry.date.desc())
        .first()
    )
    yesterday = date.today() - timedelta(days=1)
    yesterday_minutes = int(
        db.query(func.sum(WorkoutLog.minutes))
        .filter(WorkoutLog.user_id == user.id, WorkoutLog.date == yesterday)
        .scalar()
        or 0
    )
    ready = readiness(
        last_sleep.hours if last_sleep else None,
        last_sleep.quality if last_sleep else None,
        yesterday_minutes,
    )
    return {"entries": [e.as_dict() for e in entries], "readiness": ready}


@router.post("/api/sleep")
def add_sleep(
    payload: SleepIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    # one row per night: replace any existing entry for that date
    (
        db.query(SleepEntry)
        .filter(SleepEntry.user_id == user.id, SleepEntry.date == payload.date)
        .delete()
    )
    entry = SleepEntry(
        user_id=user.id,
        date=payload.date,
        hours=payload.hours,
        quality=payload.quality,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry.as_dict()


@router.delete("/api/sleep/{entry_id}")
def delete_sleep(
    entry_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    entry = (
        db.query(SleepEntry)
        .filter(SleepEntry.id == entry_id, SleepEntry.user_id == user.id)
        .first()
    )
    if entry is None:
        raise HTTPException(404, "Sleep entry not found")
    db.delete(entry)
    db.commit()
    return {"ok": True}
