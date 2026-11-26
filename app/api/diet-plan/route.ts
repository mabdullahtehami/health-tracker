import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export async function POST(req: Request) {
  try {
    const { calories, protein, goal, preference = "Balanced" } = await req.json();
    const targetCal = Number(calories) || 2000;
    const targetPro = Number(protein) || 130;

    // Fast, reliable zero-cost plan if GEMINI_API_KEY is not set
    if (!process.env.GEMINI_API_KEY) {
      const breakfastCal = Math.round(targetCal * 0.25);
      const lunchCal = Math.round(targetCal * 0.35);
      const dinnerCal = Math.round(targetCal * 0.28);
      const snackCal = Math.max(120, targetCal - (breakfastCal + lunchCal + dinnerCal));

      return NextResponse.json({
        goal,
        preference,
        source: "smart-planner",
        meals: [
          { mealType: "Breakfast", name: "Oats, Greek Yogurt / Egg Whites & Chia", calories: breakfastCal, protein: Math.round(targetPro * 0.25) },
          { mealType: "Lunch", name: "Lean Protein Bowl, Brown Rice & Mixed Greens", calories: lunchCal, protein: Math.round(targetPro * 0.35) },
          { mealType: "Dinner", name: "Grilled Fish / Chicken, Roasted Veggies & Quinoa", calories: dinnerCal, protein: Math.round(targetPro * 0.3) },
          { mealType: "Snack", name: "Cottage Cheese / Nuts & Seasonal Fruit", calories: snackCal, protein: Math.round(targetPro * 0.1) },
        ],
      });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const prompt = `Create a 4-meal daily diet plan for goal="${goal}", preference="${preference}", targetCalories=${targetCal}, targetProtein=${targetPro}g.
Return ONLY valid JSON:
{"meals":[{"mealType":"Breakfast|Lunch|Dinner|Snack","name":"...","calories":number,"protein":number}]}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });

    const parsed = JSON.parse(response.text || "{}");
    return NextResponse.json({
      goal,
      preference,
      source: "gemini-ai",
      meals: Array.isArray(parsed.meals) ? parsed.meals : [],
    });
  } catch {
    return NextResponse.json({ error: "Could not generate diet plan." }, { status: 500 });
  }
}