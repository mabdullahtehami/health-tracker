"""Health math + meal-plan generation."""

import random
from data import FOODS

ACTIVITY_FACTORS = {
    "sedentary": 1.2,
    "light": 1.375,
    "moderate": 1.55,
    "active": 1.725,
    "athlete": 1.9,
}

BMI_CATEGORIES = [
    (18.5, "Underweight", "blue"),
    (25.0, "Normal", "green"),
    (30.0, "Overweight", "orange"),
    (float("inf"), "Obese", "purple"),
]


def bmi_category(bmi: float) -> tuple[str, str]:
    for limit, label, color in BMI_CATEGORIES:
        if bmi < limit:
            return label, color
    return "Normal", "green"


def calculate(profile: dict) -> dict:
    """BMI, BMR (Mifflin-St Jeor), TDEE and daily targets."""
    weight = float(profile.get("weight_kg") or 70)
    height = float(profile.get("height_cm") or 170)
    age = int(profile.get("age") or 25)
    gender = profile.get("gender", "male")
    activity = profile.get("activity", "moderate")
    goal = profile.get("goal", "maintain")

    bmi = round(weight / ((height / 100) ** 2), 1)
    label, color = bmi_category(bmi)

    base = 10 * weight + 6.25 * height - 5 * age
    bmr = round(base + (5 if gender == "male" else -161))

    tdee = round(bmr * ACTIVITY_FACTORS.get(activity, 1.55))

    if goal == "lose":
        target = max(bmr, tdee - 450)
    elif goal == "gain":
        target = tdee + 350
    else:
        target = tdee

    protein_g = round(weight * (2.0 if goal != "maintain" else 1.6))
    fat_g = round((target * 0.25) / 9)
    carbs_g = max(0, round((target - protein_g * 4 - fat_g * 9) / 4))

    return {
        "bmi": bmi,
        "bmi_category": label,
        "bmi_color": color,
        "bmr": bmr,
        "tdee": tdee,
        "target": target,
        "protein_g": protein_g,
        "carbs_g": carbs_g,
        "fat_g": fat_g,
    }


def steps_metrics(steps: int, weight_kg: float = 70) -> dict:
    """Distance & calories for a step count (average stride 0.762 m)."""
    distance_km = round(steps * 0.000762, 2)
    calories = round(steps * 0.04 * (float(weight_kg) / 70))
    return {"distance_km": distance_km, "calories": calories}


# ---------------- Google-Health-style insights ----------------

def _grade(score: int) -> tuple[str, str]:
    if score >= 85:
        return "Excellent", "green"
    if score >= 70:
        return "Good", "blue"
    if score >= 50:
        return "Fair", "orange"
    return "Needs care", "purple"


def health_score(
    *,
    steps: int,
    step_goal: int,
    calories_in: int,
    target_calories: int,
    water_ml: int,
    water_goal_ml: int,
    workout_minutes: int,
    sleep_hours: float | None,
    routine_done: int,
    routine_total: int,
) -> dict:
    """Daily 0–100 score from activity, nutrition, hydration, sleep & habits."""
    parts: list[tuple[str, int, int]] = []  # (label, points, max)

    # activity (20)
    parts.append((
        "Activity",
        round(20 * min(1, steps / max(1, step_goal))),
        20,
    ))

    # calories balance (20): in-range = full, over = penalty
    ratio = calories_in / max(1, target_calories)
    if calories_in == 0:
        cals = 0
    elif 0.65 <= ratio <= 1.05:
        cals = 20
    elif ratio < 0.65:
        cals = round(20 * ratio / 0.65)
    else:
        cals = max(0, round(20 - (ratio - 1.05) * 40))
    parts.append(("Nutrition", cals, 20))

    # hydration (15)
    parts.append((
        "Hydration",
        round(15 * min(1, water_ml / max(1, water_goal_ml))),
        15,
    ))

    # sleep (20) — only when logged
    if sleep_hours is not None:
        if 7 <= sleep_hours <= 9:
            s = 20
        elif 6 <= sleep_hours < 7 or 9 < sleep_hours <= 10:
            s = 14
        elif 5 <= sleep_hours < 6 or 10 < sleep_hours <= 11:
            s = 8
        else:
            s = 3
        parts.append(("Sleep", s, 20))

    # workout (15)
    parts.append((
        "Workout",
        round(15 * min(1, workout_minutes / 30)),
        15,
    ))

    # daily habits (10) — only when something was checked
    if routine_done > 0 and routine_total > 0:
        parts.append((
            "Habits",
            round(10 * routine_done / routine_total),
            10,
        ))

    max_total = sum(m for _, _, m in parts)
    score = round(100 * sum(p for _, p, _ in parts) / max_total)
    label, color = _grade(score)

    return {
        "score": score,
        "label": label,
        "color": color,
        "components": [
            {"label": name, "points": pts, "max": mx}
            for name, pts, mx in parts
        ],
    }


