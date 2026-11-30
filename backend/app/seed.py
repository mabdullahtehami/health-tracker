"""Per-user default data: seeded on register, restored after a reset."""

from sqlalchemy.orm import Session

from app.models import (
    DailyLog,
    Habit,
    Meal,
    Profile,
    RoutineCheck,
    SleepEntry,
    User,
    Vital,
    WeightEntry,
    WorkoutLog,
)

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
USER_TABLES = (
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


def seed_user_defaults(db: Session, user: User) -> None:
    """Insert the profile row + 8 default habits for a brand-new account."""
    if db.query(Profile).filter(Profile.user_id == user.id).first() is None:
        db.add(Profile(user_id=user.id, **DEFAULT_PROFILE))
    if db.query(Habit).filter(Habit.user_id == user.id).first() is None:
        for name in DEFAULT_HABITS:
            db.add(Habit(user_id=user.id, name=name))
    db.commit()


def reset_user_data(db: Session, user: User) -> None:
    """Wipe one user's data and restore defaults (other users untouched)."""
    for model in USER_TABLES:
        db.query(model).filter(model.user_id == user.id).delete(
            synchronize_session=False
        )
    db.commit()
    seed_user_defaults(db, user)
