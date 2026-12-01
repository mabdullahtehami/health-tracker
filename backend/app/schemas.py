"""Pydantic request models — one class per POST body.

FastAPI uses these to validate and parse the JSON the frontend sends.
"""

import datetime
import re

from pydantic import BaseModel, field_validator

EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")


class RegisterIn(BaseModel):
    """New account: email + password (min 6 chars).

    `migrate_token` is the visitor's optional guest session — its data is
    moved into the new account so nothing logged anonymously is lost.
    """

    email: str
    password: str
    migrate_token: str | None = None

    @field_validator("email")
    @classmethod
    def _valid_email(cls, value: str) -> str:
        value = value.strip().lower()
        if not EMAIL_RE.match(value):
            raise ValueError("Invalid email address")
        return value

    @field_validator("password")
    @classmethod
    def _strong_enough(cls, value: str) -> str:
        if len(value) < 6:
            raise ValueError("Password must be at least 6 characters")
        return value


class LoginIn(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def _normalize(cls, value: str) -> str:
        return value.strip().lower()


class ProfileIn(BaseModel):
    gender: str | None = None
    age: int | None = None
    height_cm: float | None = None
    weight_kg: float | None = None
    activity: str | None = None
    goal: str | None = None
    step_goal: int | None = None
    water_goal_ml: int | None = None
    calorie_target: int | None = None


class MealIn(BaseModel):
    date: datetime.date
    meal_type: str
    name: str
    serving: str = ""
    calories: int
    protein: int = 0
    carbs: int = 0
    fat: int = 0


class PlanIn(BaseModel):
    calories: int = 2000
    goal: str = "maintain"


class WorkoutLogIn(BaseModel):
    date: datetime.date
    name: str
    category: str = "Cardio"
    minutes: int = 30
    calories: int = 200


class StepsIn(BaseModel):
    date: datetime.date
    steps: int


class WaterIn(BaseModel):
    date: datetime.date
    ml: int


class WeightIn(BaseModel):
    date: datetime.date
    weight: float


class CalculatorIn(BaseModel):
    gender: str = "male"
    age: int
    height_cm: float
    weight_kg: float
    activity: str = "moderate"
    goal: str = "maintain"


class HabitIn(BaseModel):
    name: str


class RoutineToggleIn(BaseModel):
    date: datetime.date
    habit_id: int


class SleepIn(BaseModel):
    date: datetime.date
    hours: float
    quality: int = 3


class VitalsIn(BaseModel):
    date: datetime.date
    type: str
    value: float
    value2: float | None = None
