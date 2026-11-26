"""FitPulse API — health tracker & diet planner backend."""

from datetime import date as date_type

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from data import FOODS, WORKOUTS
from services import build_plan, calculate, health_score, hr_zone, readiness, steps_metrics
from store import load_db, next_id, save_db

app = FastAPI(title="FitPulse API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def today_str() -> str:
    return date_type.today().isoformat()


# ---------------- models ----------------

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
    date: str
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
    date: str
    name: str
    category: str = "Cardio"
    minutes: int = 30
    calories: int = 200


class StepsIn(BaseModel):
    date: str
    steps: int


class WaterIn(BaseModel):
    date: str
    ml: int


class WeightIn(BaseModel):
    date: str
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
    date: str
    habit_id: int


class SleepIn(BaseModel):
    date: str
    hours: float
    quality: int = 3


class VitalsIn(BaseModel):
    date: str
    type: str
    value: float
    value2: float | None = None


# ---------------- profile & summary ----------------

@app.get("/api/profile")
def get_profile():
    return load_db()["profile"]


@app.post("/api/profile")
def set_profile(payload: ProfileIn):
    db = load_db()
    for key, value in payload.model_dump().items():
        if value is not None:
            db["profile"][key] = value
    save_db(db)
    return db["profile"]


@app.get("/api/summary")
def summary(date: str = Query(default=None)):
    date = date or today_str()
    db = load_db()
    profile = db["profile"]
    macros = calculate(profile)

    meals = [m for m in db["meals"] if m["date"] == date]
    logs = [w for w in db["workout_logs"] if w["date"] == date]

    steps = int(db["steps"].get(date, 0))
    step_info = steps_metrics(steps, profile.get("weight_kg", 70))

    week = []
    for i in range(6, -1, -1):
        day = (date_type.today() - __import__("datetime").timedelta(days=i)).isoformat()
        day_meals = [m for m in db["meals"] if m["date"] == day]
        day_logs = [w for w in db["workout_logs"] if w["date"] == day]
        day_steps = int(db["steps"].get(day, 0))
        s_info = steps_metrics(day_steps, profile.get("weight_kg", 70))
        week.append(
            {
                "date": day,
                "calories_in": sum(m["calories"] for m in day_meals),
                "calories_out": sum(w["calories"] for w in day_logs)
                + s_info["calories"],
                "steps": day_steps,
                "water_ml": int(db["water"].get(day, 0)),
            }
        )

    weights = sorted(db["weight"], key=lambda w: w["date"])

    # insights (Google-Health-style)
    sleeps = sorted(db["sleep"], key=lambda s: s["date"])
    last_sleep = sleeps[-1] if sleeps else None
    done_routine = len(db["routine"].get(date, []))
    hr_entries = sorted(
        [v for v in db["vitals"] if v["type"] == "heart_rate"],
        key=lambda v: v["date"],
    )
    score = health_score(
        steps=steps,
        step_goal=profile.get("step_goal", 10000),
        calories_in=sum(m["calories"] for m in meals),
        target_calories=profile.get("calorie_target", 2000),
        water_ml=int(db["water"].get(date, 0)),
        water_goal_ml=profile.get("water_goal_ml", 2500),
        workout_minutes=sum(w["minutes"] for w in logs),
        sleep_hours=last_sleep["hours"] if last_sleep else None,
        routine_done=done_routine,
        routine_total=len(db["habits"]),
    )

    return {
        "date": date,
        "target_calories": profile.get("calorie_target", 2000),
        "step_goal": profile.get("step_goal", 10000),
        "water_goal_ml": profile.get("water_goal_ml", 2500),
        "health_score": score,
        "heart_rate": hr_entries[-1]["value"] if hr_entries else None,
        "macro_targets": {
            "protein_g": macros["protein_g"],
            "carbs_g": macros["carbs_g"],
            "fat_g": macros["fat_g"],
        },
        "weight": weights[-1]["weight"] if weights else None,
        "week": week,
        "today": {
            "date": date,
            "calories_in": sum(m["calories"] for m in meals),
            "protein": sum(m["protein"] for m in meals),
            "carbs": sum(m["carbs"] for m in meals),
            "fat": sum(m["fat"] for m in meals),
            "calories_out": sum(w["calories"] for w in logs) + step_info["calories"],
            "steps": steps,
            "distance_km": step_info["distance_km"],
            "water_ml": int(db["water"].get(date, 0)),
            "workout_minutes": sum(w["minutes"] for w in logs),
            "workouts": logs,
        },
    }


# ---------------- meals & foods ----------------

@app.get("/api/foods")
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


@app.get("/api/meals")
def list_meals(date: str = Query(default=None)):
    date = date or today_str()
    db = load_db()
    return [m for m in db["meals"] if m["date"] == date]


@app.post("/api/meals")
def add_meal(payload: MealIn):
    db = load_db()
    meal = payload.model_dump()
    meal["id"] = next_id(db)
    db["meals"].append(meal)
    save_db(db)
    return meal


@app.delete("/api/meals/{meal_id}")
def delete_meal(meal_id: int):
    db = load_db()
    before = len(db["meals"])
    db["meals"] = [m for m in db["meals"] if m["id"] != meal_id]
    if len(db["meals"]) == before:
        raise HTTPException(404, "Meal not found")
    save_db(db)
    return {"ok": True}


@app.post("/api/plan")
def make_plan(payload: PlanIn):
    return build_plan(payload.calories, payload.goal)


# ---------------- workouts ----------------

@app.get("/api/workouts/library")
def workout_library():
    return [
        {
            "id": i + 1,
            "name": w[0],
            "category": w[1],
            "minutes": w[2],
            "calories": w[3],
            "level": w[4],
            "description": w[5],
        }
        for i, w in enumerate(WORKOUTS)
    ]


@app.get("/api/workout-logs")
def list_workout_logs(date: str = Query(default=None)):
    date = date or today_str()
    db = load_db()
    return [w for w in db["workout_logs"] if w["date"] == date]


@app.post("/api/workout-logs")
def add_workout_log(payload: WorkoutLogIn):
    db = load_db()
    log = payload.model_dump()
    log["id"] = next_id(db)
    db["workout_logs"].append(log)
    save_db(db)
    return log


@app.delete("/api/workout-logs/{log_id}")
def delete_workout_log(log_id: int):
    db = load_db()
    before = len(db["workout_logs"])
    db["workout_logs"] = [w for w in db["workout_logs"] if w["id"] != log_id]
    if len(db["workout_logs"]) == before:
        raise HTTPException(404, "Workout log not found")
    save_db(db)
    return {"ok": True}


# ---------------- steps / water / weight ----------------

@app.get("/api/steps")
def get_steps(days: int = 7):
    db = load_db()
    profile = db["profile"]
    out = []
    for i in range(days - 1, -1, -1):
        day = (date_type.today() - __import__("datetime").timedelta(days=i)).isoformat()
        steps = int(db["steps"].get(day, 0))
        info = steps_metrics(steps, profile.get("weight_kg", 70))
        out.append({"date": day, "steps": steps, **info})
    return out


@app.post("/api/steps")
def set_steps(payload: StepsIn):
    db = load_db()
    db["steps"][payload.date] = max(0, payload.steps)
    save_db(db)
    return db["steps"][payload.date]


@app.get("/api/water")
def get_water(date: str = Query(default=None)):
    date = date or today_str()
    db = load_db()
    return {"date": date, "ml": int(db["water"].get(date, 0))}


@app.post("/api/water")
def set_water(payload: WaterIn):
    db = load_db()
    db["water"][payload.date] = max(0, payload.ml)
    save_db(db)
    return db["water"][payload.date]


@app.get("/api/weight")
def list_weight():
    db = load_db()
    return sorted(db["weight"], key=lambda w: w["date"])


@app.post("/api/weight")
def add_weight(payload: WeightIn):
    db = load_db()
    entry = payload.model_dump()
    entry["id"] = next_id(db)
    db["weight"].append(entry)
    db["profile"]["weight_kg"] = entry["weight"]
    save_db(db)
    return entry


@app.delete("/api/weight/{entry_id}")
def delete_weight(entry_id: int):
    db = load_db()
    before = len(db["weight"])
    db["weight"] = [w for w in db["weight"] if w["id"] != entry_id]
    if len(db["weight"]) == before:
        raise HTTPException(404, "Weight entry not found")
    save_db(db)
    return {"ok": True}


# ---------------- daily routine (habits) ----------------

def _streak(routine: dict, habit_id: int) -> int:
    """Consecutive days the habit was done, ending today or yesterday."""
    streak, offset = 0, 0
    while offset <= 365:
        day = (date_type.today() - __import__("datetime").timedelta(days=offset)).isoformat()
        if habit_id in routine.get(day, []):
            streak += 1
            offset += 1
        elif offset == 0:
            offset += 1  # today still open — count from yesterday
        else:
            break
    return streak


@app.get("/api/routine")
def get_routine(date: str = Query(default=None)):
    date = date or today_str()
    db = load_db()
    done = db["routine"].get(date, [])
    habits = [
        {
            "id": h["id"],
            "name": h["name"],
            "done": h["id"] in done,
            "streak": _streak(db["routine"], h["id"]),
        }
        for h in db["habits"]
    ]
    return {
        "date": date,
        "habits": habits,
        "done_count": sum(1 for h in habits if h["done"]),
        "total": len(habits),
    }


@app.post("/api/routine/toggle")
def toggle_routine(payload: RoutineToggleIn):
    db = load_db()
    day = db["routine"].setdefault(payload.date, [])
    if payload.habit_id in day:
        day.remove(payload.habit_id)
        status = False
    else:
        day.append(payload.habit_id)
        status = True
    save_db(db)
    return {"habit_id": payload.habit_id, "done": status}


@app.post("/api/habits")
def add_habit(payload: HabitIn):
    db = load_db()
    habit = {"id": next_id(db), "name": payload.name.strip()}
    db["habits"].append(habit)
    save_db(db)
    return habit


@app.delete("/api/habits/{habit_id}")
def delete_habit(habit_id: int):
    db = load_db()
    before = len(db["habits"])
    db["habits"] = [h for h in db["habits"] if h["id"] != habit_id]
    if len(db["habits"]) == before:
        raise HTTPException(404, "Habit not found")
    save_db(db)
    return {"ok": True}


# ---------------- sleep ----------------

@app.get("/api/sleep")
def list_sleep(days: int = 14):
    db = load_db()
    cutoff = (date_type.today() - __import__("datetime").timedelta(days=days - 1)).isoformat()
    entries = sorted(
        [s for s in db["sleep"] if s["date"] >= cutoff],
        key=lambda s: s["date"],
    )

    # readiness = last night + yesterday's training load
    last_sleep = sorted(db["sleep"], key=lambda s: s["date"])[-1] if db["sleep"] else None
    yesterday = (date_type.today() - __import__("datetime").timedelta(days=1)).isoformat()
    yesterday_minutes = sum(
        w["minutes"] for w in db["workout_logs"] if w["date"] == yesterday
    )
    ready = readiness(
        last_sleep["hours"] if last_sleep else None,
        last_sleep["quality"] if last_sleep else None,
        yesterday_minutes,
    )

    return {"entries": entries, "readiness": ready}


@app.post("/api/sleep")
def add_sleep(payload: SleepIn):
    db = load_db()
    db["sleep"] = [s for s in db["sleep"] if s["date"] != payload.date]
    entry = payload.model_dump()
    entry["id"] = next_id(db)
    db["sleep"].append(entry)
    save_db(db)
    return entry


@app.delete("/api/sleep/{entry_id}")
def delete_sleep(entry_id: int):
    db = load_db()
    before = len(db["sleep"])
    db["sleep"] = [s for s in db["sleep"] if s["id"] != entry_id]
    if len(db["sleep"]) == before:
        raise HTTPException(404, "Sleep entry not found")
    save_db(db)
    return {"ok": True}


# ---------------- vitals ----------------

VITAL_TYPES = {"heart_rate", "blood_pressure", "blood_sugar", "oxygen"}


@app.get("/api/vitals")
def list_vitals(type: str = "heart_rate", days: int = 30):
    if type not in VITAL_TYPES:
        raise HTTPException(400, "Unknown vital type")
    db = load_db()
    cutoff = (date_type.today() - __import__("datetime").timedelta(days=days - 1)).isoformat()
    return sorted(
        [v for v in db["vitals"] if v["type"] == type and v["date"] >= cutoff],
        key=lambda v: v["date"],
    )


@app.post("/api/vitals")
def add_vital(payload: VitalsIn):
    if payload.type not in VITAL_TYPES:
        raise HTTPException(400, "Unknown vital type")
    db = load_db()
    entry = payload.model_dump()
    entry["id"] = next_id(db)
    db["vitals"].append(entry)
    save_db(db)
    return entry


@app.delete("/api/vitals/{entry_id}")
def delete_vital(entry_id: int):
    db = load_db()
    before = len(db["vitals"])
    db["vitals"] = [v for v in db["vitals"] if v["id"] != entry_id]
    if len(db["vitals"]) == before:
        raise HTTPException(404, "Vital entry not found")
    save_db(db)
    return {"ok": True}


@app.get("/api/hr-zones")
def get_hr_zones(hr: float = 70):
    """Zone analysis for a heart-rate value, based on the user's age."""
    profile = load_db()["profile"]
    return hr_zone(hr, profile.get("age", 25))


# ---------------- data management ----------------

@app.get("/api/export")
def export_data():
    return load_db()


@app.delete("/api/reset")
def reset_data():
    from store import reset_db

    reset_db()
    return {"ok": True}


# ---------------- calculator ----------------

@app.post("/api/calculator")
def calculator(payload: CalculatorIn):
    return calculate(payload.model_dump())


@app.get("/api/health")
def health():
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
