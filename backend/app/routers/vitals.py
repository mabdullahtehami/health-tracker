"""Vital signs: heart rate, blood pressure, sugar, oxygen + HR zones."""

from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Profile, Vital
from app.schemas import VitalsIn
from app.services.scores import hr_zone

router = APIRouter()

VITAL_TYPES = {"heart_rate", "blood_pressure", "blood_sugar", "oxygen"}


@router.get("/api/vitals")
def list_vitals(type: str = "heart_rate", days: int = 30, db: Session = Depends(get_db)):
    if type not in VITAL_TYPES:
        raise HTTPException(400, "Unknown vital type")
    cutoff = date.today() - timedelta(days=days - 1)
    rows = (
        db.query(Vital)
        .filter(Vital.vital_type == type, Vital.date >= cutoff)
        .order_by(Vital.date, Vital.id)
        .all()
    )
    return [r.as_dict() for r in rows]


@router.post("/api/vitals")
def add_vital(payload: VitalsIn, db: Session = Depends(get_db)):
    if payload.type not in VITAL_TYPES:
        raise HTTPException(400, "Unknown vital type")
    entry = Vital(
        date=payload.date,
        vital_type=payload.type,
        value=payload.value,
        value2=payload.value2,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry.as_dict()


@router.delete("/api/vitals/{entry_id}")
def delete_vital(entry_id: int, db: Session = Depends(get_db)):
    entry = db.query(Vital).filter(Vital.id == entry_id).first()
    if entry is None:
        raise HTTPException(404, "Vital entry not found")
    db.delete(entry)
    db.commit()
    return {"ok": True}


@router.get("/api/hr-zones")
def get_hr_zones(hr: float = 70, db: Session = Depends(get_db)):
    """Zone analysis for a heart-rate value, based on the user's age."""
    profile = db.query(Profile).first()
    age = profile.age if profile else 25
    return hr_zone(hr, age)
