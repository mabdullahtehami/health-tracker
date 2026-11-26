import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export async function POST(req: Request) {
  try {
    const { mealDescription } = await req.json();
    if (!mealDescription || typeof mealDescription !== "string") {
      return NextResponse.json({ error: "Meal description is required." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    // Fallback estimation if GEMINI_API_KEY is not configured yet
    if (!apiKey) {
      return NextResponse.json({
        name: mealDescription.trim(),
        calories: 480,
        protein: 32,
        carbs: 48,
        fats: 16,
        source: "offline-estimate",
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const prompt = `Estimate realistic nutrition macros for this meal: "${mealDescription}".
Return ONLY valid JSON with exact numeric keys:
{"name": "clean meal title", "calories": number, "protein": number, "carbs": number, "fats": number}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });

    const parsed = JSON.parse(response.text || "{}");
    return NextResponse.json({
      name: parsed.name || mealDescription.trim(),
      calories: Math.round(Number(parsed.calories) || 350),
      protein: Math.round(Number(parsed.protein) || 20),
      carbs: Math.round(Number(parsed.carbs) || 40),
      fats: Math.round(Number(parsed.fats) || 12),
      source: "gemini-ai",
    });
  } catch {
    return NextResponse.json({ error: "Failed to analyze meal." }, { status: 500 });
  }
}