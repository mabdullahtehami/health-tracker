"""Steps → distance & calories (average stride 0.762 m)."""


def steps_metrics(steps: int, weight_kg: float = 70) -> dict:
    distance_km = round(steps * 0.000762, 2)
    calories = round(steps * 0.04 * (float(weight_kg) / 70))
    return {"distance_km": distance_km, "calories": calories}
