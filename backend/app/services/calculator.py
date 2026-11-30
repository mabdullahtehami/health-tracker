"""BMI, BMR (Mifflin-St Jeor), TDEE and daily macro targets."""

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
    """BMI, BMR, TDEE and daily calorie/macro targets for a profile."""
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
