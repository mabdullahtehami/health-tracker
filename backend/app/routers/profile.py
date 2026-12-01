"""Profile, goals and the daily dashboard summary."""

from datetime import timedelta

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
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
from app.schemas import ProfileIn
from app.security import get_current_user
from app.services.activity import steps_metrics
from app.services.calculator import calculate
from app.services.scores import health_score
from app.utils import parse_date

router = APIRouter(dependencies=[Depends(get_current_user)])


def _profile(db: Session, user: User) -> Profile | None:
    return db.query(Profile).filter(Profile.user_id == user.id).first()


# ---------------- profile ----------------

@router.get("/api/profile")
def get_profile(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    profile = _profile(db, user)
    return profile.as_dict() if profile else {}


@router.post("/api/profile")
def set_profile(
    payload: ProfileIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    profile = _profile(db, user)
    if profile is None:
        profile = Profile(user_id=user.id)
        db.add(profile)
    for key, value in payload.model_dump().items():
        if value is not None:
            setattr(profile, key, value)
    db.commit()
    db.refresh(profile)
    return profile.as_dict()


# ---------------- daily summary ----------------

@router.get("/api/summary")
def summary(
    date: str | None = Query(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    day = parse_date(date)
    uid = user.id

    profile = _profile(db, user)
    p = profile.as_dict() if profile else {}
    macros = calculate(p)
    weight = p.get("weight_kg", 70)

    meals = (
        db.query(Meal)
        .filter(Meal.user_id == uid, Meal.date == day)
        .order_by(Meal.id)
        .all()
    )
    logs = (
        db.query(WorkoutLog)
        .filter(WorkoutLog.user_id == uid, WorkoutLog.date == day)
        .order_by(WorkoutLog.id)
        .all()
    )

    day_log = (
        db.query(DailyLog)
        .filter(DailyLog.user_id == uid, DailyLog.date == day)
        .first()
    )
    # manual entry + automatic motion-sensor count
    sensor_row = (
        db.query(SensorLog)
        .filter(SensorLog.user_id == uid, SensorLog.date == day)
        .first()
    )
    sensor_today = sensor_row.steps if sensor_row else 0
    steps = (day_log.steps if day_log else 0) + sensor_today
    water_ml = day_log.water_ml if day_log else 0
    step_info = steps_metrics(steps, weight)

    # ---- last 7 days, aggregated by SQL (not Python loops) ----
    start = day - timedelta(days=6)
    meal_cals = {
        d: int(total or 0)
        for d, total in db.query(Meal.date, func.sum(Meal.calories))
        .filter(Meal.user_id == uid, Meal.date.between(start, day))
        .group_by(Meal.date)
        .all()
    }
    log_cals = {
        d: int(total or 0)
        for d, total in db.query(WorkoutLog.date, func.sum(WorkoutLog.calories))
        .filter(WorkoutLog.user_id == uid, WorkoutLog.date.between(start, day))
        .group_by(WorkoutLog.date)
        .all()
    }
    daily_logs = {
        r.date: r
        for r in db.query(DailyLog)
        .filter(DailyLog.user_id == uid, DailyLog.date.between(start, day))
        .all()
    }
    sensor_week = {
        r.date: r.steps
        for r in db.query(SensorLog)
        .filter(SensorLog.user_id == uid, SensorLog.date.between(start, day))
        .all()
    }

    week = []
    for i in range(7):
        d = start + timedelta(days=i)
        row = daily_logs.get(d)
        day_steps = (row.steps if row else 0) + sensor_week.get(d, 0)
        s_info = steps_metrics(day_steps, weight)
        week.append({
            "date": d.isoformat(),
            "calories_in": meal_cals.get(d, 0),
            "calories_out": log_cals.get(d, 0) + s_info["calories"],
            "steps": day_steps,
            "water_ml": row.water_ml if row else 0,
        })

    # ---- insights ----
    last_weight = (
        db.query(WeightEntry)
        .filter(WeightEntry.user_id == uid)
        .order_by(WeightEntry.date.desc(), WeightEntry.id.desc())
        .first()
    )
    last_sleep = (
        db.query(SleepEntry)
        .filter(SleepEntry.user_id == uid)
        .order_by(SleepEntry.date.desc())
        .first()
    )
    done_routine = (
        db.query(RoutineCheck)
        .filter(RoutineCheck.user_id == uid, RoutineCheck.date == day)
        .count()
    )
    habit_total = db.query(Habit).filter(Habit.user_id == uid).count()
    last_hr = (
        db.query(Vital)
        .filter(Vital.user_id == uid, Vital.vital_type == "heart_rate")
        .order_by(Vital.date.desc(), Vital.id.desc())
        .first()
    )

    score = health_score(
        steps=steps,
        step_goal=p.get("step_goal", 10000),
        calories_in=sum(m.calories for m in meals),
        target_calories=p.get("calorie_target", 2000),
        water_ml=water_ml,
        water_goal_ml=p.get("water_goal_ml", 2500),
        workout_minutes=sum(w.minutes for w in logs),
        sleep_hours=last_sleep.hours if last_sleep else None,
        routine_done=done_routine,
        routine_total=habit_total,
    )

    return {
        "date": day.isoformat(),
        "target_calories": p.get("calorie_target", 2000),
        "step_goal": p.get("step_goal", 10000),
        "water_goal_ml": p.get("water_goal_ml", 2500),
        "health_score": score,
        "heart_rate": last_hr.value if last_hr else None,
        "macro_targets": {
            "protein_g": macros["protein_g"],
            "carbs_g": macros["carbs_g"],
            "fat_g": macros["fat_g"],
        },
        "weight": last_weight.weight if last_weight else None,
        "sensor_steps": sensor_today,
        "week": week,
        "today": {
            "date": day.isoformat(),
            "calories_in": sum(m.calories for m in meals),
            "protein": sum(m.protein for m in meals),
            "carbs": sum(m.carbs for m in meals),
            "fat": sum(m.fat for m in meals),
            "calories_out": sum(w.calories for w in logs) + step_info["calories"],
            "steps": steps,
            "distance_km": step_info["distance_km"],
            "water_ml": water_ml,
            "workout_minutes": sum(w.minutes for w in logs),
            "workouts": [w.as_dict() for w in logs],
        },
    }
