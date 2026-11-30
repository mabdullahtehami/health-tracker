"""Smart meal-plan generator: split a calorie target into 4 meals."""

import random

from app.library.foods import FOODS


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
