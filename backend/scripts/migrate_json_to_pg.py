"""One-time migration: backend/data/db.json → PostgreSQL.

Run from the backend folder:   python scripts/migrate_json_to_pg.py
"""

import json
import sys
from datetime import date
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from app.database import Base, SessionLocal, engine
from app.models import (
    DailyLog,
    Habit,
    Meal,
    Profile,
    RoutineCheck,
    SleepEntry,
    Vital,
    WeightEntry,
    WorkoutLog,
)

JSON_FILE = BACKEND_DIR / "data" / "db.json"


def d(value: str) -> date:
    return date.fromisoformat(value)


def main() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    if db.query(Profile).first() is not None:
        print("PostgreSQL already has data — nothing to migrate.")
        db.close()
        return

    if not JSON_FILE.exists():
        print("No db.json found — starting with an empty database.")
        db.close()
        return

    raw = json.loads(JSON_FILE.read_text(encoding="utf-8"))

    # profile
    db.add(Profile(**raw.get("profile", {})))

    # habits (insert in id order → new ids match the old ones)
    old_to_new: dict[int, int] = {}
    for habit in sorted(raw.get("habits", []), key=lambda h: h["id"]):
        row = Habit(name=habit["name"])
        db.add(row)
        db.flush()
        old_to_new[habit["id"]] = row.id

    # meals / workouts / weight / sleep / vitals
    for m in raw.get("meals", []):
        db.add(Meal(
            date=d(m["date"]), meal_type=m["meal_type"], name=m["name"],
            serving=m.get("serving", ""), calories=m["calories"],
            protein=m.get("protein", 0), carbs=m.get("carbs", 0),
            fat=m.get("fat", 0),
        ))
    for w in raw.get("workout_logs", []):
        db.add(WorkoutLog(
            date=d(w["date"]), name=w["name"], category=w.get("category", "Cardio"),
            minutes=w.get("minutes", 30), calories=w.get("calories", 200),
        ))
    for w in raw.get("weight", []):
        db.add(WeightEntry(date=d(w["date"]), weight=w["weight"]))
    for s in raw.get("sleep", []):
        db.add(SleepEntry(date=d(s["date"]), hours=s["hours"], quality=s.get("quality", 3)))
    for v in raw.get("vitals", []):
        db.add(Vital(
            date=d(v["date"]), vital_type=v["type"],
            value=v["value"], value2=v.get("value2"),
        ))

    # steps + water → one daily_logs row per date
    steps = raw.get("steps", {})
    water = raw.get("water", {})
    for day in set(steps) | set(water):
        db.add(DailyLog(
            date=d(day),
            steps=int(steps.get(day, 0)),
            water_ml=int(water.get(day, 0)),
        ))

    # routine checkmarks (habit ids remapped if numbering changed)
    for day, habit_ids in raw.get("routine", {}).items():
        for habit_id in habit_ids:
            if habit_id in old_to_new:
                db.add(RoutineCheck(date=d(day), habit_id=old_to_new[habit_id]))

    db.commit()
    print(
        "Migration complete → "
        f"meals={len(raw.get('meals', []))}, "
        f"workouts={len(raw.get('workout_logs', []))}, "
        f"days={len(set(steps) | set(water))}, "
        f"habits={len(old_to_new)}"
    )
    db.close()


if __name__ == "__main__":
    main()
