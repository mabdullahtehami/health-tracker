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
