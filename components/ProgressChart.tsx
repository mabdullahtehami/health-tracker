"use client";

import React from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export interface DailyProgressPoint {
  day: string;
  calories: number;
  weightKg: number;
}

interface ProgressChartProps {
  data: DailyProgressPoint[];
  targetCalories: number;
}

export default function ProgressChart({ data, targetCalories }: ProgressChartProps) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-white">7-Day Calorie & Weight Trend</h2>
          <p className="text-xs text-slate-400">Daily intake (kcal) vs body weight (kg)</p>
        </div>
        <span className="rounded bg-slate-800 px-2.5 py-1 text-xs text-emerald-300">
          Target: {targetCalories} kcal/day
        </span>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
            <YAxis yAxisId="left" stroke="#94a3b8" fontSize={12} />
            <YAxis yAxisId="right" orientation="right" domain={["dataMin - 1", "dataMax + 1"]} stroke="#38bdf8" fontSize={12} />
            <Tooltip
              contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", borderRadius: "8px", fontSize: "12px" }}
            />
            <Bar yAxisId="left" dataKey="calories" name="Calories (kcal)" fill="#10b981" radius={[4, 4, 0, 0]} barSize={28} />
            <Line yAxisId="right" type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#38bdf8" strokeWidth={2.5} dot={{ r: 4 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}