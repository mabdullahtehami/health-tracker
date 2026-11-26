export type GoalType = "lose" | "maintain" | "gain";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "active";

export interface UserMetrics {
  weightKg: number;
  heightCm: number;
  age: number;
  gender: "male" | "female";
  activity: ActivityLevel;
  goal: GoalType;
}

export interface MacroTargets {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  waterLiters: number;
  bmi: number;
  bmiCategory: string;
}

export interface MealItem {
  id: string;
  name: string;
  mealType: "Breakfast" | "Lunch" | "Dinner" | "Snack";
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  time: string;
}