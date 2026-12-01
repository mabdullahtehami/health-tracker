"""Steps, water and weight tracking."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import DailyLog, Profile, SensorLog, User, WeightEntry
from app.schemas import StepsIn, WaterIn, WeightIn
from app.security import get_current_user
from app.services.activity import steps_metrics
from app.utils import last_days, parse_date

router = APIRouter(dependencies=[Depends(get_current_user)])


def _profile(db: Session, user: User) -> Profile | None:
    return db.query(Profile).filter(Profile.user_id == user.id).first()


def _weight_kg(db: Session, user: User) -> float:
    profile = _profile(db, user)
    return profile.weight_kg if profile else 70


def _get_or_create_log(db: Session, user: User, day) -> DailyLog:
    row = (
        db.query(DailyLog)
        .filter(DailyLog.user_id == user.id, DailyLog.date == day)
        .first()
    )
    if row is None:
        row = DailyLog(user_id=user.id, date=day, steps=0, water_ml=0)
        db.add(row)
    return row


def _sensor_map(db: Session, user: User, start, end) -> dict:
    """{date: auto-counted steps} for the window — the sensor source."""
    return {
        r.date: r.steps
        for r in db.query(SensorLog)
        .filter(SensorLog.user_id == user.id, SensorLog.date.between(start, end))
        .all()
    }


# ---------------- steps ----------------

@router.get("/api/steps")
def get_steps(
    days: int = 7,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    weight = _weight_kg(db, user)
    window = last_days(days)
    logs = {
        r.date: r
        for r in db.query(DailyLog)
        .filter(DailyLog.user_id == user.id, DailyLog.date.between(window[0], window[-1]))
        .all()
    }
    sensor = _sensor_map(db, user, window[0], window[-1])

    out = []
    for day in window:
        row = logs.get(day)
        # manual entry + automatic sensor count = what the user sees
        steps = (row.steps if row else 0) + sensor.get(day, 0)
        out.append({
            "date": day.isoformat(),
            "steps": steps,
            "sensor_steps": sensor.get(day, 0),
            **steps_metrics(steps, weight),
        })
    return out


@router.post("/api/steps")
def set_steps(
    payload: StepsIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    row = _get_or_create_log(db, user, payload.date)
    row.steps = max(0, payload.steps)
    db.commit()
    return row.steps


@router.post("/api/steps/sensor")
def add_sensor_steps(
    payload: StepsIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Automatic pedometer sync: `steps` is the delta since the last sync,
    so the phone's count accumulates for the day (never overwritten)."""
    row = (
        db.query(SensorLog)
        .filter(SensorLog.user_id == user.id, SensorLog.date == payload.date)
        .first()
    )
    if row is None:
        row = SensorLog(user_id=user.id, date=payload.date, steps=0)
        db.add(row)
    row.steps = max(0, row.steps + max(0, payload.steps))
    db.commit()
    return {"date": payload.date.isoformat(), "steps": row.steps}


@router.get("/api/steps/sensor")
def get_sensor_steps(
    date: str | None = Query(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    day = parse_date(date)
    row = (
        db.query(SensorLog)
        .filter(SensorLog.user_id == user.id, SensorLog.date == day)
        .first()
    )
    return {"date": day.isoformat(), "steps": row.steps if row else 0}


# ---------------- water ----------------

@router.get("/api/water")
def get_water(
    date: str | None = Query(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    day = parse_date(date)
    row = (
        db.query(DailyLog)
        .filter(DailyLog.user_id == user.id, DailyLog.date == day)
        .first()
    )
    return {"date": day.isoformat(), "ml": row.water_ml if row else 0}


@router.post("/api/water")
def set_water(
    payload: WaterIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    row = _get_or_create_log(db, user, payload.date)
    row.water_ml = max(0, payload.ml)
    db.commit()
    return row.water_ml


# ---------------- weight ----------------

@router.get("/api/weight")
def list_weight(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    rows = (
        db.query(WeightEntry)
        .filter(WeightEntry.user_id == user.id)
        .order_by(WeightEntry.date, WeightEntry.id)
        .all()
    )
    return [r.as_dict() for r in rows]


@router.post("/api/weight")
def add_weight(
    payload: WeightIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    entry = WeightEntry(user_id=user.id, date=payload.date, weight=payload.weight)
    db.add(entry)

    # keep the profile in sync so BMI/TDEE stay current
    profile = _profile(db, user)
    if profile is not None:
        profile.weight_kg = payload.weight

    db.commit()
    db.refresh(entry)
    return entry.as_dict()


@router.delete("/api/weight/{entry_id}")
def delete_weight(
    entry_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    entry = (
        db.query(WeightEntry)
        .filter(WeightEntry.id == entry_id, WeightEntry.user_id == user.id)
        .first()
    )
    if entry is None:
        raise HTTPException(404, "Weight entry not found")
    db.delete(entry)
    db.commit()
    return {"ok": True}
