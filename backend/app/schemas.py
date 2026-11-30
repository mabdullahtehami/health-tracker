"""Pydantic request models — one class per POST body.

FastAPI uses these to validate and parse the JSON the frontend sends.
"""

import datetime

from pydantic import BaseModel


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