def readiness(
    sleep_hours: float | None,
    sleep_quality: int | None,
    workout_minutes: int,
) -> dict:
    """Recovery/readiness for today based on last night + training load."""
    if sleep_hours is None:
        return {
            "score": None,
            "label": "No sleep data",
            "color": "blue",
            "factors": [],
        }

    factors = []

    # sleep duration (0–50)
    if 7 <= sleep_hours <= 9:
        pts = 50
    elif 6 <= sleep_hours < 7 or 9 < sleep_hours <= 10:
        pts = 38
    elif 5 <= sleep_hours < 6 or 10 < sleep_hours <= 11:
        pts = 22
    else:
        pts = 8
    factors.append({"label": "Sleep duration", "points": pts, "max": 50})

    # sleep quality (0–30)
    quality = sleep_quality or 3
    factors.append({
        "label": "Sleep quality",
        "points": round(30 * max(0, min(5, quality)) / 5),
        "max": 30,
    })

    # training load (0–20): rested = full, very heavy yesterday = less
    if workout_minutes <= 60:
        train = 20
    else:
        train = max(0, round(20 - (workout_minutes - 60) * 0.4))
    factors.append({"label": "Rest vs training", "points": train, "max": 20})

    score = sum(f["points"] for f in factors)
    label, color = _grade(score)
    return {"score": score, "label": label, "color": color, "factors": factors}


HR_ZONES = [
    ("Warm-up", 0, 50, "blue"),
    ("Fat burn", 50, 70, "green"),
    ("Cardio", 70, 85, "orange"),
    ("Peak", 85, 101, "purple"),
]


def hr_zone(hr: float, age: int) -> dict:
    """Heart-rate zone vs theoretical max (220 − age)."""
    max_hr = 220 - int(age)
    pct = round(100 * hr / max_hr)
    zone, color = "Custom", "green"
    for name, low, high, c in HR_ZONES:
        if low <= pct < high:
            zone, color = name, c
            break
    return {
        "hr": hr,
        "max_hr": max_hr,
        "pct": pct,
        "zone": zone,
        "color": color,
        "zones": [
            {"name": n, "from": lo, "to": hi, "color": c}
            for n, lo, hi, c in HR_ZONES
        ],
    }


def _food(row) -> dict:
    name, serving, kcal, protein, carbs, fat, _ = row
    return {
        "name": name,
        "serving": serving,
        "calories": kcal,
        "protein": protein,
        "carbs": carbs,
        "fat": fat,
    }


def _pick(categories, budget, rng) -> list[dict]:
    pool = [_food(row) for row in FOODS if row[6] in categories]
    rng.shuffle(pool)
    chosen, total = [], 0
    for item in pool:
        if total + item["calories"] > budget * 1.15:
            continue
        chosen.append(item)
        total += item["calories"]
        if len(chosen) >= 3 or (len(chosen) >= 2 and total >= budget * 0.85):
            break
    if not chosen:
        chosen = [_food(pool[0])]
    return chosen


def build_plan(calories: int, goal: str) -> dict:
    """Split a daily calorie target into 4 balanced meals."""
    calories = int(calories) or 2000
    if goal == "gain":
        shares = {"Breakfast": 0.25, "Lunch": 0.30, "Dinner": 0.25, "Snack": 0.20}
    elif goal == "lose":
        shares = {"Breakfast": 0.27, "Lunch": 0.30, "Dinner": 0.28, "Snack": 0.15}
    else:
        shares = {"Breakfast": 0.25, "Lunch": 0.30, "Dinner": 0.25, "Snack": 0.20}

    sources = {
        "Breakfast": ["Breakfast", "Fruit"],
        "Lunch": ["Lunch", "Fruit"],
        "Dinner": ["Dinner"],
        "Snack": ["Snack", "Fruit"],
    }

    rng = random.Random()
    meals, totals = [], {"calories": 0, "protein": 0, "carbs": 0, "fat": 0}

    for meal_type, share in shares.items():
        budget = round(calories * share)
        items = _pick(sources[meal_type], budget, rng)
        meal_total = {
            "calories": sum(i["calories"] for i in items),
            "protein": sum(i["protein"] for i in items),
            "carbs": sum(i["carbs"] for i in items),
            "fat": sum(i["fat"] for i in items),
        }
        for key in totals:
            totals[key] += meal_total[key]
        meals.append(
            {
                "type": meal_type,
                "calorie_budget": budget,
                "actual": meal_total["calories"],
                "items": items,
            }
        )

    return {"target": calories, "goal": goal, "meals": meals, "totals": totals}
