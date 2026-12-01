"""SQLAlchemy ORM models — one class per database table.

Every data table carries a `user_id`, so each account only ever sees
its own rows (multi-user isolation). Each model exposes `as_dict()`
so routers can return the exact JSON shape the React frontend expects.
"""

from sqlalchemy import Column, Date, Float, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import relationship

from app.database import Base


class User(Base):
    """An account — email + hashed password."""

    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)

    def as_dict(self) -> dict:
        return {"id": self.id, "email": self.email}


class Profile(Base):
    """One row per user: profile & daily goals."""

    __tablename__ = "profile"

    id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"),
        unique=True, nullable=False, index=True,
    )
    gender = Column(String(10), default="male")
    age = Column(Integer, default=25)
    height_cm = Column(Float, default=170)
    weight_kg = Column(Float, default=70)
    activity = Column(String(20), default="moderate")
    goal = Column(String(20), default="maintain")
    step_goal = Column(Integer, default=10000)
    water_goal_ml = Column(Integer, default=2500)
    calorie_target = Column(Integer, default=2000)

    def as_dict(self) -> dict:
        return {
            "gender": self.gender,
            "age": self.age,
            "height_cm": self.height_cm,
            "weight_kg": self.weight_kg,
            "activity": self.activity,
            "goal": self.goal,
            "step_goal": self.step_goal,
            "water_goal_ml": self.water_goal_ml,
            "calorie_target": self.calorie_target,
        }


class Meal(Base):
    """One logged food item for a day."""

    __tablename__ = "meals"

    id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    date = Column(Date, nullable=False, index=True)
    meal_type = Column(String(20), nullable=False)
    name = Column(String(120), nullable=False)
    serving = Column(String(60), default="")
    calories = Column(Integer, nullable=False)
    protein = Column(Integer, default=0)
    carbs = Column(Integer, default=0)
    fat = Column(Integer, default=0)

    def as_dict(self) -> dict:
        return {
            "id": self.id,
            "date": self.date.isoformat(),
            "meal_type": self.meal_type,
            "name": self.name,
            "serving": self.serving,
            "calories": self.calories,
            "protein": self.protein,
            "carbs": self.carbs,
            "fat": self.fat,
        }


class WorkoutLog(Base):
    """A completed workout session."""

    __tablename__ = "workout_logs"

    id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    date = Column(Date, nullable=False, index=True)
    name = Column(String(120), nullable=False)
    category = Column(String(30), default="Cardio")
    minutes = Column(Integer, default=30)
    calories = Column(Integer, default=200)

    def as_dict(self) -> dict:
        return {
            "id": self.id,
            "date": self.date.isoformat(),
            "name": self.name,
            "category": self.category,
            "minutes": self.minutes,
            "calories": self.calories,
        }


class DailyLog(Base):
    """Steps + water for one user per calendar day."""

    __tablename__ = "daily_logs"

    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True,
    )
    date = Column(Date, primary_key=True)
    steps = Column(Integer, default=0, nullable=False)
    water_ml = Column(Integer, default=0, nullable=False)


class SensorLog(Base):
    """Steps counted automatically by the phone's motion sensor.

    Kept apart from `daily_logs.steps` (manual entry) so the two sources
    never overwrite each other — the API adds them together for display.
    """

    __tablename__ = "sensor_logs"

    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True,
    )
    date = Column(Date, primary_key=True)
    steps = Column(Integer, default=0, nullable=False)


class WeightEntry(Base):
    """A weight measurement."""

    __tablename__ = "weight_entries"

    id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    date = Column(Date, nullable=False, index=True)
    weight = Column(Float, nullable=False)

    def as_dict(self) -> dict:
        return {
            "id": self.id,
            "date": self.date.isoformat(),
            "weight": self.weight,
        }


class SleepEntry(Base):
    """One night of sleep (one row per user per date)."""

    __tablename__ = "sleep_entries"
    __table_args__ = (UniqueConstraint("user_id", "date", name="uq_sleep_user_date"),)

    id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    date = Column(Date, nullable=False)
    hours = Column(Float, nullable=False)
    quality = Column(Integer, default=3)

    def as_dict(self) -> dict:
        return {
            "id": self.id,
            "date": self.date.isoformat(),
            "hours": self.hours,
            "quality": self.quality,
        }


class Vital(Base):
    """A vital-sign reading (heart rate, BP, sugar, oxygen)."""

    __tablename__ = "vitals"

    id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    date = Column(Date, nullable=False, index=True)
    vital_type = Column("type", String(30), nullable=False, index=True)
    value = Column(Float, nullable=False)
    value2 = Column(Float, nullable=True)

    def as_dict(self) -> dict:
        return {
            "id": self.id,
            "date": self.date.isoformat(),
            "type": self.vital_type,
            "value": self.value,
            "value2": self.value2,
        }


class Habit(Base):
    """A daily routine habit (checklist item) — per user."""

    __tablename__ = "habits"

    id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    name = Column(String(120), nullable=False)

    checks = relationship("RoutineCheck", cascade="all, delete-orphan")

    def as_dict(self) -> dict:
        return {"id": self.id, "name": self.name}


class RoutineCheck(Base):
    """Marks a habit as done on a date (composite primary key)."""

    __tablename__ = "routine_checks"

    date = Column(Date, primary_key=True)
    habit_id = Column(
        Integer, ForeignKey("habits.id", ondelete="CASCADE"), primary_key=True
    )
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
