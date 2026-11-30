"""Daily routine: habits, check-offs and streaks."""

from collections import defaultdict
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Habit, RoutineCheck, User
from app.schemas import HabitIn, RoutineToggleIn
from app.security import get_current_user
from app.utils import parse_date

router = APIRouter(dependencies=[Depends(get_current_user)])


def _streaks(db: Session, user: User) -> dict[int, int]:
    """Consecutive days each habit was done, ending today or yesterday."""
    since = date.today() - timedelta(days=366)

    checks: dict[int, set] = defaultdict(set)
    for habit_id, day in (
        db.query(RoutineCheck.habit_id, RoutineCheck.date)
        .filter(RoutineCheck.user_id == user.id, RoutineCheck.date >= since)
    ):
        checks[habit_id].add(day)

    streaks: dict[int, int] = {}
    for habit_id, days in checks.items():
        streak, offset = 0, 0
        while offset <= 365:
            day = date.today() - timedelta(days=offset)
            if day in days:
                streak += 1
                offset += 1
            elif offset == 0:
                offset += 1  # today still open — count from yesterday
            else:
                break
        streaks[habit_id] = streak
    return streaks


@router.get("/api/routine")
def get_routine(
    date: str | None = Query(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    day = parse_date(date)

    done = {
        habit_id
        for (habit_id,) in db.query(RoutineCheck.habit_id).filter(
            RoutineCheck.user_id == user.id, RoutineCheck.date == day
        )
    }
    habits = (
        db.query(Habit)
        .filter(Habit.user_id == user.id)
        .order_by(Habit.id)
        .all()
    )
    streaks = _streaks(db, user)

    items = [
        {
            "id": h.id,
            "name": h.name,
            "done": h.id in done,
            "streak": streaks.get(h.id, 0),
        }
        for h in habits
    ]
    return {
        "date": day.isoformat(),
        "habits": items,
        "done_count": sum(1 for h in items if h["done"]),
        "total": len(items),
    }


@router.post("/api/routine/toggle")
def toggle_routine(
    payload: RoutineToggleIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    habit = (
        db.query(Habit)
        .filter(Habit.id == payload.habit_id, Habit.user_id == user.id)
        .first()
    )
    if habit is None:
        raise HTTPException(404, "Habit not found")

    existing = (
        db.query(RoutineCheck)
        .filter(
            RoutineCheck.user_id == user.id,
            RoutineCheck.date == payload.date,
            RoutineCheck.habit_id == payload.habit_id,
        )
        .first()
    )
    if existing is not None:
        db.delete(existing)
        status = False
    else:
        db.add(
            RoutineCheck(
                user_id=user.id, date=payload.date, habit_id=payload.habit_id
            )
        )
        status = True
    db.commit()
    return {"habit_id": payload.habit_id, "done": status}


@router.post("/api/habits")
def add_habit(
    payload: HabitIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    habit = Habit(user_id=user.id, name=payload.name.strip())
    db.add(habit)
    db.commit()
    db.refresh(habit)
    return habit.as_dict()


@router.delete("/api/habits/{habit_id}")
def delete_habit(
    habit_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    habit = (
        db.query(Habit)
        .filter(Habit.id == habit_id, Habit.user_id == user.id)
        .first()
    )
    if habit is None:
        raise HTTPException(404, "Habit not found")
    db.delete(habit)  # cascade removes its routine checks too
    db.commit()
    return {"ok": True}
