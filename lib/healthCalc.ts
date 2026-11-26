import { UserMetrics, MacroTargets, ActivityLevel } from "../types/health";

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

export function calculateHealthTargets(user: UserMetrics): MacroTargets {
  const heightM = user.heightCm / 100;
  const bmi = Number((user.weightKg / (heightM * heightM)).toFixed(1));
  const bmiCategory =
    bmi < 18.5 ? "Underweight" : bmi < 25 ? "Healthy" : bmi < 30 ? "Overweight" : "Obese";

  const baseBmr = 10 * user.weightKg + 6.25 * user.heightCm - 5 * user.age;
  const bmr = user.gender === "male" ? baseBmr + 5 : baseBmr - 161;

  const tdee = bmr * ACTIVITY_MULTIPLIERS[user.activity];
  const goalAdjustment = user.goal === "lose" ? -450 : user.goal === "gain" ? 350 : 0;
  const calories = Math.max(1200, Math.round(tdee + goalAdjustment));

  const protein = Math.round(user.weightKg * 1.8);
  const fats = Math.round((calories * 0.25) / 9);
  const carbs = Math.max(50, Math.round((calories - (protein * 4 + fats * 9)) / 4));
  const waterLiters = Number((user.weightKg * 0.033).toFixed(1));

  return { calories, protein, carbs, fats, waterLiters, bmi, bmiCategory };
}