"""Google-Health-style insights: daily score, readiness and HR zones."""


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
