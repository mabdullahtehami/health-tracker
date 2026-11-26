"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Activity, Droplets, Flame, Plus, RotateCcw, Sparkles, Trash2, Utensils, Wand2 } from "lucide-react";
import { calculateHealthTargets } from "../lib/healthCalc";
import { ActivityLevel, GoalType, MealItem, UserMetrics } from "../types/health";
import ProgressChart, { DailyProgressPoint } from "../components/ProgressChart";

const STORAGE_KEY = "vitalpulse_tracker_v1";

const DEFAULT_METRICS: UserMetrics = {
  weightKg: 75,
  heightCm: 175,
  age: 25,
  gender: "male",
  activity: "moderate",
  goal: "lose",
};

const INITIAL_MEALS: MealItem[] = [
  { id: "1", name: "Oats, Egg Whites & Almonds", mealType: "Breakfast", calories: 420, protein: 28, carbs: 46, fats: 13, time: "08:30 AM" },
  { id: "2", name: "Grilled Chicken, Brown Rice & Salad", mealType: "Lunch", calories: 610, protein: 48, carbs: 64, fats: 15, time: "01:45 PM" },
];

const BASE_WEEKLY_DATA: DailyProgressPoint[] = [
  { day: "Mon", calories: 2050, weightKg: 75.6 },
  { day: "Tue", calories: 1980, weightKg: 75.5 },
  { day: "Wed", calories: 2120, weightKg: 75.4 },
  { day: "Thu", calories: 1940, weightKg: 75.2 },
  { day: "Fri", calories: 2010, weightKg: 75.1 },
  { day: "Sat", calories: 2190, weightKg: 75.1 },
];

