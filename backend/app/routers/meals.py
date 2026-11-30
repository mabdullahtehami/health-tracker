"""Food search, daily meal log and the meal-plan generator."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.library.foods import FOODS
from app.models import Meal, User
from app.schemas import MealIn, PlanIn
from app.security import get_current_user
from app.services.meal_plan import build_plan
from app.utils import parse_date

router = APIRouter(dependencies=[Depends(get_current_user)])


@router.get("/api/foods")
def foods(q: str = ""):
    q = q.strip().lower()
    rows = [row for row in FOODS if not q or q in row[0].lower()]
    return [
        {
            "name": r[0],
            "serving": r[1],
            "calories": r[2],
            "protein": r[3],
            "carbs": r[4],
            "fat": r[5],
            "category": r[6],
        }
        for r in rows[:25]
    ]


@router.get("/api/meals")
def list_meals(
    date: str | None = Query(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    day = parse_date(date)
    meals = (
        db.query(Meal)
        .filter(Meal.user_id == user.id, Meal.date == day)
        .order_by(Meal.id)
        .all()
    )
    return [m.as_dict() for m in meals]


@router.post("/api/meals")
def add_meal(
    payload: MealIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    meal = Meal(
        user_id=user.id,
        date=payload.date,
        meal_type=payload.meal_type,
        name=payload.name,
        serving=payload.serving,
        calories=payload.calories,
        protein=payload.protein,
        carbs=payload.carbs,
        fat=payload.fat,
    )
    db.add(meal)
    db.commit()
    db.refresh(meal)
    return meal.as_dict()


@router.delete("/api/meals/{meal_id}")
def delete_meal(
    meal_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    meal = (
        db.query(Meal)
        .filter(Meal.id == meal_id, Meal.user_id == user.id)
        .first()
    )
    if meal is None:
        raise HTTPException(404, "Meal not found")
    db.delete(meal)
    db.commit()
    return {"ok": True}


@router.post("/api/plan")
def make_plan(payload: PlanIn):
    return build_plan(payload.calories, payload.goal)
