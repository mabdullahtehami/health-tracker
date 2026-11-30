"""Steps, water and weight tracking."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import DailyLog, Profile, WeightEntry
from app.schemas import StepsIn, WaterIn, WeightIn
from app.services.activity import steps_metrics
from app.utils import last_days, parse_date

router = APIRouter()


def _weight_kg(db: Session) -> float:
    profile = db.query(Profile).first()
    return profile.weight_kg if profile else 70


def _get_or_create_log(db: Session, day) -> DailyLog:
    row = db.query(DailyLog).filter(DailyLog.date == day).first()
    if row is None:
        row = DailyLog(date=day, steps=0, water_ml=0)
        db.add(row)
    return row


# ---------------- steps ----------------

@router.get("/api/steps")
def get_steps(days: int = 7, db: Session = Depends(get_db)):
    weight = _weight_kg(db)
    window = last_days(days)
    logs = {
        r.date: r
        for r in db.query(DailyLog)
        .filter(DailyLog.date.between(window[0], window[-1]))
        .all()
    }

    out = []
    for day in window:
        row = logs.get(day)
        steps = row.steps if row else 0
        out.append({
            "date": day.isoformat(),
            "steps": steps,
            **steps_metrics(steps, weight),
        })
    return out


@router.post("/api/steps")
def set_steps(payload: StepsIn, db: Session = Depends(get_db)):
    row = _get_or_create_log(db, payload.date)
    row.steps = max(0, payload.steps)
    db.commit()
    return row.steps


# ---------------- water ----------------

@router.get("/api/water")
def get_water(date: str | None = Query(default=None), db: Session = Depends(get_db)):
    day = parse_date(date)
    row = db.query(DailyLog).filter(DailyLog.date == day).first()
    return {"date": day.isoformat(), "ml": row.water_ml if row else 0}


@router.post("/api/water")
def set_water(payload: WaterIn, db: Session = Depends(get_db)):
    row = _get_or_create_log(db, payload.date)
    row.water_ml = max(0, payload.ml)
    db.commit()
    return row.water_ml


# ---------------- weight ----------------

@router.get("/api/weight")
def list_weight(db: Session = Depends(get_db)):
    rows = db.query(WeightEntry).order_by(WeightEntry.date, WeightEntry.id).all()
    return [r.as_dict() for r in rows]


@router.post("/api/weight")
def add_weight(payload: WeightIn, db: Session = Depends(get_db)):
    entry = WeightEntry(date=payload.date, weight=payload.weight)
    db.add(entry)

    # keep the profile in sync so BMI/TDEE stay current
    profile = db.query(Profile).first()
    if profile is not None:
        profile.weight_kg = payload.weight

    db.commit()
    db.refresh(entry)
    return entry.as_dict()


@router.delete("/api/weight/{entry_id}")
def delete_weight(entry_id: int, db: Session = Depends(get_db)):
    entry = db.query(WeightEntry).filter(WeightEntry.id == entry_id).first()
    if entry is None:
        raise HTTPException(404, "Weight entry not found")
    db.delete(entry)
    db.commit()
    return {"ok": True}