function readSavedState() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function HomePage() {
  // Server aur client dono default values se start karte hain (hydration mismatch se bachne ke liye),
  // phir useEffect mein saved data load hota hai.
  const [metrics, setMetrics] = useState<UserMetrics>(DEFAULT_METRICS);
  const [meals, setMeals] = useState<MealItem[]>(INITIAL_MEALS);
  const [waterGlasses, setWaterGlasses] = useState<number>(5);
  const [isHydrated, setIsHydrated] = useState(false);

  const [mealName, setMealName] = useState("");
  const [mealType, setMealType] = useState<MealItem["mealType"]>("Dinner");
  const [calories, setCalories] = useState("450");
  const [protein, setProtein] = useState("35");
  const [carbs, setCarbs] = useState("45");
  const [fats, setFats] = useState("12");
  const [isEstimating, setIsEstimating] = useState(false);
  const [isPlanning, setIsPlanning] = useState(false);

  // Mount ke baad saved data load karo
  useEffect(() => {
    const saved = readSavedState();
    if (saved) {
      if (saved.metrics) setMetrics(saved.metrics);
      if (Array.isArray(saved.meals)) setMeals(saved.meals);
      if (typeof saved.waterGlasses === "number") setWaterGlasses(saved.waterGlasses);
    }
    setIsHydrated(true);
  }, []);

  // Sirf hydration ke baad save karo taake load se pehle default overwrite na hon
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ metrics, meals, waterGlasses }));
    } catch {
      // Ignore storage errors
    }
  }, [isHydrated, metrics, meals, waterGlasses]);

  const targets = useMemo(() => calculateHealthTargets(metrics), [metrics]);
  const totals = useMemo(
    () =>
      meals.reduce(
        (acc, item) => ({
          calories: acc.calories + item.calories,
          protein: acc.protein + item.protein,
        }),
        { calories: 0, protein: 0 }
      ),
    [meals]
  );

  const weeklyChartData = useMemo<DailyProgressPoint[]>(
    () => [...BASE_WEEKLY_DATA, { day: "Today", calories: totals.calories, weightKg: metrics.weightKg }],
    [totals.calories, metrics.weightKg]
  );

  const estimateWithAI = async () => {
    if (!mealName.trim()) return;
    setIsEstimating(true);
    try {
      const res = await fetch("/api/analyze-meal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mealDescription: mealName }),
      });
      const data = await res.json();
      if (res.ok) {
        setMealName(data.name);
        setCalories(String(data.calories));
        setProtein(String(data.protein));
        setCarbs(String(data.carbs));
        setFats(String(data.fats));
      }
    } finally {
      setIsEstimating(false);
    }
  };

  const generateDietPlan = async () => {
    setIsPlanning(true);
    try {
      const res = await fetch("/api/diet-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ calories: targets.calories, protein: targets.protein, goal: metrics.goal }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.meals)) {
        const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        setMeals(
          data.meals.map(
            (m: { mealType?: MealItem["mealType"]; name: string; calories: number; protein: number }, idx: number) => ({
              id: `${Date.now()}-${idx}`,
              name: m.name,
              mealType: m.mealType || "Snack",
              calories: Number(m.calories) || 300,
              protein: Number(m.protein) || 20,
              carbs: Math.round(((Number(m.calories) || 300) * 0.45) / 4),
              fats: Math.round(((Number(m.calories) || 300) * 0.25) / 9),
              time: now,
            })
          )
        );
      }
    } finally {
      setIsPlanning(false);
    }
  };

  const resetDemo = () => {
    setMetrics(DEFAULT_METRICS);
    setMeals(INITIAL_MEALS);
    setWaterGlasses(5);
    localStorage.removeItem(STORAGE_KEY);
  };

  const addMeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealName.trim()) return;
    setMeals((prev) => [
      {
        id: String(Date.now()),
        name: mealName.trim(),
        mealType,
        calories: Math.max(0, Number(calories) || 0),
        protein: Math.max(0, Number(protein) || 0),
        carbs: Math.max(0, Number(carbs) || 0),
        fats: Math.max(0, Number(fats) || 0),
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
      ...prev,
    ]);
    setMealName("");
  };

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-slate-100">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-white">VitalPulse Health & Diet Manager</h1>
            <p className="text-sm text-slate-400">AI Diet Planner, Nutrition Estimator, Dynamic TDEE & Trends</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300">
              BMI {targets.bmi} ({targets.bmiCategory})
            </span>
            <button
              type="button"
              onClick={generateDietPlan}
              disabled={isPlanning}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400 disabled:opacity-50"
            >
              <Wand2 className="h-3.5 w-3.5" />
              {isPlanning ? "Planning..." : "Smart Diet Plan"}
            </button>
            <button
              type="button"
              onClick={resetDemo}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
              title="Reset sample data"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </header>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>CALORIES LOGGED</span>
              <Flame className="h-4 w-4 text-orange-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">
              {totals.calories} <span className="text-sm font-normal text-slate-400">/ {targets.calories} kcal</span>
            </p>
            <p className="mt-1 text-xs text-emerald-400">
              Remaining: {Math.max(0, targets.calories - totals.calories)} kcal
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>PROTEIN INTAKE</span>
              <Activity className="h-4 w-4 text-sky-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">
              {totals.protein}g <span className="text-sm font-normal text-slate-400">/ {targets.protein}g</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Carbs {targets.carbs}g • Fats {targets.fats}g target
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>HYDRATION</span>
              <Droplets className="h-4 w-4 text-cyan-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">
              {(waterGlasses * 0.25).toFixed(2)}L{" "}
              <span className="text-sm font-normal text-slate-400">/ {targets.waterLiters}L</span>
            </p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setWaterGlasses((g) => g + 1)}
                className="rounded bg-cyan-500/20 px-2.5 py-1 text-xs font-medium text-cyan-300 hover:bg-cyan-500/30"
              >
                +250ml Glass
              </button>
              <button
                type="button"
                onClick={() => setWaterGlasses((g) => Math.max(0, g - 1))}
                className="rounded bg-slate-800 px-2 py-1 text-xs text-slate-300 hover:bg-slate-700"
              >
                -1
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>BODY PROFILE</span>
              <Utensils className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              <label className="text-slate-400">
                Weight (kg)
                <input
                  type="number"
                  step="0.1"
                  value={metrics.weightKg}
                  onChange={(e) => setMetrics({ ...metrics, weightKg: Math.max(30, Number(e.target.value) || 70) })}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-white"
                />
              </label>
              <label className="text-slate-400">
                Goal
                <select
                  value={metrics.goal}
                  onChange={(e) => setMetrics({ ...metrics, goal: e.target.value as GoalType })}
                  className="mt-1 w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-white"
                >
                  <option value="lose">Fat Loss</option>
                  <option value="maintain">Maintain</option>
                  <option value="gain">Muscle Gain</option>
                </select>
              </label>
            </div>
            <select
              value={metrics.activity}
              onChange={(e) => setMetrics({ ...metrics, activity: e.target.value as ActivityLevel })}
              className="mt-2 w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
            >
              <option value="sedentary">Sedentary (Desk)</option>
              <option value="light">Lightly Active</option>
              <option value="moderate">Moderately Active</option>
              <option value="active">Very Active</option>
            </select>
          </div>
        </section>

        <ProgressChart data={weeklyChartData} targetCalories={targets.calories} />

        <section className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={addMeal} className="space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-4">
            <h2 className="text-base font-semibold text-white">Log a Meal</h2>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. 2 boiled eggs & 2 toast"
                value={mealName}
                onChange={(e) => setMealName(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
              <button
                type="button"
                onClick={estimateWithAI}
                disabled={isEstimating || !mealName.trim()}
                className="flex shrink-0 items-center gap-1 rounded border border-indigo-500/40 bg-indigo-500/20 px-3 py-2 text-xs font-medium text-indigo-300 hover:bg-indigo-500/30 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {isEstimating ? "..." : "AI Fill"}
              </button>
            </div>

            <select
              value={mealType}
              onChange={(e) => setMealType(e.target.value as MealItem["mealType"])}
              className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option>Breakfast</option>
              <option>Lunch</option>
              <option>Dinner</option>
              <option>Snack</option>
            </select>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Calories"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                className="rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
              <input
                type="number"
                placeholder="Protein (g)"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                className="rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
              <input
                type="number"
                placeholder="Carbs (g)"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
                className="rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
              <input
                type="number"
                placeholder="Fats (g)"
                value={fats}
                onChange={(e) => setFats(e.target.value)}
                className="rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" /> Add Meal
            </button>
          </form>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 lg:col-span-2">
            <h2 className="mb-3 text-base font-semibold text-white">Today&apos;s Meals ({meals.length})</h2>
            <div className="space-y-2">
              {meals.map((meal) => (
                <div
                  key={meal.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-3 py-2.5"
                >
                  <div>
                    <p className="text-sm font-medium text-white">{meal.name}</p>
                    <p className="text-xs text-slate-400">
                      {meal.mealType} • {meal.time} • {meal.protein}g P / {meal.carbs}g C / {meal.fats}g F
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-orange-300">{meal.calories} kcal</span>
                    <button
                      type="button"
                      onClick={() => setMeals((prev) => prev.filter((m) => m.id !== meal.id))}
                      className="text-slate-500 hover:text-rose-400"
                      aria-label="Delete meal"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}