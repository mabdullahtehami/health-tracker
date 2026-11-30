"""Default data inserted on first run (and after a data reset)."""

from sqlalchemy.orm import Session

from app.models import DailyLog, Habit, Meal, Profile, RoutineCheck, SleepEntry, Vital, WeightEntry, WorkoutLog

DEFAULT_PROFILE = {
    "gender": "male",
    "age": 25,
    "height_cm": 170,
    "weight_kg": 70,
    "activity": "moderate",
    "goal": "maintain",
    "step_goal": 10000,
    "water_goal_ml": 2500,
    "calorie_target": 2000,
}

DEFAULT_HABITS = [
    "Drink 8 glasses of water",
    "Walk 10,000 steps",
    "30 min workout",
    "Sleep 7–9 hours",
    "Eat fruits & vegetables",
    "No sugary drinks",
    "Meditate / deep breathing",
    "Stretch & warm up",
]

# child tables first, then parents
ALL_MODELS = (
    RoutineCheck,
    Meal,
    WorkoutLog,
    WeightEntry,
    SleepEntry,
    Vital,
    DailyLog,
    Habit,
    Profile,
)


def seed_defaults(db: Session) -> None:
    """Insert profile + default habits only when they don't exist yet."""
    if db.query(Profile).first() is None:
        db.add(Profile(**DEFAULT_PROFILE))
    if db.query(Habit).first() is None:
        for name in DEFAULT_HABITS:
            db.add(Habit(name=name))
    db.commit()


def reset_data(db: Session) -> None:
    """Wipe every table and start fresh with the defaults."""
    for model in ALL_MODELS:
        db.query(model).delete(synchronize_session=False)
    db.commit()
    seed_defaults(db)
