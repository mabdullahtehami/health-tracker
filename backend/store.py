"""Tiny JSON-file database (no external DB needed)."""

import copy
import json
from pathlib import Path

DATA_FILE = Path(__file__).parent / "data" / "db.json"

DEFAULT = {
    "profile": {
        "gender": "male",
        "age": 25,
        "height_cm": 170,
        "weight_kg": 70,
        "activity": "moderate",
        "goal": "maintain",
        "step_goal": 10000,
        "water_goal_ml": 2500,
        "calorie_target": 2000,
    },
    "meals": [],
    "workout_logs": [],
    "steps": {},
    "water": {},
    "weight": [],
    "sleep": [],
    "vitals": [],
    "habits": [
        {"id": 1, "name": "Drink 8 glasses of water"},
        {"id": 2, "name": "Walk 10,000 steps"},
        {"id": 3, "name": "30 min workout"},
        {"id": 4, "name": "Sleep 7–9 hours"},
        {"id": 5, "name": "Eat fruits & vegetables"},
        {"id": 6, "name": "No sugary drinks"},
        {"id": 7, "name": "Meditate / deep breathing"},
        {"id": 8, "name": "Stretch & warm up"},
    ],
    "routine": {},
    "next_id": 9,
}


def load_db() -> dict:
    if DATA_FILE.exists():
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            db = json.load(f)
        # fill any missing top-level keys
        for key, value in DEFAULT.items():
            db.setdefault(key, copy.deepcopy(value))
        return db
    return copy.deepcopy(DEFAULT)


def save_db(db: dict) -> None:
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(db, f, indent=2)


def reset_db() -> None:
    save_db(copy.deepcopy(DEFAULT))


def next_id(db: dict) -> int:
    value = db.get("next_id", 1)
    db["next_id"] = value + 1
    return value
