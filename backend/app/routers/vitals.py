"""Vital signs: heart rate, blood pressure, sugar, oxygen + HR zones."""

from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Profile, User, Vital
from app.schemas import VitalsIn
from app.security import get_current_user
from app.services.scores import hr_zone

router = APIRouter(dependencies=[Depends(get_current_user)])

VITAL_TYPES = {"heart_rate", "blood_pressure", "blood_sugar", "oxygen"}


@router.get("/api/vitals")
def list_vitals(
    type: str = "heart_rate",
    days: int = 30,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if type not in VITAL_TYPES:
        raise HTTPException(400, "Unknown vital type")
    cutoff = date.today() - timedelta(days=days - 1)
    rows = (
        db.query(Vital)
        .filter(Vital.user_id == user.id, Vital.vital_type == type, Vital.date >= cutoff)
        .order_by(Vital.date, Vital.id)
        .all()
    )
    return [r.as_dict() for r in rows]


@router.post("/api/vitals")
def add_vital(
    payload: VitalsIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if payload.type not in VITAL_TYPES:
        raise HTTPException(400, "Unknown vital type")
    entry = Vital(
        user_id=user.id,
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
def delete_vital(
    entry_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    entry = (
        db.query(Vital)
        .filter(Vital.id == entry_id, Vital.user_id == user.id)
        .first()
    )
    if entry is None:
        raise HTTPException(404, "Vital entry not found")
    db.delete(entry)
    db.commit()
    return {"ok": True}


@router.get("/api/hr-zones")
def get_hr_zones(
    hr: float = 70,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Zone analysis for a heart-rate value, based on the user's age."""
    profile = db.query(Profile).filter(Profile.user_id == user.id).first()
    age = profile.age if profile else 25
    return hr_zone(hr, age)
